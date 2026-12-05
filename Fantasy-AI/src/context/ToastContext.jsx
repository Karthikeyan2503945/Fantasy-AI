import React, { createContext, useContext, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const addToast = useCallback(
    ({ title, message, type = 'info', duration = 3500 }) => {
      const id = Date.now().toString() + Math.random().toString(36).substring(2, 6)
      const newToast = { id, title, message, type }

      setToasts((prev) => [...prev.slice(-3), newToast])

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id)
        }, duration)
      }
    },
    [removeToast]
  )

  const toast = {
    success: (message, title = 'Success') => addToast({ title, message, type: 'success' }),
    error: (message, title = 'Error') => addToast({ title, message, type: 'error' }),
    info: (message, title = 'Notification') => addToast({ title, message, type: 'info' }),
  }

  return (
    <ToastContext.Provider value={toast}>
      {children}

      {/* Floating Toast Container */}
      <aside
        aria-live="polite"
        className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        <AnimatePresence>
          {toasts.map((item) => {
            const isSuccess = item.type === 'success'
            const isError = item.type === 'error'

            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 15, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-auto flex items-start gap-3 p-3.5 rounded-2xl shadow-2xl relative overflow-hidden"
                style={{
                  background: 'rgba(15, 10, 35, 0.96)',
                  border: isSuccess
                    ? '1px solid rgba(217, 70, 239, 0.4)'
                    : isError
                    ? '1px solid rgba(244, 63, 94, 0.4)'
                    : '1px solid rgba(168, 85, 247, 0.3)',
                  backdropFilter: 'blur(20px)',
                  boxShadow: '0 12px 35px rgba(0, 0, 0, 0.6), 0 0 15px rgba(217, 70, 239, 0.15)',
                }}
              >
                {/* Left accent bar */}
                <div
                  className="absolute left-0 top-0 bottom-0 w-1"
                  style={{
                    background: isSuccess
                      ? 'linear-gradient(to bottom, #a855f7, #d946ef)'
                      : isError
                      ? '#f43f5e'
                      : '#8b5cf6',
                  }}
                />

                <div className="shrink-0 mt-0.5">
                  {isSuccess ? (
                    <CheckCircle2 className="w-4 h-4 text-[#d946ef]" />
                  ) : isError ? (
                    <AlertCircle className="w-4 h-4 text-rose-400" />
                  ) : (
                    <Info className="w-4 h-4 text-purple-400" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  {item.title && (
                    <p className="text-xs font-semibold text-white tracking-wide">{item.title}</p>
                  )}
                  <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{item.message}</p>
                </div>

                <button
                  type="button"
                  onClick={() => removeToast(item.id)}
                  className="shrink-0 text-slate-500 hover:text-white p-0.5 rounded transition-colors"
                  aria-label="Close notification"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </aside>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    return {
      success: (msg) => console.log('Toast success:', msg),
      error: (msg) => console.log('Toast error:', msg),
      info: (msg) => console.log('Toast info:', msg),
    }
  }
  return context
}
