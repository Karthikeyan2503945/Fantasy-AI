import React from 'react'
import { motion } from 'framer-motion'
import { Target, Orbit, Infinity as InfinityIcon, Sparkles } from 'lucide-react'

const ABOUT_BLOCKS = [
  {
    id: 'mission',
    label: 'OUR MISSION',
    text: 'To make creative production more accessible by bringing intelligent content tools together in one unified workspace.',
    icon: Target,
    accent: '#a855f7',
    glow: 'rgba(168, 85, 247, 0.12)',
  },
  {
    id: 'vision',
    label: 'OUR VISION',
    text: 'To build a creative ecosystem where imagination, technology, and productivity work together seamlessly.',
    icon: Orbit,
    accent: '#d946ef',
    glow: 'rgba(217, 70, 239, 0.12)',
  },
  {
    id: 'philosophy',
    label: 'OUR PHILOSOPHY',
    text: 'Think beyond one format. Create without boundaries. Let every idea become an opportunity.',
    icon: InfinityIcon,
    accent: '#c084fc',
    glow: 'rgba(192, 132, 252, 0.12)',
  },
]

export default function AboutSection() {
  return (
    <section
      id="about"
      className="landing-section relative overflow-hidden py-24 sm:py-28 lg:py-32 px-4 md:px-6 lg:px-8"
      aria-labelledby="about-heading"
    >
      {/* Subtle Cosmic Divider */}
      <div className="landing-section-divider" aria-hidden="true" />

      {/* Cosmic Orbital Halo Background Accent */}
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[480px] h-[480px] rounded-full border border-purple-500/10 opacity-30"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[680px] h-[680px] rounded-full border border-fuchsia-500/[0.04] opacity-30"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 w-[600px] h-[260px] rounded-full opacity-15 blur-[120px]"
        style={{
          background:
            'radial-gradient(circle, rgba(168, 85, 247, 0.3) 0%, rgba(217, 70, 239, 0.18) 50%, transparent 75%)',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-[1400px] mx-auto">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.7, ease: [0.25, 0.1, 0.25, 1] }}
          className="text-center max-w-3xl mx-auto mb-12 lg:mb-14"
        >
          <div className="badge-pill mb-4">
            <Sparkles className="w-3.5 h-3.5 sparkle-icon" />
            <span>About Fantasy AI</span>
          </div>

          <h2
            id="about-heading"
            className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-[1.12]"
            style={{ fontFamily: "'Inter', sans-serif" }}
          >
            Creativity Should Have{' '}
            <span className="landing-gradient-text">No Limits.</span>
          </h2>

          <p className="mt-3 text-[14px] sm:text-base md:text-[15px] text-white/55 leading-relaxed max-w-2xl mx-auto">
            One idea can become a thousand possibilities. Fantasy AI exists to
            help turn that potential into meaningful digital creations.
          </p>
        </motion.div>

        {/* Three Content Blocks */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-6 max-w-5xl mx-auto">
          {ABOUT_BLOCKS.map((block, index) => {
            const IconComponent = block.icon
            return (
              <motion.article
                key={block.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.6,
                  delay: index * 0.12,
                  ease: [0.25, 0.1, 0.25, 1],
                }}
                whileHover={{ y: -4 }}
                className="landing-glass-card group relative p-5 sm:p-6 flex flex-col justify-between overflow-hidden"
              >
                {/* Hover ambient glow */}
                <div
                  className="pointer-events-none absolute -bottom-12 -right-12 w-36 h-36 rounded-full opacity-0 group-hover:opacity-60 transition-opacity duration-300 blur-2xl"
                  style={{
                    background: `radial-gradient(circle, ${block.glow} 0%, transparent 70%)`,
                  }}
                  aria-hidden="true"
                />

                <div className="relative z-10">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center mb-4 transition-transform duration-200 group-hover:scale-105"
                    style={{
                      background: block.glow,
                      border: '1px solid rgba(217, 70, 239, 0.2)',
                      boxShadow: `0 0 16px ${block.glow}`,
                    }}
                  >
                    <IconComponent
                      className="w-4.5 h-4.5"
                      style={{ color: block.accent }}
                    />
                  </div>

                  <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-fuchsia-300/80 mb-2">
                    {block.label}
                  </h3>

                  <p className="text-[13px] sm:text-sm text-white/70 leading-relaxed font-normal">
                    {block.text}
                  </p>
                </div>
              </motion.article>
            )
          })}
        </div>

        {/* Closing Statement */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mt-12 lg:mt-14 max-w-3xl mx-auto text-center"
        >
          <div className="landing-glass-card px-5 py-6 sm:px-8 sm:py-7 relative overflow-hidden">
            <div
              className="pointer-events-none absolute inset-x-8 top-0 h-px opacity-50"
              style={{
                background:
                  'linear-gradient(90deg, transparent, #a855f7, #d946ef, transparent)',
              }}
              aria-hidden="true"
            />
            <p className="text-lg sm:text-xl md:text-2xl font-semibold tracking-tight text-white leading-snug">
              Your imagination is the beginning.{' '}
              <span className="landing-gradient-text">
                Fantasy AI is where it takes shape.
              </span>
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  )
}