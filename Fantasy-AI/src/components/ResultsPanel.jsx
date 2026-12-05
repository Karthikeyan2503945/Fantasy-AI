import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { BookOpen, Layers, Image as ImageIcon, Copy, Check } from 'lucide-react'

export default function ResultsPanel({ data }) {
  const [copied, setCopied] = useState(false)

  if (!data) return null

  const hasContent =
    data.blog || (data.socialPosts && data.socialPosts.length > 0) || data.imagePrompt

  if (!hasContent) return null

  const handleCopyAll = () => {
    const fullText = [
      data.title ? `Title: ${data.title}` : '',
      data.blog ? `\nBlog:\n${data.blog}` : '',
      data.socialPosts?.length ? `\nSocial Posts:\n${data.socialPosts.join('\n\n')}` : '',
      data.imagePrompt ? `\nImage Prompt:\n${data.imagePrompt}` : '',
    ].join('\n')

    navigator.clipboard?.writeText(fullText)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const creditsUsed = data.creditsSpent ?? data.creditsUsed ?? 0

  return (
    <AnimatePresence>
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-2xl p-5 md:p-7 space-y-6 glass-card-inner"
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4" style={{ borderBottom: '1px solid rgba(139, 92, 246, 0.06)' }}>
          <div>
            <span className="text-[10px] text-purple-400 font-semibold uppercase tracking-[0.12em]">
              Generated Content
            </span>
            <h4 className="text-lg font-semibold mt-1 text-white leading-snug">
              {data.title}
            </h4>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            {data.modelUsed && (
              <div
                className="px-2.5 py-1.5 rounded-lg text-slate-300 text-[11px] font-mono"
                style={{
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                }}
              >
                {data.modelUsed}
              </div>
            )}
            <button
              type="button"
              onClick={handleCopyAll}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-slate-300 hover:text-white text-xs font-medium bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-400" />
                  <span>Copy All</span>
                </>
              )}
            </button>
            <div
              className="px-3 py-1.5 rounded-lg text-purple-400 text-[11px] font-semibold"
              style={{
                background: 'rgba(139, 92, 246, 0.08)',
                border: '1px solid rgba(139, 92, 246, 0.1)',
              }}
            >
              {data.billingMode === 'byok' || creditsUsed === 0
                ? 'BYOK • Direct Provider'
                : `${creditsUsed} credits used`}
            </div>
          </div>
        </div>

        {/* Content blocks */}
        <div className="space-y-5">
          {/* Blog */}
          {data.blog && (
            <div className="space-y-2">
              <h5 className="text-[12px] font-semibold text-slate-400 flex items-center gap-1.5 uppercase tracking-wider">
                <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
                Blog Draft
              </h5>
              <div
                className="p-4 rounded-xl text-[13px] text-slate-300 leading-relaxed font-mono whitespace-pre-line"
                style={{
                  background: 'rgba(15, 10, 35, 0.5)',
                  border: '1px solid rgba(139, 92, 246, 0.06)',
                }}
              >
                {data.blog}
              </div>
            </div>
          )}

          {/* Social */}
          {data.socialPosts && data.socialPosts.length > 0 && (
            <div className="space-y-2">
              <h5 className="text-[12px] font-semibold text-slate-400 flex items-center gap-1.5 uppercase tracking-wider">
                <Layers className="w-3.5 h-3.5 text-purple-400" />
                Social Posts
              </h5>
              <div className="space-y-2">
                {data.socialPosts.map((post, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl text-[13px] text-slate-300 leading-relaxed"
                    style={{
                      background: 'rgba(15, 10, 35, 0.5)',
                      border: '1px solid rgba(139, 92, 246, 0.06)',
                    }}
                  >
                    {post}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Image Prompt */}
          {data.imagePrompt && (
            <div className="space-y-2">
              <h5 className="text-[12px] font-semibold text-slate-400 flex items-center gap-1.5 uppercase tracking-wider">
                <ImageIcon className="w-3.5 h-3.5 text-fuchsia-400" />
                Image Prompt
              </h5>
              <div
                className="p-4 rounded-xl text-[12px] text-slate-400 italic"
                style={{
                  background: 'rgba(15, 10, 35, 0.5)',
                  border: '1px solid rgba(139, 92, 246, 0.06)',
                }}
              >
                "{data.imagePrompt}"
              </div>
            </div>
          )}
        </div>
      </motion.section>
    </AnimatePresence>
  )
}
