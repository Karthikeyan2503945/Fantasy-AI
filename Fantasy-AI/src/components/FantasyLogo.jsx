import React from 'react'

export default function FantasyLogo({ size = 'sm' }) {
  const sizes = {
    // Landing nav: larger badge + wordmark
    sm: { box: 'w-9 h-9 sm:w-10 sm:h-10', text: 'text-xl sm:text-2xl', letter: 'text-sm sm:text-base' },
    lg: { box: 'w-12 h-12', text: 'text-3xl', letter: 'text-lg' },
  }

  const s = sizes[size] || sizes.sm

  return (
    <div className="flex items-center space-x-2.5 shrink-0">
      <div
        className={`${s.box} shrink-0 rounded-lg flex items-center justify-center font-bold text-white select-none ${s.letter}`}
        style={{
          background: 'linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)',
          boxShadow: '0 4px 20px rgba(139, 92, 246, 0.25)',
        }}
        aria-hidden="true"
      >
        F
      </div>
      <span
        className={`${s.text} font-bold tracking-wider whitespace-nowrap bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent`}
      >
        Fantasy AI
      </span>
    </div>
  )
}
