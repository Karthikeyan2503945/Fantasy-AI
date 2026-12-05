import React, { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { User, Settings, LogOut, ChevronDown, CreditCard, Sparkles } from 'lucide-react'

export default function AvatarDropdown({
  user = { initials: 'FA', name: 'Creator', email: '' },
  credits = null,
  onLogout,
  onNavigateProfile,
  onNavigateSettings,
  onOpenPricing,
}) {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef(null)

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 p-1 rounded-full hover:bg-purple-500/[0.08] transition-all duration-200 cursor-pointer"
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label="Account menu"
      >
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white"
          style={{
            background: 'linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)',
            boxShadow: '0 4px 16px rgba(139, 92, 246, 0.3)',
          }}
        >
          {user.initials || 'JV'}
        </div>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 mt-2 w-64 rounded-2xl overflow-hidden z-50 p-1.5 shadow-2xl"
            style={{
              background: 'rgba(15, 10, 35, 0.98)',
              border: '1px solid rgba(168, 85, 247, 0.25)',
              backdropFilter: 'blur(28px)',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.7)',
            }}
            role="menu"
          >
            {/* User info */}
            <div className="px-3.5 py-3 border-b border-white/[0.06] mb-1">
              <div className="flex items-center gap-3">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold text-white shrink-0 shadow-md"
                  style={{
                    background: 'linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)',
                  }}
                >
                  {user.initials || 'JV'}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-white truncate">
                    {user?.name || user?.username || 'Creator'}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {user?.email || 'Authenticated session'}
                  </p>
                </div>
              </div>

              <div className="mt-2 pt-2 border-t border-white/[0.04] flex items-center justify-between text-[10px]">
                <span className="text-purple-300 font-medium">BYOK Mode</span>
                <span className="text-slate-400">
                  {typeof (credits ?? user?.credits) === 'number'
                    ? `${credits ?? user?.credits} credits`
                    : 'Your API keys'}
                </span>
              </div>
            </div>

            {/* Menu items */}
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false)
                  onNavigateProfile?.()
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-slate-300 hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer"
                role="menuitem"
              >
                <User className="w-3.5 h-3.5 text-purple-400" />
                <span>Profile & Account</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsOpen(false)
                  onOpenPricing?.()
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs text-slate-300 hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer"
                role="menuitem"
              >
                <div className="flex items-center gap-2.5">
                  <CreditCard className="w-3.5 h-3.5 text-[#d946ef]" />
                  <span>Billing & Plans</span>
                </div>
                <span className="text-[9px] uppercase tracking-wider font-bold text-[#d946ef] bg-[#d946ef]/15 px-1.5 py-0.5 rounded">
                  Pro Soon
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsOpen(false)
                  onNavigateSettings?.()
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-slate-300 hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer"
                role="menuitem"
              >
                <Settings className="w-3.5 h-3.5 text-slate-400" />
                <span>Workspace Settings</span>
              </button>
            </div>

            {/* Logout */}
            <div className="pt-1 mt-1 border-t border-white/[0.06]">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false)
                  onLogout?.()
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-rose-400 hover:bg-rose-500/[0.08] hover:text-rose-300 transition-colors cursor-pointer"
                role="menuitem"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log Out</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
