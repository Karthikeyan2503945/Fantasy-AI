import React, { useState } from 'react'
import { Menu, Moon, ChevronDown, Settings, Download, LogIn } from 'lucide-react'
import AvatarDropdown from './AvatarDropdown'

const NAV_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'plans', label: 'Plans' },
  { id: 'about', label: 'About' },
]

export default function NavBar({ user, onLogout, onLoginClick, onMenuClick }) {
  const [activeLink, setActiveLink] = useState('home')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  return (
    <nav
      className="z-30 sticky top-0 w-full"
      style={{
        background: 'rgba(10, 6, 26, 0.45)',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        borderBottom: '1px solid rgba(168, 85, 247, 0.1)',
      }}
      role="navigation"
      aria-label="Top navigation"
    >
      <div className="flex items-center justify-between h-14 px-4 sm:px-6">
        {/* Left: mobile menu + nav links */}
        <div className="flex items-center gap-1">
          {/* Mobile sidebar toggle */}
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 -ml-2 text-slate-400 hover:text-white transition-colors"
            aria-label="Open sidebar menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Desktop nav links */}
          <div className="hidden md:flex items-center">
            {NAV_LINKS.map((link) => (
              <button
                key={link.id}
                onClick={() => setActiveLink(link.id)}
                className={`
                  relative px-3.5 py-1.5 text-[13px] font-medium transition-colors duration-200
                  ${activeLink === link.id
                    ? 'text-white'
                    : 'text-slate-400 hover:text-slate-200'}
                `}
              >
                {link.label}
                {/* Animated underline */}
                <span
                  className={`
                    absolute bottom-0 left-1/2 -translate-x-1/2 h-[2px] rounded-full
                    transition-all duration-300 ease-out
                    ${activeLink === link.id ? 'w-[60%] opacity-100' : 'w-0 opacity-0'}
                  `}
                  style={{
                    background: 'linear-gradient(90deg, #8b5cf6, #d946ef)',
                  }}
                />
              </button>
            ))}
          </div>
        </div>

        {/* Center: Model selector pill — Zyricon style */}
        <div className="absolute left-1/2 -translate-x-1/2 hidden md:flex">
          <button
            className="flex items-center gap-2 px-4 py-1.5 rounded-full text-[13px] font-medium text-slate-300 hover:text-white transition-all duration-200"
            style={{
              background: 'rgba(139, 92, 246, 0.08)',
              border: '1px solid rgba(139, 92, 246, 0.12)',
            }}
          >
            Fantasy AI v2.0
            <ChevronDown className="w-3.5 h-3.5 text-purple-400" />
          </button>
        </div>

        {/* Right: actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Configuration button — Zyricon style */}
          <button
            className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[13px] font-medium text-slate-300 hover:text-white transition-all duration-200"
            style={{
              border: '1px solid rgba(139, 92, 246, 0.1)',
              background: 'rgba(139, 92, 246, 0.04)',
            }}
          >
            <Settings className="w-3.5 h-3.5 text-purple-400" />
            <span>Configuration</span>
          </button>

          {/* Export button */}
          <button
            className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[13px] font-medium text-slate-300 hover:text-white transition-all duration-200"
            style={{
              border: '1px solid rgba(139, 92, 246, 0.1)',
              background: 'rgba(139, 92, 246, 0.04)',
            }}
          >
            <Download className="w-3.5 h-3.5 text-purple-400" />
            <span>Export</span>
          </button>

          {/* Separator */}
          <div className="w-px h-5 mx-1 hidden sm:block" style={{ background: 'rgba(139, 92, 246, 0.08)' }} />

          {/* Avatar or Login Button */}
          {user?.isAuthenticated ? (
            <AvatarDropdown user={user} onLogout={onLogout} />
          ) : (
            <button
              type="button"
              onClick={onLoginClick}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-white transition-all duration-200 cursor-pointer border border-[#d946ef]/40 hover:border-[#d946ef] hover:shadow-[0_0_20px_rgba(217,70,239,0.35)]"
              style={{
                background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.25) 0%, rgba(217, 70, 239, 0.25) 100%)',
              }}
              aria-label="Sign In"
            >
              <LogIn className="w-3.5 h-3.5 text-[#d946ef]" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile nav links — dropdown */}
      <div className="md:hidden" style={{ borderTop: '1px solid rgba(139, 92, 246, 0.06)' }}>
        <div className="flex items-center gap-1 px-4 py-2 overflow-x-auto scrollbar-hide">
          {NAV_LINKS.map((link) => (
            <button
              key={link.id}
              onClick={() => setActiveLink(link.id)}
              className={`
                relative px-3 py-1.5 text-xs font-medium rounded-full shrink-0 transition-all duration-200
                ${activeLink === link.id
                  ? 'text-white'
                  : 'text-slate-400 hover:text-slate-200'}
              `}
              style={activeLink === link.id ? {
                background: 'rgba(139, 92, 246, 0.1)',
                border: '1px solid rgba(139, 92, 246, 0.15)',
              } : {}}
            >
              {link.label}
            </button>
          ))}
        </div>
      </div>
    </nav>
  )
}
