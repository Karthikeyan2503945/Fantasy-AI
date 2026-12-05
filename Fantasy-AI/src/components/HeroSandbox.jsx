import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import { Sparkles, Image as ImageIcon, Video, TrendingUp, BookOpen, Lightbulb, FileText } from 'lucide-react'
import GeneratorForm from './GeneratorForm'

/**
 * HeroSandbox — Zyricon-themed hero section with glassmorphic card,
 * animated orb, action chips, and AI input area.
 */

/* Animated Orb — purple/violet 3D sphere effect */
function AnimatedOrb() {
  return (
    <motion.div
      animate={{
        y: [0, -8, 0],
        rotate: [0, 5, 0],
      }}
      transition={{
        duration: 6,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
      className="relative w-20 h-20 md:w-24 md:h-24 mx-auto mb-6"
    >
      {/* Outer glow */}
      <div
        className="absolute inset-0 rounded-full blur-xl"
        style={{
          background: 'radial-gradient(circle, rgba(139,92,246,0.4) 0%, rgba(168,85,247,0.15) 50%, transparent 70%)',
        }}
      />
      {/* Orb body */}
      <div
        className="relative w-full h-full rounded-full"
        style={{
          background: 'radial-gradient(circle at 35% 35%, rgba(200,170,255,0.6) 0%, rgba(139,92,246,0.8) 30%, rgba(88,28,135,0.9) 60%, rgba(30,10,60,1) 100%)',
          boxShadow: '0 0 40px rgba(139,92,246,0.3), inset 0 -4px 12px rgba(0,0,0,0.4)',
        }}
      />
      {/* Highlight */}
      <div
        className="absolute top-3 left-4 w-4 h-3 rounded-full opacity-50"
        style={{
          background: 'radial-gradient(circle, rgba(255,255,255,0.6) 0%, transparent 100%)',
        }}
      />
    </motion.div>
  )
}

/* Action chips — horizontal quick-select buttons */
const ACTION_CHIPS = [
  { label: 'Create Image', icon: ImageIcon },
  { label: 'Brainstorm', icon: Lightbulb },
  { label: 'Make a plan', icon: FileText },
]

export default function HeroSandbox({
  seedIdea,
  setSeedIdea,
  onGenerate,
  isGenerating,
}) {
  const handleSubmit = (idea) => {
    onGenerate(idea)
  }

  return (
    <section className="relative w-full overflow-hidden rounded-3xl min-h-[460px] md:min-h-[500px] flex items-center justify-center glass-card">
      {/* Subtle inner gradient */}
      <div
        className="absolute inset-0 rounded-3xl pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at center top, rgba(139,92,246,0.06) 0%, transparent 60%)',
        }}
      />

      {/* Main content */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
        className="relative z-20 w-full max-w-2xl mx-auto px-5 sm:px-8 py-14 md:py-16 flex flex-col items-center text-center"
      >
        {/* Animated Orb */}
        <AnimatedOrb />

        {/* Headline — Zyricon style */}
        <h1 className="text-[2rem] sm:text-4xl md:text-[2.8rem] font-bold tracking-tight leading-[1.15] mb-4">
          <span className="text-white">
            Ready to Create Something New?
          </span>
        </h1>

        {/* Subtitle */}
        <p className="text-sm sm:text-base text-slate-400 max-w-lg leading-relaxed mb-8">
          Transform a single thought into blogs, social posts, images, videos
          and more — powered by AI.
        </p>

        {/* Action Chips — horizontal row */}
        <div className="flex items-center gap-3 mb-8 flex-wrap justify-center">
          {ACTION_CHIPS.map((chip) => (
            <button
              key={chip.label}
              className="flex items-center gap-2 px-4 py-2 rounded-full text-[13px] font-medium text-slate-300 hover:text-white transition-all duration-200 hover:shadow-lg hover:shadow-purple-900/30 backdrop-blur-md"
              style={{
                background: 'rgba(25, 16, 52, 0.45)',
                border: '1px solid rgba(168, 85, 247, 0.18)',
                boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.08)',
              }}
            >
              <chip.icon className="w-4 h-4 text-purple-400" />
              {chip.label}
            </button>
          ))}
        </div>

        {/* AI Creation Box */}
        <div className="w-full relative group">
          {/* Gradient border glow on hover */}
          <div className="absolute -inset-px rounded-2xl opacity-0 group-focus-within:opacity-100 blur-sm transition-opacity duration-700 pointer-events-none"
            style={{
              background: 'linear-gradient(90deg, rgba(168,85,247,0.5) 0%, rgba(217,70,239,0.3) 50%, rgba(168,85,247,0.5) 100%)',
            }}
          />

          <div className="relative rounded-2xl p-2 shadow-2xl shadow-black/40 glass-card-inner">
            <GeneratorForm
              value={seedIdea}
              onChange={setSeedIdea}
              onSubmit={handleSubmit}
              isGenerating={isGenerating}
            />

            {/* Shortcut strip */}
            <div className="px-3 sm:px-4 pt-3 pb-2 flex flex-wrap items-center justify-between mt-2 gap-3"
              style={{ borderTop: '1px solid rgba(139, 92, 246, 0.06)' }}
            >
              <div className="flex items-center gap-3 sm:gap-4">
                {[
                  { icon: BookOpen, label: 'Blog' },
                  { icon: ImageIcon, label: 'Image' },
                  { icon: Video, label: 'Video' },
                  { icon: TrendingUp, label: 'SEO' },
                ].map((shortcut) => (
                  <button
                    key={shortcut.label}
                    type="button"
                    className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-purple-400 transition-colors duration-150"
                  >
                    <shortcut.icon className="w-3 h-3" />
                    <span className="hidden sm:inline">{shortcut.label}</span>
                  </button>
                ))}
              </div>
              <div className="text-[10px] font-mono text-slate-600 flex gap-2">
                <span>
                  <kbd className="px-1.5 py-0.5 rounded text-[9px]" style={{ background: 'rgba(139,92,246,0.06)', border: '1px solid rgba(139,92,246,0.08)' }}>
                    ⏎
                  </kbd>{' '}
                  Send
                </span>
                <span>
                  <kbd className="px-1.5 py-0.5 rounded text-[9px]" style={{ background: 'rgba(139,92,246,0.06)', border: '1px solid rgba(139,92,246,0.08)' }}>
                    ⇧⏎
                  </kbd>{' '}
                  Line
                </span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  )
}
