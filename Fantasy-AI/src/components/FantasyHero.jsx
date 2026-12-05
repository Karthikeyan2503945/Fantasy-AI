import React, { useState, useEffect, useRef, useCallback } from 'react'
import { motion } from 'framer-motion'
import {
  Sparkles,
  Star,
  FileText,
  Users,
  Play,
  Search,
  MessageCircle,
  Menu,
  X,
} from 'lucide-react'
import FantasyLogo from './FantasyLogo'
import heroBg from '../assets/Landing-page.png'
import Footer from './Footer'

/*
 * FantasyHero — Premium dark landing page with magenta orbital feature ring,
 * labeled glassmorphic icon cards, stats row, and social proof.
 */

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.12, delayChildren: 0.3 },
  },
}

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.8, ease: [0.25, 0.1, 0.25, 1] },
  },
}

const fadeIn = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 1, ease: 'easeOut' },
  },
}

/* Navigation links */
const NAV_LINKS = [
  { label: 'Home', id: 'home' },
  { label: 'Features', id: 'features' },
  { label: 'How it Works', id: 'how-it-works' },
  { label: 'Pricing', id: 'pricing' },
  { label: 'About', id: 'about' },
]

/* Orbital feature cards — evenly spaced at 60° intervals (0° = top, clockwise) */
const ORBITAL_RADIUS = 200
const ORBITAL_CARDS = [
  { icon: FileText,      label: 'Blog',    angle: -90 }, // left
  { icon: Users,         label: 'Social',  angle: -30 }, // upper left
  { icon: Play,          label: 'Video',   angle:  30 }, // upper right
  { icon: MessageCircle, label: 'AI Chat', angle:  90 }, // right
  { icon: Search,        label: 'SEO',     angle: 150 }, // lower right
]

/* Sparkle particle positions */
const SPARKLES_DATA = [
  { x: '15%', y: '25%', delay: 0, size: 4 },
  { x: '85%', y: '15%', delay: 1.2, size: 3 },
  { x: '10%', y: '70%', delay: 0.6, size: 5 },
  { x: '90%', y: '65%', delay: 1.8, size: 3 },
  { x: '50%', y: '10%', delay: 0.3, size: 4 },
  { x: '70%', y: '85%', delay: 2.1, size: 3 },
  { x: '30%', y: '90%', delay: 1.5, size: 4 },
  { x: '95%', y: '40%', delay: 0.9, size: 5 },
  { x: '5%', y: '50%', delay: 2.4, size: 3 },
  { x: '60%', y: '5%', delay: 1.0, size: 4 },
]

export function FantasyHeader({
  activeSection = 'home',
  onNavigate,
  onBegin,
  onLogin,
  onSignUp,
  overlayHero = false,
}) {
  const [isScrolled, setIsScrolled] = useState(false)
  const [isHeaderVisible, setIsHeaderVisible] = useState(true)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const lastScrollYRef = useRef(0)
  const tickingRef = useRef(false)

  const handleLoginClick = onLogin || onBegin
  const handleSignUpClick = onSignUp || onBegin

  useEffect(() => {
    lastScrollYRef.current = Math.max(0, window.scrollY)
    setIsScrolled(lastScrollYRef.current > 40)

    const handleScroll = () => {
      if (tickingRef.current) return
      tickingRef.current = true

      window.requestAnimationFrame(() => {
        tickingRef.current = false
        const currentY = Math.max(0, window.scrollY)
        const delta = currentY - lastScrollYRef.current

        setIsScrolled((prev) => {
          const next = currentY > 40
          return prev === next ? prev : next
        })

        // Keep header visible when near the top of the page
        if (currentY <= 24) {
          setIsHeaderVisible(true)
          lastScrollYRef.current = currentY
          return
        }

        // Small scroll threshold prevents flickering from minor movements
        if (Math.abs(delta) < 10) {
          return
        }

        if (delta > 0 && currentY > 96) {
          setIsHeaderVisible(false)
          setMobileMenuOpen(false)
        } else if (delta < 0) {
          setIsHeaderVisible(true)
        }

        lastScrollYRef.current = currentY
      })
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const handleNavClick = useCallback(
    (sectionId) => {
      setMobileMenuOpen(false)
      if (onNavigate) {
        onNavigate(sectionId)
        return
      }
      if (sectionId === 'home') {
        window.scrollTo({ top: 0, behavior: 'smooth' })
        return
      }
      const target = document.getElementById(sectionId)
      if (target) {
        const top = target.getBoundingClientRect().top + window.scrollY - 88
        window.scrollTo({ top, behavior: 'smooth' })
      }
    },
    [onNavigate]
  )

  return (
    <header
      className={`landing-sticky-header h-[80px] sm:h-[92px] ${
        overlayHero ? '-mb-[80px] sm:-mb-[92px]' : ''
      } ${
        isHeaderVisible
          ? 'landing-sticky-header--visible'
          : 'landing-sticky-header--hidden'
      } ${
        isScrolled || mobileMenuOpen
          ? 'bg-[#05030d]/85 backdrop-blur-xl border-b border-purple-500/15 shadow-[0_8px_32px_rgba(0,0,0,0.45)]'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <motion.nav
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.1 }}
        className="w-full h-full px-3.5 sm:px-4 md:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-3"
        aria-label="Primary navigation"
      >
        {/* Logo — nudged toward left edge */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-500/50 rounded-lg cursor-pointer shrink-0"
          aria-label="Fantasy AI Home"
        >
          <FantasyLogo size="sm" />
        </button>

        {/* Center horizontal nav links — all 5 links together */}
        <div className="hidden md:flex items-center md:gap-4 lg:gap-7">
          {NAV_LINKS.map((link) => {
            const isActive = activeSection === link.id
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleNavClick(link.id)}
                className={`whitespace-nowrap md:text-[15px] lg:text-[17px] transition-colors duration-300 cursor-pointer ${
                  isActive
                    ? 'text-white font-medium border-b-2 border-[#d946ef] pb-1'
                    : 'text-white/55 hover:text-white'
                }`}
              >
                {link.label}
              </button>
            )
          })}
        </div>

        {/* Right: Login / Sign up + Mobile Menu Toggle */}
        <div className="flex items-center gap-2 sm:gap-3 lg:gap-4 shrink-0">
          <button
            onClick={handleLoginClick}
            className="text-sm sm:text-[15px] lg:text-[17px] font-medium text-white/65 hover:text-white transition-colors duration-300 whitespace-nowrap cursor-pointer"
          >
            Log in
          </button>
          <button
            onClick={handleSignUpClick}
            className="text-sm sm:text-[15px] lg:text-[17px] font-semibold text-white px-3.5 sm:px-5 lg:px-7 py-2 sm:py-2.5 lg:py-3 rounded-full border border-white/20 hover:border-white/40 hover:bg-white/[0.06] transition-all duration-300 backdrop-blur-sm whitespace-nowrap cursor-pointer"
          >
            Sign up
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-white/75 hover:text-white hover:bg-white/[0.06] transition-colors"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </motion.nav>

      {/* Mobile navigation dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden absolute top-full left-0 right-0 bg-[#070412]/95 backdrop-blur-2xl border-b border-purple-500/20 px-4 py-4 shadow-2xl">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => {
              const isActive = activeSection === link.id
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => handleNavClick(link.id)}
                  className={`w-full text-left px-4 py-2.5 rounded-xl text-[15px] transition-colors ${
                    isActive
                      ? 'text-white font-medium bg-purple-500/15 border-l-2 border-[#d946ef]'
                      : 'text-white/65 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  {link.label}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </header>
  )
}

export default function FantasyHero({
  onBegin,
  activeSection = 'home',
  onNavigate,
  showHeader = true,
  showFooter = true,
}) {
  /* Calculate card positions on the orbital circle (0° at top, clockwise) */
  const getCardPosition = (angleDeg, radius) => {
    const angleRad = ((angleDeg - 90) * Math.PI) / 180
    return {
      x: Math.cos(angleRad) * radius,
      y: Math.sin(angleRad) * radius,
    }
  }

  return (
    <div id="home" className="relative min-h-screen w-full overflow-hidden bg-black">
      {/* High-Resolution Cosmic Planet Background */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <img
          src={heroBg}
          alt=""
          className="w-full h-full object-cover opacity-100 scale-[1.05]"
          style={{ objectPosition: '65% center' }}
          loading="eager"
          aria-hidden="true"
        />
        {/* Gradient overlay & architectural grid for crisp text contrast */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#070412]/90 via-[#070412]/55 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#070412]/40 via-transparent to-[#070412]/85" />
        <div className="absolute inset-0 bg-cosmic-grid pointer-events-none opacity-60" aria-hidden="true" />
      </div>

      {/* Sparkle Particles */}
      <div className="absolute inset-0 z-[2] pointer-events-none">
        {SPARKLES_DATA.map((s, i) => (
          <div
            key={i}
            className="sparkle-particle"
            style={{
              left: s.x,
              top: s.y,
              width: s.size,
              height: s.size,
              animationDelay: `${s.delay}s`,
              animationDuration: `${2.5 + i * 0.3}s`,
            }}
          />
        ))}
      </div>

      {/* Content Layer */}
      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Top Navigation or flow spacer when sticky header is mounted at page root */}
        {showHeader ? (
          <FantasyHeader
            activeSection={activeSection}
            onNavigate={onNavigate}
            onBegin={onBegin}
          />
        ) : (
          <div className="h-[80px] sm:h-[92px] shrink-0" aria-hidden="true" />
        )}

        {/* Main Hero — Two Column Layout */}
        <main className="flex-grow flex items-center w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8 py-4">
          <div className="flex flex-col lg:flex-row items-center w-full gap-6 lg:gap-0">

            {/* LEFT COLUMN — Text Content */}
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              animate="visible"
              className="lg:flex-[5] xl:flex-[5] space-y-5 flex flex-col items-start text-left max-w-xl lg:max-w-none lg:pr-4"
            >
              {/* Badge Pill */}
              <motion.div variants={fadeUp}>
                <div className="badge-pill">
                  <Sparkles className="w-4 h-4 sparkle-icon" aria-hidden="true" />
                  <span>BYOK AI Studio • OpenAI · Claude · Gemini · DeepSeek</span>
                </div>
              </motion.div>

              {/* Headline — no background gradients */}
              <motion.h1
                variants={fadeUp}
                className="text-4xl sm:text-5xl md:text-6xl lg:text-[3.8rem] font-extrabold tracking-tight leading-[1.08]"
                style={{ fontFamily: "'Inter', sans-serif" }}
              >
                <span className="text-white block">
                  Think Once
                  <span className="text-[#d946ef]">.</span>
                </span>
                <span className="text-white block mt-1">
                  Create Everything
                  <span className="text-[#d946ef]">.</span>
                </span>
              </motion.h1>

              {/* Subtitle */}
              <motion.p
                variants={fadeUp}
                className="text-[15px] md:text-base lg:text-[17px] max-w-md leading-relaxed text-slate-200/80 font-normal"
              >
                Turn a single idea into blogs, social content, images, voiceovers,
                and SEO-ready campaigns — powered by your own encrypted API keys.
              </motion.p>

              {/* CTA Buttons */}
              <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-4">
                <motion.button
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={onBegin}
                  className="btn-premium-start"
                >
                  Get Started
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={onBegin}
                  className="btn-outline-cta"
                >
                  Watch a demo
                </motion.button>
              </motion.div>

              {/* Stats Row */}
              <motion.div variants={fadeUp} className="stats-row pt-1">
                <div className="stat-item">
                  <span className="stat-value">10K+</span>
                  <span className="stat-label">Creators</span>
                </div>
                <div className="stat-divider" />
                <div className="stat-item">
                  <span className="stat-value">50K+</span>
                  <span className="stat-label">Content Generated</span>
                </div>
                <div className="stat-divider" />
                <div className="stat-item">
                  <span className="stat-value">
                    4.9/5
                    <span className="stat-stars">
                      {'★★★★★'}
                    </span>
                  </span>
                  <span className="stat-label">User Rating</span>
                </div>
              </motion.div>

              {/* Social Proof */}
              <motion.div variants={fadeUp} className="social-proof">
                <div className="avatar-stack">
                  <div className="avatar" style={{ background: 'linear-gradient(135deg, #7c3aed, #a855f7)' }}>A</div>
                  <div className="avatar" style={{ background: 'linear-gradient(135deg, #d946ef, #f0abfc)' }}>M</div>
                  <div className="avatar" style={{ background: 'linear-gradient(135deg, #a855f7, #c084fc)' }}>S</div>
                  <div className="avatar" style={{ background: 'linear-gradient(135deg, #9333ea, #d946ef)' }}>R</div>
                </div>
                <span className="social-proof-text">
                  Loved by creators, marketers and businesses worldwide.
                </span>
              </motion.div>
            </motion.div>

            {/* RIGHT COLUMN — Orbital Feature Ring */}
            <motion.div
              variants={fadeIn}
              initial="hidden"
              animate="visible"
              className="lg:flex-[5] xl:flex-[5] hidden lg:flex items-center justify-center relative"
            >
              {/* 5px leftward shift applied to this wrapper — moves ring + icons + tagline together */}
              <div className="orbital-container" style={{ position: 'relative', left: '-5px' }}>
                {/* Glowing orbital ring */}
                <div className="orbital-ring" />

                {/* Cursive center text */}
                <div className="orbital-cursive-text">
                  <div>One Idea</div>
                  <div>Infinite Creations</div>
                </div>

                {/* Orbital icon cards — 270px radius, perfectly even 60° spacing */}
                {ORBITAL_CARDS.map((card, i) => {
                  const pos = getCardPosition(card.angle, ORBITAL_RADIUS)
                  const IconComp = card.icon
                  return (
                    <div
                      key={card.label}
                      className="orbital-icon-card"
                      style={{
                        left: `calc(50% + ${pos.x}px)`,
                        top: `calc(50% + ${pos.y}px)`,
                        transform: 'translate(-50%, -50%)',
                      }}
                    >
                      <motion.div
                        initial={{ opacity: 0, scale: 0.7 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{
                          delay: 0.6 + i * 0.15,
                          duration: 0.6,
                          ease: [0.25, 0.1, 0.25, 1],
                        }}
                        className="relative flex flex-col items-center"
                      >
                        <motion.div
                          className="card-icon"
                          animate={{ y: [0, -6, 0] }}
                          transition={{
                            duration: 3 + i * 0.4,
                            repeat: Infinity,
                            ease: 'easeInOut',
                            delay: i * 0.5,
                          }}
                        >
                          <IconComp
                            className="text-white/80"
                            style={{ width: 22, height: 22 }}
                          />
                        </motion.div>
                        <span className="card-label">{card.label}</span>
                      </motion.div>
                    </div>
                  )
                })}
              </div>
            </motion.div>

          </div>
        </main>

        {/* Footer */}
        {showFooter ? (
          <Footer variant="landing" />
        ) : (
          <div className="h-16 shrink-0" aria-hidden="true" />
        )}
      </div>
    </div>
  )
}
