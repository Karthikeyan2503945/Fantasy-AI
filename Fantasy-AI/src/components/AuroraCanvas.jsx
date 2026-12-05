import React, { useRef, useEffect, useCallback } from 'react'

/*
 * AuroraCanvas — A full-screen WebGL GLSL aurora background.
 *
 * Uses a fragment shader to render smooth, animated color bands
 * in the Fantasy AI violet/fuchsia/pink palette. The shader is
 * entirely GPU-driven — the React layer only manages the canvas
 * lifecycle and passes time/mouse uniforms.
 *
 * Props:
 *   speed     — animation speed multiplier (default 1)
 *   intensity — overall brightness 0–1 (default 0.55)
 *   interactive — whether aurora reacts to cursor (default true)
 */

const VERTEX_SHADER = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`

const FRAGMENT_SHADER = `
  precision mediump float;

  uniform float u_time;
  uniform vec2  u_resolution;
  uniform vec2  u_mouse;
  uniform float u_intensity;

  // Simplex-style hash for smooth noise
  vec2 hash(vec2 p) {
    p = vec2(dot(p, vec2(127.1, 311.7)),
             dot(p, vec2(269.5, 183.3)));
    return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);

    return mix(
      mix(dot(hash(i + vec2(0.0, 0.0)), f - vec2(0.0, 0.0)),
          dot(hash(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), u.x),
      mix(dot(hash(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)),
          dot(hash(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  // Fractal Brownian Motion for organic wave patterns
  float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;
    float frequency = 1.0;
    for (int i = 0; i < 5; i++) {
      value += amplitude * noise(p * frequency);
      frequency *= 2.0;
      amplitude *= 0.5;
    }
    return value;
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / u_resolution;
    float aspect = u_resolution.x / u_resolution.y;
    vec2 pos = vec2(uv.x * aspect, uv.y);

    // Mouse influence (subtle bias toward cursor)
    vec2 mouseInfluence = (u_mouse - 0.5) * 0.3;
    pos += mouseInfluence * 0.15;

    float t = u_time * 0.08;

    // Layered wave distortion
    float wave1 = fbm(pos * 1.5 + vec2(t * 0.7, t * 0.3));
    float wave2 = fbm(pos * 2.0 + vec2(-t * 0.5, t * 0.6) + wave1 * 0.5);
    float wave3 = fbm(pos * 1.2 + vec2(t * 0.4, -t * 0.8) + wave2 * 0.3);

    // Fantasy AI color palette
    vec3 violet  = vec3(0.545, 0.361, 0.965);  // #8B5CF6
    vec3 fuchsia = vec3(0.851, 0.306, 0.882);  // #D946EF
    vec3 pink    = vec3(0.925, 0.388, 0.643);  // #EC4899
    vec3 deep    = vec3(0.008, 0.024, 0.090);  // slate-950

    // Blend colors based on wave patterns
    float blend1 = smoothstep(-0.3, 0.6, wave1);
    float blend2 = smoothstep(-0.2, 0.5, wave2);
    float blend3 = smoothstep(-0.1, 0.7, wave3);

    vec3 color = deep;
    color = mix(color, violet,  blend1 * 0.35);
    color = mix(color, fuchsia, blend2 * 0.25);
    color = mix(color, pink,    blend3 * 0.15);

    // Vertical fade — stronger aurora in upper half
    float verticalFade = smoothstep(0.0, 0.7, uv.y);
    color = mix(deep, color, verticalFade * u_intensity);

    // Subtle vignette
    float vignette = 1.0 - length((uv - 0.5) * 1.2);
    vignette = smoothstep(0.0, 0.7, vignette);
    color *= vignette;

    gl_FragColor = vec4(color, 1.0);
  }
`

function createShader(gl, type, source) {
  const shader = gl.createShader(type)
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error('Shader compile error:', gl.getShaderInfoLog(shader))
    gl.deleteShader(shader)
    return null
  }
  return shader
}

function createProgram(gl, vertexShader, fragmentShader) {
  const program = gl.createProgram()
  gl.attachShader(program, vertexShader)
  gl.attachShader(program, fragmentShader)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('Program link error:', gl.getProgramInfoLog(program))
    gl.deleteProgram(program)
    return null
  }
  return program
}

export default function AuroraCanvas({ speed = 1, intensity = 0.55, interactive = true }) {
  const canvasRef = useRef(null)
  const animFrameRef = useRef(null)
  const mouseRef = useRef({ x: 0.5, y: 0.5 })
  const startTimeRef = useRef(Date.now())

  const handleMouseMove = useCallback((e) => {
    if (!interactive) return
    mouseRef.current = {
      x: e.clientX / window.innerWidth,
      y: 1.0 - e.clientY / window.innerHeight,
    }
  }, [interactive])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    // Cap DPR for performance on high-density screens
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      powerPreference: 'low-power',
    })

    if (!gl) {
      console.warn('WebGL not available — aurora will not render.')
      return
    }

    // Compile shaders
    const vs = createShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER)
    const fs = createShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER)
    if (!vs || !fs) return

    const program = createProgram(gl, vs, fs)
    if (!program) return

    // Full-screen quad geometry
    const posBuffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -1, -1,  1, -1,  -1, 1,
      -1,  1,  1, -1,   1, 1,
    ]), gl.STATIC_DRAW)

    const posAttr = gl.getAttribLocation(program, 'a_position')
    gl.enableVertexAttribArray(posAttr)
    gl.vertexAttribPointer(posAttr, 2, gl.FLOAT, false, 0, 0)

    // Uniform locations
    const uTime = gl.getUniformLocation(program, 'u_time')
    const uResolution = gl.getUniformLocation(program, 'u_resolution')
    const uMouse = gl.getUniformLocation(program, 'u_mouse')
    const uIntensity = gl.getUniformLocation(program, 'u_intensity')

    // Resize handler
    function resize() {
      const width = canvas.clientWidth
      const height = canvas.clientHeight
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      gl.viewport(0, 0, canvas.width, canvas.height)
    }

    resize()
    window.addEventListener('resize', resize)

    // Render loop
    gl.useProgram(program)

    function render() {
      const elapsed = (Date.now() - startTimeRef.current) / 1000.0 * speed
      gl.uniform1f(uTime, elapsed)
      gl.uniform2f(uResolution, canvas.width, canvas.height)
      gl.uniform2f(uMouse, mouseRef.current.x, mouseRef.current.y)
      gl.uniform1f(uIntensity, intensity)
      gl.drawArrays(gl.TRIANGLES, 0, 6)
      animFrameRef.current = requestAnimationFrame(render)
    }

    render()

    // Mouse tracking
    if (interactive) {
      window.addEventListener('mousemove', handleMouseMove)
    }

    // Cleanup
    return () => {
      cancelAnimationFrame(animFrameRef.current)
      window.removeEventListener('resize', resize)
      window.removeEventListener('mousemove', handleMouseMove)
      gl.deleteProgram(program)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
      gl.deleteBuffer(posBuffer)
      // Lose context to free GPU memory
      const ext = gl.getExtension('WEBGL_lose_context')
      if (ext) ext.loseContext()
    }
  }, [speed, intensity, interactive, handleMouseMove])

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full z-0"
      style={{ display: 'block' }}
    />
  )
}
