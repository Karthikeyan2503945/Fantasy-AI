import React from 'react'
import { motion } from 'framer-motion'
import { Lightbulb, Compass, Wand2, CheckCircle2, Sparkles } from 'lucide-react'

const WORKFLOW_STEPS = [
  {
    number: '01',
    title: 'Share Your Idea',
    description:
      'Start with a simple thought, concept, topic, or campaign idea.',
    icon: Lightbulb,
    accent: '#a855f7',
  },
  {
    number: '02',
    title: 'Choose Your Direction',
    description:
      'Select the content format you want to create, from blogs and social media to video scripts and visual concepts.',
    icon: Compass,
    accent: '#c084fc',
  },
  {
    number: '03',
    title: 'Generate and Refine',
    description:
      'Develop your content with an intuitive creative workflow and refine your results.',
    icon: Wand2,
    accent: '#d946ef',
  },
  {
    number: '04',
    title: 'Review Your Creation',
    description:
      'Review your generated content and prepare it for your creative workflow.',
    icon: CheckCircle2,
    accent: '#e879f9',
  },
]

export default function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="landing-section relative overflow-hidden py-24 sm:py-28 lg:py-32 px-4 md:px-6 lg:px-8"
      aria-labelledby="how-it-works-heading"
    >
      {/* Ambient cosmic divider */}
      <div className="landing-section-divider" aria-hidden="true" />
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[240px] rounded-full opacity-12 blur-[60px]"
        style={{
          background:
            'radial-gradient(ellipse, rgba(217, 70, 239, 0.3) 0%, rgba(139, 92, 246, 0.2) 50%, transparent 75%)',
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
          className="text-center max-w-3xl mx-auto mb-12 lg:mb-16"
        >
          <div className="badge-pill mb-4">
            <Sparkles className="w-3.5 h-3.5 sparkle-icon" />
            <span>How It Works</span>
          </div>

          <h2
            id="how-it-works-heading"
            className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-[1.12]"
            style={{ fontFamily: "'Inter', sans-serif" }}
          >
            From a Single Spark to a{' '}
            <span className="landing-gradient-text">Complete Campaign.</span>
          </h2>

          <p className="mt-3 text-[14px] sm:text-base md:text-[15px] text-white/55 leading-relaxed max-w-2xl mx-auto">
            Your creative journey becomes simpler when every tool works together.
          </p>
        </motion.div>

        {/* Desktop Horizontal Timeline (lg+) */}
        <div className="hidden lg:block relative">
          {/* Subtle animated connection line */}
          <div
            className="absolute top-6 left-[10%] right-[10%] h-[1px] bg-white/[0.04] overflow-hidden rounded-full"
            aria-hidden="true"
          >
            <motion.div
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}
              className="h-full w-full origin-left timeline-gradient-line-x"
            />
          </div>

          <div className="grid grid-cols-4 gap-5 xl:gap-6 relative z-10">
            {WORKFLOW_STEPS.map((step, index) => {
              const IconComponent = step.icon
              return (
                <motion.div
                  key={step.number}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.55,
                    delay: index * 0.12,
                    ease: [0.25, 0.1, 0.25, 1],
                  }}
                  className="flex flex-col items-center text-center"
                >
                  {/* Numbered circle */}
                  <div
                    className="relative w-10 h-10 rounded-full mb-4 flex items-center justify-center mx-auto"
                    style={{
                      background: 'radial-gradient(circle at 30% 30%, rgba(168, 85, 247, 0.2), rgba(7, 5, 18, 0.9))',
                      border: '1px solid rgba(168, 85, 247, 0.12)',
                    }}
                  >
                    <span className="text-xs font-semibold text-white tracking-wider">
                      {step.number}
                    </span>
                  </div>

                  {/* Step Card */}
                  <div
                    className="landing-glass-card w-full h-full p-5 flex flex-col items-center text-center group"
                    style={{
                      backdropFilter: 'blur(20px)',
                      WebkitBackdropFilter: 'blur(20px)',
                    }}
                  >
                    <div
                      className="w-9 h-9 rounded-lg flex items-center justify-center mb-3 transition-transform duration-200 group-hover:scale-105"
                      style={{
                        background: 'rgba(168, 85, 247, 0.1)',
                        border: '1px solid rgba(168, 85, 247, 0.18)',
                        boxShadow: '0 0 16px rgba(168, 85, 247, 0.08)',
                      }}
                    >
                      <IconComponent
                        className="w-4 h-4"
                        style={{ color: step.accent }}
                      />
                    </div>

                    <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-fuchsia-300/70 mb-1">
                      Step {step.number}
                    </span>

                    <h3 className="text-lg font-bold text-white tracking-tight">
                      {step.title}
                    </h3>

                    <p className="mt-2 text-sm text-white/50 leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>

        {/* Mobile & Tablet Vertical Timeline (< lg) */}
        <div className="lg:hidden relative max-w-2xl mx-auto pl-2 sm:pl-4">
          {/* Subtle vertical connection line */}
          <div
            className="absolute left-[24px] sm:left-[32px] top-6 bottom-6 w-[1px] bg-white/[0.04] overflow-hidden rounded-full"
            aria-hidden="true"
          >
            <motion.div
              initial={{ scaleY: 0 }}
              whileInView={{ scaleY: 1 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
              className="w-full h-full origin-top"
            />
          </div>

          <div className="space-y-4 sm:space-y-6 relative z-10">
            {WORKFLOW_STEPS.map((step, index) => {
              const IconComponent = step.icon
              return (
                <motion.div
                  key={step.number}
                  initial={{ opacity: 0, x: -16 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.5,
                    delay: index * 0.1,
                    ease: [0.25, 0.1, 0.25, 1],
                  }}
                  className="flex items-start gap-3"
                >
                  {/* Numbered circle */}
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 flex-shrink-0"
                    style={{
                      background: 'radial-gradient(circle at 30% 30%, rgba(168, 85, 247, 0.18), rgba(7, 5, 18, 0.9))',
                      border: '1px solid rgba(168, 85, 247, 0.1)',
                    }}
                  >
                    <span className="text-xs font-semibold text-white tracking-wider">
                      {step.number}
                    </span>
                  </div>

                  {/* Step Card */}
                  <div className="flex-1 p-4 sm:p-5">
                    <div className="flex items-center gap-2 mb-2">
                      <div
                        className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                        style={{
                          background: 'rgba(168, 85, 247, 0.1)',
                          border: '1px solid rgba(168, 85, 247, 0.15)',
                        }}
                      >
                        <IconComponent
                          className="w-3.5 h-3.5"
                          style={{ color: step.accent }}
                        />
                      </div>
                      <div>
                        <span className="block text-[9px] font-semibold uppercase tracking-[0.12em] text-fuchsia-300/70">
                          Step {step.number}
                        </span>
                        <h3 className="text-sm font-bold text-white tracking-tight">
                          {step.title}
                        </h3>
                      </div>
                    </div>

                    <p className="text-xs text-white/50 leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}