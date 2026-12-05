import React, { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, Sparkles, Check, Key, RefreshCw, AlertCircle } from 'lucide-react'

export default function ModelSelector({
  models = [],
  activeModel = null,
  onSelectModel,
  onOpenConnections,
  onRefreshModels,
  isLoadingModels = false,
}) {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef(null)

  const currentModel =
    models.find(
      (m) =>
        activeModel &&
        m.id === activeModel.id &&
        m.provider === activeModel.provider
    ) ||
    models[0] ||
    null

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Group dynamically discovered models by provider
  const grouped = models.reduce((acc, model) => {
    const key = model.providerLabel || model.provider
    if (!acc[key]) acc[key] = []
    acc[key].push(model)
    return acc
  }, {})

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-2 px-3 py-1.5 sm:px-3.5 sm:py-1.5 rounded-full text-[13px] font-medium text-slate-200 hover:text-white transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500/50"
        style={{
          background: 'rgba(255, 255, 255, 0.05)',
          border: '1px solid rgba(255, 255, 255, 0.10)',
        }}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label="Select AI Model"
      >
        {currentModel ? (
          <>
            <Sparkles className="w-3.5 h-3.5 text-[#d946ef]" />
            <span className="font-medium text-slate-100 truncate max-w-[170px] sm:max-w-[240px]">
              {currentModel.name || currentModel.id}
            </span>
            <span className="hidden sm:inline text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-200">
              {currentModel.providerLabel || currentModel.provider}
            </span>
          </>
        ) : (
          <>
            <Key className="w-3.5 h-3.5 text-amber-400" />
            <span className="font-medium text-slate-300">
              {isLoadingModels ? 'Loading models...' : 'Connect AI Provider'}
            </span>
          </>
        )}
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-purple-400' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="absolute left-0 mt-2 w-80 sm:w-96 rounded-2xl p-2 z-50 shadow-2xl"
            style={{
              background: 'rgba(14, 9, 34, 0.96)',
              border: '1px solid rgba(168, 85, 247, 0.18)',
              backdropFilter: 'blur(24px)',
              WebkitBackdropFilter: 'blur(24px)',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.6), 0 0 30px rgba(168, 85, 247, 0.1)',
            }}
            role="listbox"
          >
            <div className="px-3 py-2 border-b border-white/[0.06] mb-1 flex items-center justify-between">
              <span className="text-[10px] font-semibold text-purple-300 uppercase tracking-wider">
                Available Provider Models ({models.length})
              </span>
              {onRefreshModels && models.length > 0 && (
                <button
                  type="button"
                  onClick={() => onRefreshModels()}
                  disabled={isLoadingModels}
                  className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-white cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${isLoadingModels ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              )}
            </div>

            {models.length === 0 ? (
              <div className="p-4 text-center space-y-3">
                <AlertCircle className="w-6 h-6 text-purple-400 mx-auto" />
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-white">
                    No Connected AI Models
                  </p>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Connect your own OpenAI, Anthropic Claude, Google Gemini, or DeepSeek API key to unlock live models.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false)
                    onOpenConnections?.()
                  }}
                  className="w-full py-2 rounded-xl text-xs font-semibold text-white cursor-pointer"
                  style={{
                    background: 'linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)',
                  }}
                >
                  Configure AI Connections
                </button>
              </div>
            ) : (
              <div className="max-h-80 overflow-y-auto space-y-3 pr-0.5">
                {Object.entries(grouped).map(([providerLabel, providerModels]) => (
                  <div key={providerLabel} className="space-y-1">
                    <div className="px-2.5 pt-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {providerLabel}
                    </div>
                    {providerModels.map((model) => {
                      const isSelected =
                        currentModel &&
                        model.id === currentModel.id &&
                        model.provider === currentModel.provider

                      return (
                        <button
                          key={`${model.provider}:${model.id}`}
                          type="button"
                          onClick={() => {
                            onSelectModel?.(model)
                            setIsOpen(false)
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left transition-all duration-150 cursor-pointer ${
                            isSelected
                              ? 'bg-purple-500/20 border border-purple-500/35'
                              : 'hover:bg-white/[0.04] border border-transparent'
                          }`}
                          role="option"
                          aria-selected={isSelected}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-white truncate">
                              {model.name || model.id}
                            </p>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {model.capabilities?.streaming && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/[0.06] text-slate-300">
                                  Stream
                                </span>
                              )}
                              {model.capabilities?.vision && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/[0.06] text-purple-300">
                                  Vision
                                </span>
                              )}
                              {model.capabilities?.reasoning && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/[0.06] text-fuchsia-300">
                                  Reasoning
                                </span>
                              )}
                            </div>
                          </div>

                          {isSelected && (
                            <Check className="w-4 h-4 text-[#d946ef] shrink-0" />
                          )}
                        </button>
                      )
                    })}
                  </div>
                ))}

                <div className="pt-2 border-t border-white/[0.06]">
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false)
                      onOpenConnections?.()
                    }}
                    className="w-full py-1.5 rounded-lg text-[11px] font-medium text-purple-300 hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer"
                  >
                    Manage AI Connections →
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
