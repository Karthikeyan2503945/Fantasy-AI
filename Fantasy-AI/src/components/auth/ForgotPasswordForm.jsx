import React, { useState } from 'react'
import { Mail, ArrowLeft, Send, CheckCircle2, AlertCircle } from 'lucide-react'
import CTAButton from '../CTAButton'
import { requestPasswordReset } from '../../services/apiClient'

export default function ForgotPasswordForm({
  onSwitchToLogin,
  initialEmail = '',
}) {
  const [email, setEmail] = useState(initialEmail)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [isSent, setIsSent] = useState(false)

  const handleSubmit = async (e) => {
    e?.preventDefault()
    setError('')

    const trimmed = email.trim()
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!trimmed) {
      setError('Please enter your email address.')
      return
    }
    if (!emailRegex.test(trimmed)) {
      setError('Please enter a valid email address.')
      return
    }

    setIsSubmitting(true)
    try {
      await requestPasswordReset(trimmed)
      setIsSent(true)
    } catch (err) {
      setError(err.message || 'Unable to send reset request right now.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="text-center space-y-1.5">
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          Reset Your Password
        </h2>
        <p className="text-sm text-slate-400">
          Enter your registered email address to receive password reset instructions.
        </p>
      </div>

      {isSent ? (
        <div className="p-5 rounded-2xl bg-purple-500/10 border border-purple-500/25 space-y-3 text-center">
          <div className="w-10 h-10 rounded-full bg-purple-500/20 text-[#d946ef] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <h3 className="text-base font-semibold text-white">
            Check Your Inbox
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            If an account matching <span className="text-white font-medium">{email}</span> exists,
            we have sent password reset instructions valid for 30 minutes.
          </p>
          <div className="pt-3">
            <button
              type="button"
              onClick={onSwitchToLogin}
              className="inline-flex items-center gap-1.5 text-xs text-purple-300 hover:text-white font-medium"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Return to Sign In
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs sm:text-sm">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="forgot-email"
              className="block text-xs font-semibold text-slate-400 uppercase tracking-wider"
            >
              Email Address
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
                <Mail className="w-4 h-4" />
              </span>
              <input
                id="forgot-email"
                type="email"
                name="email"
                autoComplete="email"
                placeholder="e.g. your.email@domain.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (error) setError('')
                }}
                disabled={isSubmitting}
                className="w-full pl-10 pr-4 py-3 rounded-xl text-sm sm:text-base text-white placeholder-slate-500 bg-slate-900/80 border border-slate-800 focus:border-[#d946ef] focus:ring-1 focus:ring-[#d946ef] transition-all focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-2">
            <CTAButton
              onClick={handleSubmit}
              variant="primary"
              className="w-full py-3.5 text-sm sm:text-base cursor-pointer"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                  Generating Instructions...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  Send Reset Link
                  <Send className="w-3.5 h-3.5" />
                </span>
              )}
            </CTAButton>
          </div>

          <div className="text-center pt-2 border-t border-white/[0.06]">
            <button
              type="button"
              onClick={onSwitchToLogin}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-purple-400 hover:text-fuchsia-300 font-medium transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Sign In
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

