import React, { useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { AlertCircle, ArrowRight, CheckCircle2, Lock, ArrowLeft } from 'lucide-react'
import PasswordInput from '../components/auth/PasswordInput'
import CTAButton from '../components/CTAButton'
import { resetPasswordWithToken } from '../services/apiClient'

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const token = searchParams.get('token') || ''

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [isCompleted, setIsCompleted] = useState(false)

  const handleSubmit = async (e) => {
    e?.preventDefault()
    setError('')

    if (!token) {
      setError('Missing reset token. Please use the link from your password reset email.')
      return
    }
    if (!newPassword || newPassword.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setIsSubmitting(true)
    try {
      await resetPasswordWithToken(token, newPassword)
      setIsCompleted(true)
    } catch (err) {
      setError(err.message || 'Unable to reset password. Your reset link may have expired.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{
        background:
          'radial-gradient(ellipse 80% 50% at 50% 0%, rgba(139, 92, 246, 0.16), transparent), #000000',
      }}
    >
      <div
        className="w-full max-w-md rounded-2xl p-6 sm:p-8 space-y-6"
        style={{
          background: 'rgba(14, 9, 34, 0.85)',
          border: '1px solid rgba(168, 85, 247, 0.22)',
          backdropFilter: 'blur(24px)',
        }}
      >
        <div className="text-center space-y-1.5">
          <div className="w-11 h-11 rounded-2xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center mx-auto mb-2">
            <Lock className="w-5 h-5 text-[#d946ef]" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Choose a New Password
          </h1>
          <p className="text-sm text-slate-400">
            Set a new password of at least 8 characters for your Fantasy AI account.
          </p>
        </div>

        {isCompleted ? (
          <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-3">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
            <h2 className="text-base font-semibold text-white">Password Updated</h2>
            <p className="text-xs sm:text-sm text-slate-300">
              Your password has been reset and existing refresh sessions were revoked for security.
            </p>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="mt-2 w-full py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:opacity-95 cursor-pointer"
            >
              Sign In Now
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {!token && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs sm:text-sm">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>No reset token was found in the URL. Request a new password reset link first.</span>
              </div>
            )}

            {error && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs sm:text-sm">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="reset-new-password"
                className="block text-xs font-semibold text-slate-400 uppercase tracking-wider"
              >
                New Password
              </label>
              <PasswordInput
                id="reset-new-password"
                name="newPassword"
                placeholder="At least 8 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={isSubmitting || !token}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reset-confirm-password"
                className="block text-xs font-semibold text-slate-400 uppercase tracking-wider"
              >
                Confirm New Password
              </label>
              <PasswordInput
                id="reset-confirm-password"
                name="confirmPassword"
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={isSubmitting || !token}
              />
            </div>

            <CTAButton
              onClick={handleSubmit}
              variant="primary"
              className="w-full py-3 text-sm font-semibold cursor-pointer"
              disabled={isSubmitting || !token}
            >
              {isSubmitting ? 'Resetting Password...' : (
                <span className="flex items-center justify-center gap-2">
                  Reset Password
                  <ArrowRight className="w-4 h-4" />
                </span>
              )}
            </CTAButton>
          </form>
        )}

        <div className="text-center pt-2 border-t border-white/[0.06]">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  )
}
