import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { LogOut, X } from 'lucide-react'

export default function LogoutModal({ isOpen, onClose, onConfirm }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-title"
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 backdrop-blur-lg"
            style={{ background: 'rgba(8, 5, 20, 0.6)' }}
            onClick={onClose}
          />

          {/* Modal card */}
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 8 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 8 }}
            transition={{ type: 'spring', damping: 28, stiffness: 350 }}
            className="relative w-full max-w-sm rounded-2xl shadow-2xl shadow-black/60 p-6 overflow-hidden"
            style={{
              background: 'rgba(15, 10, 35, 0.95)',
              border: '1px solid rgba(139, 92, 246, 0.1)',
              backdropFilter: 'blur(24px)',
            }}
          >
            {/* Subtle top glow */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-16 bg-rose-500/10 blur-3xl pointer-events-none" />

            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-1 text-slate-500 hover:text-white transition-colors rounded-lg hover:bg-purple-500/[0.06]"
              aria-label="Close dialog"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center space-y-5 relative">
              {/* Icon */}
              <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/10 text-rose-400 mx-auto flex items-center justify-center">
                <LogOut className="w-5 h-5" />
              </div>

              {/* Text */}
              <div>
                <h3 id="logout-title" className="text-base font-semibold text-white">
                  Log out of Fantasy AI?
                </h3>
                <p className="text-[13px] text-slate-400 mt-1.5 leading-relaxed">
                  You can always log back in to access your workspace and projects.
                </p>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-1">
                <button
                  onClick={onClose}
                  className="flex-1 px-4 py-2.5 rounded-xl text-[13px] font-medium text-slate-300 transition-all"
                  style={{
                    background: 'rgba(139, 92, 246, 0.06)',
                    border: '1px solid rgba(139, 92, 246, 0.1)',
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={onConfirm}
                  className="flex-1 px-4 py-2.5 rounded-xl text-[13px] font-medium text-white bg-rose-600 hover:bg-rose-500 transition-all shadow-lg shadow-rose-600/20"
                >
                  Log out
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
