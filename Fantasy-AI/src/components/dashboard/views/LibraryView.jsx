import React, { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import {
  BookOpen,
  Search,
  Download,
  Copy,
  Trash2,
  Layers,
  Image as ImageIcon,
  Video,
  Headphones,
  Check,
  Plus,
} from 'lucide-react'
import { useToast } from '../../../context/ToastContext'
import {
  deleteGenerationRequest,
  fetchGenerationHistory,
} from '../../../services/apiClient'

const TYPE_META = {
  campaign: { label: 'Campaign', icon: Layers },
  omni_campaign: { label: 'Campaign', icon: Layers },
  blog: { label: 'Article', icon: BookOpen },
  social: { label: 'Social Pack', icon: Layers },
  seo: { label: 'SEO Brief', icon: BookOpen },
  image: { label: 'Image Studio', icon: ImageIcon },
  video: { label: 'Storyboard Script', icon: Video },
  audio: { label: 'Audio Track', icon: Headphones },
}

function buildMarkdownFromRow(row) {
  const out = row.output || {}
  const sections = []
  if (out.title) sections.push(`# ${out.title}`)
  else sections.push(`# ${row.prompt}`)

  if (out.blog) sections.push(out.blog)
  if (Array.isArray(out.socialPosts) && out.socialPosts.length > 0) {
    sections.push(`## Social Posts\n\n${out.socialPosts.map((p, i) => `${i + 1}. ${p}`).join('\n\n')}`)
  }
  if (out.imagePrompt) sections.push(`## Image Prompt\n\n${out.imagePrompt}`)
  if (Array.isArray(out.scenes)) {
    sections.push(
      `## Storyboard Scenes\n\n${out.scenes
        .map((s) => `### Scene ${s.sceneNum}: ${s.title} (${s.duration})\nVisual: ${s.visual}\nVoiceover: ${s.voiceover}`)
        .join('\n\n')}`
    )
  }
  if (out.reply) sections.push(out.reply)
  if (sections.length === 1 && row.prompt) {
    sections.push(JSON.stringify(out, null, 2))
  }
  return sections.join('\n\n')
}

export default function LibraryView({ onNewCreation, isAuthenticated = false }) {
  const toast = useToast()
  const [items, setItems] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')
  const [copiedId, setCopiedId] = useState(null)

  const loadLibrary = useCallback(async () => {
    if (!isAuthenticated) {
      setItems([])
      return
    }
    setIsLoading(true)
    try {
      const res = await fetchGenerationHistory(
        { type: activeFilter === 'all' ? '' : activeFilter, search: searchQuery, limit: 60 },
        { skipAuthInterceptor: true, silentError: true }
      )
      if (res?.success && Array.isArray(res.history)) {
        const assets = res.history
          .filter((row) => row.status !== 'failed' && row.type !== 'chat')
          .map((row) => {
            const meta = TYPE_META[row.type] || { label: row.type || 'Asset', icon: BookOpen }
            const markdown = buildMarkdownFromRow(row)
            return {
              id: row.id,
              type: row.type,
              title: row.output?.title || row.prompt.slice(0, 72),
              category: meta.label,
              icon: meta.icon,
              model: row.model_used || row.provider || 'BYOK',
              date: new Date(row.created_at).toLocaleDateString(),
              preview: markdown.replace(/^#.*\n+/, '').slice(0, 180),
              content: markdown,
            }
          })
        setItems(assets)
      }
    } catch {
      // Handled gracefully
    } finally {
      setIsLoading(false)
    }
  }, [isAuthenticated, activeFilter, searchQuery])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadLibrary()
    }, 150)
    return () => clearTimeout(timer)
  }, [loadLibrary])

  const handleCopy = (item) => {
    navigator.clipboard.writeText(item.content || item.preview)
    setCopiedId(item.id)
    toast.success(`Copied "${item.title}" to clipboard!`)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleExport = (item) => {
    const blob = new Blob([item.content || item.preview], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48)}.md`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    toast.success(`Exported "${item.title}.md"!`)
  }

  const handleDelete = async (id) => {
    try {
      await deleteGenerationRequest(id)
      setItems((prev) => prev.filter((i) => i.id !== id))
      toast.info('Item removed from Library.')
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
            <BookOpen className="w-3.5 h-3.5 text-[#d946ef]" />
            Asset Vault & Artifacts
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Creative Library
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Browse, search, and export your real saved campaigns, articles, social packs, and scripts.
          </p>
        </div>

        <button
          type="button"
          onClick={onNewCreation}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white shadow-lg shadow-purple-600/30 cursor-pointer self-start sm:self-auto transition-transform active:scale-95"
          style={{
            background: 'linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)',
          }}
        >
          <Plus className="w-4 h-4" />
          <span>New Creation</span>
        </button>
      </div>

      {/* Controls: Search + Filter Pills */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
          {[
            { id: 'all', label: 'All Items' },
            { id: 'campaign', label: 'Campaigns' },
            { id: 'blog', label: 'Articles' },
            { id: 'social', label: 'Social' },
            { id: 'image', label: 'Images' },
            { id: 'video', label: 'Videos' },
            { id: 'audio', label: 'Audio' },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setActiveFilter(pill.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeFilter === pill.id
                  ? 'text-white bg-purple-600/30 border border-purple-500/40'
                  : 'text-slate-400 hover:text-white bg-white/[0.03] border border-white/[0.08]'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <div className="relative sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search saved assets..."
            className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-400"
          />
        </div>
      </div>

      {/* Grid of Library Assets */}
      {isLoading ? (
        <div className="py-12 text-center text-xs text-slate-400">Loading your library...</div>
      ) : items.length === 0 ? (
        <div className="py-16 text-center rounded-2xl bg-white/[0.02] border border-white/[0.06] p-8">
          <BookOpen className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-white">No saved assets in your library</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            Completed campaigns, blogs, social posts, and studio assets appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item) => {
            const Icon = item.icon
            return (
              <div
                key={item.id}
                className="rounded-2xl p-5 flex flex-col justify-between transition-all duration-300 hover:translate-y-[-2px]"
                style={{
                  background: 'rgba(14, 9, 34, 0.72)',
                  border: '1px solid rgba(168, 85, 247, 0.16)',
                  backdropFilter: 'blur(20px)',
                  boxShadow: '0 8px 30px rgba(0, 0, 0, 0.35)',
                }}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="w-9 h-9 rounded-xl bg-purple-500/15 flex items-center justify-center text-purple-300">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-purple-300 bg-purple-500/10 px-2 py-0.5 rounded-full border border-purple-500/20">
                      {item.category}
                    </span>
                  </div>

                  <h3 className="text-sm font-semibold text-white line-clamp-2 mb-1.5">
                    {item.title}
                  </h3>
                  <p className="text-[11px] font-mono text-slate-400 mb-3">
                    {item.model} • {item.date}
                  </p>
                  <p className="text-xs text-slate-300/80 leading-relaxed line-clamp-3">
                    {item.preview}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopy(item)}
                      className="px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer"
                    >
                      {copiedId === item.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedId === item.id ? 'Copied' : 'Copy'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleExport(item)}
                      className="px-2.5 py-1.5 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 text-purple-200 flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>.md</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-white/[0.04] cursor-pointer"
                    title="Delete asset"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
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
