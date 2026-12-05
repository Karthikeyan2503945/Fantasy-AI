import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Settings,
  Sliders,
  Bell,
  Sparkles,
} from 'lucide-react'
import { useToast } from '../../../context/ToastContext'
import { fetchUserPreferences, saveUserPreferences } from '../../../services/apiClient'
import AIConnectionsSection from '../AIConnectionsSection'

export default function SettingsView({
  activeModel = null,
  writingStyle = 'default',
  citationEnabled = false,
  onToggleCitation,
  connections = [],
  isAuthenticated = false,
  onConnectionsChanged,
  onOpenAuth,
  onPreferencesLoaded,
}) {
  const toast = useToast()

  // General Workspace State
  const [workspaceName, setWorkspaceName] = useState('Fantasy Studio')
  const [temperature, setTemperature] = useState(0.7)
  const [maxTokens, setMaxTokens] = useState(4096)
  const [notifyLowCredits, setNotifyLowCredits] = useState(true)
  const [notifyWeeklyDigest, setNotifyWeeklyDigest] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (!isAuthenticated) return
    let mounted = true
    fetchUserPreferences({ skipAuthInterceptor: true, silentError: true })
      .then((res) => {
        if (!mounted || !res?.success || !res.preferences) return
        const p = res.preferences
        if (p.workspaceName) setWorkspaceName(p.workspaceName)
        if (typeof p.temperature === 'number') setTemperature(p.temperature)
        if (typeof p.maxTokens === 'number') setMaxTokens(p.maxTokens)
        if (typeof p.notifyLowCredits === 'boolean') setNotifyLowCredits(p.notifyLowCredits)
        if (typeof p.notifyWeeklyDigest === 'boolean') setNotifyWeeklyDigest(p.notifyWeeklyDigest)
        onPreferencesLoaded?.(p)
      })
      .catch(() => {})
    return () => {
      mounted = false
    }
  }, [isAuthenticated, onPreferencesLoaded])

  const handleSaveSettings = async () => {
    if (!isAuthenticated) {
      toast.info('Sign in to save workspace preferences across sessions.')
      onOpenAuth?.()
      return
    }
    setIsSaving(true)
    try {
      await saveUserPreferences({
        defaultModel: activeModel?.id || 'auto',
        writingStyle,
        workspaceName: workspaceName.trim() || 'Fantasy Studio',
        citationEnabled,
        temperature,
        maxTokens,
        notifyLowCredits,
        notifyWeeklyDigest,
      })
      toast.success('Workspace preferences saved to your account!')
    } catch (err) {
      toast.error(err.message || 'Failed to save workspace preferences.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6 max-w-4xl"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-purple-300 bg-purple-500/15 border border-purple-500/30 mb-2">
            <Settings className="w-3.5 h-3.5 text-[#d946ef]" />
            Preferences & AI Connections
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Workspace Settings
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Connect your own AI provider API keys, configure sampling defaults, and manage notifications.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSaveSettings}
          disabled={isSaving}
          className="px-4 py-2 rounded-xl text-xs font-semibold text-white shadow-lg shadow-purple-600/30 cursor-pointer transition-transform active:scale-95 self-start sm:self-auto disabled:opacity-50"
          style={{
            background: 'linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)',
          }}
        >
          {isSaving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      {/* Section 1: AI Connections (BYOK) */}
      <AIConnectionsSection
        connections={connections}
        isAuthenticated={isAuthenticated}
        onConnectionsChanged={onConnectionsChanged}
        onOpenAuth={onOpenAuth}
      />

      {/* Section 2: General Workspace */}
      <div
        className="rounded-2xl p-5 sm:p-6 space-y-4"
        style={{
          background: 'rgba(14, 9, 34, 0.72)',
          border: '1px solid rgba(168, 85, 247, 0.16)',
          backdropFilter: 'blur(20px)',
        }}
      >
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-purple-400" />
          General Workspace
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Workspace Name
            </label>
            <input
              type="text"
              value={workspaceName}
              onChange={(e) => setWorkspaceName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-black/40 border border-white/[0.08] text-xs sm:text-sm text-white focus:outline-none focus:border-purple-400"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Active Model
            </label>
            <div className="px-3.5 py-2 rounded-xl bg-black/40 border border-white/[0.08] text-xs sm:text-sm text-purple-300 font-mono flex items-center justify-between gap-2">
              <span className="truncate">
                {activeModel ? `${activeModel.providerLabel} • ${activeModel.id}` : 'No connected model'}
              </span>
              <span className="text-[10px] text-slate-500 shrink-0">Top bar</span>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-white">Include AI Research Citations</p>
            <p className="text-[11px] text-slate-500">
              Automatically append source framing and reference sections to generated reports.
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleCitation}
            className={`w-9 h-5 rounded-full transition-colors relative flex items-center px-0.5 cursor-pointer ${
              citationEnabled ? 'bg-[#d946ef]' : 'bg-slate-700'
            }`}
          >
            <div
              className={`w-4 h-4 rounded-full bg-white transition-transform ${
                citationEnabled ? 'translate-x-4' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Section 3: Model Hyperparameters */}
      <div
        className="rounded-2xl p-5 sm:p-6 space-y-4"
        style={{
          background: 'rgba(14, 9, 34, 0.72)',
          border: '1px solid rgba(168, 85, 247, 0.16)',
          backdropFilter: 'blur(20px)',
        }}
      >
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          <Sliders className="w-4 h-4 text-purple-400" />
          Model Hyperparameters
        </h3>

        <div className="space-y-4 pt-2">
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-300">Temperature (Creativity vs Determinism)</span>
              <span className="font-mono text-purple-300 font-semibold">{temperature}</span>
            </div>
            <input
              type="range"
              min="0.1"
              max="1.0"
              step="0.05"
              value={temperature}
              onChange={(e) => setTemperature(parseFloat(e.target.value))}
              className="w-full accent-purple-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 mt-1">
              <span>0.1 (Strict & Analytical)</span>
              <span>0.7 (Balanced Creative)</span>
              <span>1.0 (Imaginative Wild)</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-300">Max Token Limit Per Turn</span>
              <span className="font-mono text-purple-300 font-semibold">{maxTokens} tokens</span>
            </div>
            <input
              type="range"
              min="1024"
              max="8192"
              step="512"
              value={maxTokens}
              onChange={(e) => setMaxTokens(parseInt(e.target.value, 10))}
              className="w-full accent-purple-500 cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Section 4: Notifications */}
      <div
        className="rounded-2xl p-5 sm:p-6 space-y-4"
        style={{
          background: 'rgba(14, 9, 34, 0.72)',
          border: '1px solid rgba(168, 85, 247, 0.16)',
          backdropFilter: 'blur(20px)',
        }}
      >
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          <Bell className="w-4 h-4 text-purple-400" />
          Email & Alert Notifications
        </h3>

        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-white">Low Credit Threshold Alert</p>
              <p className="text-[11px] text-slate-500">Send notification when balance falls below 100 credits.</p>
            </div>
            <button
              type="button"
              onClick={() => setNotifyLowCredits((p) => !p)}
              className={`w-9 h-5 rounded-full transition-colors relative flex items-center px-0.5 cursor-pointer ${
                notifyLowCredits ? 'bg-[#d946ef]' : 'bg-slate-700'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white transition-transform ${
                  notifyLowCredits ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-white">Weekly Performance Digest</p>
              <p className="text-[11px] text-slate-500">Receive summary of top-performing content and time saved.</p>
            </div>
            <button
              type="button"
              onClick={() => setNotifyWeeklyDigest((p) => !p)}
              className={`w-9 h-5 rounded-full transition-colors relative flex items-center px-0.5 cursor-pointer ${
                notifyWeeklyDigest ? 'bg-[#d946ef]' : 'bg-slate-700'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white transition-transform ${
                  notifyWeeklyDigest ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
