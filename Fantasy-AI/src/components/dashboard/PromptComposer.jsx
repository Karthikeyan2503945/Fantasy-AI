import React, { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Sparkles,
  Paperclip,
  ArrowUp,
  ChevronDown,
  Check,
  FileText,
  X,
} from 'lucide-react'
import { useToast } from '../../context/ToastContext'
import { uploadAttachments } from '../../services/apiClient'

const WRITING_STYLES = [
  { id: 'default', label: 'Default Style', desc: 'Balanced, engaging, and clear' },
  { id: 'professional', label: 'Professional B2B', desc: 'Authoritative, concise, business-oriented' },
  { id: 'conversational', label: 'Conversational', desc: 'Relatable, energetic, social-ready' },
  { id: 'creative', label: 'Creative & Vivid', desc: 'Imaginative storytelling with sensory depth' },
  { id: 'technical', label: 'Technical & In-Depth', desc: 'Structured, analytical, and precise' },
]

const ROTATING_PLACEHOLDERS = [
  'Describe a misty neon greenhouse in Kyoto at midnight...',
  'Write a whimsical bedtime story about a lonely stargazing robot...',
  'Draft a high-converting launch thread for a new micro-SaaS...',
  'Write a heartfelt, humorous wedding toast for my best friend...',
  'Explain how latent diffusion models work in simple visual metaphors...',
  'Design an executive strategy for scaling automated content workflows...',
]

export default function PromptComposer({
  value,
  onChange,
  onSubmit,
  isGenerating,
  writingStyle = 'default',
  onSelectWritingStyle,
  citationEnabled = false,
  onToggleCitation,
}) {
  const toast = useToast()
  const [stylesOpen, setStylesOpen] = useState(false)
  const [attachedFiles, setAttachedFiles] = useState([])
  const [isUploading, setIsUploading] = useState(false)
  const [placeholderIndex, setPlaceholderIndex] = useState(0)

  const textareaRef = useRef(null)
  const stylesRef = useRef(null)
  const fileInputRef = useRef(null)

  // Rotating placeholder when composer is empty
  useEffect(() => {
    if (value.trim()) return

    const interval = setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % ROTATING_PLACEHOLDERS.length)
    }, 4500)

    return () => clearInterval(interval)
  }, [value])

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current
    if (el) {
      el.style.height = 'auto'
      el.style.height = `${Math.min(el.scrollHeight, 180)}px`
    }
  }, [value])

  // Click outside to close writing styles
  useEffect(() => {
    function handleClickOutside(event) {
      if (stylesRef.current && !stylesRef.current.contains(event.target)) {
        setStylesOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSubmit = useCallback(
    (e) => {
      e?.preventDefault()
      if (!value.trim() || isGenerating || isUploading) return
      onSubmit(value.trim(), attachedFiles)
    },
    [value, isGenerating, isUploading, attachedFiles, onSubmit]
  )

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        handleSubmit(e)
      }
    },
    [handleSubmit]
  )

  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (files.length === 0) return

    setIsUploading(true)
    try {
      const res = await uploadAttachments(files)
      if (res?.success && Array.isArray(res.attachments)) {
        setAttachedFiles((prev) => [...prev, ...res.attachments])
        toast.success(`Uploaded ${res.attachments.map((a) => a.name).join(', ')}`)
      }
    } catch {
      // Handled cleanly by apiClient toast interceptor
    } finally {
      setIsUploading(false)
    }
  }

  const currentStyle =
    WRITING_STYLES.find((s) => s.id === writingStyle) || WRITING_STYLES[0]

  return (
    <div className="w-full relative">
      {/* Outer Card with controlled 1px border and deep dark surface */}
      <div
        className="relative rounded-2xl md:rounded-3xl p-3 sm:p-5 transition-all duration-300 shadow-2xl"
        style={{
          background: 'rgba(14, 9, 34, 0.78)',
          border: '1px solid rgba(168, 85, 247, 0.18)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5), inset 0 1px 1px rgba(255, 255, 255, 0.08)',
        }}
      >
        <form onSubmit={handleSubmit} className="space-y-3">
          {/* Top prompt input row */}
          <div className="flex items-start gap-3 px-1.5 sm:px-2 pt-1">
            <Sparkles className="w-4 h-4 text-[#d946ef] mt-2 shrink-0 opacity-80" />
            <textarea
              ref={textareaRef}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isGenerating}
              placeholder={ROTATING_PLACEHOLDERS[placeholderIndex]}
              rows={2}
              className="w-full bg-transparent text-sm sm:text-base text-white placeholder-slate-400/60 focus:outline-none resize-none overflow-y-auto min-h-[58px] leading-relaxed transition-all duration-300"
              aria-label="Prompt composer input"
            />
          </div>

          {/* Attached files indicators */}
          {attachedFiles.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 px-2 pt-1">
              {attachedFiles.map((att, idx) => (
                <div
                  key={att.id || idx}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs bg-purple-500/15 border border-purple-500/30 text-purple-200"
                >
                  {att.kind === 'image' && att.dataUrl ? (
                    <img
                      src={att.dataUrl}
                      alt={att.name}
                      className="w-4 h-4 rounded object-cover"
                    />
                  ) : (
                    <FileText className="w-3 h-3 text-[#d946ef]" />
                  )}
                  <span className="truncate max-w-[140px]">{att.name}</span>
                  {att.truncated && (
                    <span className="text-[10px] text-amber-300">(trimmed)</span>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setAttachedFiles((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="hover:text-white cursor-pointer ml-0.5"
                    aria-label={`Remove file ${att.name}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Bottom Action Bar — matching reference screenshot */}
          <div className="pt-3 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06]">
            {/* Left: Attach button + Writing Styles dropdown */}
            <div className="flex items-center gap-2 sm:gap-2.5">
              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".txt,.md,.csv,.json,.pdf,.docx,.png,.jpg,.jpeg,.webp"
                onChange={handleFileChange}
                className="hidden"
              />

              {/* Attach Button */}
              <button
                type="button"
                disabled={isUploading || isGenerating}
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-300 hover:text-white transition-all cursor-pointer disabled:opacity-50"
                style={{
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                }}
                aria-label="Attach context file"
              >
                <Paperclip className="w-3.5 h-3.5 text-slate-400" />
                <span>{isUploading ? 'Uploading...' : 'Attach'}</span>
              </button>

              {/* Writing Styles Dropdown */}
              <div className="relative" ref={stylesRef}>
                <button
                  type="button"
                  onClick={() => setStylesOpen((prev) => !prev)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-300 hover:text-white transition-all cursor-pointer"
                  style={{
                    background: 'rgba(255, 255, 255, 0.04)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                  }}
                  aria-expanded={stylesOpen}
                  aria-haspopup="listbox"
                  aria-label="Select Writing Style"
                >
                  <span>{currentStyle.label}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                      stylesOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {stylesOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 4, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.98 }}
                      transition={{ duration: 0.15 }}
                      className="absolute left-0 bottom-full mb-2 w-64 rounded-xl p-1.5 z-50 shadow-2xl"
                      style={{
                        background: 'rgba(14, 9, 34, 0.98)',
                        border: '1px solid rgba(168, 85, 247, 0.25)',
                        backdropFilter: 'blur(24px)',
                      }}
                      role="listbox"
                    >
                      <div className="px-2.5 py-1.5 border-b border-white/[0.06] mb-1">
                        <span className="text-[10px] font-semibold text-purple-300 uppercase tracking-wider">
                          Writing Style
                        </span>
                      </div>
                      <div className="space-y-0.5">
                        {WRITING_STYLES.map((style) => (
                          <button
                            key={style.id}
                            type="button"
                            onClick={() => {
                              onSelectWritingStyle?.(style.id)
                              setStylesOpen(false)
                              toast.info(`Style set to ${style.label}`)
                            }}
                            className={`w-full text-left p-2 rounded-lg flex items-start justify-between transition-colors cursor-pointer ${
                              style.id === currentStyle.id
                                ? 'bg-purple-500/20 text-white'
                                : 'text-slate-300 hover:bg-white/[0.05]'
                            }`}
                            role="option"
                            aria-selected={style.id === currentStyle.id}
                          >
                            <div>
                              <p className="text-xs font-semibold">{style.label}</p>
                              <p className="text-[10px] text-slate-400 mt-0.5">{style.desc}</p>
                            </div>
                            {style.id === currentStyle.id && (
                              <Check className="w-3.5 h-3.5 text-[#d946ef] shrink-0 mt-0.5" />
                            )}
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Right: BYOK badge + Citation toggle + Send / Generate Button */}
            <div className="flex items-center gap-3">
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-medium text-purple-300 bg-purple-500/10 border border-purple-500/20">
                BYOK • Direct Provider
              </span>

              {/* Citation Toggle — matched from screenshot */}
              <button
                type="button"
                onClick={onToggleCitation}
                className="flex items-center gap-2 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
                role="switch"
                aria-checked={citationEnabled}
                aria-label="Toggle AI Citations"
              >
                <div
                  className={`w-8 h-4 rounded-full transition-colors relative flex items-center px-0.5 ${
                    citationEnabled ? 'bg-[#d946ef]' : 'bg-slate-700'
                  }`}
                >
                  <div
                    className={`w-3 h-3 rounded-full bg-white transition-transform duration-200 ${
                      citationEnabled ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </div>
                <span className="text-slate-300">Citation</span>
              </button>

              {/* Send / Generate Button */}
              <button
                type="submit"
                disabled={isGenerating || !value.trim()}
                className="w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer disabled:cursor-not-allowed disabled:opacity-30"
                style={{
                  background:
                    isGenerating || !value.trim()
                      ? 'rgba(255, 255, 255, 0.08)'
                      : 'linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)',
                  boxShadow:
                    isGenerating || !value.trim()
                      ? 'none'
                      : '0 0 20px rgba(217, 70, 239, 0.45)',
                }}
                aria-label="Submit prompt for generation"
              >
                {isGenerating ? (
                  <div className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                ) : (
                  <ArrowUp className="w-4 h-4 text-white" />
                )}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Subtle keyboard hint strip */}
      <div className="mt-2.5 px-3 flex items-center justify-end text-[11px] text-slate-500 font-mono gap-3">
        <span>
          <kbd className="px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/[0.08] text-[10px]">
            Enter
          </kbd>{' '}
          to generate
        </span>
        <span>
          <kbd className="px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/[0.08] text-[10px]">
            Shift + Enter
          </kbd>{' '}
          new line
        </span>
      </div>
    </div>
  )
}
