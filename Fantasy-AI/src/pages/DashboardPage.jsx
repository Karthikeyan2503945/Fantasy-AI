import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Sparkles,
  ArrowLeft,
  X,
} from 'lucide-react'

import AuraBackground from '../components/AuraBackground'
import Sidebar from '../components/Sidebar'
import WorkspaceToolbar from '../components/dashboard/WorkspaceToolbar'
import WorkspaceWelcome from '../components/dashboard/WorkspaceWelcome'
import ResultsPanel from '../components/ResultsPanel'
import CreditsCard from '../components/CreditsCard'
import LogoutModal from '../components/LogoutModal'
import AuthModal from '../components/auth/AuthModal'
import PricingModal from '../components/dashboard/PricingModal'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import {
  apiRequest,
  fetchAvailableModels,
  fetchConnections,
  setApiInterceptorHandlers,
} from '../services/apiClient'

// Views
import SparkView from '../components/dashboard/views/SparkView'
import ChatView from '../components/dashboard/views/ChatView'
import LibraryView from '../components/dashboard/views/LibraryView'
import ImagesView from '../components/dashboard/views/ImagesView'
import VideoView from '../components/dashboard/views/VideoView'
import AudioView from '../components/dashboard/views/AudioView'
import AnalyticsView from '../components/dashboard/views/AnalyticsView'
import ProjectsView from '../components/dashboard/views/ProjectsView'
import HistoryView from '../components/dashboard/views/HistoryView'
import SettingsView from '../components/dashboard/views/SettingsView'
import ProfileView from '../components/dashboard/views/ProfileView'
import PricingView from '../components/dashboard/views/PricingView'

export default function DashboardPage() {
  const navigate = useNavigate()
  const { tab } = useParams()
  const toast = useToast()
  const toastRef = useRef(toast)
  useEffect(() => {
    toastRef.current = toast
  }, [toast])
  const { user, logout, updateUserCredits } = useAuth()

  // Normalize active tab (support 'audio' and 'headphones' interchangeability)
  let activeNav = tab || 'home'
  if (activeNav === 'headphones') activeNav = 'audio'

  // Generation & Results state
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedPack, setGeneratedPack] = useState(null)

  // Layout & Navigation states
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true)
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false)
  const [showCreditsModal, setShowCreditsModal] = useState(false)
  const [showPricingModal, setShowPricingModal] = useState(false)
  const [authModalOpen, setAuthModalOpen] = useState(false)

  // Model & BYOK Provider Connection state
  const [connections, setConnections] = useState([])
  const [availableModels, setAvailableModels] = useState([])
  const [activeModel, setActiveModel] = useState(null)
  const [isLoadingModels, setIsLoadingModels] = useState(false)
  const [seedIdea, setSeedIdea] = useState('')
  const [writingStyle, setWritingStyle] = useState('default')
  const [citationEnabled, setCitationEnabled] = useState(false)

  // Dynamic project & credits state
  const [credits, setCredits] = useState(() =>
    typeof user?.credits === 'number' ? user.credits : 100
  )
  const [monthlyAllowance, setMonthlyAllowance] = useState(100)
  const [projects, setProjects] = useState([])

  // Register global API interceptors (401 -> AuthModal, 402 platform -> PricingModal, errors -> Toast)
  useEffect(() => {
    setApiInterceptorHandlers({
      onUnauthorized: () => setAuthModalOpen(true),
      onInsufficientCredits: () => setShowPricingModal(true),
      onError: (msg) => toastRef.current?.error(msg),
    })
  }, [])

  const syncConnectionsAndModels = useCallback(async (refresh = false) => {
    setIsLoadingModels(true)
    try {
      const [connRes, modelsRes] = await Promise.all([
        fetchConnections({ skipAuthInterceptor: true, silentError: true }),
        fetchAvailableModels(refresh, { skipAuthInterceptor: true, silentError: true }),
      ])

      if (connRes?.success && Array.isArray(connRes.connections)) {
        setConnections(connRes.connections)
      }

      if (modelsRes?.success && Array.isArray(modelsRes.models)) {
        const list = modelsRes.models
        setAvailableModels(list)
        setActiveModel((prev) => {
          if (prev && list.some((m) => m.id === prev.id && m.provider === prev.provider)) {
            return prev
          }
          return list[0] || null
        })
      }
    } catch {
      // Non-blocking sync fallback
    } finally {
      setIsLoadingModels(false)
    }
  }, [])

  // Keep credits, projects, connections, and models synced when authenticated
  useEffect(() => {
    if (typeof user?.credits === 'number') {
      setCredits(user.credits)
    }

    if (!user?.isAuthenticated) {
      setConnections([])
      setAvailableModels([])
      setActiveModel(null)
      setProjects([])
      return
    }

    let isMounted = true
    syncConnectionsAndModels(false)

    apiRequest('/billing/wallet', { skipAuthInterceptor: true, silentError: true })
      .then((res) => {
        if (isMounted && res.success && res.wallet) {
          if (typeof res.wallet.balance === 'number') {
            setCredits(res.wallet.balance)
            updateUserCredits(res.wallet.balance)
          }
          if (typeof res.wallet.monthly_allowance === 'number') {
            setMonthlyAllowance(res.wallet.monthly_allowance)
          }
        }
      })
      .catch(() => {})

    apiRequest('/auth/preferences', { skipAuthInterceptor: true, silentError: true })
      .then((res) => {
        if (isMounted && res?.success && res.preferences) {
          if (res.preferences.writingStyle) setWritingStyle(res.preferences.writingStyle)
          if (typeof res.preferences.citationEnabled === 'boolean') {
            setCitationEnabled(res.preferences.citationEnabled)
          }
        }
      })
      .catch(() => {})

    apiRequest('/projects', { skipAuthInterceptor: true, silentError: true })
      .then((res) => {
        if (isMounted && res.success && Array.isArray(res.projects)) {
          const formatted = res.projects.map((p) => ({
            ...p,
            type: p.project_type || 'Campaign',
            date: p.created_at
              ? new Date(p.created_at).toLocaleDateString()
              : 'Saved',
          }))
          setProjects(formatted)
        }
      })
      .catch(() => {})

    return () => {
      isMounted = false
    }
  }, [user?.isAuthenticated, user?.credits, updateUserCredits, syncConnectionsAndModels])

  const handleLogoutClick = () => {
    setIsLogoutModalOpen(true)
  }

  const confirmLogout = () => {
    logout()
    setConnections([])
    setAvailableModels([])
    setActiveModel(null)
    setProjects([])
    setIsLogoutModalOpen(false)
    toast.info('You have been logged out.')
  }

  // Handle real chained 4-stage AI campaign generation via connected BYOK provider
  const handleGenerate = async (idea, attachments = []) => {
    if (!idea.trim() || isGenerating) return

    if (!user?.isAuthenticated) {
      setAuthModalOpen(true)
      toast.info('Please sign in and connect an AI provider API key to generate.')
      return
    }

    if (!activeModel) {
      toast.info('Connect an OpenAI, Claude, Gemini, or DeepSeek API key in Settings → AI Connections.')
      navigate('/app/settings')
      return
    }

    setIsGenerating(true)

    try {
      const res = await apiRequest('/generate/campaign', {
        method: 'POST',
        body: {
          prompt: idea.trim(),
          writingStyle,
          provider: activeModel.provider,
          modelId: activeModel.id,
          citationEnabled,
          ...(Array.isArray(attachments) && attachments.length > 0 ? { attachments } : {}),
        },
      })

      if (res.success && res.data) {
        setGeneratedPack(res.data)

        if (res.project) {
          const formattedProject = {
            ...res.project,
            date: 'Just now',
            type: res.project.project_type || 'Campaign',
            data: res.project.data || res.data,
          }
          setProjects((prev) => [
            formattedProject,
            ...prev.filter((p) => p.id !== formattedProject.id),
          ])
        }

        toast.success(`Campaign generated using ${res.modelUsed || activeModel.id}!`)
      }
    } catch {
      // Errors, 401 AuthModal, and provider errors handled cleanly by apiClient interceptor
    } finally {
      setIsGenerating(false)
    }
  }

  const handleSelectProject = (project) => {
    if (project.data) {
      setGeneratedPack(project.data)
      setSeedIdea(project.title)
      navigate('/app')
    }
  }

  // Handle sidebar navigation destinations (updates URL cleanly)
  const handleSidebarNavigate = (itemId) => {
    if (itemId === 'home') {
      navigate('/app')
    } else {
      navigate(`/app/${itemId}`)
    }
  }

  const handleNewThread = () => {
    setSeedIdea('')
    setGeneratedPack(null)
    navigate('/app')
  }

  // Width of sidebar rail on desktop (68px compact, 240px expanded)
  const sidebarWidth = isSidebarCollapsed ? 68 : 240

  return (
    <div className="flex h-screen text-slate-100 overflow-hidden bg-[#0d0a1a] selection:bg-purple-600/30">
      {/* Cosmic background with subtle overlay */}
      <AuraBackground />

      {/* Slim Vertical Navigation Rail */}
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        isMobileOpen={isMobileSidebarOpen}
        setIsMobileOpen={setIsMobileSidebarOpen}
        onLogoutClick={handleLogoutClick}
        onLoginClick={() => setAuthModalOpen(true)}
        activeItem={activeNav}
        onNavigate={handleSidebarNavigate}
        user={user}
      />

      {/* Logout Confirmation Modal */}
      <LogoutModal
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={confirmLogout}
      />

      {/* Auth Overlay Modal for Header Login */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={() => setAuthModalOpen(false)}
      />

      {/* Pricing / Plan Details Modal */}
      <PricingModal
        isOpen={showPricingModal}
        onClose={() => setShowPricingModal(false)}
        credits={credits}
        totalCredits={monthlyAllowance}
        isByokConnected={connections.some((c) => c.status === 'connected')}
      />

      {/* AI Credits Overview Modal */}
      <AnimatePresence>
        {showCreditsModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md relative"
            >
              <button
                type="button"
                onClick={() => setShowCreditsModal(false)}
                className="absolute top-4 right-4 z-10 text-slate-400 hover:text-white p-1 cursor-pointer"
                aria-label="Close credits dialog"
              >
                <X className="w-5 h-5" />
              </button>
              <CreditsCard
                used={credits}
                total={monthlyAllowance}
                renewDate="Monthly Reset"
                isByokConnected={connections.some((c) => c.status === 'connected')}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Workspace Column — Offset by rail width on desktop */}
      <div
        className="flex-1 flex flex-col min-w-0 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:pl-[var(--sidebar-w)] relative z-10"
        style={{ '--sidebar-w': `${sidebarWidth}px` }}
      >
        {/* Top Horizontal Toolbar */}
        <WorkspaceToolbar
          activeModel={activeModel}
          availableModels={availableModels}
          onSelectModel={setActiveModel}
          onRefreshModels={() => syncConnectionsAndModels(true)}
          isLoadingModels={isLoadingModels}
          user={user}
          onLogout={handleLogoutClick}
          onLoginClick={() => setAuthModalOpen(true)}
          onMenuClick={() => setIsMobileSidebarOpen(true)}
          projects={projects}
          onSelectProject={handleSelectProject}
          activeGeneratedPack={generatedPack}
          credits={credits}
          totalCredits={monthlyAllowance}
          onNewThread={handleNewThread}
          onOpenCredits={() => setShowPricingModal(true)}
          onNavigateProfile={() => navigate('/app/profile')}
          onNavigateSettings={() => navigate('/app/settings')}
          onOpenPricing={() => setShowPricingModal(true)}
        />

        {/* Scrollable Central Content Area */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden">
          <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-10">
            {/* View 1: Home Workspace Welcome View (matching reference screenshot) */}
            {activeNav === 'home' && (
              <div className="space-y-8">
                <WorkspaceWelcome
                  user={user}
                  promptValue={seedIdea}
                  onPromptChange={setSeedIdea}
                  onGenerate={handleGenerate}
                  isGenerating={isGenerating}
                  writingStyle={writingStyle}
                  onSelectWritingStyle={setWritingStyle}
                  citationEnabled={citationEnabled}
                  onToggleCitation={() => setCitationEnabled((prev) => !prev)}
                />

                {/* Generated Results Panel — renders when content is available */}
                <AnimatePresence>
                  {generatedPack && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 15 }}
                      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                      className="mt-8 pt-6 border-t border-white/[0.08]"
                    >
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-xs font-semibold text-purple-300 uppercase tracking-wider flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-[#d946ef]" />
                          Latest Creation
                        </span>
                        <button
                          type="button"
                          onClick={() => setGeneratedPack(null)}
                          className="text-xs text-slate-400 hover:text-white px-2.5 py-1 rounded-lg hover:bg-white/[0.06] transition-colors cursor-pointer"
                        >
                          Clear Result
                        </button>
                      </div>

                      <ResultsPanel data={generatedPack} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* View 2: Spark (Prompts & Inspiration) */}
            {activeNav === 'spark' && (
              <SparkView
                onUsePrompt={(prompt) => {
                  setSeedIdea(prompt)
                  navigate('/app')
                }}
              />
            )}

            {/* View 3: Chat Conversations */}
            {activeNav === 'chat' && (
              <ChatView
                user={user}
                activeModel={activeModel}
                availableModels={availableModels}
                onOpenConnections={() => navigate('/app/settings')}
              />
            )}

            {/* View 4: Library */}
            {activeNav === 'library' && (
              <LibraryView
                isAuthenticated={Boolean(user?.isAuthenticated)}
                onNewCreation={() => {
                  setSeedIdea('')
                  setGeneratedPack(null)
                  navigate('/app')
                }}
              />
            )}

            {/* View 5: Images Studio */}
            {activeNav === 'images' && (
              <ImagesView
                activeModel={activeModel}
                connections={connections}
                isAuthenticated={Boolean(user?.isAuthenticated)}
                onOpenConnections={() => navigate('/app/settings')}
              />
            )}

            {/* View 6: Video Studio */}
            {activeNav === 'video' && (
              <VideoView
                activeModel={activeModel}
                isAuthenticated={Boolean(user?.isAuthenticated)}
                onOpenConnections={() => navigate('/app/settings')}
              />
            )}

            {/* View 7: Audio / Headphones Studio */}
            {activeNav === 'audio' && (
              <AudioView
                connections={connections}
                isAuthenticated={Boolean(user?.isAuthenticated)}
                onOpenConnections={() => navigate('/app/settings')}
              />
            )}

            {/* View 8: Analytics */}
            {activeNav === 'analytics' && (
              <AnalyticsView
                credits={credits}
                totalCredits={monthlyAllowance}
                isAuthenticated={Boolean(user?.isAuthenticated)}
              />
            )}

            {/* View 9: Projects Management */}
            {activeNav === 'projects' && (
              <ProjectsView
                projects={projects}
                onProjectsChange={setProjects}
                onSelectProject={handleSelectProject}
                onNewProject={() => {
                  setSeedIdea('')
                  setGeneratedPack(null)
                  navigate('/app')
                }}
              />
            )}

            {/* View 10: Generation History */}
            {activeNav === 'history' && (
              <HistoryView
                isAuthenticated={Boolean(user?.isAuthenticated)}
                onRestorePrompt={(prompt) => {
                  setSeedIdea(prompt)
                  navigate('/app')
                }}
              />
            )}

            {/* View 11: Settings */}
            {activeNav === 'settings' && (
              <SettingsView
                activeModel={activeModel}
                writingStyle={writingStyle}
                citationEnabled={citationEnabled}
                onToggleCitation={() => setCitationEnabled((prev) => !prev)}
                connections={connections}
                isAuthenticated={Boolean(user?.isAuthenticated)}
                onConnectionsChanged={() => syncConnectionsAndModels(false)}
                onOpenAuth={() => setAuthModalOpen(true)}
                onPreferencesLoaded={(prefs) => {
                  if (prefs.writingStyle) setWritingStyle(prefs.writingStyle)
                  if (typeof prefs.citationEnabled === 'boolean') {
                    setCitationEnabled(prefs.citationEnabled)
                  }
                }}
              />
            )}

            {/* View 12: Profile & Account */}
            {activeNav === 'profile' && (
              <ProfileView
                user={user}
                onLogout={handleLogoutClick}
                onOpenPricing={() => setShowPricingModal(true)}
                credits={credits}
                totalCredits={monthlyAllowance}
                isByokConnected={connections.some((c) => c.status === 'connected')}
              />
            )}

            {/* View 13: Dedicated Pricing Page */}
            {activeNav === 'pricing' && (
              <PricingView
                credits={credits}
                totalCredits={monthlyAllowance}
                isByokConnected={connections.some((c) => c.status === 'connected')}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
