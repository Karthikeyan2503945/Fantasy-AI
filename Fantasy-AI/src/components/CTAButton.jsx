import React from 'react'
import { motion } from 'framer-motion'

/*
 * CTAButton — Reusable button supporting standard flat/gradient layouts,
 * a premium magenta glow effect for primary CTA actions,
 * and an outline variant for secondary actions.
 */

export default function CTAButton({ onClick, children, variant = 'primary', className = '', disabled = false }) {
  const isPrimary = variant === 'primary'
  const isOutline = variant === 'outline'

  // Premium magenta glow button for enabled Primary CTA
  if (isPrimary && !disabled) {
    return (
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.92 }}
        onClick={onClick}
        className={`btn-premium-start focus:outline-none focus:ring-2 focus:ring-fuchsia-500/50 focus:ring-offset-2 focus:ring-offset-black ${className}`}
      >
        <span className="flex items-center justify-center gap-2">
          {children}
        </span>
      </motion.button>
    )
  }

  // Outline variant for secondary CTA
  if (isOutline) {
    return (
      <motion.button
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.96 }}
        onClick={onClick}
        className={`btn-outline-cta focus:outline-none focus:ring-2 focus:ring-white/20 focus:ring-offset-2 focus:ring-offset-black ${className}`}
      >
        <span className="flex items-center justify-center gap-2">
          {children}
        </span>
      </motion.button>
    )
  }

  // Fallback styling for secondary/disabled buttons
  const variants = {
    primary: 'bg-gradient-to-r from-fuchsia-600 via-pink-600 to-rose-600 text-white',
    secondary: 'bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white shadow-lg shadow-purple-500/10',
  }

  return (
    <motion.button
      whileHover={disabled ? {} : { scale: 1.04 }}
      whileTap={disabled ? {} : { scale: 0.98 }}
      onClick={onClick}
      disabled={disabled}
      className={`relative px-8 py-4 rounded-xl font-bold cursor-pointer overflow-hidden group focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:ring-offset-2 focus:ring-offset-black
        ${disabled ? 'bg-slate-800 text-slate-500 shadow-none cursor-not-allowed' : variants[variant] || variants.secondary}
        ${className}`}
    >
      {!disabled && (
        <span className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      )}
      <span className="relative z-10 flex items-center justify-center gap-2">
        {children}
      </span>
    </motion.button>
  )
}
