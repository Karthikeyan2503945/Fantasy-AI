import React, { useEffect, useRef, useState } from 'react'
import { useAuth } from '../../context/AuthContext'

const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client'

export default function GoogleSignInButton({ onSuccess, onError, disabled = false }) {
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim()
  const { googleLogin } = useAuth()
  const buttonRef = useRef(null)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (!googleClientId || !buttonRef.current) return undefined

    let isCancelled = false

    const initializeButton = () => {
      if (isCancelled || !window.google?.accounts?.id || !buttonRef.current) return
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (response) => {
          if (!response?.credential) {
            onError?.('Google Sign-In did not return a credential.')
            return
          }
          setIsLoading(true)
          try {
            const result = await googleLogin({ credential: response.credential, rememberMe: true })
            if (result.success) {
              onSuccess?.(result.user)
            }
          } catch (err) {
            onError?.(err.message || 'Google Sign-In failed.')
          } finally {
            setIsLoading(false)
          }
        },
      })

      buttonRef.current.innerHTML = ''
      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: 'filled_black',
        size: 'large',
        width: '100%',
        text: 'continue_with',
        shape: 'pill',
      })
    }

    if (window.google?.accounts?.id) {
      initializeButton()
      return () => {
        isCancelled = true
      }
    }

    let script = document.querySelector(`script[src="${GSI_SCRIPT_SRC}"]`)
    if (!script) {
      script = document.createElement('script')
      script.src = GSI_SCRIPT_SRC
      script.async = true
      script.defer = true
      document.head.appendChild(script)
    }

    script.addEventListener('load', initializeButton)
    return () => {
      isCancelled = true
      script.removeEventListener('load', initializeButton)
    }
  }, [googleClientId, googleLogin, onSuccess, onError])

  // Hide the Google Sign-In button completely when VITE_GOOGLE_CLIENT_ID is unset
  if (!googleClientId) {
    return null
  }

  return (
    <div className={`space-y-3 ${disabled || isLoading ? 'opacity-60 pointer-events-none' : ''}`}>
      <div className="flex items-center gap-3 text-xs text-slate-500">
        <div className="h-px flex-1 bg-white/[0.08]" />
        <span>or continue with</span>
        <div className="h-px flex-1 bg-white/[0.08]" />
      </div>
      <div ref={buttonRef} className="flex justify-center min-h-[42px]" />
    </div>
  )
}
