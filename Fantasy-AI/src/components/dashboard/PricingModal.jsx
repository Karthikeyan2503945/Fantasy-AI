import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, Sparkles, Zap, X, Shield, Bell, Clock } from 'lucide-react'
import { useToast } from '../../context/ToastContext'
import { joinWaitlistRequest } from '../../services/apiClient'

export default function PricingModal({
  isOpen,
  onClose,
  credits = 100,
  totalCredits = 100,
  isByokConnected = false,
}) {
  const toast = useToast()
  const [waitlistEmail, setWaitlistEmail] = useState('')
  const [joinedWaitlist, setJoinedWaitlist] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (!isOpen) return null

  const safeTotal = totalCredits > 0 ? totalCredits : 100

  const handleJoinWaitlist = async (e) => {
    e.preventDefault()
    if (!waitlistEmail.trim() || !waitlistEmail.includes('@')) {
      toast.error('Please enter a valid email address.')
      return
    }

    setIsSubmitting(true)
    try {
      await joinWaitlistRequest(waitlistEmail.trim(), 'pro')
      setJoinedWaitlist(true)
      toast.success(`Saved ${waitlistEmail.trim()} to the Pro waitlist!`, 'Waitlist Confirmed')
    } catch (err) {
      toast.error(err.message || 'Unable to save waitlist signup.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-4xl relative my-8 rounded-3xl p-6 sm:p-8"
          style={{
            background: 'rgba(14, 9, 34, 0.95)',
            border: '1px solid rgba(168, 85, 247, 0.25)',
            backdropFilter: 'blur(28px)',
            boxShadow: '0 25px 70px rgba(0, 0, 0, 0.75), 0 0 35px rgba(217, 70, 239, 0.15)',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 right-5 text-slate-400 hover:text-white p-2 rounded-xl hover:bg-white/[0.06] transition-colors cursor-pointer"
            aria-label="Close pricing dialog"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="text-center max-w-xl mx-auto mb-8 sm:mb-10">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-purple-300 bg-purple-500/15 border border-purple-500/30 mb-3">
              <Zap className="w-3.5 h-3.5 text-[#d946ef]" />
              BYOK Mode & Pro Waitlist
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              BYOK Mode, Using Your Own API Keys
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-2 leading-relaxed">
              Run unlimited AI campaigns and studio workflows directly through your own encrypted provider keys with zero per-token markup.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
            <div
              className="rounded-2xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden"
              style={{
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
              }}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-purple-400">
                    BYOK Mode
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Active
                  </span>
                </div>

                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-3xl sm:text-4xl font-extrabold text-white">$0</span>
                  <span className="text-xs text-slate-400">/ platform fee</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed mb-6">
                  BYOK Mode, using your own API keys stored securely in PostgreSQL via AES-256-GCM.
                </p>

                <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/20 mb-6">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="text-slate-300 font-medium">Account Credit Wallet</span>
                    <span className="font-semibold text-white">
                      {credits} <span className="text-slate-400">/ {safeTotal}</span>
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-black/40 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(100, (credits / safeTotal) * 100)}%`,
                        background: 'linear-gradient(90deg, #8b5cf6, #d946ef)',
                      }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-400 mt-2">
                    {isByokConnected
                      ? 'Your connected provider keys power requests directly at 0 platform credits.'
                      : 'Add any provider key in Settings → AI Connections.'}
                  </p>
                </div>

                <ul className="space-y-3 text-xs text-slate-300">
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-[#d946ef] shrink-0" />
                    <span>OpenAI, Anthropic Claude, Gemini & DeepSeek</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-[#d946ef] shrink-0" />
                    <span>Streaming Chat, 4-Stage Campaigns & Storyboards</span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                disabled
                className="mt-8 w-full py-2.5 rounded-xl text-xs font-semibold text-slate-400 bg-white/[0.04] border border-white/[0.08] cursor-default"
              >
                BYOK Mode Active
              </button>
            </div>

            <div
              className="rounded-2xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden"
              style={{
                background:
                  'linear-gradient(180deg, rgba(139, 92, 246, 0.12) 0%, rgba(217, 70, 239, 0.05) 100%)',
                border: '1px solid rgba(217, 70, 239, 0.4)',
                boxShadow: '0 0 30px rgba(217, 70, 239, 0.15)',
              }}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#d946ef] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    Fantasy Pro Teams
                  </span>
                </div>

                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-3xl sm:text-4xl font-extrabold text-white">Waitlist</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed mb-6">
                  Shared organization key vaults and team workspaces.
                </p>

                <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/25 mb-6 flex items-start gap-3">
                  <Clock className="w-4 h-4 text-purple-300 shrink-0 mt-0.5" />
                  <div className="text-xs text-slate-300 leading-relaxed">
                    <strong className="text-white">Early Access Waitlist.</strong> Leave your email below and we will store your request for launch.
                  </div>
                </div>
              </div>

              <div className="mt-8">
                {joinedWaitlist ? (
                  <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center gap-2.5 text-xs text-emerald-300">
                    <Shield className="w-4 h-4 shrink-0 text-emerald-400" />
                    <span>Saved! {waitlistEmail} is on the Pro waitlist.</span>
                  </div>
                ) : (
                  <form onSubmit={handleJoinWaitlist} className="space-y-2.5">
                    <input
                      type="email"
                      value={waitlistEmail}
                      onChange={(e) => setWaitlistEmail(e.target.value)}
                      placeholder="Enter email for waitlist..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-purple-500/30 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#d946ef]"
                    />
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full py-2.5 rounded-xl text-xs font-semibold text-white flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-95 shadow-lg shadow-purple-600/30 disabled:opacity-50"
                      style={{
                        background: 'linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)',
                      }}
                    >
                      <Bell className="w-3.5 h-3.5" />
                      <span>{isSubmitting ? 'Saving...' : 'Join Pro Waitlist'}</span>
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
