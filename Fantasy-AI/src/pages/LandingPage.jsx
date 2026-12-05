import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import FantasyHero, { FantasyHeader } from '../components/FantasyHero'
import FeaturesSection from '../components/landing/FeaturesSection'
import HowItWorksSection from '../components/landing/HowItWorksSection'
import PricingSection from '../components/landing/PricingSection'
import AboutSection from '../components/landing/AboutSection'
import Footer from '../components/Footer'

const SECTION_IDS = ['home', 'features', 'how-it-works', 'pricing', 'about']
const NAV_HEIGHT_OFFSET = 88

export default function LandingPage() {
  const navigate = useNavigate()
  const [activeSection, setActiveSection] = useState('home')

  // Public dashboard access: Get Started navigates directly to /app without requiring login
  const handleGetStarted = () => {
    navigate('/app')
  }

  const handleLogin = () => {
    navigate('/login')
  }

  const handleSignUp = () => {
    navigate('/login?mode=register')
  }

  const handleNavigate = useCallback((sectionId) => {
    setActiveSection(sectionId)

    if (sectionId === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      if (window.location.hash) {
        window.history.replaceState(null, '', window.location.pathname)
      }
      return
    }

    const element = document.getElementById(sectionId)
    if (element) {
      const targetTop =
        element.getBoundingClientRect().top + window.scrollY - NAV_HEIGHT_OFFSET
      window.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' })
      window.history.replaceState(null, '', `#${sectionId}`)
    }
  }, [])

  // Support direct hash navigation on initial load
  useEffect(() => {
    const hash = window.location.hash?.replace('#', '')
    if (hash && SECTION_IDS.includes(hash) && hash !== 'home') {
      const timer = setTimeout(() => {
        handleNavigate(hash)
      }, 150)
      return () => clearTimeout(timer)
    }
  }, [handleNavigate])

  // Track active section based on scroll position
  useEffect(() => {
    let ticking = false

    const updateActiveSection = () => {
      ticking = false
      const scrollY = window.scrollY

      if (scrollY < 80) {
        setActiveSection('home')
        return
      }

      const scrollBottom = window.innerHeight + scrollY
      const docHeight = document.documentElement.scrollHeight
      if (docHeight - scrollBottom < 60) {
        setActiveSection('about')
        return
      }

      const triggerPoint = NAV_HEIGHT_OFFSET + window.innerHeight * 0.25
      let current = 'home'

      for (const id of SECTION_IDS) {
        const el = document.getElementById(id)
        if (!el) continue
        const rect = el.getBoundingClientRect()
        if (rect.top <= triggerPoint) {
          current = id
        }
      }

      setActiveSection(current)
    }

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateActiveSection)
        ticking = true
      }
    }

    updateActiveSection()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.5 }}
      className="bg-black text-white"
    >
      <FantasyHeader
        activeSection={activeSection}
        onNavigate={handleNavigate}
        onBegin={handleGetStarted}
        onLogin={handleLogin}
        onSignUp={handleSignUp}
        overlayHero
      />

      <FantasyHero
        onBegin={handleGetStarted}
        activeSection={activeSection}
        onNavigate={handleNavigate}
        showHeader={false}
        showFooter={false}
      />

      <FeaturesSection onBegin={handleGetStarted} />

      <HowItWorksSection />

      <PricingSection onBegin={handleGetStarted} />

      <AboutSection />

      <Footer variant="landing-extended" onNavigate={handleNavigate} />
    </motion.div>
  )
}
