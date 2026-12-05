import React from 'react'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ToastProvider } from '../context/ToastContext'
import { AuthProvider, useAuth } from '../context/AuthContext'
import {
  apiRequest,
  clearStoredAuthTokens,
  setApiInterceptorHandlers,
} from '../services/apiClient'
import AIConnectionsSection from '../components/dashboard/AIConnectionsSection'
import ChatView from '../components/dashboard/views/ChatView'
import GoogleSignInButton from '../components/auth/GoogleSignInButton'
import ResetPasswordPage from '../pages/ResetPasswordPage'

describe('Fantasy AI Frontend Security & Feature Suite', () => {
  const originalFetch = global.fetch

  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    clearStoredAuthTokens()
    setApiInterceptorHandlers({
      onUnauthorized: null,
      onInsufficientCredits: null,
      onError: null,
      onTokenRefreshed: null,
    })
  })

  afterEach(() => {
    global.fetch = originalFetch
    vi.restoreAllMocks()
  })

  it('AuthContext logs in cleanly and apiClient distinguishes provider errors from Fantasy AI session 401s', async () => {
    const onUnauthorized = vi.fn()
    setApiInterceptorHandlers({ onUnauthorized })

    global.fetch = vi.fn(async (url) => {
      if (String(url).endsWith('/auth/login')) {
        return new Response(
          JSON.stringify({
            success: true,
            token: 'jwt-abc',
            refreshToken: 'ref-abc',
            user: { id: 'u1', username: 'alex', email: 'alex@fantasy-ai.app', name: 'Alex' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      }
      if (String(url).endsWith('/connections/openai/test')) {
        return new Response(
          JSON.stringify({
            error: 'OpenAI rejected this API key.',
            source: 'provider',
            provider: 'openai',
          }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        )
      }
      if (String(url).endsWith('/projects')) {
        return new Response(JSON.stringify({ error: 'Invalid or expired token' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      if (String(url).endsWith('/auth/refresh')) {
        return new Response(JSON.stringify({ error: 'Refresh expired' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      return new Response('{}', { status: 200 })
    })

    function Harness() {
      const { user, isAuthenticated, login } = useAuth()
      return (
        <div>
          <span data-testid="auth-state">{isAuthenticated ? user.username : 'anon'}</span>
          <button onClick={() => login({ identifier: 'alex', password: 'Password123!' })}>
            Trigger Login
          </button>
        </div>
      )
    }

    render(
      <AuthProvider>
        <Harness />
      </AuthProvider>
    )

    fireEvent.click(screen.getByText('Trigger Login'))
    await waitFor(() => expect(screen.getByTestId('auth-state')).toHaveTextContent('alex'))

    // Provider 401 must NOT trigger Fantasy AI session logout modal
    await expect(apiRequest('/connections/openai/test', { method: 'POST', silentError: true })).rejects.toThrow(
      'OpenAI rejected this API key.'
    )
    expect(onUnauthorized).not.toHaveBeenCalled()

    // Genuine Fantasy AI 401 (with refresh failure) triggers onUnauthorized
    await expect(apiRequest('/projects', { silentError: true })).rejects.toThrow('Invalid or expired token')
    expect(onUnauthorized).toHaveBeenCalledTimes(1)
  })

  it('AIConnectionsSection supports exclusively the 4 BYOK providers without exposing keys or writing to web storage', async () => {
    localStorage.setItem('fantasy_ai_jwt', 'jwt-user-1')
    const SECRET_KEY = 'sk-proj-unit-test-secret-5678'

    global.fetch = vi.fn(async (url, init) => {
      if (String(url).includes('/connections/openai/api-key') && init?.method === 'POST') {
        return new Response(
          JSON.stringify({
            success: true,
            connection: {
              provider: 'openai',
              status: 'connected',
              maskedKey: 'sk-p••••••••5678',
              modelCount: 2,
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      }
      return new Response(JSON.stringify({ success: true }), { status: 200 })
    })

    const onConnectionsChanged = vi.fn()
    render(
      <ToastProvider>
        <AIConnectionsSection
          isAuthenticated
          connections={[
            {
              provider: 'openai',
              label: 'OpenAI',
              status: 'connected',
              maskedKey: 'sk-p••••••••1234',
              modelCount: 3,
              connected: true,
            },
          ]}
          onConnectionsChanged={onConnectionsChanged}
        />
      </ToastProvider>
    )

    // Exclusively the 4 supported providers
    expect(screen.getByText('OpenAI')).toBeInTheDocument()
    expect(screen.getByText('Anthropic Claude')).toBeInTheDocument()
    expect(screen.getByText('Google Gemini')).toBeInTheDocument()
    expect(screen.getByText('DeepSeek')).toBeInTheDocument()
    expect(screen.queryByText(/OpenRouter/i)).not.toBeInTheDocument()
    expect(screen.getByText('sk-p••••••••1234')).toBeInTheDocument()

    // Open Replace form for OpenAI and save key
    fireEvent.click(screen.getByText('Replace Key'))
    const input = screen.getByPlaceholderText('Enter new OpenAI API key (sk-proj-...)')
    fireEvent.change(input, { target: { value: SECRET_KEY } })
    fireEvent.click(screen.getByText('Update Key'))

    await waitFor(() => expect(onConnectionsChanged).toHaveBeenCalled())
    expect(JSON.stringify(localStorage)).not.toContain(SECRET_KEY)
    expect(JSON.stringify(sessionStorage)).not.toContain(SECRET_KEY)
  })

  it('ChatView loads persisted threads from backend and auto-titles via streaming response', async () => {
    localStorage.setItem('fantasy_ai_jwt', 'jwt-chat-1')

    global.fetch = vi.fn(async (url) => {
      if (String(url).endsWith('/chat/threads')) {
        return new Response(
          JSON.stringify({
            success: true,
            threads: [
              {
                id: 'th-db-1',
                title: 'New Conversation',
                last_message: '',
                updated_at: new Date().toISOString(),
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      }
      if (String(url).includes('/chat/threads/th-db-1/messages')) {
        return new Response(
          JSON.stringify({
            success: true,
            thread: { id: 'th-db-1', title: 'New Conversation' },
            messages: [],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      }
      if (String(url).endsWith('/chat/stream')) {
        const encoder = new TextEncoder()
        const stream = new ReadableStream({
          start(controller) {
            controller.enqueue(encoder.encode('data: {"token":"Streamed reply"}\n\n'))
            controller.enqueue(
              encoder.encode('data: {"done":true,"modelUsed":"gpt-4o","threadTitle":"Launch Q3 Strategy"}\n\n')
            )
            controller.enqueue(encoder.encode('data: [DONE]\n\n'))
            controller.close()
          },
        })
        return new Response(stream, {
          status: 200,
          headers: { 'Content-Type': 'text/event-stream' },
        })
      }
      return new Response('{}', { status: 200 })
    })

    render(
      <ToastProvider>
        <ChatView
          user={{ id: 'u1', initials: 'AL', isAuthenticated: true }}
          activeModel={{ id: 'gpt-4o', provider: 'openai', providerLabel: 'OpenAI' }}
          availableModels={[{ id: 'gpt-4o', provider: 'openai', providerLabel: 'OpenAI' }]}
        />
      </ToastProvider>
    )

    await waitFor(() => expect(screen.getByText('1 threads')).toBeInTheDocument())
    expect(screen.queryByText(/Kyoto Hidden Gems Travel Guide/i)).not.toBeInTheDocument()

    const input = screen.getByPlaceholderText(/Ask Fantasy AI/i)
    fireEvent.change(input, { target: { value: 'Plan our Q3 launch strategy' } })
    fireEvent.click(screen.getByLabelText('Send message'))

    await waitFor(() => expect(screen.getByText(/Streamed reply/)).toBeInTheDocument())
    await waitFor(() => expect(screen.getAllByText('Launch Q3 Strategy').length).toBeGreaterThan(0))
  })

  it('GoogleSignInButton hides when VITE_GOOGLE_CLIENT_ID is unset and ResetPasswordPage validates >= 8 chars', async () => {
    const { container } = render(
      <AuthProvider>
        <GoogleSignInButton />
      </AuthProvider>
    )
    expect(container.firstChild).toBeNull()

    global.fetch = vi.fn(async () =>
      new Response(JSON.stringify({ success: true, message: 'Password updated.' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    )

    render(
      <MemoryRouter initialEntries={['/reset-password?token=abc123token']}>
        <Routes>
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Routes>
      </MemoryRouter>
    )

    fireEvent.change(screen.getByLabelText('New Password'), { target: { value: 'short' } })
    fireEvent.change(screen.getByLabelText('Confirm New Password'), { target: { value: 'short' } })
    fireEvent.click(screen.getByRole('button', { name: /Reset Password/i }))

    expect(await screen.findByText(/at least 8 characters long/i)).toBeInTheDocument()
  })
})
