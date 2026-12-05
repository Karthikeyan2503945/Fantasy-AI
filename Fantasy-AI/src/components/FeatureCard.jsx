import React from 'react'
import { motion } from 'framer-motion'

/*
 * FeatureCard — Zyricon-styled horizontal card with colored left icon,
 * title, description, and a right-aligned action badge pill.
 */

// Map gradient classnames to solid icon background colors for Zyricon style
const GRADIENT_TO_COLOR = {
  'from-violet-500 to-indigo-500': { bg: 'rgba(139, 92, 246, 0.15)', text: 'text-violet-400', badge: 'rgba(139, 92, 246, 0.12)', badgeText: 'text-violet-300' },
  'from-indigo-500 to-blue-500': { bg: 'rgba(99, 102, 241, 0.15)', text: 'text-indigo-400', badge: 'rgba(99, 102, 241, 0.12)', badgeText: 'text-indigo-300' },
  'from-fuchsia-500 to-pink-500': { bg: 'rgba(217, 70, 239, 0.15)', text: 'text-fuchsia-400', badge: 'rgba(217, 70, 239, 0.12)', badgeText: 'text-fuchsia-300' },
  'from-pink-500 to-rose-500': { bg: 'rgba(236, 72, 153, 0.15)', text: 'text-pink-400', badge: 'rgba(236, 72, 153, 0.12)', badgeText: 'text-pink-300' },
  'from-emerald-500 to-teal-500': { bg: 'rgba(16, 185, 129, 0.15)', text: 'text-emerald-400', badge: 'rgba(16, 185, 129, 0.12)', badgeText: 'text-emerald-300' },
}

export default function FeatureCard({
  title,
  desc,
  icon: IconComponent,
  color,
  credits,
  onClick,
}) {
  const colorConfig = GRADIENT_TO_COLOR[color] || GRADIENT_TO_COLOR['from-violet-500 to-indigo-500']

  return (
    <motion.button
      whileHover={{ y: -3, scale: 1.01 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      onClick={onClick}
      className="relative p-5 rounded-2xl flex flex-col justify-between h-[180px] cursor-pointer snap-center shrink-0 w-[240px] sm:w-auto overflow-hidden group transition-all duration-300 text-left glass-card-inner hover:shadow-lg hover:shadow-purple-900/20"
      aria-label={`${title} — ${credits}`}
    >
      {/* Top-right glow on hover */}
      <div
        className="absolute -top-12 -right-12 w-32 h-32 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-2xl pointer-events-none"
        style={{ background: `radial-gradient(circle, rgba(139,92,246,0.2) 0%, transparent 70%)` }}
      />

      <div className="relative z-10">
        {/* Icon */}
        <div
          className="w-9 h-9 rounded-lg flex items-center justify-center mb-4"
          style={{ background: colorConfig.bg }}
        >
          <IconComponent className={`w-4 h-4 ${colorConfig.text}`} />
        </div>
        <h4 className="font-semibold text-[13px] text-slate-200 group-hover:text-white transition-colors leading-snug">
          {title}
        </h4>
        <p className="text-[11px] text-slate-500 group-hover:text-slate-400 mt-1.5 line-clamp-2 leading-relaxed transition-colors">
          {desc}
        </p>
      </div>

      <div className="flex items-center justify-between pt-3 relative z-10" style={{ borderTop: '1px solid rgba(139, 92, 246, 0.06)' }}>
        <span className="text-[10px] text-slate-600 font-medium uppercase tracking-wider">
          Cost
        </span>
        {/* Action badge pill */}
        <span
          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${colorConfig.badgeText} transition-colors`}
          style={{ background: colorConfig.badge }}
        >
          {credits}
        </span>
      </div>
    </motion.button>
  )
}
