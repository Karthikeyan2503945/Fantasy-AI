import React from 'react'
import { motion } from 'framer-motion'
import { Compass, Sparkles, Heart, Coffee, Rocket, Cpu } from 'lucide-react'

const EXAMPLE_CARDS = [
  {
    id: 'kyoto',
    title: 'Travel & Itinerary',
    prompt:
      'Plan a 4-day slow travel itinerary in Kyoto exploring hidden tea houses & bamboo groves.',
    icon: Compass,
    accent: 'from-violet-500 to-indigo-500',
  },
  {
    id: 'robot-story',
    title: 'Storytelling & Fiction',
    prompt:
      'Write a whimsical bedtime story about a lonely robot who paints aurora skies with stardust.',
    icon: Sparkles,
    accent: 'from-fuchsia-500 to-pink-500',
  },
  {
    id: 'wedding-toast',
    title: 'Speech & Sentiment',
    prompt:
      'Draft a heartfelt, funny wedding toast for my childhood best friend balancing laughs with love.',
    icon: Heart,
    accent: 'from-pink-500 to-rose-500',
  },
  {
    id: 'coffee-branding',
    title: 'Brand & Visual Identity',
    prompt:
      'Design a branding hook, logo direction & launch copy for an eco-conscious micro-roastery.',
    icon: Coffee,
    accent: 'from-amber-500 to-orange-500',
  },
  {
    id: 'saas-hook',
    title: 'Growth & Social Copy',
    prompt:
      'Craft a viral launch tweet thread for an indie developer shipping their first micro-SaaS.',
    icon: Rocket,
    accent: 'from-purple-500 to-violet-500',
  },
  {
    id: 'ai-explain',
    title: 'Technical Metaphor',
    prompt:
      'How does AI latent diffusion work in simple, intuitive visual metaphors like marble in fog?',
    icon: Cpu,
    accent: 'from-cyan-500 to-blue-500',
  },
]

export default function ExamplePromptCards({ onSelectPrompt }) {
  return (
    <div className="w-full mt-8 sm:mt-10">
      {/* Eyebrow Header directly matching reference */}
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400 mb-4 px-1 text-left">
        Get started with an example below
      </h3>

      {/* Grid: 3 cols on desktop, 2 cols on tablet, 1 col on mobile */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {EXAMPLE_CARDS.map((card) => {
          const Icon = card.icon
          return (
            <motion.button
              key={card.id}
              type="button"
              onClick={() => onSelectPrompt(card.prompt)}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="group relative p-4 sm:p-5 rounded-2xl flex flex-col justify-between h-[130px] sm:h-[135px] text-left transition-all duration-200 cursor-pointer overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500/50"
              style={{
                background: 'rgba(14, 9, 34, 0.65)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                backdropFilter: 'blur(16px)',
                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.3)',
              }}
              aria-label={`Use example prompt: ${card.prompt}`}
            >
              {/* Subtle hover gradient highlight */}
              <div
                className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                style={{
                  background:
                    'radial-gradient(circle at 50% 0%, rgba(168, 85, 247, 0.15) 0%, transparent 75%)',
                }}
              />

              {/* Prompt Text at the top */}
              <p className="text-[13px] sm:text-[13.5px] font-normal text-slate-200 group-hover:text-white transition-colors leading-relaxed line-clamp-3">
                {card.prompt}
              </p>

              {/* Bottom Icon anchored at bottom left */}
              <div className="mt-3 flex items-center justify-between text-slate-500 group-hover:text-purple-400 transition-colors">
                <div className="flex items-center gap-2">
                  <Icon className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 group-hover:text-purple-300">
                    {card.title}
                  </span>
                </div>
                <span className="text-[10px] font-medium text-purple-300 opacity-0 group-hover:opacity-100 transition-opacity">
                  Use prompt →
                </span>
              </div>
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}
