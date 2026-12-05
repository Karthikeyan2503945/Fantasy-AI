import React, { useState } from 'react'
import {
  Key,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Eye,
  EyeOff,
  RefreshCw,
  Trash2,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  LogIn,
} from 'lucide-react'
import { useToast } from '../../context/ToastContext'
import {
  saveProviderApiKey,
  testProviderConnection,
  disconnectProvider,
} from '../../services/apiClient'

const DEFAULT_PROVIDERS = [
  {
    provider: 'openai',
    label: 'OpenAI',
    keyPlaceholder: 'sk-proj-...',
    docsUrl: 'https://platform.openai.com/api-keys',
    billingNotice: 'API usage is billed directly to your OpenAI API account.',
    connected: false,
    status: 'disconnected',
    maskedKey: null,
    modelCount: 0,
  },
  {
    provider: 'anthropic',
    label: 'Anthropic Claude',
    keyPlaceholder: 'sk-ant-api03-...',
    docsUrl: 'https://console.anthropic.com/settings/keys',
    billingNotice: 'API usage is billed directly to your Anthropic Console account.',
    connected: false,
    status: 'disconnected',
    maskedKey: null,
    modelCount: 0,
  },
  {
    provider: 'gemini',
    label: 'Google Gemini',
    keyPlaceholder: 'AIza...',
    docsUrl: 'https://aistudio.google.com/app/apikey',
    billingNotice: 'API usage is billed directly to your Google AI Studio / Cloud account.',
    connected: false,
    status: 'disconnected',
    maskedKey: null,
    modelCount: 0,
  },
  {
    provider: 'deepseek',
    label: 'DeepSeek',
    keyPlaceholder: 'sk-...',
    docsUrl: 'https://platform.deepseek.com/api_keys',
    billingNotice: 'API usage is billed directly to your DeepSeek API account.',
    connected: false,
    status: 'disconnected',
    maskedKey: null,
    modelCount: 0,
  },
]

function StatusBadge({ status }) {
  if (status === 'connected') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30">
        <CheckCircle2 className="w-3 h-3" />
        Connected
      </span>
    )
  }
  if (status === 'revoked' || status === 'invalid') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-rose-300 bg-rose-500/15 border border-rose-500/30">
        <XCircle className="w-3 h-3" />
        {status === 'revoked' ? 'Revoked' : 'Invalid Key'}
      </span>
    )
  }
  if (status === 'error') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-amber-300 bg-amber-500/15 border border-amber-500/30">
        <AlertTriangle className="w-3 h-3" />
        Connection Error
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium text-slate-400 bg-white/[0.05] border border-white/[0.08]">
      Not Connected
    </span>
  )
}

export default function AIConnectionsSection({
  connections = [],
  isAuthenticated = false,
  onConnectionsChanged,
  onOpenAuth,
}) {
  const toast = useToast()
  const [draftKeys, setDraftKeys] = useState({})
  const [visibleInputs, setVisibleInputs] = useState({})
  const [editingProvider, setEditingProvider] = useState(null)
  const [busyProvider, setBusyProvider] = useState(null)

  const items = DEFAULT_PROVIDERS.map((def) => ({
    ...def,
    ...(connections.find((c) => c.provider === def.provider) || {}),
  }))

  const handleConnectSubmit = async (e, providerId) => {
    e.preventDefault()
    if (!isAuthenticated) {
      onOpenAuth?.()
      return
    }

    const rawKey = draftKeys[providerId]?.trim()
    if (!rawKey) {
      toast.error('Please paste your API key before connecting.')
      return
    }

    setBusyProvider(providerId)
    try {
      const res = await saveProviderApiKey(providerId, rawKey)
      // Immediately scrub plaintext key from component state
      setDraftKeys((prev) => ({ ...prev, [providerId]: '' }))
      setVisibleInputs((prev) => ({ ...prev, [providerId]: false }))
      setEditingProvider(null)

      const count = res.models?.length ?? res.connection?.modelCount ?? 0
      toast.success(
        `${res.connection?.label || providerId} connected! Discovered ${count} compatible model${count === 1 ? '' : 's'}.`
      )
      await onConnectionsChanged?.()
    } catch {
      // Error surfaced cleanly via apiClient interceptor
    } finally {
      setBusyProvider(null)
    }
  }

  const handleTest = async (providerId, label) => {
    setBusyProvider(providerId)
    try {
      const res = await testProviderConnection(providerId)
      const count = res.models?.length ?? 0
      toast.success(`${label} connection verified (${count} available models).`)
      await onConnectionsChanged?.()
    } catch {
      await onConnectionsChanged?.()
    } finally {
      setBusyProvider(null)
    }
  }

  const handleDisconnect = async (providerId, label) => {
    setBusyProvider(providerId)
    try {
      await disconnectProvider(providerId)
      setEditingProvider(null)
      toast.info(`${label} disconnected and stored credentials deleted.`)
      await onConnectionsChanged?.()
    } catch {
      // Handled via apiClient
    } finally {
      setBusyProvider(null)
    }
  }

  return (
    <div
      className="rounded-2xl p-5 sm:p-6 space-y-5"
      style={{
        background: 'rgba(14, 9, 34, 0.72)',
        border: '1px solid rgba(168, 85, 247, 0.16)',
        backdropFilter: 'blur(20px)',
      }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Key className="w-4 h-4 text-[#d946ef]" />
            AI Connections (Bring Your Own Key)
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Connect your own provider API keys. Inference runs directly against your authorized provider account.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[10px] text-emerald-400 font-medium bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20 self-start sm:self-auto shrink-0">
          <ShieldCheck className="w-3.5 h-3.5" />
          AES-256-GCM Encrypted
        </span>
      </div>

      {/* Security & BYOK Billing Notice */}
      <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/25 flex items-start gap-2.5 text-xs text-slate-300">
        <Sparkles className="w-4 h-4 text-[#d946ef] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p>
            Keys are encrypted server-side with AES-256-GCM envelope encryption, never stored in browser storage, and never returned after saving.
          </p>
          <p className="text-[11px] text-purple-200/80">
            Provider usage may incur direct charges from OpenAI, Anthropic, Google, or DeepSeek according to your provider plan.
          </p>
        </div>
      </div>

      {!isAuthenticated && (
        <div className="p-4 rounded-xl bg-white/[0.04] border border-white/[0.1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-slate-300">
            Sign in to your Fantasy AI account to securely encrypt and manage your provider API keys.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer shrink-0"
            style={{
              background: 'linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)',
            }}
          >
            <LogIn className="w-3.5 h-3.5" />
            Sign In to Connect
          </button>
        </div>
      )}

      {/* Provider Cards */}
      <div className="grid grid-cols-1 gap-4">
        {items.map((item) => {
          const isBusy = busyProvider === item.provider
          const hasStoredConnection = Boolean(item.maskedKey)
          const showForm = !hasStoredConnection || editingProvider === item.provider
          const isVisible = Boolean(visibleInputs[item.provider])

          return (
            <div
              key={item.provider}
              className="rounded-xl p-4 bg-black/35 border border-white/[0.08] space-y-3"
            >
              {/* Card Top Row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-sm font-semibold text-white">
                    {item.label}
                  </span>
                  <StatusBadge status={item.status} />
                  {item.connected && (
                    <span className="text-[11px] text-purple-300 bg-purple-500/15 border border-purple-500/25 px-2 py-0.5 rounded-full">
                      {item.modelCount} model{item.modelCount === 1 ? '' : 's'}
                    </span>
                  )}
                </div>

                <a
                  href={item.docsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-purple-300 transition-colors"
                >
                  <span>Get API Key</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              {/* Stored Masked Key & Actions */}
              {hasStoredConnection && !showForm && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-xs font-mono text-slate-200">
                      <span>{item.maskedKey}</span>
                    </div>
                    {item.lastValidatedAt && (
                      <p className="text-[11px] text-slate-500">
                        Last verified: {new Date(item.lastValidatedAt).toLocaleString()}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleTest(item.provider, item.label)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-200 hover:text-white bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.1] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                      <span>Test</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setEditingProvider(item.provider)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-purple-200 hover:text-white bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <span>Replace Key</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDisconnect(item.provider, item.label)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-300 hover:text-white bg-rose-500/10 hover:bg-rose-500/25 border border-rose-500/25 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Disconnect</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Add / Replace Key Form */}
              {showForm && (
                <form
                  onSubmit={(e) => handleConnectSubmit(e, item.provider)}
                  className="space-y-2 pt-1"
                >
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <div className="relative flex-1">
                      <input
                        type={isVisible ? 'text' : 'password'}
                        value={draftKeys[item.provider] || ''}
                        onChange={(e) =>
                          setDraftKeys((prev) => ({
                            ...prev,
                            [item.provider]: e.target.value,
                          }))
                        }
                        placeholder={
                          hasStoredConnection
                            ? `Enter new ${item.label} API key (${item.keyPlaceholder})`
                            : `Enter ${item.label} API key (${item.keyPlaceholder})`
                        }
                        disabled={!isAuthenticated || isBusy}
                        autoComplete="off"
                        spellCheck={false}
                        className="w-full px-3.5 py-2 pr-9 rounded-xl bg-black/50 border border-white/[0.1] text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-purple-400 disabled:opacity-50"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setVisibleInputs((prev) => ({
                            ...prev,
                            [item.provider]: !prev[item.provider],
                          }))
                        }
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white cursor-pointer"
                        aria-label={`Toggle ${item.label} key visibility`}
                      >
                        {isVisible ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={!isAuthenticated || isBusy}
                        className="px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer transition-opacity disabled:opacity-50"
                        style={{
                          background: 'linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)',
                        }}
                      >
                        {isBusy
                          ? 'Validating...'
                          : hasStoredConnection
                          ? 'Update Key'
                          : 'Connect'}
                      </button>

                      {hasStoredConnection && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProvider(null)
                            setDraftKeys((prev) => ({ ...prev, [item.provider]: '' }))
                          }}
                          className="px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white bg-white/[0.05] border border-white/[0.08] cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </form>
              )}

              {/* Sanitized Error Banner + Provider Billing Notice */}
              {item.lastError && (
                <p className="text-[11px] text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-1.5">
                  {item.lastError}
                </p>
              )}

              <p className="text-[11px] text-slate-500">{item.billingNotice}</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
