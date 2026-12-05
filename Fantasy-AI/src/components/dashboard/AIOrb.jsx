import React from 'react'
import { motion } from 'framer-motion'

/**
 * AIOrb — Central animated spherical orb for the Fantasy AI workspace.
 * Features soft cosmic violet and magenta inner lighting, radial gradients,
 * and a gentle floating animation inspired by the reference composition.
 */
export default function AIOrb({ size = 'md' }) {
  const sizeClasses = {
    sm: 'w-16 h-16',
    md: 'w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28',
    lg: 'w-28 h-28 sm:w-32 sm:h-32',
  }[size] || 'w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28'

  return (
    <div className="relative flex items-center justify-center py-2 select-none pointer-events-none" aria-hidden="true">
      {/* Outer ambient soft glow */}
      <div
        className="absolute w-36 h-36 sm:w-44 sm:h-44 md:w-52 md:h-52 rounded-full blur-2xl opacity-40 transition-opacity duration-700"
        style={{
          background: 'radial-gradient(circle, rgba(217, 70, 239, 0.45) 0%, rgba(168, 85, 247, 0.25) 45%, transparent 70%)',
        }}
      />

      {/* Floating animated orb */}
      <motion.div
        animate={{
          y: [0, -8, 0],
          scale: [1, 1.02, 1],
        }}
        transition={{
          duration: 5,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className={`relative ${sizeClasses} rounded-full`}
      >
        {/* Deep dimensional sphere gradient */}
        <div
          className="w-full h-full rounded-full relative overflow-hidden"
          style={{
            background: 'radial-gradient(circle at 35% 30%, #f0abfc 0%, #d946ef 28%, #9333ea 58%, #581c87 82%, #1e0938 100%)',
            boxShadow: '0 10px 40px rgba(217, 70, 239, 0.35), 0 2px 10px rgba(147, 51, 234, 0.5), inset 0 -8px 20px rgba(0, 0, 0, 0.6), inset 0 2px 8px rgba(255, 255, 255, 0.4)',
          }}
        >
          {/* Subtle top-left light specular reflection */}
          <div
            className="absolute top-2.5 left-3 sm:top-3.5 sm:left-4 w-7 h-5 sm:w-9 sm:h-6 rounded-full blur-[1px] opacity-75"
            style={{
              background: 'radial-gradient(ellipse at center, rgba(255, 255, 255, 0.85) 0%, rgba(255, 255, 255, 0) 75%)',
              transform: 'rotate(-25deg)',
            }}
          />

          {/* Secondary lower diffuse bounce glow */}
          <div
            className="absolute -bottom-2 right-1 w-10 h-6 sm:w-14 sm:h-8 rounded-full blur-sm opacity-40"
            style={{
              background: 'radial-gradient(circle, rgba(217, 70, 239, 0.8) 0%, transparent 70%)',
            }}
          />
        </div>
      </motion.div>
    </div>
  )
}

