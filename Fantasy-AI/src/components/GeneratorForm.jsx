import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Sparkles, Paperclip, ArrowUp, Settings, LayoutGrid, Mic } from 'lucide-react'

const PROMPTS = [
  'Write a blog about the future of AI...',
  'Turn my idea into a LinkedIn post...',
  'Create a cinematic image of a futuristic city...',
  'Create a 30-second video script...',
  'Optimize my article for SEO...',
  'Turn this idea into a complete content campaign...',
]

export default function GeneratorForm({ value, onChange, onSubmit, isGenerating }) {
  const [placeholder, setPlaceholder] = useState('')
  const [promptIndex, setPromptIndex] = useState(0)
  const [charIndex, setCharIndex] = useState(0)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const textareaRef = useRef(null)

  // Animated typing/erasing placeholder
  useEffect(() => {
    // When focused or has value, show static placeholder
    if (isFocused || value) return

    const currentPrompt = PROMPTS[promptIndex]
    let timeout

    if (!isDeleting) {
      // Typing
      if (charIndex < currentPrompt.length) {
        timeout = setTimeout(() => {
          setPlaceholder(currentPrompt.slice(0, charIndex + 1))
          setCharIndex((c) => c + 1)
        }, 45)
      } else {
        // Pause at end
        timeout = setTimeout(() => setIsDeleting(true), 2200)
      }
    } else {
      // Deleting
      if (charIndex > 0) {
        timeout = setTimeout(() => {
          setPlaceholder(currentPrompt.slice(0, charIndex - 1))
          setCharIndex((c) => c - 1)
        }, 25)
      } else {
        // Move to next prompt
        setIsDeleting(false)
        setPromptIndex((p) => (p + 1) % PROMPTS.length)
      }
    }

    return () => clearTimeout(timeout)
  }, [charIndex, isDeleting, promptIndex, isFocused, value])

  // Reset typing animation state when focus changes
  useEffect(() => {
    if (isFocused || value) {
      setPlaceholder('')
    } else {
      // Restart from current prompt
      setCharIndex(0)
      setIsDeleting(false)
    }
  }, [isFocused, value])

  const handleSubmit = useCallback(
    (e) => {
      e?.preventDefault()
      if (!value.trim() || isGenerating) return
      onSubmit(value.trim())
    },
    [value, isGenerating, onSubmit],
  )

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        handleSubmit(e)
      }
    },
    [handleSubmit],
  )

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current
    if (el) {
      el.style.height = 'auto'
      el.style.height = Math.min(el.scrollHeight, 120) + 'px'
    }
  }, [value])

  const displayPlaceholder = isFocused || value ? 'Ask Anything...' : (placeholder || 'Ask Anything...')

  return (
    <form onSubmit={handleSubmit} className="space-y-0">
      {/* Textarea area */}
      <div className="relative px-4 pt-3 pb-1">
        <div className="flex items-start gap-3">
          <Sparkles className="w-4 h-4 text-purple-400 mt-3 shrink-0 opacity-60" />
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onKeyDown={handleKeyDown}
            placeholder={displayPlaceholder}
            rows={2}
            disabled={isGenerating}
            className="w-full py-2 bg-transparent text-[14px] text-white placeholder-slate-500/50 focus:outline-none resize-none overflow-hidden min-h-[56px] leading-relaxed"
            aria-label="AI prompt input"
          />
        </div>
      </div>

      {/* Bottom action bar — Zyricon style */}
      <div className="px-4 pb-3 flex items-center justify-between gap-3">
        {/* Left: Attach, Settings, Options */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            className="flex items-center gap-1.5 text-[12px] text-slate-500 hover:text-purple-400 transition-colors duration-200"
            aria-label="Attach file"
          >
            <Paperclip className="w-3.5 h-3.5" />
            <span>Attach</span>
          </button>
          <button
            type="button"
            className="flex items-center gap-1.5 text-[12px] text-slate-500 hover:text-purple-400 transition-colors duration-200"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Settings</span>
          </button>
          <button
            type="button"
            className="flex items-center gap-1.5 text-[12px] text-slate-500 hover:text-purple-400 transition-colors duration-200"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Options</span>
          </button>
        </div>

        {/* Right: Mic + Generate */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:text-purple-400 transition-colors duration-200"
            style={{
              background: 'rgba(139, 92, 246, 0.06)',
              border: '1px solid rgba(139, 92, 246, 0.08)',
            }}
            aria-label="Voice input"
          >
            <Mic className="w-3.5 h-3.5" />
          </button>

          <button
            type="submit"
            disabled={isGenerating || !value.trim()}
            className="w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer disabled:cursor-not-allowed disabled:opacity-30"
            style={{
              background: isGenerating || !value.trim()
                ? 'rgba(139, 92, 246, 0.15)'
                : 'linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)',
              boxShadow: isGenerating || !value.trim() ? 'none' : '0 0 20px rgba(139,92,246,0.3)',
            }}
            aria-label="Generate content"
          >
            {isGenerating ? (
              <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <ArrowUp className="w-3.5 h-3.5 text-white" />
            )}
          </button>
        </div>
      </div>
    </form>
  )
}
