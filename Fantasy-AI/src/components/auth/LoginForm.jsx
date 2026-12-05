import React, { useState } from 'react'
import { Mail, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react'
import PasswordInput from './PasswordInput'
import CTAButton from '../CTAButton'
import GoogleSignInButton from './GoogleSignInButton'
import { useAuth } from '../../context/AuthContext'

export default function LoginForm({
  onSuccess,
  onSwitchToRegister,
  onSwitchToForgot,
  initialIdentifier = '',
}) {
  const { login } = useAuth()
  const [identifier, setIdentifier] = useState(initialIdentifier)
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')

  const validate = () => {
    const errs = {}
    if (!identifier.trim()) {
      errs.identifier = 'Username or email is required.'
    }
    if (!password) {
      errs.password = 'Password is required.'
    } else if (password.length < 4) {
      errs.password = 'Password must be at least 4 characters.'
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async (e) => {
    e?.preventDefault()
    setServerError('')
    if (!validate() || isSubmitting) return

    setIsSubmitting(true)
    try {
      const result = await login({
        identifier: identifier.trim(),
        password,
        rememberMe,
      })
      if (result.success) {
        onSuccess?.(result.user)
      }
    } catch (err) {
      setServerError(err.message || 'Unable to sign in. Please check your credentials and try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="text-center space-y-1.5">
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          Welcome Back
        </h2>
        <p className="text-sm text-slate-400">
          Sign in to continue your creative journey.
        </p>
      </div>

      {/* Global Error Banner */}
      {serverError && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs sm:text-sm">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{serverError}</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Username or Email */}
        <div className="space-y-1.5">
          <label
            htmlFor="login-identifier"
            className="block text-xs font-semibold text-slate-400 uppercase tracking-wider"
          >
            Username or Email
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
              <Mail className="w-4 h-4" />
            </span>
            <input
              id="login-identifier"
              type="text"
              name="identifier"
              autoComplete="username"
              placeholder="e.g. alex or alex@fantasy-ai.app"
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value)
                if (errors.identifier) setErrors((prev) => ({ ...prev, identifier: '' }))
              }}
              disabled={isSubmitting}
              className={`w-full pl-10 pr-4 py-3 rounded-xl text-sm sm:text-base text-white placeholder-slate-500 transition-all focus:outline-none ${
                errors.identifier
                  ? 'bg-rose-950/20 border border-rose-500/50 focus:border-rose-500'
                  : 'bg-slate-900/80 border border-slate-800 focus:border-[#d946ef] focus:ring-1 focus:ring-[#d946ef]'
              }`}
            />
          </div>
          {errors.identifier && (
            <p className="text-xs text-rose-400 mt-1">{errors.identifier}</p>
          )}
        </div>

        {/* Password */}
        <div className="space-y-1.5">
          <div className="flex justify-between items-center">
            <label
              htmlFor="login-password"
              className="block text-xs font-semibold text-slate-400 uppercase tracking-wider"
            >
              Password
            </label>
            <button
              type="button"
              onClick={onSwitchToForgot}
              className="text-xs text-purple-400 hover:text-fuchsia-300 transition-colors cursor-pointer"
            >
              Forgot Password?
            </button>
          </div>
          <PasswordInput
            id="login-password"
            name="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              if (errors.password) setErrors((prev) => ({ ...prev, password: '' }))
            }}
            disabled={isSubmitting}
            hasError={Boolean(errors.password)}
          />
          {errors.password && (
            <p className="text-xs text-rose-400 mt-1">{errors.password}</p>
          )}
        </div>

        {/* Remember Me & Security notice */}
        <div className="flex items-center justify-between text-xs sm:text-sm text-slate-400 pt-1">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="rounded bg-slate-900 border-slate-800 text-purple-600 focus:ring-0 focus:ring-offset-0 cursor-pointer"
            />
            <span>Keep me signed in</span>
          </label>
          <span className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium">
            <ShieldCheck className="w-3.5 h-3.5" /> SECURE
          </span>
        </div>

        {/* Submit Button */}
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
                Signing In...
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                Sign In
                <ArrowRight className="w-4 h-4" />
              </span>
            )}
          </CTAButton>
        </div>
      </form>

      <GoogleSignInButton
        onSuccess={onSuccess}
        onError={setServerError}
        disabled={isSubmitting}
      />

      {/* Switch to Register */}
      <div className="text-center pt-2 border-t border-white/[0.06]">
        <p className="text-xs sm:text-sm text-slate-400">
          Don't have an account?{' '}
          <button
            type="button"
            onClick={onSwitchToRegister}
            className="text-purple-400 hover:text-fuchsia-300 font-semibold transition-colors cursor-pointer"
          >
            Create Account
          </button>
        </p>
      </div>
    </div>
  )
}

