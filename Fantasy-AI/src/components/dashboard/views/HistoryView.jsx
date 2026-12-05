import React, { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Clock, Search, RotateCcw, Copy, Check, Trash2 } from 'lucide-react'
import { useToast } from '../../../context/ToastContext'
import {
  deleteGenerationRequest,
  fetchGenerationHistory,
} from '../../../services/apiClient'

function extractPreview(row) {
  if (row.error_message) return row.error_message
  const out = row.output || {}
  if (typeof out.reply === 'string') return out.reply
  if (typeof out.blog === 'string') return out.blog
  if (typeof out.title === 'string') return out.title
  if (Array.isArray(out.socialPosts) && out.socialPosts[0]) return out.socialPosts[0]
  if (typeof out.imagePrompt === 'string') return out.imagePrompt
  return 'Generation completed.'
}

export default function HistoryView({ onRestorePrompt, isAuthenticated = false }) {
  const toast = useToast()
  const [history, setHistory] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [copiedId, setCopiedId] = useState(null)

  const loadHistory = useCallback(async () => {
    if (!isAuthenticated) {
      setHistory([])
      return
    }
    setIsLoading(true)
    try {
      const res = await fetchGenerationHistory(
        { type: typeFilter, search: searchQuery, limit: 50 },
        { skipAuthInterceptor: true, silentError: true }
      )
      if (res?.success && Array.isArray(res.history)) {
        setHistory(res.history)
      }
    } catch {
      // Handled gracefully
    } finally {
      setIsLoading(false)
    }
  }, [isAuthenticated, typeFilter, searchQuery])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadHistory()
    }, 150)
    return () => clearTimeout(timer)
  }, [loadHistory])

  const handleCopy = (item) => {
    navigator.clipboard.writeText(item.prompt)
    setCopiedId(item.id)
    toast.success('Prompt copied to clipboard!')
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleRestore = (item) => {
    toast.success('Prompt restored to workspace composer!')
    onRestorePrompt?.(item.prompt)
  }

  const handleDelete = async (id) => {
    try {
      await deleteGenerationRequest(id)
      setHistory((prev) => prev.filter((item) => item.id !== id))
      toast.info('Generation entry removed from history.')
    } catch {
      // Handled by apiClient
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-purple-300 bg-purple-500/15 border border-purple-500/30 mb-2">
            <Clock className="w-3.5 h-3.5 text-[#d946ef]" />
            Prompt & Execution Timeline
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Generation History
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Live audit trail of executed prompts, connected models, and provider statuses.
          </p>
        </div>

        <div className="relative sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search past prompts..."
            className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-400"
          />
        </div>
      </div>

      {/* Type filter chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {[
          { id: 'all', label: 'All Runs' },
          { id: 'campaign', label: 'Campaigns' },
          { id: 'chat', label: 'Chat' },
          { id: 'blog', label: 'Blogs' },
          { id: 'social', label: 'Social' },
          { id: 'seo', label: 'SEO' },
          { id: 'image', label: 'Images' },
          { id: 'audio', label: 'Audio' },
          { id: 'video', label: 'Video Script' },
        ].map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setTypeFilter(pill.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              typeFilter === pill.id
                ? 'text-white bg-purple-600/30 border border-purple-500/40'
                : 'text-slate-400 hover:text-white bg-white/[0.03] border border-white/[0.08]'
            }`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {/* Timeline List */}
      {isLoading ? (
        <div className="py-12 text-center text-xs text-slate-400">Loading execution history...</div>
      ) : history.length === 0 ? (
        <div className="py-16 text-center rounded-2xl bg-white/[0.02] border border-white/[0.06] p-8">
          <Clock className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-white">No recorded generations yet</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            Run a campaign, chat prompt, or studio generation to see real execution logs here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {history.map((item) => {
            const isFailed = item.status === 'failed'
            return (
              <div
                key={item.id}
                className="group rounded-2xl p-5 transition-all duration-200 hover:translate-y-[-1px]"
                style={{
                  background: 'rgba(14, 9, 34, 0.72)',
                  border: '1px solid rgba(168, 85, 247, 0.16)',
                  backdropFilter: 'blur(20px)',
                  boxShadow: '0 8px 30px rgba(0, 0, 0, 0.35)',
                }}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${isFailed ? 'bg-rose-400' : 'bg-[#d946ef]'}`}
                    />
                    <span className="text-xs font-semibold text-white">
                      {new Date(item.created_at).toLocaleString()}
                    </span>
                    <span className="text-slate-500">•</span>
                    <span className="text-[11px] uppercase font-mono text-slate-300 bg-white/[0.04] px-2 py-0.5 rounded border border-white/[0.08]">
                      {item.type}
                    </span>
                    {(item.model_used || item.provider) && (
                      <span className="text-[11px] text-purple-300 font-mono bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">
                        {[item.provider, item.model_used].filter(Boolean).join(' • ')}
                      </span>
                    )}
                    {isFailed && (
                      <span className="text-[10px] font-semibold text-rose-300 bg-rose-500/15 px-2 py-0.5 rounded-full border border-rose-500/30">
                        Failed
                      </span>
                    )}
                  </div>

                  <span className="text-xs font-mono text-slate-400 self-start sm:self-auto">
                    {item.credits_used > 0 ? `${item.credits_used} credits` : 'BYOK (0 credits)'}
                  </span>
                </div>

                <h3 className="text-xs sm:text-sm font-semibold text-slate-100 group-hover:text-purple-300 transition-colors mb-2">
                  "{item.prompt}"
                </h3>

                <p className="text-xs text-slate-400 leading-relaxed line-clamp-2 p-3 rounded-xl bg-black/40 border border-white/[0.04] mb-3 font-mono">
                  {extractPreview(item)}
                </p>

                <div className="pt-2 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => handleCopy(item)}
                      className="flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors cursor-pointer"
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-400 font-medium">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Prompt</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="flex items-center gap-1 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRestore(item)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-white shadow-md shadow-purple-600/20 cursor-pointer transition-transform active:scale-95"
                    style={{
                      background: 'linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)',
                    }}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restore to Composer</span>
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </motion.div>
  )
}
