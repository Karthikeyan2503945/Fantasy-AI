import React, { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Home,
  Sparkles,
  MessageSquare,
  BookOpen,
  Image as ImageIcon,
  Video,
  TrendingUp,
  FolderOpen,
  Clock,
  Headphones,
  Settings,
  LogOut,
  LogIn,
  ChevronLeft,
  ChevronRight,
  X,
  User,
} from 'lucide-react'
import FantasyLogo from './FantasyLogo'

export const SIDEBAR_NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'spark', label: 'Spark', icon: Sparkles },
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'library', label: 'Library', icon: BookOpen },
  { id: 'images', label: 'Images', icon: ImageIcon },
  { id: 'video', label: 'Video', icon: Video },
  { id: 'analytics', label: 'Analytics', icon: TrendingUp },
  { id: 'projects', label: 'Projects', icon: FolderOpen },
  { id: 'history', label: 'History', icon: Clock },
]

export const SIDEBAR_BOTTOM_ITEMS = [
  { id: 'audio', alias: 'headphones', label: 'Headphones', icon: Headphones },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'profile', label: 'Profile', icon: User },
]

export default function Sidebar({
  isCollapsed = true,
  setIsCollapsed,
  isMobileOpen,
  setIsMobileOpen,
  onLogoutClick,
  onLoginClick,
  activeItem = 'home',
  onNavigate,
  user,
}) {
  const [hoveredTooltip, setHoveredTooltip] = useState(null)
  const isRail = isCollapsed && !isMobileOpen
  const railWidth = 68
  const expandedWidth = 240
  const isAuthenticated = Boolean(user?.isAuthenticated)

  // Normalize active check to support aliases (e.g. headphones <-> audio)
  const isItemActive = (id, alias) => {
    return activeItem === id || (alias && activeItem === alias)
  }

  const renderActiveStyles = (isActive) => {
    if (!isActive) {
      return {
        className:
          'text-slate-400 hover:text-slate-200 hover:bg-white/[0.05] border border-transparent',

        style: {},
      }
    }

    return {
      className:
        'text-white border-l-[3px] border-l-[#d946ef] border-t border-r border-b border-[#d946ef]/40 shadow-lg',
      style: {
        background:
          'linear-gradient(135deg, rgba(139, 92, 246, 0.3) 0%, rgba(217, 70, 239, 0.3) 100%)',
        boxShadow:
          '0 0 18px rgba(217, 70, 239, 0.35), inset 0 1px 1px rgba(255, 255, 255, 0.15)',
      },
    }
  }

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      <AnimatePresence>
        {isMobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setIsMobileOpen(false)}
            className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Main Navigation Rail */}
      <aside
        className={`
          fixed top-0 left-0 bottom-0 z-50 flex flex-col justify-between
          transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]
          ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0
        `}
        style={{
          width: isMobileOpen ? expandedWidth : isRail ? railWidth : expandedWidth,
          background: 'rgba(10, 6, 26, 0.92)',
          backdropFilter: 'blur(28px)',
          WebkitBackdropFilter: 'blur(28px)',
          borderRight: '1px solid rgba(168, 85, 247, 0.14)',
          boxShadow: '10px 0 40px rgba(0, 0, 0, 0.45)',
        }}
        role="navigation"
        aria-label="Dashboard primary navigation rail"
      >
        {/* Top Header: Logo + Optional Toggle */}
        <div className="h-16 flex items-center justify-between px-3 shrink-0 relative border-b border-white/[0.06]">
          {isRail ? (
            <div className="w-full flex justify-center">
              <button
                type="button"
                onClick={() => onNavigate?.('home')}
                className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 to-fuchsia-600 flex items-center justify-center text-base font-bold text-white shadow-lg shadow-purple-600/30 hover:scale-105 transition-transform cursor-pointer"
                aria-label="Fantasy AI Home"
              >
                F
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between w-full">
              <FantasyLogo size="sm" />
              <button
                onClick={() => setIsMobileOpen(false)}
                className="lg:hidden p-1.5 text-slate-400 hover:text-white cursor-pointer"
                aria-label="Close sidebar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          )}

          {/* Desktop Collapse Toggle */}
          {setIsCollapsed && (
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="hidden lg:flex items-center justify-center w-5 h-5 rounded-full border text-slate-400 hover:text-white transition-all absolute -right-2.5 top-5 z-20 shadow-lg cursor-pointer"
              style={{
                background: 'rgba(14, 9, 34, 0.98)',
                borderColor: 'rgba(168, 85, 247, 0.3)',
              }}
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isCollapsed ? (
                <ChevronRight className="w-3 h-3" />
              ) : (
                <ChevronLeft className="w-3 h-3" />
              )}
            </button>
          )}
        </div>

        {/* Main Vertical Navigation Rail Items */}
        <nav className="flex-1 overflow-y-auto overflow-x-hidden py-4 px-2 space-y-1.5 scrollbar-hide">
          {SIDEBAR_NAV_ITEMS.map((item) => {
            const isActive = isItemActive(item.id)
            const Icon = item.icon
            const activeStyle = renderActiveStyles(isActive)

            return (
              <div
                key={item.id}
                className="relative"
                onMouseEnter={() => isRail && setHoveredTooltip(item.id)}
                onMouseLeave={() => setHoveredTooltip(null)}
              >
                <button
                  type="button"
                  onClick={() => {
                    onNavigate?.(item.id)
                    if (isMobileOpen) setIsMobileOpen(false)
                  }}
                  className={`
                    w-full flex items-center rounded-xl transition-all duration-200 cursor-pointer
                    ${isRail ? 'justify-center h-10 w-10 mx-auto' : 'gap-3 px-3 py-2.5'}
                    ${activeStyle.className}
                  `}
                  style={activeStyle.style}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={item.label}
                >
                  <Icon
                    className={`w-[19px] h-[19px] shrink-0 transition-colors ${
                      isActive
                        ? 'text-white drop-shadow-[0_0_8px_rgba(217,70,239,0.8)]'
                        : 'text-slate-400'
                    }`}
                  />

                  {!isRail && (
                    <span className="text-[13px] font-medium truncate">
                      {item.label}
                    </span>
                  )}
                </button>

                {/* Refined Tooltip for Compact Rail */}
                {isRail && hoveredTooltip === item.id && (
                  <div
                    className="absolute left-full ml-3 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg text-xs font-medium text-white whitespace-nowrap z-[60] shadow-xl pointer-events-none animate-fade-in"
                    style={{
                      background: 'rgba(20, 14, 45, 0.98)',
                      border: '1px solid rgba(168, 85, 247, 0.3)',
                      boxShadow: '0 8px 24px rgba(0, 0, 0, 0.6)',
                    }}
                    role="tooltip"
                  >
                    {item.label}
                  </div>
                )}
              </div>
            )
          })}
        </nav>

        {/* Bottom Secondary Actions: Headphones, Settings, Profile */}
        <div className="py-3 px-2 border-t border-white/[0.06] space-y-1.5 shrink-0">
          {SIDEBAR_BOTTOM_ITEMS.map((item) => {
            const isActive = isItemActive(item.id, item.alias)
            const Icon = item.icon
            const activeStyle = renderActiveStyles(isActive)

            return (
              <div
                key={item.id}
                className="relative"
                onMouseEnter={() => isRail && setHoveredTooltip(item.id)}
                onMouseLeave={() => setHoveredTooltip(null)}
              >
                <button
                  type="button"
                  onClick={() => {
                    onNavigate?.(item.id)
                    if (isMobileOpen) setIsMobileOpen(false)
                  }}
                  className={`
                    w-full flex items-center rounded-xl transition-all duration-200 cursor-pointer
                    ${isRail ? 'justify-center h-10 w-10 mx-auto' : 'gap-3 px-3 py-2.5'}
                    ${activeStyle.className}
                  `}
                  style={activeStyle.style}
                  aria-label={item.label}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                      isActive
                        ? 'text-white drop-shadow-[0_0_8px_rgba(217,70,239,0.8)]'
                        : 'text-slate-400'
                    }`}
                  />
                  {!isRail && (
                    <span className="text-[13px] font-medium truncate">
                      {item.label}
                    </span>
                  )}
                </button>

                {isRail && hoveredTooltip === item.id && (
                  <div
                    className="absolute left-full ml-3 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg text-xs font-medium text-white whitespace-nowrap z-[60] shadow-xl pointer-events-none animate-fade-in"
                    style={{
                      background: 'rgba(20, 14, 45, 0.98)',
                      border: '1px solid rgba(168, 85, 247, 0.3)',
                      boxShadow: '0 8px 24px rgba(0, 0, 0, 0.6)',
                    }}
                    role="tooltip"
                  >
                    {item.label}
                  </div>
                )}
              </div>
            )
          })}

          {/* User Profile / Logout or Login Action at very bottom */}
          <div
            className="relative pt-1"
            onMouseEnter={() => isRail && setHoveredTooltip(isAuthenticated ? 'logout' : 'login')}
            onMouseLeave={() => setHoveredTooltip(null)}
          >
            {isAuthenticated ? (
              <button
                type="button"
                onClick={onLogoutClick}
                className={`
                  w-full flex items-center rounded-xl transition-all duration-200 cursor-pointer
                  text-slate-400 hover:text-rose-400 hover:bg-rose-500/[0.08]
                  ${isRail ? 'justify-center h-10 w-10 mx-auto' : 'gap-3 px-3 py-2.5'}
                `}
                aria-label="Log out"
              >
                <LogOut className="w-[18px] h-[18px] shrink-0" />
                {!isRail && (
                  <span className="text-[13px] font-medium truncate">Log Out</span>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={onLoginClick}
                className={`
                  w-full flex items-center rounded-xl transition-all duration-200 cursor-pointer
                  text-purple-300 hover:text-white hover:bg-purple-500/[0.14] border border-purple-500/25
                  ${isRail ? 'justify-center h-10 w-10 mx-auto' : 'gap-3 px-3 py-2.5'}
                `}
                aria-label="Sign In to account"
              >
                <LogIn className="w-[18px] h-[18px] shrink-0 text-[#d946ef]" />
                {!isRail && (
                  <span className="text-[13px] font-semibold truncate">Sign In</span>
                )}
              </button>
            )}

            {isRail && (hoveredTooltip === 'logout' || hoveredTooltip === 'login') && (
              <div
                className={`absolute left-full ml-3 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap z-[60] shadow-xl pointer-events-none animate-fade-in ${
                  isAuthenticated
                    ? 'text-rose-300 bg-[rgba(20,14,45,0.98)] border border-rose-500/30'
                    : 'text-white bg-[rgba(20,14,45,0.98)] border border-purple-500/30'
                }`}
                role="tooltip"
              >
                {isAuthenticated ? 'Log Out' : 'Sign In'}
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  )
}
