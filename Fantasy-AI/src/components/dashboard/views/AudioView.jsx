import React, { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import {
  Headphones,
  Download,
  Sparkles,
  Volume2,
  Mic,
  Key,
  AlertCircle,
} from 'lucide-react'
import { useToast } from '../../../context/ToastContext'
import {
  fetchGenerationHistory,
  generateAudioRequest,
} from '../../../services/apiClient'

const OPENAI_VOICES = [
  { id: 'alloy', name: 'Alloy', desc: 'Balanced, versatile neutral narration' },
  { id: 'echo', name: 'Echo', desc: 'Crisp conversational tech & product voice' },
  { id: 'onyx', name: 'Onyx', desc: 'Deep authoritative cinema & documentary voice' },
  { id: 'nova', name: 'Nova', desc: 'Warm, expressive storytelling voice' },
]

export default function AudioView({
  connections = [],
  isAuthenticated = false,
  onOpenConnections,
}) {
  const toast = useToast()
  const [tracks, setTracks] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [selectedVoice, setSelectedVoice] = useState('alloy')
  const [speed, setSpeed] = useState(1.0)
  const [scriptText, setScriptText] = useState('')
  const [isSynthesizing, setIsSynthesizing] = useState(false)

  const hasOpenAi = connections.some(
    (c) => c.provider === 'openai' && c.status === 'connected'
  )

  const loadAudioHistory = useCallback(async () => {
    if (!isAuthenticated) {
      setTracks([])
      return
    }
    setIsLoading(true)
    try {
      const res = await fetchGenerationHistory(
        { type: 'audio', limit: 25 },
        { skipAuthInterceptor: true, silentError: true }
      )
      if (res?.success && Array.isArray(res.history)) {
        const items = res.history
          .filter((r) => r.status !== 'failed' && r.output?.audioUrl)
          .map((r) => ({
            id: r.id,
            title: r.output.title || r.prompt.slice(0, 64),
            voice: r.output.voice || 'alloy',
            audioUrl: r.output.audioUrl,
            script: r.output.script || r.prompt,
            date: new Date(r.created_at).toLocaleDateString(),
          }))
        setTracks(items)
      }
    } catch {
      // Non-blocking
    } finally {
      setIsLoading(false)
    }
  }, [isAuthenticated])

  useEffect(() => {
    loadAudioHistory()
  }, [loadAudioHistory])

  const handleSynthesize = async (e) => {
    e.preventDefault()
    if (!scriptText.trim() || isSynthesizing) return

    if (!isAuthenticated) {
      toast.info('Please sign in first to synthesize audio.')
      return
    }

    if (!hasOpenAi) {
      toast.info('Audio synthesis uses OpenAI TTS and requires a connected OpenAI API key.')
      onOpenConnections?.()
      return
    }

    setIsSynthesizing(true)
    try {
      const res = await generateAudioRequest({
        text: scriptText.trim(),
        voice: selectedVoice,
        speed,
      })
      if (res?.success && res.data?.audioUrl) {
        const created = {
          id: res.generationId || `aud-${Date.now()}`,
          title: res.data.title || scriptText.trim().slice(0, 64),
          voice: res.data.voice || selectedVoice,
          audioUrl: res.data.audioUrl,
          script: scriptText.trim(),
          date: 'Just now',
        }
        setTracks((prev) => [created, ...prev])
        setScriptText('')
        toast.success(`Synthesized MP3 audio via OpenAI (${created.voice})!`)
      }
    } catch {
      // Handled cleanly by apiClient interceptor
    } finally {
      setIsSynthesizing(false)
    }
  }

  const handleDownloadMp3 = (track) => {
    const a = document.createElement('a')
    a.href = track.audioUrl
    a.download = `${(track.title || 'fantasy-ai-audio').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48)}.mp3`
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
            <Headphones className="w-3.5 h-3.5 text-[#d946ef]" />
            OpenAI Text-to-Speech (tts-1) • BYOK
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Audio & Voice Synthesis Studio
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Generate downloadable MP3 narration directly through your connected OpenAI API key.
          </p>
        </div>
      </div>

      {isAuthenticated && !hasOpenAi && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-200">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              Speech synthesis requires a connected <strong>OpenAI</strong> API key (`tts-1`). Other connected providers do not power this audio endpoint.
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenConnections}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-purple-600/30 border border-purple-500/40 shrink-0 cursor-pointer"
          >
            <Key className="w-3.5 h-3.5" />
            Connect OpenAI Key
          </button>
        </div>
      )}

      {/* Voice Personas + TTS Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div
          className="lg:col-span-5 rounded-2xl p-5 space-y-3"
          style={{
            background: 'rgba(14, 9, 34, 0.72)',
            border: '1px solid rgba(168, 85, 247, 0.16)',
          }}
        >
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Mic className="w-4 h-4 text-purple-400" />
            OpenAI Voice Selection
          </h3>
          <div className="space-y-2">
            {OPENAI_VOICES.map((voice) => (
              <button
                key={voice.id}
                type="button"
                onClick={() => setSelectedVoice(voice.id)}
                className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                  selectedVoice === voice.id
                    ? 'bg-purple-500/20 border-purple-500/45 text-white'
                    : 'bg-black/30 border-white/[0.06] text-slate-300 hover:bg-white/[0.04]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">{voice.name}</span>
                  <span className="text-[10px] font-mono text-purple-300">{voice.id}</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">{voice.desc}</p>
              </button>
            ))}
          </div>

          <div className="pt-2">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-slate-300">Speaking Speed</span>
              <span className="font-mono text-purple-300">{speed.toFixed(2)}x</span>
            </div>
            <input
              type="range"
              min="0.75"
              max="1.5"
              step="0.05"
              value={speed}
              onChange={(e) => setSpeed(parseFloat(e.target.value))}
              className="w-full accent-purple-500 cursor-pointer"
            />
          </div>
        </div>

        <div
          className="lg:col-span-7 rounded-2xl p-5 flex flex-col justify-between"
          style={{
            background: 'rgba(14, 9, 34, 0.72)',
            border: '1px solid rgba(168, 85, 247, 0.16)',
          }}
        >
          <form onSubmit={handleSynthesize} className="space-y-4 flex-1 flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-3">
                <Volume2 className="w-4 h-4 text-purple-400" />
                Narration Script
              </h3>
              <textarea
                value={scriptText}
                onChange={(e) => setScriptText(e.target.value)}
                rows={7}
                placeholder="Write or paste narration copy to convert into an MP3 audio track..."
                className="w-full px-4 py-3 rounded-xl bg-black/40 border border-white/[0.08] text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-400 resize-none"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-[11px] text-slate-500 font-mono">
                {scriptText.length} characters • Voice: {selectedVoice}
              </span>
              <button
                type="submit"
                disabled={!scriptText.trim() || isSynthesizing}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white shadow-lg shadow-purple-600/30 cursor-pointer disabled:opacity-40"
                style={{
                  background: 'linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)',
                }}
              >
                {isSynthesizing ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                    <span>Synthesizing...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Synthesize MP3</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Rendered Audio Tracks */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-white">Generated Audio Tracks</h3>
        {isLoading ? (
          <p className="text-xs text-slate-400">Loading saved audio tracks...</p>
        ) : tracks.length === 0 ? (
          <div className="py-12 text-center rounded-2xl bg-white/[0.02] border border-white/[0.06] p-6">
            <Headphones className="w-9 h-9 text-slate-600 mx-auto mb-2" />
            <p className="text-xs text-slate-400">
              No synthesized audio tracks yet. Submit narration copy above to generate playable MP3 audio.
            </p>
          </div>
        ) : (
          tracks.map((track) => (
            <div
              key={track.id}
              className="rounded-2xl p-4 sm:p-5 space-y-3"
              style={{
                background: 'rgba(14, 9, 34, 0.72)',
                border: '1px solid rgba(168, 85, 247, 0.16)',
              }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs sm:text-sm font-semibold text-white">{track.title}</h4>
                  <p className="text-[11px] text-slate-400">
                    Voice: <span className="text-purple-300 font-mono">{track.voice}</span> • {track.date}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadMp3(track)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-purple-200 bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 self-start cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .mp3</span>
                </button>
              </div>
              <audio controls src={track.audioUrl} className="w-full h-10" />
            </div>
          ))
        )}
      </div>
    </motion.div>
  )
}
