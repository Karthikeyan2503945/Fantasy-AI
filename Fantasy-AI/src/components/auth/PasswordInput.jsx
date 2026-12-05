import React, { useState } from 'react'
import { Lock, Eye, EyeOff } from 'lucide-react'

export default function PasswordInput({
  id,
  name = 'password',
  value,
  onChange,
  placeholder = '••••••••',
  required = false,
  disabled = false,
  autoComplete = 'current-password',
  className = '',
  hasError = false,
  ariaLabel = 'Password',
}) {
  const [showPassword, setShowPassword] = useState(false)

  return (
    <div className="relative w-full">
      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
        <Lock className="w-4 h-4" />
      </span>

      <input
        id={id}
        name={name}
        type={showPassword ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        autoComplete={autoComplete}
        aria-label={ariaLabel}
        aria-invalid={hasError}
        className={`w-full pl-10 pr-11 py-3 rounded-xl text-sm sm:text-base text-white placeholder-slate-500 transition-all focus:outline-none ${
          hasError
            ? 'bg-rose-950/20 border border-rose-500/50 focus:border-rose-500 focus:ring-1 focus:ring-rose-500'
            : 'bg-slate-900/80 border border-slate-800 focus:border-[#d946ef] focus:ring-1 focus:ring-[#d946ef]'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
      />

      <button
        type="button"
        onClick={() => setShowPassword((prev) => !prev)}
        disabled={disabled}
        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white transition-colors cursor-pointer rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500/40"
        aria-label={showPassword ? 'Hide password' : 'Show password'}
        tabIndex={0}
      >
        {showPassword ? (
          <EyeOff className="w-4 h-4 text-slate-300" />
        ) : (
          <Eye className="w-4 h-4 text-slate-400" />
        )}
      </button>
    </div>
  )
}

