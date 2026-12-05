import React from 'react'
import { motion } from 'framer-motion'
import AIOrb from './AIOrb'
import PromptComposer from './PromptComposer'
import ExamplePromptCards from './ExamplePromptCards'

function getTimeBasedGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good Morning'
  if (hour < 17) return 'Good Afternoon'
  return 'Good Evening'
}

export default function WorkspaceWelcome({
  user,
  promptValue,
  onPromptChange,
  onGenerate,
  isGenerating,
  writingStyle,
  onSelectWritingStyle,
  citationEnabled,
  onToggleCitation,
}) {
  const greeting = getTimeBasedGreeting()
  // Extract first name from authenticated user profile or use sensible fallback
  const firstName = user?.name
    ? user.name.trim().split(' ')[0]
    : user?.email
    ? user.email.split('@')[0]
    : 'Creator'

  const handleSelectExample = (exampleText) => {
    onPromptChange(exampleText)
  }

  return (
    <div className="w-full max-w-3xl mx-auto flex flex-col items-center text-center py-4 sm:py-6 lg:py-8">
      {/* 1. Animated AI Orb */}
      <motion.div
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="mb-5 sm:mb-6"
      >
        <AIOrb size="md" />
      </motion.div>

      {/* 2. Personalized Welcome Heading */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
        className="mb-8 sm:mb-10 space-y-1.5"
      >
        <h1
          className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-white leading-tight"
          style={{ fontFamily: "'Inter', sans-serif" }}
        >
          <span className="block text-white">
            {greeting}, {firstName}
          </span>
          <span className="block mt-1">
            What's on <span className="text-[#d946ef]">your mind?</span>
          </span>
        </h1>
      </motion.div>

      {/* 3. Main Prompt Composer */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="w-full text-left"
      >
        <PromptComposer
          value={promptValue}
          onChange={onPromptChange}
          onSubmit={onGenerate}
          isGenerating={isGenerating}
          writingStyle={writingStyle}
          onSelectWritingStyle={onSelectWritingStyle}
          citationEnabled={citationEnabled}
          onToggleCitation={onToggleCitation}
        />
      </motion.div>

      {/* 4. Example Prompt Cards */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="w-full"
      >
        <ExamplePromptCards onSelectPrompt={handleSelectExample} />
      </motion.div>
    </div>
  )
}

