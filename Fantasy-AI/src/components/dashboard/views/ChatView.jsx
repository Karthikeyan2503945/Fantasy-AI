import React, { useState, useRef, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import {
  MessageSquare,
  Plus,
  Send,
  Square,
  Sparkles,
  Copy,
  Check,
  Trash2,
  Key,
  Pencil,
} from 'lucide-react'
import { useToast } from '../../../context/ToastContext'
import {
  createChatThread,
  deleteChatThread,
  fetchChatThreads,
  fetchThreadMessages,
  streamSseRequest,
  updateChatThread,
} from '../../../services/apiClient'

function formatThreadTime(isoDate) {
  if (!isoDate) return 'Just now'
  try {
    return new Date(isoDate).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return 'Saved'
  }
}

export default function ChatView({
  user,
  activeModel = null,
  availableModels = [],
  onOpenConnections,
}) {
  const toast = useToast()
  const isAuthenticated = Boolean(user?.isAuthenticated)

  const [threads, setThreads] = useState([])
  const [activeThreadId, setActiveThreadId] = useState(null)
  const [messagesByThread, setMessagesByThread] = useState({})
  const [isLoadingThreads, setIsLoadingThreads] = useState(false)
  const [isLoadingMessages, setIsLoadingMessages] = useState(false)
  const [editingThreadId, setEditingThreadId] = useState(null)
  const [editingTitle, setEditingTitle] = useState('')

  const [inputMessage, setInputMessage] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [copiedMessageId, setCopiedMessageId] = useState(null)

  const messagesEndRef = useRef(null)
  const abortControllerRef = useRef(null)

  const activeThread = threads.find((t) => t.id === activeThreadId) || null
  const activeMessages = activeThreadId ? messagesByThread[activeThreadId] || [] : []

  const loadThreadMessages = useCallback(async (threadId) => {
    if (!threadId || String(threadId).startsWith('local-')) return
    setIsLoadingMessages(true)
    try {
      const res = await fetchThreadMessages(threadId, { silentError: true })
      if (res?.success && Array.isArray(res.messages)) {
        const mapped = res.messages.map((m) => ({
          id: m.id,
          role: m.role,
          text: m.content,
          time: formatThreadTime(m.created_at),
          modelUsed: m.model_used || null,
          provider: m.provider || null,
        }))
        setMessagesByThread((prev) => ({ ...prev, [threadId]: mapped }))
      }
    } catch {
      // Handled silently if switching quickly
    } finally {
      setIsLoadingMessages(false)
    }
  }, [])

  // Load persisted threads on mount when authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      setThreads([])
      setActiveThreadId(null)
      setMessagesByThread({})
      return
    }

    let mounted = true
    setIsLoadingThreads(true)
    fetchChatThreads({ skipAuthInterceptor: true, silentError: true })
      .then((res) => {
        if (!mounted || !res?.success || !Array.isArray(res.threads)) return
        const list = res.threads.map((t) => ({
          id: t.id,
          title: t.title || 'New Conversation',
          preview: t.last_message ? t.last_message.slice(0, 70) : 'Empty conversation thread',
          date: formatThreadTime(t.updated_at || t.created_at),
          provider: t.provider,
          modelUsed: t.model_used,
        }))
        setThreads(list)
        if (list.length > 0) {
          setActiveThreadId(list[0].id)
          loadThreadMessages(list[0].id)
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setIsLoadingThreads(false)
      })

    return () => {
      mounted = false
    }
  }, [isAuthenticated, loadThreadMessages])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [activeMessages, isStreaming])

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort()
    }
  }, [])

  const handleSelectThread = (threadId) => {
    if (isStreaming) return
    setActiveThreadId(threadId)
    if (!messagesByThread[threadId]) {
      loadThreadMessages(threadId)
    }
  }

  const handleStopStreaming = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }
    setIsStreaming(false)
    if (activeThreadId) {
      setMessagesByThread((prev) => ({
        ...prev,
        [activeThreadId]: (prev[activeThreadId] || [])
          .map((m) => (m.isStreaming ? { ...m, isStreaming: false } : m))
          .filter((m) => m.role !== 'assistant' || m.text.length > 0),
      }))
    }
    toast.info('Generation stopped.')
  }

  const handleNewChat = async () => {
    if (isStreaming) {
      handleStopStreaming()
    }
    if (!isAuthenticated) {
      toast.info('Sign in to start persistent AI conversations.')
      return
    }

    try {
      const res = await createChatThread({
        title: 'New Conversation',
        provider: activeModel?.provider || null,
        modelUsed: activeModel?.id || null,
      })
      if (res?.success && res.thread) {
        const created = {
          id: res.thread.id,
          title: res.thread.title || 'New Conversation',
          preview: 'Start asking AI anything...',
          date: 'Just now',
          provider: res.thread.provider,
          modelUsed: res.thread.model_used,
        }
        setThreads((prev) => [created, ...prev])
        setMessagesByThread((prev) => ({ ...prev, [created.id]: [] }))
        setActiveThreadId(created.id)
      }
    } catch {
      // Handled by apiClient
    }
  }

  const handleDeleteThread = async (e, threadId) => {
    e.stopPropagation()
    try {
      await deleteChatThread(threadId)
      const remaining = threads.filter((t) => t.id !== threadId)
      setThreads(remaining)
      setMessagesByThread((prev) => {
        const copy = { ...prev }
        delete copy[threadId]
        return copy
      })
      if (activeThreadId === threadId) {
        const nextId = remaining[0]?.id || null
        setActiveThreadId(nextId)
        if (nextId && !messagesByThread[nextId]) {
          loadThreadMessages(nextId)
        }
      }
      toast.info('Conversation thread deleted.')
    } catch {
      // Handled by apiClient
    }
  }

  const handleStartRename = (e, thread) => {
    e.stopPropagation()
    setEditingThreadId(thread.id)
    setEditingTitle(thread.title)
  }

  const handleCommitRename = async (threadId) => {
    const clean = editingTitle.trim()
    setEditingThreadId(null)
    if (!clean) return
    try {
      const res = await updateChatThread(threadId, { title: clean })
      if (res?.success && res.thread) {
        setThreads((prev) =>
          prev.map((t) => (t.id === threadId ? { ...t, title: res.thread.title } : t))
        )
      }
    } catch {
      // Handled by apiClient
    }
  }

  const handleSendMessage = async (e) => {
    e?.preventDefault()
    if (!inputMessage.trim() || isStreaming) return

    if (!isAuthenticated) {
      toast.info('Please sign in to chat using your connected AI provider.')
      return
    }

    if (!activeModel) {
      toast.info('Connect an AI provider API key in Settings → AI Connections first.')
      onOpenConnections?.()
      return
    }

    const userText = inputMessage.trim()
    setInputMessage('')

    let targetThreadId = activeThreadId
    if (!targetThreadId) {
      try {
        const threadRes = await createChatThread({
          title: 'New Conversation',
          provider: activeModel.provider,
          modelUsed: activeModel.id,
        })
        if (threadRes?.success && threadRes.thread) {
          targetThreadId = threadRes.thread.id
          const newEntry = {
            id: targetThreadId,
            title: threadRes.thread.title,
            preview: userText.slice(0, 70),
            date: 'Just now',
          }
          setThreads((prev) => [newEntry, ...prev])
          setActiveThreadId(targetThreadId)
        }
      } catch {
        setInputMessage(userText)
        return
      }
    }

    const nowTime = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })

    const userMsgId = `u-${Date.now()}`
    const assistantMsgId = `a-${Date.now() + 1}`

    const existingMsgs = messagesByThread[targetThreadId] || []
    const contextMessages = [
      ...existingMsgs.map((m) => ({
        role: m.role,
        content: m.text,
      })),
      { role: 'user', content: userText },
    ]

    const userMsg = {
      id: userMsgId,
      role: 'user',
      text: userText,
      time: nowTime,
    }

    const assistantPlaceholder = {
      id: assistantMsgId,
      role: 'assistant',
      text: '',
      time: nowTime,
      isStreaming: true,
    }

    setMessagesByThread((prev) => ({
      ...prev,
      [targetThreadId]: [...(prev[targetThreadId] || []), userMsg, assistantPlaceholder],
    }))

    setThreads((prev) =>
      prev.map((t) =>
        t.id === targetThreadId
          ? { ...t, preview: userText.slice(0, 70), date: 'Just now' }
          : t
      )
    )

    setIsStreaming(true)
    const controller = new AbortController()
    abortControllerRef.current = controller

    try {
      await streamSseRequest('/chat/stream', {
        method: 'POST',
        body: {
          threadId: targetThreadId,
          messages: contextMessages,
          provider: activeModel.provider,
          model: activeModel.id,
        },
        signal: controller.signal,
        onToken: (token) => {
          setMessagesByThread((prev) => ({
            ...prev,
            [targetThreadId]: (prev[targetThreadId] || []).map((m) =>
              m.id === assistantMsgId ? { ...m, text: m.text + token } : m
            ),
          }))
        },
        onDone: (meta) => {
          setMessagesByThread((prev) => ({
            ...prev,
            [targetThreadId]: (prev[targetThreadId] || []).map((m) =>
              m.id === assistantMsgId
                ? {
                    ...m,
                    isStreaming: false,
                    modelUsed: meta?.modelUsed || activeModel.id,
                  }
                : m
            ),
          }))
          if (meta?.threadTitle) {
            setThreads((prev) =>
              prev.map((t) =>
                t.id === targetThreadId ? { ...t, title: meta.threadTitle } : t
              )
            )
          }
        },
      })
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setMessagesByThread((prev) => ({
          ...prev,
          [targetThreadId]: (prev[targetThreadId] || [])
            .map((m) => (m.id === assistantMsgId ? { ...m, isStreaming: false } : m))
            .filter((m) => m.id !== assistantMsgId || m.text.trim().length > 0),
        }))
      }
    } finally {
      abortControllerRef.current = null
      setIsStreaming(false)
    }
  }

  const handleCopyMessage = (msg) => {
    navigator.clipboard.writeText(msg.text)
    setCopiedMessageId(msg.id)
    toast.success('Message copied to clipboard!')
    setTimeout(() => setCopiedMessageId(null), 2000)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-4"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-purple-300 bg-purple-500/15 border border-purple-500/30 mb-2">
            <MessageSquare className="w-3.5 h-3.5 text-[#d946ef]" />
            Persistent AI Dialogue • BYOK Direct Provider
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Conversational Workspace
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Stream real-time AI responses synced cleanly to your workspace database.
          </p>
        </div>

        <button
          type="button"
          onClick={handleNewChat}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-white shadow-lg shadow-purple-600/30 cursor-pointer self-start sm:self-auto transition-transform active:scale-95"
          style={{
            background: 'linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)',
          }}
        >
          <Plus className="w-4 h-4" />
          <span>New Chat</span>
        </button>
      </div>

      {/* Main 2-column chat layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-[calc(100vh-220px)] min-h-[520px]">
        {/* Left column: Thread list */}
        <div
          className="lg:col-span-4 rounded-2xl p-3 flex flex-col justify-between overflow-hidden"
          style={{
            background: 'rgba(14, 9, 34, 0.72)',
            border: '1px solid rgba(168, 85, 247, 0.16)',
            backdropFilter: 'blur(20px)',
          }}
        >
          <div className="px-2 py-2 text-xs font-semibold uppercase tracking-wider text-slate-400 border-b border-white/[0.06] mb-2 flex items-center justify-between">
            <span>Conversations</span>
            <span className="text-[10px] text-purple-400 bg-purple-500/15 px-2 py-0.5 rounded-full">
              {threads.length} threads
            </span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
            {isLoadingThreads ? (
              <p className="text-xs text-slate-400 p-3">Loading threads...</p>
            ) : threads.length === 0 ? (
              <div className="p-4 text-center space-y-2">
                <p className="text-xs text-slate-400">
                  {isAuthenticated
                    ? 'No saved conversations yet. Send a message or start a New Chat.'
                    : 'Sign in to view and save conversation threads.'}
                </p>
              </div>
            ) : (
              threads.map((thread) => {
                const isActive = thread.id === activeThreadId
                const isEditing = editingThreadId === thread.id
                return (
                  <div
                    key={thread.id}
                    onClick={() => handleSelectThread(thread.id)}
                    className={`group relative p-3 rounded-xl cursor-pointer transition-all duration-200 ${
                      isActive
                        ? 'bg-purple-500/20 border border-purple-500/40 shadow-sm shadow-purple-500/20'
                        : 'hover:bg-white/[0.04] border border-transparent'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editingTitle}
                          autoFocus
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          onBlur={() => handleCommitRename(thread.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleCommitRename(thread.id)
                            if (e.key === 'Escape') setEditingThreadId(null)
                          }}
                          className="w-full px-2 py-0.5 rounded bg-black/50 border border-purple-500/50 text-xs text-white focus:outline-none"
                        />
                      ) : (
                        <p className={`text-xs font-semibold truncate ${isActive ? 'text-white' : 'text-slate-300'}`}>
                          {thread.title}
                        </p>
                      )}
                      {!isEditing && (
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                          <button
                            type="button"
                            onClick={(e) => handleStartRename(e, thread)}
                            className="text-slate-500 hover:text-purple-300 p-0.5"
                            title="Rename thread"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleDeleteThread(e, thread.id)}
                            className="text-slate-500 hover:text-rose-400 p-0.5"
                            title="Delete thread"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-400 mt-1 line-clamp-1 leading-relaxed">
                      {thread.preview}
                    </p>

                    <span className="text-[10px] text-slate-500 mt-1.5 block">
                      {thread.date}
                    </span>
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Right column: Active Chat Thread */}
        <div
          className="lg:col-span-8 rounded-2xl flex flex-col justify-between overflow-hidden relative"
          style={{
            background: 'rgba(14, 9, 34, 0.72)',
            border: '1px solid rgba(168, 85, 247, 0.16)',
            backdropFilter: 'blur(20px)',
          }}
        >
          {/* Active Thread Title Bar */}
          <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-purple-600 to-fuchsia-600 flex items-center justify-center text-xs font-bold text-white shadow-md shadow-purple-600/30">
                F
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-semibold text-white truncate max-w-xs sm:max-w-md">
                  {activeThread?.title || 'New Conversation'}
                </h3>
                <span className="text-[10px] text-slate-400">
                  {activeModel
                    ? `${activeModel.providerLabel || activeModel.provider} • ${activeModel.id}`
                    : 'No provider connected'}
                </span>
              </div>
            </div>
            {availableModels.length === 0 && (
              <button
                type="button"
                onClick={onOpenConnections}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold text-purple-200 bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 cursor-pointer"
              >
                <Key className="w-3 h-3" />
                <span>Connect API Key</span>
              </button>
            )}
          </div>

          {/* Messages Scroll Area */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
            {isLoadingMessages ? (
              <div className="text-xs text-slate-400 text-center py-8">Loading messages...</div>
            ) : activeMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-2 py-8">
                <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-[#d946ef]" />
                </div>
                <p className="text-sm font-semibold text-white">Ready to collaborate</p>
                <p className="text-xs text-slate-400">
                  Ask anything below. Your conversation is persisted in your workspace and streams directly from your connected AI provider.
                </p>
              </div>
            ) : (
              activeMessages.map((msg) => {
                const isUser = msg.role === 'user'
                const showThinkingDots = !isUser && msg.isStreaming && !msg.text

                return (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                  >
                    <div
                      className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-xs font-bold text-white shadow-md ${
                        isUser
                          ? 'bg-slate-700 border border-white/20'
                          : 'bg-gradient-to-br from-purple-600 to-fuchsia-600 shadow-purple-600/30'
                      }`}
                    >
                      {isUser ? user?.initials || 'ME' : <Sparkles className="w-4 h-4 text-white" />}
                    </div>

                    <div
                      className={`max-w-[82%] sm:max-w-[75%] rounded-2xl p-4 text-xs sm:text-sm leading-relaxed relative group ${
                        isUser
                          ? 'bg-purple-600/25 border border-purple-500/35 text-white rounded-tr-none'
                          : 'bg-white/[0.04] border border-white/[0.08] text-slate-200 rounded-tl-none'
                      }`}
                    >
                      {showThinkingDots ? (
                        <div className="flex items-center gap-2 text-xs text-slate-400">
                          <div className="flex gap-1">
                            <span className="w-2 h-2 rounded-full bg-purple-400 animate-bounce" />
                            <span className="w-2 h-2 rounded-full bg-fuchsia-400 animate-bounce [animation-delay:0.2s]" />
                            <span className="w-2 h-2 rounded-full bg-purple-300 animate-bounce [animation-delay:0.4s]" />
                          </div>
                          <span>Fantasy AI is thinking...</span>
                        </div>
                      ) : (
                        <div className="whitespace-pre-wrap">
                          {msg.text}
                          {msg.isStreaming && (
                            <span className="inline-block w-1.5 h-4 ml-1 align-middle bg-[#d946ef] animate-pulse" />
                          )}
                        </div>
                      )}

                      {!showThinkingDots && (
                        <div className="mt-2.5 pt-2 border-t border-white/[0.06] flex items-center justify-between text-[10px] text-slate-400 gap-4">
                          <span>
                            {msg.time}
                            {msg.modelUsed ? ` • ${msg.modelUsed}` : ''}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyMessage(msg)}
                            className="opacity-0 group-hover:opacity-100 flex items-center gap-1 text-slate-400 hover:text-white transition-opacity cursor-pointer"
                            title="Copy message"
                          >
                            {copiedMessageId === msg.id ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                            <span>{copiedMessageId === msg.id ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Box */}
          <div className="p-3 sm:p-4 border-t border-white/[0.08] bg-black/30">
            <form onSubmit={handleSendMessage} className="flex items-center gap-2">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder="Ask Fantasy AI or reply to continue this thread..."
                disabled={isStreaming}
                className="flex-1 px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-400 disabled:opacity-60"
              />
              {isStreaming ? (
                <button
                  type="button"
                  onClick={handleStopStreaming}
                  className="px-3.5 h-10 rounded-xl flex items-center justify-center gap-1.5 text-xs font-semibold text-white bg-rose-500/20 border border-rose-500/40 hover:bg-rose-500/30 cursor-pointer transition-colors"
                  aria-label="Stop generating"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span className="hidden sm:inline">Stop</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!inputMessage.trim()}
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white cursor-pointer transition-transform active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shadow-md shadow-purple-600/30"
                  style={{
                    background: 'linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)',
                  }}
                  aria-label="Send message"
                >
                  <Send className="w-4 h-4" />
                </button>
              )}
            </form>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
