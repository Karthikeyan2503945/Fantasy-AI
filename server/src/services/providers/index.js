import {
  PROVIDER_META,
  SUPPORTED_PROVIDERS,
  ProviderApiError,
} from './baseProvider.js';
import { openaiProvider } from './openaiProvider.js';
import { anthropicProvider } from './anthropicProvider.js';
import { geminiProvider } from './geminiProvider.js';
import { deepseekProvider } from './deepseekProvider.js';

const DEFAULT_ADAPTERS = {
  openai: openaiProvider,
  anthropic: anthropicProvider,
  gemini: geminiProvider,
  deepseek: deepseekProvider,
};

let activeAdapters = { ...DEFAULT_ADAPTERS };

export function assertSupportedProvider(provider) {
  const normalized = String(provider || '').trim().toLowerCase();
  if (!SUPPORTED_PROVIDERS.includes(normalized)) {
    throw new ProviderApiError({
      message: `Unsupported provider "${provider}". Supported providers are: ${SUPPORTED_PROVIDERS.join(', ')}.`,
      code: 'UNSUPPORTED_PROVIDER',
      statusCode: 400,
      provider: normalized || 'unknown',
    });
  }
  return normalized;
}

export function getProviderAdapter(provider) {
  const normalized = assertSupportedProvider(provider);
  return activeAdapters[normalized];
}

/**
 * Test helper: override provider adapters with mocks during automated tests
 */
export function setProviderAdaptersForTest(overrides = {}) {
  activeAdapters = { ...DEFAULT_ADAPTERS, ...overrides };
}

export function resetProviderAdapters() {
  activeAdapters = { ...DEFAULT_ADAPTERS };
}

export { PROVIDER_META, SUPPORTED_PROVIDERS, ProviderApiError };
