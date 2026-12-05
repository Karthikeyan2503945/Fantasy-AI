import React, { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search,
  Download,
  Plus,
  FileText,
  FileCode,
  Check,
  X,
  Sparkles,
  Zap,
  Menu,
  LogIn,
} from 'lucide-react'
import ModelSelector from './ModelSelector'
import AvatarDropdown from '../AvatarDropdown'
import { useToast } from '../../context/ToastContext'

export default function WorkspaceToolbar({
  activeModel = null,
  availableModels = [],
  onSelectModel,
  onRefreshModels,
  isLoadingModels = false,
  user,
  onLogout,
  onLoginClick,
  onMenuClick,
  projects = [],
  onSelectProject,
  activeGeneratedPack,
  credits = 100,
  totalCredits = 100,
  onNewThread,
  onOpenCredits,
  onNavigateProfile,
  onNavigateSettings,
  onOpenPricing,
}) {
  const toast = useToast()

  // Search state
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const searchInputRef = useRef(null)
  const searchBoxRef = useRef(null)

  // Export state
  const [exportOpen, setExportOpen] = useState(false)
  const [exportingFormat, setExportingFormat] = useState(null)
  const [exportSuccess, setExportSuccess] = useState(null)
  const exportRef = useRef(null)

  // Close search when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (searchBoxRef.current && !searchBoxRef.current.contains(event.target)) {
        setSearchOpen(false)
      }
      if (exportRef.current && !exportRef.current.contains(event.target)) {
        setExportOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Auto-focus search input when opened
  useEffect(() => {
    if (searchOpen && searchInputRef.current) {
      searchInputRef.current.focus()
    }
  }, [searchOpen])

  // Filter projects based on search query
  const matchingProjects = searchQuery.trim()
    ? projects.filter((p) => {
        const q = searchQuery.toLowerCase()
        const titleMatch = p.title?.toLowerCase().includes(q)
        const typeMatch = p.type?.toLowerCase().includes(q)
        const blogMatch = p.data?.blog?.toLowerCase().includes(q)
        const socialMatch = p.data?.socialPosts?.some((s) => s.toLowerCase().includes(q))
        return titleMatch || typeMatch || blogMatch || socialMatch
      })
    : []

  const handleModelChange = (modelObj) => {
    onSelectModel?.(modelObj)
    if (modelObj) {
      toast.success(
        `Active model switched to ${modelObj.name || modelObj.id} (${modelObj.providerLabel || modelObj.provider})`
      )
    }
  }

  // File export handler
  const handleExport = (format) => {
    const pack = activeGeneratedPack || (projects.length > 0 ? projects[0]?.data : null)
    if (!pack) {
      toast.error('Generate content or select a project first to export.')
      return
    }

    setExportingFormat(format)

    setTimeout(() => {
      const fileName = (pack.title || 'fantasy-ai-content')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')

      let fileContent
      let mimeType
      let extension

      if (format === 'markdown') {
        mimeType = 'text/markdown;charset=utf-8'
        extension = 'md'
        fileContent = [
          `# ${pack.title || 'Fantasy AI Generated Content'}`,
          `*Created with Fantasy AI • Model: ${activeModel?.id || 'Connected Provider'} • ${new Date().toLocaleDateString()}*`,
          '',
          pack.blog ? `## Article / Script\n\n${pack.blog}\n` : '',
          pack.socialPosts && pack.socialPosts.length > 0
            ? `## Social Media Content\n\n${pack.socialPosts
                .map((post, i) => `### Post ${i + 1}\n${post}`)
                .join('\n\n')}\n`
            : '',
          pack.imagePrompt ? `## Image Prompt\n\n> ${pack.imagePrompt}\n` : '',
        ]
          .filter(Boolean)
          .join('\n')
      } else {
        // Plain text
        mimeType = 'text/plain;charset=utf-8'
        extension = 'txt'
        fileContent = [
          `FANTASY AI GENERATED CONTENT`,
          `Title: ${pack.title || 'Untitled Campaign'}`,
          `Date: ${new Date().toLocaleString()}`,
          `=========================================`,
          '',
          pack.blog ? `[ARTICLE / SCRIPT]\n${pack.blog}\n` : '',
          pack.socialPosts && pack.socialPosts.length > 0
            ? `[SOCIAL POSTS]\n${pack.socialPosts.map((p, i) => `(${i + 1}) ${p}`).join('\n\n')}\n`
            : '',
          pack.imagePrompt ? `[IMAGE PROMPT]\n${pack.imagePrompt}\n` : '',
        ]
          .filter(Boolean)
          .join('\n')
      }

      // Trigger download via blob
      const blob = new Blob([fileContent], { type: mimeType })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${fileName || 'fantasy-ai-creation'}.${extension}`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      setExportingFormat(null)
      setExportSuccess(format)
      toast.success(`Exported as ${format.toUpperCase()} (${extension})!`)
      setTimeout(() => setExportSuccess(null), 2500)
    }, 450)
  }

  const handleStartNewThread = () => {
    onNewThread?.()
    toast.info('New creative thread started.')
  }

  return (
    <header
      className="z-30 sticky top-0 w-full h-14 shrink-0 flex items-center justify-between px-3 sm:px-6"
      style={{
        background: 'rgba(10, 6, 26, 0.85)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(168, 85, 247, 0.12)',
      }}
      role="banner"
    >
      {/* Left: Mobile sidebar toggle + Model Selector */}
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 text-slate-400 hover:text-white transition-colors cursor-pointer rounded-lg hover:bg-white/[0.05]"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <ModelSelector
          models={availableModels}
          activeModel={activeModel}
          onSelectModel={handleModelChange}
          onOpenConnections={onNavigateSettings}
          onRefreshModels={onRefreshModels}
          isLoadingModels={isLoadingModels}
        />
      </div>

      {/* Right: Credits, Search, Export, New Thread, Avatar */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Credits counter pill with clear label & tooltip */}
        <button
          type="button"
          onClick={onOpenCredits}
          className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-slate-300 hover:text-white transition-all cursor-pointer group"
          style={{
            background: 'rgba(255, 255, 255, 0.04)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
          }}
          title={`${credits} / ${totalCredits} credits remaining • Click to view plans`}
        >
          <Zap className="w-3.5 h-3.5 text-[#d946ef] group-hover:scale-110 transition-transform" />
          <span className="font-semibold text-white">{credits}</span>
          <span className="text-slate-400">/ {totalCredits}</span>
          <span className="text-[11px] text-purple-300 font-normal ml-0.5 hidden xl:inline">credits</span>
        </button>

        {/* Search Projects */}
        <div className="relative" ref={searchBoxRef}>
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-full text-[13px] font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
            style={{
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
            }}
            aria-label="Search projects"
          >
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <span className="hidden sm:inline text-slate-400 text-xs">Search projects...</span>
          </button>

          {/* Search Dropdown / Dialog */}
          <AnimatePresence>
            {searchOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl p-3 z-50 shadow-2xl"
                style={{
                  background: 'rgba(14, 9, 34, 0.98)',
                  border: '1px solid rgba(168, 85, 247, 0.25)',
                  backdropFilter: 'blur(28px)',
                  boxShadow: '0 20px 60px rgba(0, 0, 0, 0.75)',
                }}
              >
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] mb-3">
                  <Search className="w-4 h-4 text-purple-400 shrink-0" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search saved projects & content..."
                    className="w-full bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="text-slate-500 hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="max-h-64 overflow-y-auto space-y-1">
                  {!searchQuery.trim() ? (
                    <div className="py-4 text-center text-xs text-slate-500">
                      Type to search among {projects.length} saved projects...
                    </div>
                  ) : matchingProjects.length === 0 ? (
                    <div className="py-6 text-center">
                      <p className="text-xs text-slate-400">No projects match "{searchQuery}"</p>
                      <p className="text-[11px] text-slate-600 mt-1">Try another keyword or topic</p>
                    </div>
                  ) : (
                    matchingProjects.map((proj) => (
                      <button
                        key={proj.id}
                        type="button"
                        onClick={() => {
                          onSelectProject?.(proj)
                          setSearchOpen(false)
                          toast.success(`Loaded project: "${proj.title}"`)
                        }}
                        className="w-full flex items-start gap-2.5 p-2 rounded-xl text-left hover:bg-white/[0.06] transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-purple-400 shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-white truncate">{proj.title}</p>
                          <p className="text-[10px] text-slate-500 mt-0.5">
                            {proj.type} • {proj.date}
                          </p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Export Dropdown */}
        <div className="relative" ref={exportRef}>
          <button
            type="button"
            onClick={() => setExportOpen((prev) => !prev)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
            style={{
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
            }}
            aria-label="Export generated content"
          >
            <Download className="w-3.5 h-3.5 text-[#d946ef]" />
            <span className="hidden sm:inline">Export</span>
          </button>

          <AnimatePresence>
            {exportOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="absolute right-0 mt-2 w-72 rounded-2xl p-2 z-50 shadow-2xl"
                style={{
                  background: 'rgba(14, 9, 34, 0.98)',
                  border: '1px solid rgba(168, 85, 247, 0.25)',
                  backdropFilter: 'blur(28px)',
                  boxShadow: '0 20px 60px rgba(0, 0, 0, 0.75)',
                }}
              >
                <div className="px-3 py-2 border-b border-white/[0.06] mb-1.5">
                  <span className="text-[11px] font-semibold text-white">Export Content</span>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Download campaign in production-ready formats
                  </p>
                </div>

                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => handleExport('markdown')}
                    disabled={exportingFormat !== null}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl text-left hover:bg-white/[0.06] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-purple-500/15 flex items-center justify-center text-purple-300">
                        <FileCode className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-white">Markdown (.md)</p>
                        <p className="text-[10px] text-slate-400">Headings, lists, code & social blocks</p>
                      </div>
                    </div>
                    {exportSuccess === 'markdown' ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : exportingFormat === 'markdown' ? (
                      <div className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                    ) : null}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleExport('text')}
                    disabled={exportingFormat !== null}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl text-left hover:bg-white/[0.06] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-fuchsia-500/15 flex items-center justify-center text-fuchsia-300">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-white">Plain Text (.txt)</p>
                        <p className="text-[10px] text-slate-400">Universal clean text document</p>
                      </div>
                    </div>
                    {exportSuccess === 'text' ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : exportingFormat === 'text' ? (
                      <div className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                    ) : null}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* New Thread button */}
        <button
          type="button"
          onClick={handleStartNewThread}
          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-semibold text-white transition-all duration-200 cursor-pointer shadow-md shadow-purple-600/30 hover:shadow-lg hover:shadow-purple-600/40 active:scale-95"
          style={{
            background: 'linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)',
          }}
          aria-label="Start new thread or creation"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Thread</span>
        </button>

        {/* Separator */}
        <div className="w-px h-5 bg-white/10 hidden sm:block" />

        {/* User Avatar Dropdown (Authenticated) or Prominent Login Button */}
        {user?.isAuthenticated ? (
          <AvatarDropdown
            user={user}
            credits={credits}
            onLogout={onLogout}
            onNavigateProfile={onNavigateProfile}
            onNavigateSettings={onNavigateSettings}
            onOpenPricing={onOpenPricing}
          />
        ) : (
          <button
            type="button"
            onClick={onLoginClick}
            className="flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-1.5 rounded-full text-xs sm:text-[13px] font-semibold text-white transition-all duration-200 cursor-pointer border border-[#d946ef]/40 hover:border-[#d946ef] hover:shadow-[0_0_20px_rgba(217,70,239,0.35)] focus:outline-none focus:ring-2 focus:ring-purple-500/50"
            style={{
              background:
                'linear-gradient(135deg, rgba(139, 92, 246, 0.25) 0%, rgba(217, 70, 239, 0.25) 100%)',
            }}
            aria-label="Sign in to your account"
          >
            <LogIn className="w-3.5 h-3.5 text-[#d946ef]" />
            <span>Sign In</span>
          </button>
        )}
      </div>
    </header>
  )
}
