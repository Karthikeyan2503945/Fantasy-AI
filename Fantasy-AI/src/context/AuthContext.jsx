import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import {
  apiRequest,
  clearStoredAuthTokens,
  getStoredRefreshToken,
  getStoredToken,
  googleSignInRequest,
  logoutSessionRequest,
  persistAuthTokens,
  setApiInterceptorHandlers,
  updatePasswordRequest,
  updateProfileRequest,
} from '../services/apiClient'

const STORAGE_KEY = 'fantasy_ai_auth_user'

const AuthContext = createContext({
  user: null,
  isAuthenticated: false,
  login: async () => {},
  register: async () => {},
  googleLogin: async () => {},
  logout: async () => {},
  updateProfile: async () => {},
  updatePassword: async () => {},
  refreshUser: async () => {},
  updateUserCredits: () => {},
})

function persistSessionUser(sessionUser, rememberMe = null) {
  try {
    const useLocal =
      rememberMe !== null
        ? rememberMe
        : Boolean(localStorage.getItem(STORAGE_KEY) || !sessionStorage.getItem(STORAGE_KEY))
    const target = useLocal ? localStorage : sessionStorage
    const other = useLocal ? sessionStorage : localStorage
    target.setItem(STORAGE_KEY, JSON.stringify(sessionUser))
    other.removeItem(STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored =
        localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(STORAGE_KEY)
      if (stored) {
        return JSON.parse(stored)
      }
    } catch {
      // Fallback to unauthenticated
    }
    return null
  })

  const establishSession = useCallback((res, rememberMe = true) => {
    const sessionUser = {
      ...res.user,
      isAuthenticated: true,
    }
    persistSessionUser(sessionUser, rememberMe)
    persistAuthTokens(res.token, res.refreshToken || null, rememberMe)
    setUser(sessionUser)
    return sessionUser
  }, [])

  // Keep React user state synced whenever apiClient refreshes tokens silently
  useEffect(() => {
    setApiInterceptorHandlers({
      onTokenRefreshed: (refreshedUser) => {
        const updatedUser = { ...refreshedUser, isAuthenticated: true }
        setUser(updatedUser)
        persistSessionUser(updatedUser)
      },
    })
  }, [])

  // Synchronize with backend on mount if token exists
  useEffect(() => {
    const token = getStoredToken()
    const refreshToken = getStoredRefreshToken()
    if (!token && !refreshToken) return

    let isMounted = true
    apiRequest('/auth/me', { skipAuthInterceptor: true, silentError: true })
      .then((res) => {
        if (isMounted && res.success && res.user) {
          const updatedUser = {
            ...res.user,
            isAuthenticated: true,
          }
          setUser(updatedUser)
          persistSessionUser(updatedUser)
        }
      })
      .catch(() => {
        // Keep local session or let explicit actions prompt re-auth
      })

    return () => {
      isMounted = false
    }
  }, [])

  const updateUserCredits = useCallback((newCredits) => {
    if (typeof newCredits !== 'number') return
    setUser((prev) => {
      if (!prev) return prev
      const updated = { ...prev, credits: newCredits }
      persistSessionUser(updated)
      return updated
    })
  }, [])

  const refreshUser = useCallback(async () => {
    const res = await apiRequest('/auth/me', { silentError: true })
    if (res.success && res.user) {
      const updatedUser = { ...res.user, isAuthenticated: true }
      setUser(updatedUser)
      persistSessionUser(updatedUser)
      return updatedUser
    }
    return null
  }, [])

  const login = async ({ identifier, password, rememberMe = true }) => {
    const res = await apiRequest('/auth/login', {
      method: 'POST',
      body: { identifier: identifier.trim(), password },
      skipAuthInterceptor: true,
      silentError: true,
    })

    if (res.success && res.user) {
      const sessionUser = establishSession(res, rememberMe)
      return { success: true, user: sessionUser }
    }
    throw new Error(res.error || 'Login failed')
  }

  const register = async ({ username, email, password, rememberMe = true }) => {
    const res = await apiRequest('/auth/register', {
      method: 'POST',
      body: {
        username: username.trim(),
        email: email.trim(),
        password,
      },
      skipAuthInterceptor: true,
      silentError: true,
    })

    if (res.success && res.user) {
      const sessionUser = establishSession(res, rememberMe)
      return { success: true, user: sessionUser }
    }
    throw new Error(res.error || 'Registration failed')
  }

  const googleLogin = async ({ credential, rememberMe = true }) => {
    const res = await googleSignInRequest(credential)
    if (res.success && res.user) {
      const sessionUser = establishSession(res, rememberMe)
      return { success: true, user: sessionUser }
    }
    throw new Error(res.error || 'Google Sign-In failed')
  }

  const updateProfile = async (payload) => {
    const res = await updateProfileRequest(payload)
    if (res.success && res.user) {
      const updatedUser = { ...res.user, isAuthenticated: true }
      setUser(updatedUser)
      persistSessionUser(updatedUser)
      return updatedUser
    }
    throw new Error(res.error || 'Failed to update profile')
  }

  const updatePassword = async (payload) => {
    const res = await updatePasswordRequest(payload)
    if (res.success) {
      setUser((prev) => {
        if (!prev) return prev
        const updated = { ...prev, hasPassword: true }
        persistSessionUser(updated)
        return updated
      })
      return res
    }
    throw new Error(res.error || 'Failed to update password')
  }

  const logout = async () => {
    const refreshToken = getStoredRefreshToken()
    try {
      await logoutSessionRequest(refreshToken)
    } catch {
      // Ignore network errors during logout cleanup
    }
    try {
      localStorage.removeItem(STORAGE_KEY)
      sessionStorage.removeItem(STORAGE_KEY)
      clearStoredAuthTokens()
    } catch {
      // Ignore storage errors
    }
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user?.isAuthenticated),
        login,
        register,
        googleLogin,
        logout,
        updateProfile,
        updatePassword,
        refreshUser,
        updateUserCredits,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
