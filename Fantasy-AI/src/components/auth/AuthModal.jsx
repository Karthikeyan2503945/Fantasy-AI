import React, { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'
import FantasyLogo from '../FantasyLogo'
import LoginForm from './LoginForm'
import RegisterForm from './RegisterForm'
import ForgotPasswordForm from './ForgotPasswordForm'

export default function AuthModal({
  isOpen,
  onClose,
  initialMode = 'login', // 'login' | 'register' | 'forgot'
  onAuthSuccess,
}) {
  const [mode, setMode] = useState(initialMode)
  const previousActiveElementRef = useRef(null)
  const modalCardRef = useRef(null)

  // Sync mode whenever initialMode or isOpen changes
  useEffect(() => {
    if (isOpen) {
      setMode(initialMode)
    }
  }, [isOpen, initialMode])

  // Manage focus & Escape key dismissal
  useEffect(() => {
    if (isOpen) {
      previousActiveElementRef.current = document.activeElement

      const handleKeyDown = (e) => {
        if (e.key === 'Escape') {
          e.preventDefault()
          onClose?.()
        }
      }

      window.addEventListener('keydown', handleKeyDown)
      // Focus modal container
      modalCardRef.current?.focus()

      // Prevent background scrolling while open
      document.body.style.overflow = 'hidden'

      return () => {
        window.removeEventListener('keydown', handleKeyDown)
        document.body.style.overflow = 'unset'
        previousActiveElementRef.current?.focus?.()
      }
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  const handleSuccess = (user) => {
    onAuthSuccess?.(user)
    onClose?.()
  }

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-label="Fantasy AI Authentication"
      >
        {/* Dark translucent backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/80 backdrop-blur-md"
          aria-hidden="true"
        />

        {/* Modal Card */}
        <motion.div
          ref={modalCardRef}
          tabIndex={-1}
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="relative w-full max-w-lg my-auto rounded-3xl p-6 sm:p-8 z-10 shadow-2xl focus:outline-none overflow-hidden"
          style={{
            background: 'rgba(12, 8, 28, 0.95)',
            border: '1px solid rgba(168, 85, 247, 0.22)',
            boxShadow:
              '0 25px 70px rgba(0, 0, 0, 0.8), 0 0 50px rgba(168, 85, 247, 0.15)',
            backdropFilter: 'blur(30px)',
            WebkitBackdropFilter: 'blur(30px)',
          }}
        >
          {/* Top cosmic hairline glow */}
          <div
            className="absolute inset-x-8 top-0 h-px pointer-events-none"
            style={{
              background:
                'linear-gradient(90deg, transparent, #8b5cf6, #d946ef, transparent)',
            }}
            aria-hidden="true"
          />

          {/* Top Bar: Logo + Close Button */}
          <div className="flex items-center justify-between pb-5 border-b border-white/[0.06] mb-6">
            <FantasyLogo size="sm" />
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
              aria-label="Close authentication modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Active Mode Form */}
          {mode === 'login' && (
            <LoginForm
              onSuccess={handleSuccess}
              onSwitchToRegister={() => setMode('register')}
              onSwitchToForgot={() => setMode('forgot')}
            />
          )}

          {mode === 'register' && (
            <RegisterForm
              onSuccess={handleSuccess}
              onSwitchToLogin={() => setMode('login')}
            />
          )}

          {mode === 'forgot' && (
            <ForgotPasswordForm
              onSwitchToLogin={() => setMode('login')}
            />
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  )
}

