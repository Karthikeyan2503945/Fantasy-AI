import React, { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Film, Sparkles, Clock, Download, Copy, Check, Key } from 'lucide-react'
import { useToast } from '../../../context/ToastContext'
import {
  fetchGenerationHistory,
  generateVideoScriptRequest,
} from '../../../services/apiClient'

export default function VideoView({
  activeModel = null,
  isAuthenticated = false,
  onOpenConnections,
}) {
  const toast = useToast()
  const [scripts, setScripts] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [promptInput, setPromptInput] = useState('')
  const [aspect, setAspect] = useState('16:9')
  const [duration, setDuration] = useState('45s')
  const [isGenerating, setIsGenerating] = useState(false)
  const [copiedId, setCopiedId] = useState(null)

  const loadScripts = useCallback(async () => {
    if (!isAuthenticated) {
      setScripts([])
      return
    }
    setIsLoading(true)
    try {
      const res = await fetchGenerationHistory(
        { type: 'video', limit: 20 },
        { skipAuthInterceptor: true, silentError: true }
      )
      if (res?.success && Array.isArray(res.history)) {
        const items = res.history
          .filter((r) => r.status !== 'failed' && Array.isArray(r.output?.scenes))
          .map((r) => ({
            id: r.id,
            title: r.output.title || r.prompt.slice(0, 72),
            aspect: r.output.aspect || '16:9',
            duration: r.output.duration || '45s',
            scenes: r.output.scenes,
            modelUsed: r.model_used || r.output.modelUsed || 'BYOK',
            date: new Date(r.created_at).toLocaleDateString(),
          }))
        setScripts(items)
      }
    } catch {
      // Non-blocking
    } finally {
      setIsLoading(false)
    }
  }, [isAuthenticated])

  useEffect(() => {
    loadScripts()
  }, [loadScripts])

  const handleGenerateScript = async (e) => {
    e.preventDefault()
    if (!promptInput.trim() || isGenerating) return

    if (!isAuthenticated) {
      toast.info('Sign in to generate storyboards and motion scripts.')
      return
    }
    if (!activeModel) {
      toast.info('Connect any AI provider API key in Settings → AI Connections first.')
      onOpenConnections?.()
      return
    }

    setIsGenerating(true)
    try {
      const res = await generateVideoScriptRequest({
        prompt: promptInput.trim(),
        aspect,
        duration,
        provider: activeModel.provider,
        modelId: activeModel.id,
      })

      if (res?.success && res.data) {
        const created = {
          id: res.generationId || `vid-${Date.now()}`,
          title: res.data.title || promptInput.trim().slice(0, 72),
          aspect: res.data.aspect || aspect,
          duration: res.data.duration || duration,
          scenes: res.data.scenes || [],
          modelUsed: res.modelUsed || activeModel.id,
          date: 'Just now',
        }
        setScripts((prev) => [created, ...prev])
        setPromptInput('')
        toast.success('AI Storyboard & Motion Script generated!')
      }
    } catch {
      // Handled cleanly by apiClient
    } finally {
      setIsGenerating(false)
    }
  }

  const formatMarkdownScript = (item) =>
    `# ${item.title}\nAspect: ${item.aspect} | Target Duration: ${item.duration}\n\n` +
    item.scenes
      .map(
        (s) =>
          `## Scene ${s.sceneNum}: ${s.title} (${s.duration})\n- **Visual / Camera**: ${s.visual}\n- **Voiceover**: ${s.voiceover}`
      )
      .join('\n\n')

  const handleCopy = (item) => {
    navigator.clipboard.writeText(formatMarkdownScript(item))
    setCopiedId(item.id)
    toast.success('Storyboard script copied!')
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleDownload = (item) => {
    const blob = new Blob([formatMarkdownScript(item)], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${(item.title || 'storyboard').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48)}.md`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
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
            <Film className="w-3.5 h-3.5 text-[#d946ef]" />
            AI Storyboard & Motion Script • BYOK
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            AI Storyboard & Motion Script
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Turn campaign concepts into production-ready shot lists, camera cues, and timed voiceover scripts using your connected LLM.
          </p>
        </div>

        {!activeModel && isAuthenticated && (
          <button
            type="button"
            onClick={onOpenConnections}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-purple-600/30 border border-purple-500/40 self-start cursor-pointer"
          >
            <Key className="w-3.5 h-3.5" />
            Connect Key
          </button>
        )}
      </div>

      {/* Prompt Form */}
      <div
        className="rounded-2xl p-5 sm:p-6"
        style={{
          background: 'rgba(14, 9, 34, 0.72)',
          border: '1px solid rgba(168, 85, 247, 0.18)',
        }}
      >
        <form onSubmit={handleGenerateScript} className="space-y-4">
          <textarea
            value={promptInput}
            onChange={(e) => setPromptInput(e.target.value)}
            rows={2}
            placeholder="Describe your product teaser, explainer video, or short-form reel concept..."
            className="w-full px-4 py-3 rounded-xl bg-black/40 border border-white/[0.08] text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-400 resize-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {['16:9', '9:16', '1:1'].map((ratio) => (
                <button
                  key={ratio}
                  type="button"
                  onClick={() => setAspect(ratio)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                    aspect === ratio
                      ? 'bg-purple-600/30 text-white border border-purple-500/40'
                      : 'bg-white/[0.04] text-slate-400 border border-white/[0.08]'
                  }`}
                >
                  {ratio}
                </button>
              ))}

              {['30s', '45s', '60s'].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDuration(d)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                    duration === d
                      ? 'bg-fuchsia-600/30 text-white border border-fuchsia-500/40'
                      : 'bg-white/[0.04] text-slate-400 border border-white/[0.08]'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={!promptInput.trim() || isGenerating}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white shadow-lg shadow-purple-600/30 cursor-pointer disabled:opacity-40"
              style={{
                background: 'linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)',
              }}
            >
              <Sparkles className="w-4 h-4" />
              <span>{isGenerating ? 'Scripting Scenes...' : 'Generate Storyboard Script'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Scripts List */}
      {isLoading ? (
        <div className="py-12 text-center text-xs text-slate-400">Loading saved storyboards...</div>
      ) : scripts.length === 0 ? (
        <div className="py-16 text-center rounded-2xl bg-white/[0.02] border border-white/[0.06] p-8">
          <Film className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-white">No storyboard scripts yet</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            Generate structured scenes, camera direction cues, and synchronized voiceover copy above.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {scripts.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl p-5 sm:p-6 space-y-4"
              style={{
                background: 'rgba(14, 9, 34, 0.72)',
                border: '1px solid rgba(168, 85, 247, 0.16)',
              }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.06] pb-3">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-white">{item.title}</h3>
                  <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-1">
                    <span className="font-mono text-purple-300">{item.aspect}</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {item.duration}
                    </span>
                    <span>•</span>
                    <span>{item.modelUsed}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy(item)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 cursor-pointer"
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
                    onClick={() => handleDownload(item)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs bg-purple-500/15 hover:bg-purple-500/25 text-purple-200 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export .md</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {item.scenes.map((scene) => (
                  <div
                    key={scene.sceneNum}
                    className="p-3.5 rounded-xl bg-black/40 border border-white/[0.06] space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-purple-300">
                        Scene {scene.sceneNum}: {scene.title}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">{scene.duration}</span>
                    </div>
                    <p className="text-[11px] text-slate-300">
                      <strong className="text-slate-200">Visual:</strong> {scene.visual}
                    </p>
                    <p className="text-[11px] text-slate-400 italic">
                      <strong className="not-italic text-slate-200">Voiceover:</strong> "{scene.voiceover}"
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  )
}
