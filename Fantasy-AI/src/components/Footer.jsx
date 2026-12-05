import React from 'react'
import FantasyLogo from './FantasyLogo'

const QUICK_LINK_COLUMNS = [
  [
    { label: 'Home', id: 'home' },
    { label: 'Features', id: 'features' },
    { label: 'How it Works', id: 'how-it-works' },
  ],
  [
    { label: 'Pricing', id: 'pricing' },
    { label: 'About', id: 'about' },
  ],
]

const CREATIVE_TOOLS = [
  'AI Blog Generator',
  'Social Media Studio',
  'AI Image Creation',
  'Video Script Generator',
  'SEO Optimizer',
  'AI Creative Assistant',
]

export default function Footer({ variant = 'default', onNavigate }) {
  const isLanding = variant === 'landing'
  const isExtendedLanding = variant === 'landing-extended'

  const handleNavClick = (sectionId) => {
    if (onNavigate) {
      onNavigate(sectionId)
      return
    }
    const target = document.getElementById(sectionId)
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' })
    }
  }

  if (isExtendedLanding) {
    return (
      <footer
        className="relative z-10 w-full bg-black border-t border-purple-500/15 pt-16 pb-10 px-4 md:px-6 lg:px-8 overflow-hidden"
        aria-label="Site footer"
      >
        {/* Subtle cosmic footer top glow */}
        <div
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[640px] h-[180px] rounded-full opacity-20 blur-[110px]"
          style={{
            background:
              'radial-gradient(circle, rgba(168, 85, 247, 0.45) 0%, rgba(217, 70, 239, 0.2) 55%, transparent 80%)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-[1400px] mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-12 pb-12 border-b border-white/[0.08]">
            {/* Brand Column */}
            <div className="md:col-span-4 lg:col-span-5 space-y-4">
              <button
                type="button"
                onClick={() => handleNavClick('home')}
                className="inline-flex items-center text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-500/60 rounded-lg"
                aria-label="Fantasy AI — Back to Home"
              >
                <FantasyLogo size="sm" />
              </button>
              <p className="text-sm text-white/55 leading-relaxed max-w-sm">
                Think once, create everything. An intelligent creative workspace
                for turning ideas into digital content across every format.
              </p>
            </div>

            {/* Quick Navigation Links */}
            <div className="md:col-span-4 lg:col-span-3 space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-purple-300/80">
                Navigation
              </h3>
              <div className="grid grid-cols-2 gap-x-6 gap-y-2.5 max-w-[260px]">
                {QUICK_LINK_COLUMNS.map((column, colIdx) => (
                  <ul key={colIdx} className="space-y-2.5">
                    {column.map((link) => (
                      <li key={link.id}>
                        <a
                          href={`#${link.id}`}
                          onClick={(e) => {
                            e.preventDefault()
                            handleNavClick(link.id)
                          }}
                          className="text-sm text-white/55 hover:text-white transition-colors duration-200 whitespace-nowrap"
                        >
                          {link.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                ))}
              </div>
            </div>

            {/* Creative Tools Links */}
            <div className="md:col-span-4 space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-purple-300/80">
                Creative Tools
              </h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {CREATIVE_TOOLS.map((tool) => (
                  <li key={tool}>
                    <a
                      href="#features"
                      onClick={(e) => {
                        e.preventDefault()
                        handleNavClick('features')
                      }}
                      className="text-sm text-white/55 hover:text-fuchsia-300 transition-colors duration-200"
                    >
                      {tool}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Bottom Copyright Row */}
          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/35">
            <p>&copy; {new Date().getFullYear()} Fantasy AI Inc. All rights reserved.</p>
          </div>
        </div>
      </footer>
    )
  }

  return (
    <footer
      className={`z-10 w-full text-center max-w-7xl mx-auto text-xs py-6 ${
        isLanding ? 'text-white/25' : 'text-slate-600'
      }`}
    >
      <p>&copy; {new Date().getFullYear()} Fantasy AI Inc. All rights reserved.</p>
    </footer>
  )
}
