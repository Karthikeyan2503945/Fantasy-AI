import { redactSecrets } from '../../utils/encryption.js';

export const PROVIDER_META = {
  openai: {
    id: 'openai',
    label: 'OpenAI',
    keyPlaceholder: 'sk-proj-...',
    docsUrl: 'https://platform.openai.com/api-keys',
    billingNotice: 'API usage is billed directly to your OpenAI API account.',
  },
  anthropic: {
    id: 'anthropic',
    label: 'Anthropic Claude',
    keyPlaceholder: 'sk-ant-api03-...',
    docsUrl: 'https://console.anthropic.com/settings/keys',
    billingNotice: 'API usage is billed directly to your Anthropic Console account.',
  },
  gemini: {
    id: 'gemini',
    label: 'Google Gemini',
    keyPlaceholder: 'AIza...',
    docsUrl: 'https://aistudio.google.com/app/apikey',
    billingNotice: 'API usage is billed directly to your Google AI Studio / Cloud account.',
  },
  deepseek: {
    id: 'deepseek',
    label: 'DeepSeek',
    keyPlaceholder: 'sk-...',
    docsUrl: 'https://platform.deepseek.com/api_keys',
    billingNotice: 'API usage is billed directly to your DeepSeek API account.',
  },
};

export const SUPPORTED_PROVIDERS = Object.keys(PROVIDER_META);

export class ProviderApiError extends Error {
  constructor({
    message,
    code = 'PROVIDER_ERROR',
    statusCode = 502,
    provider = 'unknown',
    connectionStatus = null,
  }) {
    super(redactSecrets(message));
    this.name = 'ProviderApiError';
    this.source = 'provider';
    this.code = code;
    this.statusCode = statusCode;
    this.provider = provider;
    this.connectionStatus = connectionStatus;
  }
}

/**
 * Normalize upstream provider errors into safe, user-friendly ProviderApiError instances.
 * Never exposes raw credentials, API keys, or upstream authorization headers.
 */
export function normalizeProviderError(provider, error, model = '') {
  if (error instanceof ProviderApiError) {
    return error;
  }

  const label = PROVIDER_META[provider]?.label || provider;
  const httpStatus = error?.status ?? error?.statusCode ?? error?.response?.status ?? null;
  const rawMessage = redactSecrets(
    error?.error?.message || error?.message || String(error || '')
  );
  const lower = rawMessage.toLowerCase();
  const errCode = String(error?.code || error?.error?.code || '').toLowerCase();

  // Abort / client disconnect
  if (error?.name === 'AbortError' && !lower.includes('timeout')) {
    return new ProviderApiError({
      message: `${label} stream was interrupted or cancelled.`,
      code: 'STREAM_INTERRUPTED',
      statusCode: 499,
      provider,
    });
  }

  // Timeout errors
  if (
    lower.includes('timeout') ||
    lower.includes('timed out') ||
    errCode === 'etimedout' ||
    errCode === 'und_err_connect_timeout' ||
    httpStatus === 408 ||
    httpStatus === 504
  ) {
    return new ProviderApiError({
      message: `${label} request timed out. Please try again.`,
      code: 'TIMEOUT',
      statusCode: 504,
      provider,
    });
  }

  // Provider billing / insufficient quota / credits (check before generic 429/401)
  if (
    httpStatus === 402 ||
    lower.includes('insufficient_quota') ||
    lower.includes('insufficient balance') ||
    lower.includes('credit balance is too low') ||
    lower.includes('exceeded your current quota') ||
    lower.includes('billing') ||
    lower.includes('quota exceeded')
  ) {
    return new ProviderApiError({
      message: `Your ${label} API account has insufficient credits or quota. Check your ${label} billing dashboard.`,
      code: 'INSUFFICIENT_PROVIDER_CREDITS',
      statusCode: 402,
      provider,
    });
  }

  // Revoked / disabled credentials
  if (
    (httpStatus === 401 || httpStatus === 403) &&
    (lower.includes('revoked') ||
      lower.includes('disabled') ||
      lower.includes('deactivated') ||
      lower.includes('expired'))
  ) {
    return new ProviderApiError({
      message: `Your ${label} API key has been revoked or expired. Please replace it in AI Connections.`,
      code: 'REVOKED_KEY',
      statusCode: 422,
      provider,
      connectionStatus: 'revoked',
    });
  }

  // Invalid API key / authentication failure
  if (
    httpStatus === 401 ||
    errCode === 'invalid_api_key' ||
    lower.includes('invalid api key') ||
    lower.includes('api key not valid') ||
    lower.includes('api_key_invalid') ||
    lower.includes('incorrect api key') ||
    lower.includes('authentication_error') ||
    lower.includes('invalid x-api-key') ||
    lower.includes('unauthorized')
  ) {
    return new ProviderApiError({
      message: `Invalid ${label} API key. Verify your credentials in AI Connections.`,
      code: 'INVALID_KEY',
      statusCode: 422,
      provider,
      connectionStatus: 'invalid',
    });
  }

  // Permission denied
  if (
    httpStatus === 403 ||
    lower.includes('permission denied') ||
    lower.includes('permission_denied') ||
    lower.includes('not allowed') ||
    lower.includes('forbidden')
  ) {
    return new ProviderApiError({
      message: `${label} denied permission for this request or model. Check your API key permissions.`,
      code: 'PERMISSION_DENIED',
      statusCode: 403,
      provider,
    });
  }

  // Rate limits
  if (httpStatus === 429 || errCode === 'rate_limit_exceeded' || lower.includes('rate limit')) {
    return new ProviderApiError({
      message: `${label} rate limit reached. Please wait a moment and try again.`,
      code: 'RATE_LIMITED',
      statusCode: 429,
      provider,
    });
  }

  // Unsupported or unavailable model
  if (
    httpStatus === 404 ||
    errCode === 'model_not_found' ||
    lower.includes('model_not_found') ||
    lower.includes('does not exist') ||
    lower.includes('unsupported model') ||
    (httpStatus === 400 && lower.includes('model'))
  ) {
    return new ProviderApiError({
      message: `Model${model ? ` "${model}"` : ''} is unsupported or unavailable for your ${label} API key.`,
      code: 'UNSUPPORTED_MODEL',
      statusCode: 400,
      provider,
    });
  }

  // Provider outage / network failure
  if (
    httpStatus >= 500 ||
    errCode === 'econnrefused' ||
    errCode === 'enotfound' ||
    lower.includes('fetch failed') ||
    lower.includes('overloaded')
  ) {
    return new ProviderApiError({
      message: `${label} is temporarily unavailable. Please try again shortly.`,
      code: 'PROVIDER_UNAVAILABLE',
      statusCode: 503,
      provider,
    });
  }

  return new ProviderApiError({
    message: rawMessage || `${label} request failed.`,
    code: 'PROVIDER_ERROR',
    statusCode: httpStatus && httpStatus >= 400 && httpStatus < 600 ? httpStatus : 502,
    provider,
  });
}
