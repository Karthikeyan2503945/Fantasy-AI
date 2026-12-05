import React from 'react'
import { motion } from 'framer-motion'

/*
 * MoonEclipse — Half-moon eclipsed by earth, acting as a light source.
 *
 * PERFORMANCE FIX: The original version animated `boxShadow` as interpolated
 * strings, which forces a paint on every frame. This version applies the
 * complex shadow as a static Tailwind arbitrary value and only animates
 * `opacity` (GPU-composited via the compositor thread).
 */

export default function MoonEclipse({ className = '' }) {
  return (
    <div className={`relative w-64 h-64 md:w-96 md:h-96 flex items-center justify-center select-none pointer-events-none ${className}`}>
      {/* Behind-the-scenes solar/crescent glow */}
      <div className="absolute w-56 h-56 md:w-80 md:h-80 rounded-full bg-gradient-to-r from-violet-600/30 via-fuchsia-600/20 to-transparent blur-3xl" />

      {/* Light source — crescent edge glow with opacity-only animation */}
      <motion.div
        animate={{ opacity: [0.6, 1, 0.6] }}
        transition={{
          duration: 6,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute w-48 h-48 md:w-72 md:h-72 rounded-full border border-violet-500/10 bg-slate-950 z-10"
        style={{
          boxShadow:
            'inset -10px 10px 30px 0px rgba(167, 139, 250, 0.45), 0 0 40px 10px rgba(139, 92, 246, 0.2)',
          willChange: 'opacity',
        }}
      />

      {/* The eclipsing Earth shadow overlay (dark circle shifted off-center) */}
      <div className="absolute w-48 h-48 md:w-72 md:h-72 rounded-full bg-slate-950/90 shadow-2xl translate-x-3 -translate-y-3 md:translate-x-4 md:-translate-y-4 z-20" />

      {/* Foreground space dust — slow orbital rotation */}
      <div className="absolute inset-0 flex items-center justify-center opacity-30">
        <div className="w-full h-full rounded-full border border-dashed border-violet-500/10 animate-orbit" />
      </div>
    </div>
  )
}
