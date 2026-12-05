import React, { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import ThemedBackground from '../components/ThemedBackground'
import FantasyLogo from '../components/FantasyLogo'
import Footer from '../components/Footer'
import LoginForm from '../components/auth/LoginForm'
import RegisterForm from '../components/auth/RegisterForm'
import ForgotPasswordForm from '../components/auth/ForgotPasswordForm'

export default function LoginPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  // Determine initial mode from URL param (?mode=register / ?mode=forgot)
  const initialParamMode = searchParams.get('mode')
  const [mode, setMode] = useState(
    initialParamMode === 'register'
      ? 'register'
      : initialParamMode === 'forgot'
      ? 'forgot'
      : 'login'
  )

  useEffect(() => {
    const m = searchParams.get('mode')
    if (m === 'register' || m === 'forgot' || m === 'login') {
      setMode(m)
    }
  }, [searchParams])

  const handleAuthSuccess = () => {
    navigate('/app')
  }

  return (
    <ThemedBackground>
      {/* Top Header */}
      <header className="z-10 w-full px-6 py-5 md:px-12 lg:px-24">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-500/50 rounded-lg cursor-pointer"
            aria-label="Fantasy AI Home"
          >
            <FantasyLogo size="lg" />
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-sm sm:text-base font-semibold text-slate-400 hover:text-white transition-colors cursor-pointer px-4 py-2 rounded-xl hover:bg-white/[0.04]"
          >
            Back
          </button>
        </div>
      </header>

      {/* Centered Glass Form Panel */}
      <main className="z-10 flex-grow flex items-center justify-center px-4 sm:px-6 py-8 sm:py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-lg p-6 sm:p-9 rounded-3xl bg-slate-950/60 border border-purple-500/20 backdrop-blur-xl shadow-2xl shadow-black/80 flex flex-col space-y-6"
        >
          {/* Mode Switcher Tabs for Sign In vs Create Account */}
          {mode !== 'forgot' && (
            <div className="flex rounded-xl p-1 bg-white/[0.04] border border-white/[0.06]">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`flex-1 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                  mode === 'login'
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`flex-1 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                  mode === 'register'
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={mode}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              {mode === 'login' && (
                <LoginForm
                  onSuccess={handleAuthSuccess}
                  onSwitchToRegister={() => setMode('register')}
                  onSwitchToForgot={() => setMode('forgot')}
                />
              )}

              {mode === 'register' && (
                <RegisterForm
                  onSuccess={handleAuthSuccess}
                  onSwitchToLogin={() => setMode('login')}
                />
              )}

              {mode === 'forgot' && (
                <ForgotPasswordForm
                  onSwitchToLogin={() => setMode('login')}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </main>

      {/* Footer */}
      <Footer />
    </ThemedBackground>
  )
}
