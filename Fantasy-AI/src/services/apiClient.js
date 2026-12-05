const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const TOKEN_KEY = 'fantasy_ai_jwt';
const REFRESH_TOKEN_KEY = 'fantasy_ai_refresh_token';
const AUTH_NO_REFRESH_PATHS = new Set([
  '/auth/login',
  '/auth/register',
  '/auth/google',
  '/auth/refresh',
  '/auth/forgot-password',
  '/auth/reset-password',
]);

let interceptorHandlers = {
  onUnauthorized: null,
  onInsufficientCredits: null,
  onError: null,
  onTokenRefreshed: null,
};

let refreshPromise = null;

/**
 * Register global UI handlers for API status codes
 * (401 Fantasy AI auth -> AuthModal, 402 platform credits -> PricingModal, errors -> Toast)
 */
export function setApiInterceptorHandlers(handlers = {}) {
  interceptorHandlers = { ...interceptorHandlers, ...handlers };
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
}

export function getStoredRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY) || sessionStorage.getItem(REFRESH_TOKEN_KEY);
}

export function persistAuthTokens(token, refreshToken = null, rememberMe = null) {
  const useLocal =
    rememberMe !== null
      ? rememberMe
      : Boolean(localStorage.getItem(TOKEN_KEY) || !sessionStorage.getItem(TOKEN_KEY));

  const target = useLocal ? localStorage : sessionStorage;
  const other = useLocal ? sessionStorage : localStorage;

  if (token) {
    target.setItem(TOKEN_KEY, token);
    other.removeItem(TOKEN_KEY);
  }
  if (refreshToken) {
    target.setItem(REFRESH_TOKEN_KEY, refreshToken);
    other.removeItem(REFRESH_TOKEN_KEY);
  }
}

export function clearStoredAuthTokens() {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  sessionStorage.removeItem(REFRESH_TOKEN_KEY);
}

function buildHeaders(extraHeaders = {}, includeJsonContentType = true) {
  const token = getStoredToken();
  return {
    ...(includeJsonContentType ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extraHeaders,
  };
}

async function tryRefreshSession() {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const refreshToken = getStoredRefreshToken();
    const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(refreshToken ? { refreshToken } : {}),
    });

    if (!res.ok) {
      throw new Error('Session refresh failed');
    }

    const data = await res.json();
    if (!data?.token) {
      throw new Error('Refresh response missing access token');
    }

    persistAuthTokens(data.token, data.refreshToken || null);
    if (data.user) {
      interceptorHandlers.onTokenRefreshed?.(data.user);
    }
    return data.token;
  })();

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

function handleHttpError(status, data, options = {}) {
  const { skipAuthInterceptor = false, silentError = false } = options;
  const message = data?.error || `Request failed (${status})`;
  const isProviderError = data?.source === 'provider';

  // Only open Fantasy AI login modal for Fantasy AI session failures, never upstream provider auth errors
  if ((status === 401 || status === 403) && !isProviderError && !skipAuthInterceptor) {
    interceptorHandlers.onUnauthorized?.(message);
  } else if (status === 402 && !isProviderError) {
    interceptorHandlers.onInsufficientCredits?.(data);
  }

  if (!silentError) {
    interceptorHandlers.onError?.(message);
  }

  const err = new Error(message);
  err.status = status;
  err.data = data;
  return err;
}

/**
 * Universal fetch wrapper for Fantasy AI API calls.
 * Automatically attaches stored JWT token and performs silent refresh-token rotation when expired.
 */
export async function apiRequest(
  endpoint,
  {
    method = 'GET',
    body = null,
    headers = {},
    skipAuthInterceptor = false,
    silentError = false,
    _retried = false,
  } = {}
) {
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  const config = {
    method,
    credentials: 'include',
    headers: buildHeaders(headers, !isFormData),
  };

  if (body) {
    config.body = isFormData ? body : JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, config);
  } catch {
    const err = new Error('Unable to reach Fantasy AI server. Please check if the backend is running.');
    if (!silentError) {
      interceptorHandlers.onError?.(err.message);
    }
    throw err;
  }

  let data;
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok) {
    const isProviderError = data?.source === 'provider';
    const canAttemptRefresh =
      (response.status === 401 || response.status === 403) &&
      !isProviderError &&
      !_retried &&
      !AUTH_NO_REFRESH_PATHS.has(endpoint) &&
      Boolean(getStoredRefreshToken());

    if (canAttemptRefresh) {
      try {
        await tryRefreshSession();
        return apiRequest(endpoint, {
          method,
          body,
          headers,
          skipAuthInterceptor,
          silentError,
          _retried: true,
        });
      } catch {
        // Fall through to normal 401/403 handling
      }
    }

    throw handleHttpError(response.status, data, { skipAuthInterceptor, silentError });
  }

  return data;
}

/**
 * ReadableStream SSE client for streaming AI responses token-by-token
 */
export async function streamSseRequest(
  endpoint,
  {
    method = 'POST',
    body = null,
    headers = {},
    signal,
    skipAuthInterceptor = false,
    silentError = false,
    onToken,
    onDone,
    onError,
    _retried = false,
  } = {}
) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method,
      credentials: 'include',
      headers: buildHeaders(headers, true),
      body: body ? JSON.stringify(body) : null,
      signal,
    });
  } catch (networkErr) {
    if (networkErr.name === 'AbortError') {
      throw networkErr;
    }
    const err = new Error('Unable to connect to streaming server.');
    if (!silentError) interceptorHandlers.onError?.(err.message);
    throw err;
  }

  if (!response.ok) {
    let errData;
    try {
      errData = await response.json();
    } catch {
      errData = {};
    }

    const isProviderError = errData?.source === 'provider';
    const canAttemptRefresh =
      (response.status === 401 || response.status === 403) &&
      !isProviderError &&
      !skipAuthInterceptor &&
      !_retried &&
      Boolean(getStoredRefreshToken());

    if (canAttemptRefresh) {
      try {
        await tryRefreshSession();
        return streamSseRequest(endpoint, {
          method,
          body,
          headers,
          signal,
          skipAuthInterceptor,
          silentError,
          onToken,
          onDone,
          onError,
          _retried: true,
        });
      } catch {
        // Fall through to error handler
      }
    }

    const err = handleHttpError(response.status, errData, {
      skipAuthInterceptor,
      silentError,
    });
    onError?.(err, errData);
    throw err;
  }

  if (!response.body) {
    throw new Error('Streaming is not supported in this browser.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let donePayload = null;

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data:')) continue;

        const payload = trimmed.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;

        let parsed;
        try {
          parsed = JSON.parse(payload);
        } catch {
          continue;
        }

        if (parsed.error) {
          const streamErr = new Error(parsed.error);
          streamErr.data = parsed;
          if (!silentError) interceptorHandlers.onError?.(streamErr.message);
          onError?.(streamErr, parsed);
          throw streamErr;
        }

        if (typeof parsed.token === 'string' || typeof parsed.text === 'string') {
          onToken?.(parsed.token ?? parsed.text);
        }

        if (parsed.done) {
          donePayload = parsed;
          onDone?.(parsed);
        }
      }
    }
  } finally {
    reader.releaseLock();
  }

  return donePayload;
}

// ── Auth, Profile & Password Recovery API Helpers ────────────────────────────

export async function googleSignInRequest(credential) {
  return apiRequest('/auth/google', {
    method: 'POST',
    body: { credential },
    skipAuthInterceptor: true,
    silentError: true,
  });
}

export async function requestPasswordReset(email) {
  return apiRequest('/auth/forgot-password', {
    method: 'POST',
    body: { email },
    skipAuthInterceptor: true,
    silentError: true,
  });
}

export async function resetPasswordWithToken(token, newPassword) {
  return apiRequest('/auth/reset-password', {
    method: 'POST',
    body: { token, newPassword },
    skipAuthInterceptor: true,
    silentError: true,
  });
}

export async function updateProfileRequest(payload) {
  return apiRequest('/auth/profile', {
    method: 'PUT',
    body: payload,
  });
}

export async function updatePasswordRequest(payload) {
  return apiRequest('/auth/password', {
    method: 'PUT',
    body: payload,
  });
}

export async function logoutSessionRequest(refreshToken) {
  return apiRequest('/auth/logout', {
    method: 'POST',
    body: refreshToken ? { refreshToken } : {},
    skipAuthInterceptor: true,
    silentError: true,
  });
}

// ── AI Provider Connection & Dynamic Model Discovery API Helpers ─────────────

export async function fetchConnections(options = {}) {
  return apiRequest('/connections', options);
}

export async function saveProviderApiKey(provider, apiKey) {
  return apiRequest(`/connections/${encodeURIComponent(provider)}/api-key`, {
    method: 'POST',
    body: { apiKey },
  });
}

export async function testProviderConnection(provider) {
  return apiRequest(`/connections/${encodeURIComponent(provider)}/test`, {
    method: 'POST',
  });
}

export async function disconnectProvider(provider) {
  return apiRequest(`/connections/${encodeURIComponent(provider)}`, {
    method: 'DELETE',
  });
}

export async function fetchAvailableModels(refresh = false, options = {}) {
  return apiRequest(`/models${refresh ? '?refresh=true' : ''}`, options);
}

// ── Chat Threads, Preferences, Projects, History & Analytics API Helpers ────

export async function fetchChatThreads(options = {}) {
  return apiRequest('/chat/threads', options);
}

export async function createChatThread(payload = {}) {
  return apiRequest('/chat/threads', {
    method: 'POST',
    body: payload,
  });
}

export async function fetchThreadMessages(threadId, options = {}) {
  return apiRequest(`/chat/threads/${encodeURIComponent(threadId)}/messages`, options);
}

export async function updateChatThread(threadId, payload) {
  return apiRequest(`/chat/threads/${encodeURIComponent(threadId)}`, {
    method: 'PATCH',
    body: payload,
  });
}

export async function deleteChatThread(threadId) {
  return apiRequest(`/chat/threads/${encodeURIComponent(threadId)}`, {
    method: 'DELETE',
  });
}

export async function fetchUserPreferences(options = {}) {
  return apiRequest('/auth/preferences', options);
}

export async function saveUserPreferences(payload) {
  return apiRequest('/auth/preferences', {
    method: 'PUT',
    body: payload,
  });
}

export async function updateProjectRequest(projectId, payload) {
  return apiRequest(`/projects/${encodeURIComponent(projectId)}`, {
    method: 'PUT',
    body: payload,
  });
}

export async function duplicateProjectRequest(projectId) {
  return apiRequest(`/projects/${encodeURIComponent(projectId)}/duplicate`, {
    method: 'POST',
  });
}

export async function deleteProjectRequest(projectId) {
  return apiRequest(`/projects/${encodeURIComponent(projectId)}`, {
    method: 'DELETE',
  });
}

export async function fetchGenerationHistory({ type = '', search = '', limit = 50, offset = 0 } = {}, options = {}) {
  const params = new URLSearchParams();
  if (type && type !== 'all') params.set('type', type);
  if (search) params.set('search', search);
  if (limit) params.set('limit', String(limit));
  if (offset) params.set('offset', String(offset));
  const qs = params.toString();
  return apiRequest(`/generate/history${qs ? `?${qs}` : ''}`, options);
}

export async function deleteGenerationRequest(generationId) {
  return apiRequest(`/generate/${encodeURIComponent(generationId)}`, {
    method: 'DELETE',
  });
}

export async function fetchAnalyticsSummary(options = {}) {
  return apiRequest('/analytics/summary', options);
}

export async function uploadAttachments(files) {
  const formData = new FormData();
  for (const file of files) {
    formData.append('files', file);
  }
  return apiRequest('/uploads', {
    method: 'POST',
    body: formData,
  });
}

// ── Media Studios & Waitlist API Helpers ─────────────────────────────────────

export async function generateImageRequest(payload) {
  return apiRequest('/generate/image', {
    method: 'POST',
    body: payload,
  });
}

export async function generateAudioRequest(payload) {
  return apiRequest('/generate/audio', {
    method: 'POST',
    body: payload,
  });
}

export async function generateVideoScriptRequest(payload) {
  return apiRequest('/generate/video-script', {
    method: 'POST',
    body: payload,
  });
}

export async function joinWaitlistRequest(email, plan = 'pro') {
  return apiRequest('/billing/waitlist', {
    method: 'POST',
    body: { email, plan },
    skipAuthInterceptor: true,
    silentError: true,
  });
}
