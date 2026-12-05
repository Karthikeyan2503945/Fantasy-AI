import React, { useState } from 'react'
import { User, Mail, ArrowRight, ShieldCheck, AlertCircle, Check } from 'lucide-react'
import PasswordInput from './PasswordInput'
import CTAButton from '../CTAButton'
import GoogleSignInButton from './GoogleSignInButton'
import { useAuth } from '../../context/AuthContext'

export default function RegisterForm({
  onSuccess,
  onSwitchToLogin,
  initialEmail = '',
}) {
  const { register } = useAuth()
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState(initialEmail)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [agreeTerms, setAgreeTerms] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')

  const validate = () => {
    const errs = {}

    // Username validation
    const trimmedUser = username.trim()
    if (!trimmedUser) {
      errs.username = 'Username is required.'
    } else if (trimmedUser.length < 3) {
      errs.username = 'Username must be at least 3 characters.'
    } else if (!/^[a-zA-Z0-9_]+$/.test(trimmedUser)) {
      errs.username = 'Only letters, numbers, and underscores are allowed.'
    }

    // Email validation
    const trimmedEmail = email.trim()
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!trimmedEmail) {
      errs.email = 'Email address is required.'
    } else if (!emailRegex.test(trimmedEmail)) {
      errs.email = 'Please enter a valid email address.'
    }

    // Password validation
    if (!password) {
      errs.password = 'Password is required.'
    } else if (password.length < 8) {
      errs.password = 'Password must be at least 8 characters long.'
    }

    // Confirm password
    if (!confirmPassword) {
      errs.confirmPassword = 'Confirm your password.'
    } else if (confirmPassword !== password) {
      errs.confirmPassword = 'Passwords do not match.'
    }

    // Terms validation
    if (!agreeTerms) {
      errs.terms = 'You must agree to the Terms of Service and Privacy Policy.'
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
      const result = await register({
        username: username.trim(),
        email: email.trim(),
        password,
        rememberMe: true,
      })
      if (result.success) {
        onSuccess?.(result.user)
      }
    } catch (err) {
      setServerError(err.message || 'Registration could not be completed. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="text-center space-y-1.5">
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          Create Your Account
        </h2>
        <p className="text-sm text-slate-400">
          Start turning your ideas into extraordinary creations.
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
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {/* Username */}
        <div className="space-y-1">
          <label
            htmlFor="register-username"
            className="block text-xs font-semibold text-slate-400 uppercase tracking-wider"
          >
            Username
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
              <User className="w-4 h-4" />
            </span>
            <input
              id="register-username"
              type="text"
              name="username"
              autoComplete="username"
              placeholder="e.g. creative_genius"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value)
                if (errors.username) setErrors((prev) => ({ ...prev, username: '' }))
              }}
              disabled={isSubmitting}
              className={`w-full pl-10 pr-4 py-2.5 sm:py-3 rounded-xl text-sm text-white placeholder-slate-500 transition-all focus:outline-none ${
                errors.username
                  ? 'bg-rose-950/20 border border-rose-500/50 focus:border-rose-500'
                  : 'bg-slate-900/80 border border-slate-800 focus:border-[#d946ef] focus:ring-1 focus:ring-[#d946ef]'
              }`}
            />
          </div>
          {errors.username && (
            <p className="text-xs text-rose-400 mt-0.5">{errors.username}</p>
          )}
        </div>

        {/* Email */}
        <div className="space-y-1">
          <label
            htmlFor="register-email"
            className="block text-xs font-semibold text-slate-400 uppercase tracking-wider"
          >
            Email Address
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
              <Mail className="w-4 h-4" />
            </span>
            <input
              id="register-email"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="e.g. creator@fantasy-ai.app"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                if (errors.email) setErrors((prev) => ({ ...prev, email: '' }))
              }}
              disabled={isSubmitting}
              className={`w-full pl-10 pr-4 py-2.5 sm:py-3 rounded-xl text-sm text-white placeholder-slate-500 transition-all focus:outline-none ${
                errors.email
                  ? 'bg-rose-950/20 border border-rose-500/50 focus:border-rose-500'
                  : 'bg-slate-900/80 border border-slate-800 focus:border-[#d946ef] focus:ring-1 focus:ring-[#d946ef]'
              }`}
            />
          </div>
          {errors.email && (
            <p className="text-xs text-rose-400 mt-0.5">{errors.email}</p>
          )}
        </div>

        {/* Password */}
        <div className="space-y-1">
          <label
            htmlFor="register-password"
            className="block text-xs font-semibold text-slate-400 uppercase tracking-wider"
          >
            Password
          </label>
          <PasswordInput
            id="register-password"
            name="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              if (errors.password) setErrors((prev) => ({ ...prev, password: '' }))
            }}
            disabled={isSubmitting}
            hasError={Boolean(errors.password)}
          />
          {errors.password && (
            <p className="text-xs text-rose-400 mt-0.5">{errors.password}</p>
          )}
        </div>

        {/* Confirm Password */}
        <div className="space-y-1">
          <label
            htmlFor="register-confirm-password"
            className="block text-xs font-semibold text-slate-400 uppercase tracking-wider"
          >
            Confirm Password
          </label>
          <PasswordInput
            id="register-confirm-password"
            name="confirmPassword"
            autoComplete="new-password"
            placeholder="Re-enter your password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value)
              if (errors.confirmPassword) setErrors((prev) => ({ ...prev, confirmPassword: '' }))
            }}
            disabled={isSubmitting}
            hasError={Boolean(errors.confirmPassword)}
          />
          {errors.confirmPassword && (
            <p className="text-xs text-rose-400 mt-0.5">{errors.confirmPassword}</p>
          )}
        </div>

        {/* Terms and Conditions Checkbox */}
        <div className="pt-1 space-y-1">
          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={agreeTerms}
              onChange={(e) => {
                setAgreeTerms(e.target.checked)
                if (errors.terms) setErrors((prev) => ({ ...prev, terms: '' }))
              }}
              className="mt-0.5 rounded bg-slate-900 border-slate-800 text-purple-600 focus:ring-0 focus:ring-offset-0 cursor-pointer shrink-0"
            />
            <span className="text-xs text-slate-400 leading-snug">
              I agree to the{' '}
              <span className="text-purple-400 hover:underline">Terms and Conditions</span> and{' '}
              <span className="text-purple-400 hover:underline">Privacy Policy</span>.
            </span>
          </label>
          {errors.terms && (
            <p className="text-xs text-rose-400 pl-6">{errors.terms}</p>
          )}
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
                Creating Account...
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                Create Account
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

      {/* Switch to Sign In */}
      <div className="text-center pt-2 border-t border-white/[0.06]">
        <p className="text-xs sm:text-sm text-slate-400">
          Already have an account?{' '}
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="text-purple-400 hover:text-fuchsia-300 font-semibold transition-colors cursor-pointer"
          >
            Sign In
          </button>
        </p>
      </div>
    </div>
  )
}

