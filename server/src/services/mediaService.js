import OpenAI from 'openai';
import { getDecryptedProviderCredential, markConnectionErrorStatus } from './connectionService.js';
import { normalizeProviderError, ProviderApiError } from './providers/baseProvider.js';
import { redactSecrets } from '../utils/encryption.js';

const OPENAI_IMAGE_SIZES = new Set(['1024x1024', '1792x1024', '1024x1792']);
const OPENAI_VOICES = new Set(['alloy', 'echo', 'onyx', 'nova']);

let customMediaHandlers = null;

export function setMediaHandlersForTest(handlers) {
  customMediaHandlers = handlers;
}

export function resetMediaHandlersForTest() {
  customMediaHandlers = null;
}

function mapAspectToOpenAISize(aspectOrSize) {
  if (OPENAI_IMAGE_SIZES.has(aspectOrSize)) return aspectOrSize;
  if (aspectOrSize === '16:9') return '1792x1024';
  if (aspectOrSize === '9:16') return '1024x1792';
  return '1024x1024';
}

function mapAspectToGeminiRatio(aspectOrSize) {
  if (aspectOrSize === '16:9' || aspectOrSize === '1792x1024') return '16:9';
  if (aspectOrSize === '9:16' || aspectOrSize === '1024x1792') return '9:16';
  return '1:1';
}

async function resolveMediaCredential(userId, allowedProviders, preferredProvider = null, unsupportedMessage = '') {
  const cleanPreferred = preferredProvider ? String(preferredProvider).trim().toLowerCase() : null;

  if (cleanPreferred && !allowedProviders.includes(cleanPreferred)) {
    throw new ProviderApiError({
      message: unsupportedMessage,
      code: 'UNSUPPORTED_CAPABILITY',
      statusCode: 400,
      provider: cleanPreferred,
    });
  }

  const candidates = cleanPreferred
    ? [cleanPreferred]
    : [...allowedProviders];

  let lastNotConnected = null;
  for (const candidate of candidates) {
    try {
      return await getDecryptedProviderCredential(userId, candidate);
    } catch (err) {
      if (err?.code === 'INVALID_KEY' || err?.code === 'REVOKED_KEY') {
        throw err;
      }
      lastNotConnected = err;
    }
  }

  throw new ProviderApiError({
    message: unsupportedMessage || lastNotConnected?.message || 'Required AI provider is not connected.',
    code: 'PROVIDER_NOT_CONNECTED',
    statusCode: 403,
    provider: candidates[0],
    connectionStatus: 'disconnected',
  });
}

/**
 * Generate an image using the authenticated user's connected OpenAI or Gemini BYOK key.
 * Rejects Anthropic / DeepSeek with a clear 400/403 capability error.
 */
export async function generateImageWithByok({
  userId,
  prompt,
  provider = null,
  aspect = '1:1',
}) {
  const cleanPrompt = String(prompt || '').trim();
  const resolved = await resolveMediaCredential(
    userId,
    ['openai', 'gemini'],
    provider,
    'Image generation requires a connected OpenAI (DALL-E 3) or Google Gemini (Imagen) API key. Anthropic Claude and DeepSeek do not support image generation.'
  );

  try {
    if (customMediaHandlers?.generateImage) {
      return await customMediaHandlers.generateImage({
        provider: resolved.provider,
        apiKey: resolved.apiKey,
        prompt: cleanPrompt,
        aspect,
      });
    }

    if (resolved.provider === 'openai') {
      const size = mapAspectToOpenAISize(aspect);
      const client = new OpenAI({
        apiKey: resolved.apiKey,
        baseURL: 'https://api.openai.com/v1',
        timeout: 60000,
      });

      const result = await client.images.generate({
        model: 'dall-e-3',
        prompt: cleanPrompt,
        n: 1,
        size,
        response_format: 'b64_json',
      });

      const first = result?.data?.[0];
      const imageUrl = first?.b64_json
        ? `data:image/png;base64,${first.b64_json}`
        : first?.url;

      if (!imageUrl) {
        throw new Error('OpenAI returned an empty image payload.');
      }

      return {
        imageUrl,
        provider: 'openai',
        modelUsed: 'dall-e-3',
        size,
        revisedPrompt: first?.revised_prompt || cleanPrompt,
      };
    }

    // Gemini Imagen 3
    const aspectRatio = mapAspectToGeminiRatio(aspect);
    const response = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': resolved.apiKey,
        },
        body: JSON.stringify({
          instances: [{ prompt: cleanPrompt }],
          parameters: {
            sampleCount: 1,
            aspectRatio,
          },
        }),
        signal: AbortSignal.timeout(60000),
      }
    );

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}));
      const msg = errBody?.error?.message || `Gemini Imagen returned HTTP ${response.status}`;
      const apiErr = new Error(msg);
      apiErr.status = response.status;
      throw apiErr;
    }

    const data = await response.json();
    const b64 = data?.predictions?.[0]?.bytesBase64Encoded;
    const mime = data?.predictions?.[0]?.mimeType || 'image/png';
    if (!b64) {
      throw new Error('Gemini Imagen returned no image bytes.');
    }

    return {
      imageUrl: `data:${mime};base64,${b64}`,
      provider: 'gemini',
      modelUsed: 'imagen-3.0-generate-002',
      size: aspectRatio,
      revisedPrompt: cleanPrompt,
    };
  } catch (err) {
    const normalized = normalizeProviderError(
      resolved.provider,
      {
        ...err,
        message: redactSecrets(err?.message || 'Image generation failed', [resolved.apiKey]),
      },
      resolved.provider === 'openai' ? 'dall-e-3' : 'imagen-3.0-generate-002'
    );

    if (normalized.connectionStatus) {
      await markConnectionErrorStatus(
        userId,
        resolved.provider,
        normalized.connectionStatus,
        redactSecrets(normalized.message, [resolved.apiKey])
      );
    }

    throw normalized;
  }
}

/**
 * Generate speech audio using the user's connected OpenAI BYOK key (/v1/audio/speech).
 */
export async function generateAudioWithByok({
  userId,
  text,
  voice = 'alloy',
  speed = 1.0,
}) {
  const cleanVoice = String(voice || 'alloy').trim().toLowerCase();
  if (!OPENAI_VOICES.has(cleanVoice)) {
    throw new ProviderApiError({
      message: `Unsupported voice "${voice}". Choose one of: alloy, echo, onyx, nova.`,
      code: 'INVALID_VOICE',
      statusCode: 400,
      provider: 'openai',
    });
  }

  const resolved = await resolveMediaCredential(
    userId,
    ['openai'],
    'openai',
    'Audio synthesis requires a connected OpenAI API key for OpenAI Text-to-Speech (tts-1).'
  );

  try {
    if (customMediaHandlers?.generateAudio) {
      return await customMediaHandlers.generateAudio({
        provider: 'openai',
        apiKey: resolved.apiKey,
        text,
        voice: cleanVoice,
        speed,
      });
    }

    const clampedSpeed = Math.min(Math.max(Number(speed) || 1.0, 0.5), 2.0);
    const response = await fetch('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resolved.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'tts-1',
        input: String(text || '').trim(),
        voice: cleanVoice,
        response_format: 'mp3',
        speed: clampedSpeed,
      }),
      signal: AbortSignal.timeout(60000),
    });

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}));
      const msg = errBody?.error?.message || `OpenAI TTS returned HTTP ${response.status}`;
      const apiErr = new Error(msg);
      apiErr.status = response.status;
      throw apiErr;
    }

    const arrayBuf = await response.arrayBuffer();
    const base64Audio = Buffer.from(arrayBuf).toString('base64');

    return {
      audioUrl: `data:audio/mpeg;base64,${base64Audio}`,
      mimeType: 'audio/mpeg',
      provider: 'openai',
      modelUsed: 'tts-1',
      voice: cleanVoice,
    };
  } catch (err) {
    const normalized = normalizeProviderError(
      'openai',
      {
        ...err,
        message: redactSecrets(err?.message || 'Audio synthesis failed', [resolved.apiKey]),
      },
      'tts-1'
    );

    if (normalized.connectionStatus) {
      await markConnectionErrorStatus(
        userId,
        'openai',
        normalized.connectionStatus,
        redactSecrets(normalized.message, [resolved.apiKey])
      );
    }

    throw normalized;
  }
}
