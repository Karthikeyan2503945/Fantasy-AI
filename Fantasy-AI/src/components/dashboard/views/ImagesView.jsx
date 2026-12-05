import React, { useEffect, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Image as ImageIcon,
  Sparkles,
  Download,
  Copy,
  Check,
  Maximize2,
  X,
  Key,
  AlertCircle,
} from 'lucide-react'
import { useToast } from '../../../context/ToastContext'
import {
  fetchGenerationHistory,
  generateImageRequest,
} from '../../../services/apiClient'

export default function ImagesView({
  connections = [],
  isAuthenticated = false,
  onOpenConnections,
}) {
  const toast = useToast()
  const [gallery, setGallery] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [promptInput, setPromptInput] = useState('')
  const [selectedAspect, setSelectedAspect] = useState('1:1')
  const [selectedProvider, setSelectedProvider] = useState('auto')
  const [isGenerating, setIsGenerating] = useState(false)
  const [lightboxImage, setLightboxImage] = useState(null)
  const [copiedId, setCopiedId] = useState(null)

  const connectedImageProviders = connections
    .filter((c) => c.status === 'connected' && (c.provider === 'openai' || c.provider === 'gemini'))
    .map((c) => c.provider)

  const loadImages = useCallback(async () => {
    if (!isAuthenticated) {
      setGallery([])
      return
    }
    setIsLoading(true)
    try {
      const res = await fetchGenerationHistory(
        { type: 'image', limit: 30 },
        { skipAuthInterceptor: true, silentError: true }
      )
      if (res?.success && Array.isArray(res.history)) {
        const items = res.history
          .filter((r) => r.status !== 'failed' && r.output?.imageUrl)
          .map((r) => ({
            id: r.id,
            src: r.output.imageUrl,
            title: r.output.title || r.prompt.slice(0, 64),
            prompt: r.prompt,
            provider: r.provider || r.output.provider || 'openai',
            model: r.model_used || r.output.modelUsed || '',
            aspect: r.output.aspect || '1:1',
            date: new Date(r.created_at).toLocaleDateString(),
          }))
        setGallery(items)
      }
    } catch {
      // Non-blocking
    } finally {
      setIsLoading(false)
    }
  }, [isAuthenticated])

  useEffect(() => {
    loadImages()
  }, [loadImages])

  const handleGenerateImage = async (e) => {
    e.preventDefault()
    if (!promptInput.trim() || isGenerating) return

    if (!isAuthenticated) {
      toast.info('Please sign in first to generate images.')
      return
    }

    if (connectedImageProviders.length === 0) {
      toast.info('Image generation requires a connected OpenAI or Google Gemini API key.')
      onOpenConnections?.()
      return
    }

    setIsGenerating(true)
    try {
      const providerToUse =
        selectedProvider === 'auto' ? connectedImageProviders[0] : selectedProvider
      const res = await generateImageRequest({
        prompt: promptInput.trim(),
        aspect: selectedAspect,
        provider: providerToUse,
      })

      if (res?.success && res.data?.imageUrl) {
        const newImg = {
          id: res.generationId || `img-${Date.now()}`,
          src: res.data.imageUrl,
          title: res.data.title || promptInput.trim().slice(0, 64),
          prompt: promptInput.trim(),
          provider: res.provider,
          model: res.modelUsed,
          aspect: selectedAspect,
          date: 'Just now',
        }
        setGallery((prev) => [newImg, ...prev])
        setPromptInput('')
        toast.success(`Image generated via ${res.provider} (${res.modelUsed})!`)
      }
    } catch {
      // Handled cleanly by apiClient interceptor
    } finally {
      setIsGenerating(false)
    }
  }

  const handleCopyPrompt = (item) => {
    navigator.clipboard.writeText(item.prompt)
    setCopiedId(item.id)
    toast.success('Prompt copied!')
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleDownload = (item) => {
    const a = document.createElement('a')
    a.href = item.src
    a.download = `${(item.title || 'fantasy-ai-image').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48)}.png`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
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
            <ImageIcon className="w-3.5 h-3.5 text-[#d946ef]" />
            OpenAI DALL-E 3 & Gemini Imagen 3 • BYOK
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            AI Image Studio
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Generate real images via your connected OpenAI or Google Gemini API key.
          </p>
        </div>
      </div>

      {isAuthenticated && connectedImageProviders.length === 0 && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-200">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              Image generation requires a connected <strong>OpenAI</strong> or <strong>Google Gemini</strong> key. Anthropic Claude and DeepSeek do not support image synthesis.
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenConnections}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-purple-600/30 border border-purple-500/40 shrink-0 cursor-pointer"
          >
            <Key className="w-3.5 h-3.5" />
            Connect Key
          </button>
        </div>
      )}

      {/* Generation Composer */}
      <div
        className="rounded-2xl p-5 sm:p-6 space-y-4"
        style={{
          background: 'rgba(14, 9, 34, 0.72)',
          border: '1px solid rgba(168, 85, 247, 0.2)',
          backdropFilter: 'blur(20px)',
        }}
      >
        <form onSubmit={handleGenerateImage} className="space-y-4">
          <textarea
            value={promptInput}
            onChange={(e) => setPromptInput(e.target.value)}
            placeholder="Describe your scene, subject, lighting, mood, and composition..."
            rows={2}
            className="w-full px-4 py-3 rounded-xl bg-black/40 border border-white/[0.08] text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-400 resize-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              {['1:1', '16:9', '9:16'].map((ratio) => (
                <button
                  key={ratio}
                  type="button"
                  onClick={() => setSelectedAspect(ratio)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    selectedAspect === ratio
                      ? 'bg-purple-600/30 text-white border border-purple-500/40'
                      : 'bg-white/[0.04] text-slate-400 hover:text-white border border-white/[0.08]'
                  }`}
                >
                  {ratio}
                </button>
              ))}

              <select
                value={selectedProvider}
                onChange={(e) => setSelectedProvider(e.target.value)}
                className="px-3 py-1.5 rounded-lg text-xs bg-black/50 border border-white/[0.1] text-slate-200 focus:outline-none"
              >
                <option value="auto">Auto (Connected Image Provider)</option>
                <option value="openai">OpenAI (DALL-E 3)</option>
                <option value="gemini">Google Gemini (Imagen 3)</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={!promptInput.trim() || isGenerating}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white shadow-lg shadow-purple-600/30 cursor-pointer disabled:opacity-40"
              style={{
                background: 'linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)',
              }}
            >
              {isGenerating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                  <span>Generating...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generate Image</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Gallery Grid */}
      {isLoading ? (
        <div className="py-12 text-center text-xs text-slate-400">Loading generated images...</div>
      ) : gallery.length === 0 ? (
        <div className="py-16 text-center rounded-2xl bg-white/[0.02] border border-white/[0.06] p-8">
          <ImageIcon className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-white">No generated images yet</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            Enter a prompt above to generate artwork directly through your OpenAI or Gemini API key.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {gallery.map((item) => (
            <div
              key={item.id}
              className="group relative rounded-2xl overflow-hidden bg-[#0e0922] border border-white/[0.08] flex flex-col"
            >
              <div
                className="relative aspect-square overflow-hidden bg-black cursor-pointer"
                onClick={() => setLightboxImage(item)}
              >
                <img
                  src={item.src}
                  alt={item.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-4">
                  <span className="text-[11px] font-mono text-purple-300 bg-black/60 px-2 py-0.5 rounded">
                    {item.provider} • {item.model}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setLightboxImage(item)
                    }}
                    className="p-1.5 rounded-lg bg-black/60 text-white hover:bg-purple-600"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="p-4 flex flex-col justify-between flex-1">
                <div>
                  <h3 className="text-xs sm:text-sm font-semibold text-white truncate">{item.title}</h3>
                  <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">{item.prompt}</p>
                </div>

                <div className="mt-3 pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => handleCopyPrompt(item)}
                    className="flex items-center gap-1 text-slate-400 hover:text-white cursor-pointer"
                  >
                    {copiedId === item.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedId === item.id ? 'Copied' : 'Prompt'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownload(item)}
                    className="flex items-center gap-1 text-purple-300 hover:text-white cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lightbox Modal */}
      <AnimatePresence>
        {lightboxImage && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
            onClick={() => setLightboxImage(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-3xl w-full rounded-2xl overflow-hidden bg-[#0e0922] border border-purple-500/30 p-4 space-y-3 relative"
            >
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="absolute top-3 right-3 p-1.5 rounded-lg bg-black/60 text-white hover:bg-purple-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <img
                src={lightboxImage.src}
                alt={lightboxImage.title}
                className="w-full max-h-[70vh] object-contain rounded-xl bg-black"
              />
              <p className="text-xs text-slate-300">{lightboxImage.prompt}</p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
