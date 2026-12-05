import React from 'react'
import { motion } from 'framer-motion'
import {
  FileText,
  Users,
  Image as ImageIcon,
  Video,
  Search,
  Sparkles,
  ArrowRight,
} from 'lucide-react'

const FEATURES = [
  {
    id: 'blog',
    category: 'AI Blog Generator',
    headline: 'Turn Ideas Into Stories.',
    description:
      'Transform simple ideas into engaging, structured blog content with AI-powered writing assistance.',
    icon: FileText,
    accentHex: '#a855f7',
    glowBg: 'rgba(168, 85, 247, 0.14)',
    borderAccent: 'rgba(168, 85, 247, 0.24)',
    badgeText: 'text-purple-300',
  },
  {
    id: 'social',
    category: 'Social Media Studio',
    headline: 'Create Content That Connects.',
    description:
      'Turn your ideas into platform-ready social media content designed to communicate your message.',
    icon: Users,
    accentHex: '#d946ef',
    glowBg: 'rgba(217, 70, 239, 0.14)',
    borderAccent: 'rgba(217, 70, 239, 0.24)',
    badgeText: 'text-fuchsia-300',
  },
  {
    id: 'image',
    category: 'AI Image Creation',
    headline: 'Imagine It. Visualize It.',
    description:
      'Transform written concepts into detailed creative image prompts for visual content production.',
    icon: ImageIcon,
    accentHex: '#8b5cf6',
    glowBg: 'rgba(139, 92, 246, 0.14)',
    borderAccent: 'rgba(139, 92, 246, 0.24)',
    badgeText: 'text-violet-300',
  },
  {
    id: 'video',
    category: 'Video Script Generator',
    headline: 'Bring Your Stories to Motion.',
    description:
      'Develop engaging video scripts, creative concepts, and structured storytelling outlines.',
    icon: Video,
    accentHex: '#e879f9',
    glowBg: 'rgba(232, 121, 249, 0.14)',
    borderAccent: 'rgba(232, 121, 249, 0.24)',
    badgeText: 'text-fuchsia-200',
  },
  {
    id: 'seo',
    category: 'SEO Optimizer',
    headline: 'Create Content That Gets Discovered.',
    description:
      'Improve your content structure and search optimization with intelligent SEO guidance.',
    icon: Search,
    accentHex: '#c084fc',
    glowBg: 'rgba(192, 132, 252, 0.14)',
    borderAccent: 'rgba(192, 132, 252, 0.24)',
    badgeText: 'text-purple-200',
  },
  {
    id: 'assistant',
    category: 'AI Creative Assistant',
    headline: 'Your Creative Thinking Partner.',
    description:
      'Explore ideas, develop concepts, organize your thoughts, and discover new creative directions.',
    icon: Sparkles,
    accentHex: '#d946ef',
    glowBg: 'rgba(217, 70, 239, 0.16)',
    borderAccent: 'rgba(217, 70, 239, 0.3)',
    badgeText: 'text-fuchsia-300',
  },
]

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
}

const cardVariants = {
  hidden: { opacity: 0, y: 28 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: [0.25, 0.1, 0.25, 1] },
  },
}

export default function FeaturesSection({ onBegin }) {
  return (
    <section
      id="features"
      className="landing-section relative overflow-hidden py-24 sm:py-28 lg:py-32 px-4 md:px-6 lg:px-8"
      aria-labelledby="features-heading"
    >
      {/* Subtle ambient glow */}
      <div
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[560px] h-[280px] rounded-full opacity-15 blur-[80px]"
        style={{
          background:
            'radial-gradient(circle, rgba(168, 85, 247, 0.3) 0%, rgba(217, 70, 239, 0.15) 50%, transparent 75%)',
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
            <span>Creative Suite</span>
          </div>

          <h2
            id="features-heading"
            className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-[1.12]"
            style={{ fontFamily: "'Inter', sans-serif" }}
          >
            One Idea.{' '}
            <span className="landing-gradient-text">
              Infinite Creative Possibilities.
            </span>
          </h2>

          <p className="mt-3 text-[14px] sm:text-base md:text-[15px] text-white/55 leading-relaxed max-w-2xl mx-auto">
            Everything you need to transform your imagination into powerful digital
            content, all inside one intelligent creative workspace.
          </p>
        </motion.div>

        {/* 6 Feature Cards — Desktop: 3 cols, Tablet: 2 cols, Mobile: 1 col */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6"
        >
          {FEATURES.map((feature) => {
            const IconComponent = feature.icon
            return (
              <motion.article
                key={feature.id}
                variants={cardVariants}
                whileHover={{ y: -4 }}
                transition={{ type: 'spring', stiffness: 280, damping: 20 }}
                className="landing-glass-card group relative p-5 sm:p-6 flex flex-col justify-between overflow-hidden"
                style={{ '--card-accent': feature.accentHex }}
              >
                {/* Subtle Hover Glow */}
                <div
                  className="pointer-events-none absolute -top-12 -right-12 w-32 h-32 rounded-full opacity-0 group-hover:opacity-60 transition-opacity duration-300 blur-lg"
                  style={{
                    background: `radial-gradient(circle, ${feature.glowBg} 0%, transparent 55%)`,
                  }}
                  aria-hidden="true"
                />

                {/* Top gradient hairline */}
                <div
                  className="pointer-events-none absolute inset-x-6 top-0 h-px opacity-30 group-hover:opacity-70 transition-opacity duration-300"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${feature.accentHex}, transparent)`,
                  }}
                  aria-hidden="true"
                />

                <div className="relative z-10">
                  {/* Icon + Category Pill */}
                  <div className="flex items-center justify-between gap-2.5 mb-4">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center transition-transform duration-200 group-hover:scale-105"
                      style={{
                        background: feature.glowBg,
                        border: `1px solid ${feature.borderAccent}`,
                        boxShadow: `0 0 16px ${feature.glowBg}`,
                      }}
                    >
                      <IconComponent
                        className="w-4.5 h-4.5"
                        style={{ color: feature.accentHex }}
                      />
                    </div>

                    <span
                      className="text-[10px] font-medium uppercase tracking-wider px-2.5 py-0.5 rounded-full"
                      style={{
                        background: 'rgba(255, 255, 255, 0.03)',
                        border: `1px solid ${feature.borderAccent}`,
                        color: feature.accentHex,
                      }}
                    >
                      {feature.category}
                    </span>
                  </div>

                  {/* Card Headline */}
                  <h3 className="text-sm font-bold text-white tracking-tight group-hover:text-white transition-colors">
                    {feature.headline}
                  </h3>

                  {/* Description */}
                  <p className="mt-2 text-[12px] sm:text-[13px] text-white/50 leading-relaxed group-hover:text-white/60 transition-colors">
                    {feature.description}
                  </p>
                </div>

                {/* Subtle bottom accent */}
                <div className="relative z-10 mt-3 pt-3 border-t border-white/[0.04] flex items-center justify-between text-[10px] text-white/35 group-hover:text-white/55 transition-colors">
                  <span>{feature.category}</span>
                  <span
                    className="inline-flex items-center gap-0.5 font-medium transition-transform duration-200 group-hover:translate-x-0.5"
                    style={{ color: feature.accentHex }}
                  >
                    Integrated workflow
                  </span>
                </div>
              </motion.article>
            )
          })}
        </motion.div>

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mt-10 lg:mt-12 flex justify-center"
        >
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.95 }}
            onClick={onBegin}
            className="btn-premium-start"
          >
            <span>Explore Your Creative Workspace</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </motion.button>
        </motion.div>
      </div>
    </section>
  )
}