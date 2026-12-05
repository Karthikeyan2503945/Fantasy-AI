import React from 'react'

/*
 * ThemedBackground — Applies a full-viewport, blurred background image
 * using the vortex-bg.jpg asset.
 *
 * Implements:
 *   - Edge-to-edge cover layout with a 1.05x scale to prevent edge jank from the blur.
 *   - A CSS blur filter (32px) to soften the tendrils into a premium ambient glow.
 *   - A radial vignette overlay that deepens the corners, preserving the central void
 *     as a high-contrast zone for text/forms.
 */

export default function ThemedBackground({ children, className = '' }) {
  return (
    <div className={`relative min-h-screen w-full flex flex-col justify-between overflow-hidden ${className}`} style={{ backgroundColor: '#020617' }}>
      {/* Blurred background image layer */}
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat scale-110 pointer-events-none z-0"
        style={{ 
          backgroundImage: "url('/vortex-bg.jpg')",
          filter: 'blur(20px) brightness(0.90)',
        }}
      />
      
      {/* Radial overlay to preserve dark central void and maximize legibility */}
      <div 
        className="absolute inset-0 z-0 pointer-events-none"
        style={{
          background: 'radial-gradient(circle at center, rgba(2, 6, 23, 0.36) 0%, rgba(2, 6, 23, 0.60) 60%, rgba(2, 6, 23, 0.76) 100%)'
        }}
      />

      {/* Render children inside relative container above background */}
      <div className="relative z-10 w-full flex-grow flex flex-col justify-between">
        {children}
      </div>
    </div>
  )
}
