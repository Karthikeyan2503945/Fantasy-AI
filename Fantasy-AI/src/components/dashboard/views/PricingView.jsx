import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Sparkles, Zap, Bell, Clock, ShieldCheck } from 'lucide-react'
import { useToast } from '../../../context/ToastContext'
import { joinWaitlistRequest } from '../../../services/apiClient'

export default function PricingView({
  credits = 100,
  totalCredits = 100,
  isByokConnected = false,
}) {
  const toast = useToast()
  const [waitlistEmail, setWaitlistEmail] = useState('')
  const [joinedWaitlist, setJoinedWaitlist] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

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
      toast.success(`You are on the Pro waitlist! We saved ${waitlistEmail.trim()}.`)
    } catch (err) {
      toast.error(err.message || 'Unable to save waitlist signup right now.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-8 max-w-4xl mx-auto py-2"
    >
      {/* Header */}
      <div className="text-center max-w-xl mx-auto">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-purple-300 bg-purple-500/15 border border-purple-500/30 mb-3">
          <Zap className="w-3.5 h-3.5 text-[#d946ef]" />
          BYOK Workspace & Upcoming Pro Tier
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          BYOK Mode, Using Your Own API Keys
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 mt-2 leading-relaxed">
          Connect OpenAI, Anthropic Claude, Google Gemini, or DeepSeek in Settings with zero platform markup. Join the waitlist for team collaboration when Fantasy Pro launches.
        </p>
      </div>

      {/* Pricing Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
        {/* Plan 1: BYOK Personal Workspace */}
        <div
          className="rounded-2xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden"
          style={{
            background: 'rgba(14, 9, 34, 0.72)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            backdropFilter: 'blur(20px)',
          }}
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-purple-400">
                BYOK Workspace
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Active
              </span>
            </div>

            <div className="flex items-baseline gap-1 mb-2">
              <span className="text-3xl sm:text-4xl font-extrabold text-white">$0</span>
              <span className="text-xs text-slate-400">/ month platform fee</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed mb-6">
              BYOK Mode, using your own API keys stored securely with AES-256-GCM envelope encryption.
            </p>

            {/* Current Wallet Meter */}
            <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/20 mb-6">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="text-slate-300 font-medium">Account Credit Wallet</span>
                <span className="font-semibold text-white">
                  {credits} <span className="text-slate-400">/ {safeTotal}</span>
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-black/40 overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.min(100, (credits / safeTotal) * 100)}%`,
                    background: 'linear-gradient(90deg, #8b5cf6, #d946ef)',
                  }}
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-2">
                {isByokConnected
                  ? 'Connected provider active — AI generations incur 0 platform credits.'
                  : 'Connect an OpenAI, Claude, Gemini, or DeepSeek key in Settings to run at 0 platform credit cost.'}
              </p>
            </div>

            {/* Feature List */}
            <ul className="space-y-3 text-xs text-slate-300">
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[#d946ef] shrink-0" />
                <span>Direct OpenAI, Anthropic Claude, Gemini & DeepSeek routing</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[#d946ef] shrink-0" />
                <span>4-Stage Campaign, Blog, Social Pack, and SEO pipelines</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[#d946ef] shrink-0" />
                <span>Persistent chat threads, projects, and file uploads</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[#d946ef] shrink-0" />
                <span>OpenAI DALL-E 3 / Gemini Imagen & OpenAI TTS studios</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            disabled
            className="mt-8 w-full py-2.5 rounded-xl text-xs font-semibold text-slate-400 bg-white/[0.04] border border-white/[0.08] cursor-default"
          >
            BYOK Mode, using your own API keys
          </button>
        </div>

        {/* Plan 2: Fantasy Pro (Waitlist) */}
        <div
          className="rounded-2xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden"
          style={{
            background:
              'linear-gradient(180deg, rgba(139, 92, 246, 0.12) 0%, rgba(217, 70, 239, 0.05) 100%)',
            border: '1px solid rgba(217, 70, 239, 0.4)',
            boxShadow: '0 0 30px rgba(217, 70, 239, 0.15)',
          }}
        >
          <div className="absolute top-0 right-0 w-32 h-32 overflow-hidden pointer-events-none">
            <div
              className="absolute transform rotate-45 text-center font-bold text-[9px] uppercase tracking-wider py-1 right-[-35px] top-[18px] w-[140px] text-white shadow-lg"
              style={{
                background: 'linear-gradient(135deg, #8b5cf6, #d946ef)',
              }}
            >
              Waitlist
            </div>
          </div>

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
              Shared encrypted team vaults, role-based permissions, and managed workspace quotas when released.
            </p>

            <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/25 mb-6 flex items-start gap-3">
              <Clock className="w-4 h-4 text-purple-300 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-300 leading-relaxed">
                <strong className="text-white">Early Access Waitlist.</strong> Register your email below to receive launch availability updates.
              </div>
            </div>

            <ul className="space-y-3 text-xs text-slate-300">
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[#d946ef] shrink-0" />
                <span>Shared organization API key vaults</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[#d946ef] shrink-0" />
                <span>Collaborative campaign workspaces & audit logs</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[#d946ef] shrink-0" />
                <span>Scheduled recurring generation automations</span>
              </li>
            </ul>
          </div>

          <div className="mt-8">
            {joinedWaitlist ? (
              <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center gap-2.5 text-xs text-emerald-300">
                <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>Saved! {waitlistEmail} has been added to the Pro waitlist.</span>
              </div>
            ) : (
              <form onSubmit={handleJoinWaitlist} className="space-y-2.5">
                <input
                  type="email"
                  value={waitlistEmail}
                  onChange={(e) => setWaitlistEmail(e.target.value)}
                  placeholder="Enter email for early access..."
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
                  <span>{isSubmitting ? 'Joining...' : 'Join Pro Waitlist'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  )
}
