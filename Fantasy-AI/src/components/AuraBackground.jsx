import React from 'react'
import { motion } from 'framer-motion'
import dashboardWP from '../assets/Landing-page.png'

/*
 * AuraBackground — Transparent glassmorphic space background.
 * Uses Dashboard WP space image with a translucent purple overlay
 * and luminous cosmic glow accents.
 */

export default function AuraBackground() {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
      {/* Dashboard WP Background Image - full vibrancy */}
      <img
        src={dashboardWP}
        alt=""
        className="absolute inset-0 w-full h-full object-cover object-center"
        loading="eager"
        aria-hidden="true"
      />

      {/* Translucent cosmic purple glass overlay - lets the galaxy & planet shine through */}
      <div
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(180deg, rgba(10, 6, 24, 0.45) 0%, rgba(16, 10, 36, 0.35) 45%, rgba(10, 6, 24, 0.55) 100%)',
          backdropFilter: 'blur(2px)',
          WebkitBackdropFilter: 'blur(2px)',
        }}
      />


      {/* Subtle purple diagonal stripe texture */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `repeating-linear-gradient(
            -45deg,
            transparent,
            transparent 40px,
            rgba(168, 85, 247, 0.4) 40px,
            rgba(168, 85, 247, 0.4) 41px
          )`,
        }}
      />

      {/* Animated radial glow — top left aura */}
      <motion.div
        animate={{
          x: [0, 30, -20, 0],
          y: [0, -40, 30, 0],
          scale: [1, 1.1, 0.95, 1],
        }}
        transition={{
          duration: 25,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute -top-40 -left-40 w-[500px] h-[500px] rounded-full blur-[120px] will-change-transform"
        style={{ background: 'radial-gradient(circle, rgba(168, 85, 247, 0.16) 0%, transparent 70%)' }}
      />

      {/* Animated radial glow — bottom right aura */}
      <motion.div
        animate={{
          x: [0, -40, 40, 0],
          y: [0, 50, -50, 0],
          scale: [1, 0.95, 1.1, 1],
        }}
        transition={{
          duration: 30,
          repeat: Infinity,
          ease: 'easeInOut',
          delay: 3,
        }}
        className="absolute -bottom-40 -right-40 w-[500px] h-[500px] rounded-full blur-[120px] will-change-transform"
        style={{ background: 'radial-gradient(circle, rgba(217, 70, 239, 0.15) 0%, transparent 70%)' }}
      />

      {/* Center subtle magenta glow */}
      <motion.div
        animate={{
          scale: [1, 1.15, 0.9, 1],
          opacity: [0.08, 0.16, 0.08],
        }}
        transition={{
          duration: 20,
          repeat: Infinity,
          ease: 'easeInOut',
          delay: 6,
        }}
        className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full blur-[150px] will-change-transform"
        style={{ background: 'radial-gradient(circle, rgba(217, 70, 239, 0.12) 0%, transparent 70%)' }}
      />
    </div>
  )
}
