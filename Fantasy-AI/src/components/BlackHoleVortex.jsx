import React, { useRef, useEffect } from 'react'

/*
 * BlackHoleVortex — A high-fidelity React component that visually matches
 * the reference image. It renders a central event horizon (black sphere)
 * surrounded by gravitationally lensed light streams (blue on the left,
 * purple in the center, red on the right).
 *
 * Implemented using an optimized HTML5 Canvas 2D simulation that runs
 * a lightweight gravity deflection algorithm on resize, and animates
 * the streams dynamically using a time-based wave offset at 60 FPS.
 */

export default function BlackHoleVortex({ className = '' }) {
  const containerRef = useRef(null)
  const canvasRef = useRef(null)
  const animFrameRef = useRef(null)
  const pathsRef = useRef([])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = 0
    let height = 0
    let cx = 0
    let cy = 0
    let horizonRadius = 0

    // Mix colors based on angle around the center
    const getStreamColor = (angle, opacity = 0.25) => {
      // Normalize angle to [0, 2*PI]
      let a = angle
      while (a < 0) a += Math.PI * 2
      while (a > Math.PI * 2) a -= Math.PI * 2

      const cosA = Math.cos(a) // 1 at right, -1 at left
      
      // Right (cosA > 0): mix red and purple
      // Left (cosA < 0): mix blue and purple
      if (cosA > 0) {
        // Red: rgb(239, 68, 68), Purple: rgb(139, 92, 246)
        const r = Math.floor(239 * cosA + 139 * (1 - cosA))
        const g = Math.floor(68 * cosA + 92 * (1 - cosA))
        const b = Math.floor(68 * cosA + 246 * (1 - cosA))
        return `rgba(${r}, ${g}, ${b}, ${opacity})`
      } else {
        // Blue: rgb(59, 130, 246), Purple: rgb(139, 92, 246)
        const ratio = -cosA
        const r = Math.floor(59 * ratio + 139 * (1 - ratio))
        const g = Math.floor(130 * ratio + 92 * (1 - ratio))
        const b = Math.floor(246 * ratio + 246 * (1 - ratio))
        return `rgba(${r}, ${g}, ${b}, ${opacity})`
      }
    }

    // Generate gravitational paths
    const generatePaths = () => {
      pathsRef.current = []
      const numPaths = 350
      const gravity = horizonRadius * horizonRadius * 6.5

      for (let i = 0; i < numPaths; i++) {
        let x, y, vx, vy

        // Launch from edges or nearby circles to create various orbits
        if (i % 3 === 0) {
          // Left edge moving right
          x = -20
          y = Math.random() * height
          vx = Math.random() * 4 + 3
          vy = (Math.random() - 0.5) * 3
        } else if (i % 3 === 1) {
          // Right edge moving left
          x = width + 20
          y = Math.random() * height
          vx = -(Math.random() * 4 + 3)
          vy = (Math.random() - 0.5) * 3
        } else {
          // Circular launch near horizon for tight orbits
          const angle = Math.random() * Math.PI * 2
          const r = horizonRadius * (1.3 + Math.random() * 1.8)
          x = cx + Math.cos(angle) * r
          y = cy + Math.sin(angle) * r
          const speed = Math.random() * 3 + 2
          // Mostly tangent velocity
          vx = -Math.sin(angle) * speed + (Math.random() - 0.5) * 2
          vy = Math.cos(angle) * speed + (Math.random() - 0.5) * 2
        }

        const points = []
        let px = x
        let py = y
        let pvx = vx
        let pvy = vy

        // Trace path under gravity
        for (let step = 0; step < 180; step++) {
          points.push({ x: px, y: py })

          const dx = px - cx
          const dy = py - cy
          const distSq = dx * dx + dy * dy
          const dist = Math.sqrt(distSq)

          // Event horizon absorption check
          if (dist < horizonRadius * 0.92) {
            break
          }
          if (dist > Math.max(width, height) * 1.5) {
            break
          }

          // Gravity calculation
          const f = -gravity / (distSq * dist + 10)
          const ax = dx * f
          const ay = dy * f

          pvx += ax
          pvy += ay
          px += pvx
          py += pvy
        }

        if (points.length > 3) {
          // Calculate angle relative to center for styling
          const firstPt = points[0]
          const angle = Math.atan2(firstPt.y - cy, firstPt.x - cx)
          pathsRef.current.push({
            points,
            color: getStreamColor(angle, Math.random() * 0.15 + 0.1),
            width: Math.random() * 1.2 + 0.5,
            phase: Math.random() * Math.PI * 2,
            speed: Math.random() * 0.02 + 0.01,
          })
        }
      }
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = containerRef.current.clientWidth
      height = containerRef.current.clientHeight
      canvas.width = width * dpr
      canvas.height = height * dpr
      ctx.scale(dpr, dpr)
      
      cx = width / 2
      cy = height / 2
      horizonRadius = Math.min(width, height) * 0.2
      generatePaths()
    }

    // Set up resize listener
    const resizeObserver = new ResizeObserver(() => resize())
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current)
    }

    resize()

    // Animation loop
    let time = 0
    const render = () => {
      time += 0.5
      ctx.fillStyle = '#020617' // slate-950
      ctx.fillRect(0, 0, width, height)

      // Draw faint background stars/dust
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)'
      for (let i = 0; i < 40; i++) {
        const sx = (Math.sin(i * 12345.67) * 0.5 + 0.5) * width
        const sy = (Math.cos(i * 98765.43) * 0.5 + 0.5) * height
        const r = (Math.sin(i * 45678.9) * 0.5 + 0.5) * 1.2 + 0.4
        ctx.beginPath()
        ctx.arc(sx, sy, r, 0, Math.PI * 2)
        ctx.fill()
      }

      // Draw glowing light streams (under event horizon)
      pathsRef.current.forEach((path) => {
        ctx.beginPath()
        ctx.strokeStyle = path.color
        ctx.lineWidth = path.width

        const pts = path.points
        if (pts.length === 0) return

        ctx.moveTo(pts[0].x, pts[0].y)
        for (let j = 1; j < pts.length; j++) {
          // Add subtle dynamic animation/wave to the lines
          const wave = Math.sin(time * path.speed + path.phase + j * 0.08) * 1.2
          const dx = pts[j].x - cx
          const dy = pts[j].y - cy
          const dist = Math.sqrt(dx * dx + dy * dy)
          
          // Tangent offset for waving
          const ox = (-dy / (dist + 1)) * wave
          const oy = (dx / (dist + 1)) * wave

          ctx.lineTo(pts[j].x + ox, pts[j].y + oy)
        }
        ctx.stroke()
      })

      // Draw central event horizon (solid black sphere)
      ctx.beginPath()
      ctx.arc(cx, cy, horizonRadius, 0, Math.PI * 2)
      ctx.fillStyle = '#020617'
      ctx.shadowColor = 'rgba(139, 92, 246, 0.35)' // violet-500 glow
      ctx.shadowBlur = 25
      ctx.fill()
      
      // Reset shadow for subsequent draws
      ctx.shadowBlur = 0

      // Draw the iconic 4-pointed star in the bottom right corner (from reference image)
      const starSize = 14
      const starX = width * 0.88
      const starY = height * 0.82
      ctx.beginPath()
      ctx.moveTo(starX, starY - starSize)
      ctx.quadraticCurveTo(starX, starY, starX + starSize, starY)
      ctx.quadraticCurveTo(starX, starY, starX, starY + starSize)
      ctx.quadraticCurveTo(starX, starY, starX - starSize, starY)
      ctx.quadraticCurveTo(starX, starY, starX, starY - starSize)
      ctx.fillStyle = 'rgba(203, 213, 225, 0.85)' // slate-300
      ctx.fill()

      animFrameRef.current = requestAnimationFrame(render)
    }

    render()

    return () => {
      cancelAnimationFrame(animFrameRef.current)
      resizeObserver.disconnect()
    }
  }, [])

  return (
    <div ref={containerRef} className={`relative w-full h-full min-h-[300px] select-none overflow-hidden rounded-2xl ${className}`}>
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />
    </div>
  )
}
