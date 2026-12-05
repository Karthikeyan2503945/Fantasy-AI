import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Sparkles, Copy, ArrowRight, Check, Compass, Megaphone, Palette, Code2, Feather } from 'lucide-react'
import { useToast } from '../../../context/ToastContext'

const SPARK_CATEGORIES = [
  { id: 'all', label: 'All Prompts' },
  { id: 'marketing', label: 'Marketing & Growth', icon: Megaphone },
  { id: 'storytelling', label: 'Story & Narrative', icon: Feather },
  { id: 'design', label: 'Visual & Branding', icon: Palette },
  { id: 'code', label: 'Code & Architecture', icon: Code2 },
]

const CURATED_SPARKS = [
  {
    id: 'sp-1',
    category: 'storytelling',
    title: 'The Stargazing Automaton',
    desc: 'Whimsical storytelling with poignant sensory details.',
    prompt:
      'Write a whimsical, atmospheric bedtime story about an ancient robot living on an abandoned observatory hill, who secretly paints the aurora borealis across the night sky with stardust pigment.',
    tags: ['Fiction', 'Atmospheric', 'Bedtime Story'],
  },
  {
    id: 'sp-2',
    category: 'marketing',
    title: 'High-Converting Micro-SaaS Hook',
    desc: 'Unconventional Twitter/LinkedIn launch sequence.',
    prompt:
      'Draft a high-converting 7-part launch thread for a solo founder launching an AI workspace tool. Focus on the pain of context-switching, how 1 thought generates all marketing assets, and include clear social proof hooks.',
    tags: ['Social Launch', 'Copywriting', 'Viral Hook'],
  },
  {
    id: 'sp-3',
    category: 'design',
    title: 'Kinfolk Artisan Brand Identity',
    desc: 'Cohesive brand concept for luxury, eco-conscious goods.',
    prompt:
      'Develop a brand identity concept, core tagline, color palette rationale, and Instagram launch post for a boutique fair-trade coffee micro-roastery based in Kyoto named "Komorebi Roasters".',
    tags: ['Branding', 'Visual Concept', 'Artisan'],
  },
  {
    id: 'sp-4',
    category: 'marketing',
    title: 'B2B Founder Thought Leadership Article',
    desc: 'Authoritative, non-generic thought leadership piece.',
    prompt:
      'Write an authoritative 1,200-word article titled "Why Autonomous Creative Engines Will Replace Traditional Digital Agencies by 2027". Use sharp industry examples, contrasting metrics, and actionable executive advice.',
    tags: ['Long-form', 'Executive B2B', 'Thought Leadership'],
  },
  {
    id: 'sp-5',
    category: 'storytelling',
    title: 'Heartfelt & Humorous Wedding Toast',
    desc: 'Warm, memorable speech that balances laughter with genuine emotion.',
    prompt:
      'Draft a 4-minute best friend wedding toast. Balance humorous memories about college road trips with deep gratitude for how the couple brought out the best in each other. Keep the tone warm, funny, and unforgettable.',
    tags: ['Speech', 'Humor', 'Emotional'],
  },
  {
    id: 'sp-6',
    category: 'code',
    title: 'Latent Diffusion Explained Simply',
    desc: 'Break down complex mathematical machine learning models into intuitive metaphors.',
    prompt:
      'Explain how latent diffusion models (like Midjourney and Stable Diffusion) turn random gaussian noise into photorealistic images. Use the metaphor of a sculptor revealing an marble statue through fog. Keep it mathematically accurate yet deeply intuitive.',
    tags: ['AI Deep Dive', 'Educational', 'Metaphor'],
  },
  {
    id: 'sp-7',
    category: 'design',
    title: 'Cinematic Cyberpunk Greenhouse',
    desc: 'High-detail visual scene description for image diffusion.',
    prompt:
      'Photorealistic 8k render of a misty neon botanical laboratory on a Kyoto skyscraper rooftop at midnight. Bioluminescent purple orchids, rain trickling down curved glass panels, soft volumetric violet haze, Hasselblad 80mm lens.',
    tags: ['Image Prompt', 'Cyberpunk', 'Cinematic 8k'],
  },
  {
    id: 'sp-8',
    category: 'code',
    title: 'FastAPI Production Microservice Spec',
    desc: 'Complete architectural specification with auth and async queues.',
    prompt:
      'Design an architectural blueprint for a Python FastAPI microservice that processes asynchronous batch AI generations with Celery, Redis queue, and Supabase PostgreSQL. Include rate limiting, retry semantics, and API response schema.',
    tags: ['Architecture', 'FastAPI', 'Backend'],
  },
]

export default function SparkView({ onUsePrompt }) {
  const toast = useToast()
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [copiedId, setCopiedId] = useState(null)

  const filteredSparks =
    selectedCategory === 'all'
      ? CURATED_SPARKS
      : CURATED_SPARKS.filter((s) => s.category === selectedCategory)

  const handleCopy = (spark) => {
    navigator.clipboard.writeText(spark.prompt)
    setCopiedId(spark.id)
    toast.success('Prompt copied to clipboard!')
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleUsePrompt = (spark) => {
    toast.success(`Loaded "${spark.title}" into workspace!`)
    onUsePrompt?.(spark.prompt)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-purple-300 bg-purple-500/15 border border-purple-500/30 mb-2">
            <Sparkles className="w-3.5 h-3.5 text-[#d946ef]" />
            Creative Inspiration & Prompt Blueprints
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Prompt Spark & Templates
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Curated blueprints to kickstart viral campaigns, narratives, visual concepts, and technical specs.
          </p>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
        {SPARK_CATEGORIES.map((cat) => {
          const isSelected = selectedCategory === cat.id
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all duration-200 cursor-pointer ${
                isSelected
                  ? 'text-white bg-gradient-to-r from-purple-600 to-fuchsia-600 shadow-md shadow-purple-600/30 border border-transparent'
                  : 'text-slate-400 hover:text-white bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.08]'
              }`}
            >
              {cat.label}
            </button>
          )
        })}
      </div>

      {/* Prompt Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {filteredSparks.map((spark) => (
          <div
            key={spark.id}
            className="group relative rounded-2xl p-5 flex flex-col justify-between transition-all duration-200 hover:translate-y-[-2px]"
            style={{
              background: 'rgba(14, 9, 34, 0.72)',
              border: '1px solid rgba(168, 85, 247, 0.16)',
              backdropFilter: 'blur(20px)',
              boxShadow: '0 8px 30px rgba(0, 0, 0, 0.35)',
            }}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <h3 className="text-sm font-semibold text-white group-hover:text-purple-300 transition-colors">
                  {spark.title}
                </h3>
                <span className="text-[10px] font-medium uppercase tracking-wider text-[#d946ef] bg-[#d946ef]/10 px-2 py-0.5 rounded-full border border-[#d946ef]/20">
                  {spark.category}
                </span>
              </div>

              <p className="text-xs text-slate-400 mb-3">{spark.desc}</p>

              {/* Prompt Box */}
              <div className="p-3 rounded-xl bg-black/40 border border-white/[0.06] text-xs text-slate-300 leading-relaxed font-mono line-clamp-3 mb-4">
                "{spark.prompt}"
              </div>

              {/* Tag Pills */}
              <div className="flex flex-wrap gap-1.5 mb-4">
                {spark.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-[10px] text-slate-400 px-2 py-0.5 rounded-md bg-white/[0.03] border border-white/[0.06]"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => handleCopy(spark)}
                className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white px-2.5 py-1.5 rounded-lg hover:bg-white/[0.06] transition-colors cursor-pointer"
                title="Copy prompt text"
              >
                {copiedId === spark.id ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400 font-medium">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleUsePrompt(spark)}
                className="flex items-center gap-1.5 text-xs font-semibold text-white px-3 py-1.5 rounded-xl transition-all duration-200 cursor-pointer shadow-md hover:shadow-purple-600/30"
                style={{
                  background: 'linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)',
                }}
              >
                <span>Use Prompt</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  )
}
