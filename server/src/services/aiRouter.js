import {
  markConnectionErrorStatus,
  resolveUserProviderAndModel,
} from './connectionService.js';
import { getProviderAdapter, ProviderApiError } from './providers/index.js';
import { redactSecrets } from '../utils/encryption.js';

/**
 * Extract and parse strict JSON from a model response, stripping markdown code fences if present.
 */
export function parseStrictJson(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new ProviderApiError({
      message: 'AI model returned an empty response when JSON was expected.',
      code: 'INVALID_RESPONSE',
      statusCode: 502,
    });
  }

  let cleaned = rawText.trim();

  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) {
    cleaned = fenceMatch[1].trim();
  }

  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const candidate = cleaned.slice(firstBrace, lastBrace + 1);
      try {
        return JSON.parse(candidate);
      } catch (innerErr) {
        throw new ProviderApiError({
          message: `AI model returned malformed JSON: ${innerErr.message}`,
          code: 'INVALID_RESPONSE',
          statusCode: 502,
        });
      }
    }
    throw new ProviderApiError({
      message: 'AI model did not return a valid JSON object.',
      code: 'INVALID_RESPONSE',
      statusCode: 502,
    });
  }
}

const VISION_SUPPORTED_PROVIDERS = new Set(['openai', 'anthropic', 'gemini']);

function applyAttachmentsToMessages(messages, attachments = [], resolved) {
  if (!Array.isArray(attachments) || attachments.length === 0) {
    return messages;
  }

  const textBlocks = [];
  const imageParts = [];

  for (const att of attachments) {
    if (!att || typeof att !== 'object') continue;
    if (att.kind === 'image' && att.base64Data && att.mimeType) {
      imageParts.push({ mimeType: att.mimeType, base64Data: att.base64Data, name: att.name });
    } else if (att.extractedText) {
      textBlocks.push(`[Attached File: ${att.name || 'document'}]\n${att.extractedText}\n[/Attached File]`);
    }
  }

  if (imageParts.length > 0 && !VISION_SUPPORTED_PROVIDERS.has(resolved.provider)) {
    throw new ProviderApiError({
      message: `Provider "${resolved.provider}" does not support image attachments. Switch to OpenAI, Anthropic Claude, or Google Gemini.`,
      code: 'UNSUPPORTED_ATTACHMENT',
      statusCode: 400,
      provider: resolved.provider,
    });
  }

  const cloned = messages.map((m) => ({ ...m }));
  let lastUserIdx = -1;
  for (let i = cloned.length - 1; i >= 0; i--) {
    if (cloned[i].role === 'user') {
      lastUserIdx = i;
      break;
    }
  }

  if (lastUserIdx === -1) return cloned;

  if (textBlocks.length > 0) {
    cloned[lastUserIdx].content = `${cloned[lastUserIdx].content || ''}\n\n${textBlocks.join('\n\n')}`.trim();
  }
  if (imageParts.length > 0) {
    cloned[lastUserIdx].images = [
      ...(Array.isArray(cloned[lastUserIdx].images) ? cloned[lastUserIdx].images : []),
      ...imageParts,
    ];
  }

  return cloned;
}

/**
 * Execute a non-streaming completion strictly using the authenticated user's connected BYOK credentials.
 * Never falls back to platform-owned API keys or another provider.
 */
export async function generateCompletion({
  userId,
  provider = null,
  modelId = null,
  messages = null,
  attachments = [],
  systemPrompt = '',
  userPrompt = '',
  temperature = 0.7,
  maxTokens = 2048,
  expectJson = false,
}) {
  if (!userId) {
    throw new ProviderApiError({
      message: 'Authentication is required to execute AI requests.',
      code: 'UNAUTHORIZED',
      statusCode: 401,
    });
  }

  const resolved = await resolveUserProviderAndModel(userId, { provider, modelId });
  const adapter = getProviderAdapter(resolved.provider);

  const baseMessages =
    Array.isArray(messages) && messages.length > 0
      ? messages
      : [{ role: 'user', content: userPrompt }];

  const normalizedMessages = applyAttachmentsToMessages(baseMessages, attachments, resolved);

  try {
    const result = await adapter.generateResponse(resolved.apiKey, {
      model: resolved.model,
      messages: normalizedMessages,
      systemPrompt,
      temperature,
      maxTokens,
      expectJson,
    });

    const parsedJson = expectJson ? parseStrictJson(result.text) : null;

    return {
      text: result.text,
      parsedJson,
      modelUsed: result.modelUsed || resolved.model,
      provider: resolved.provider,
    };
  } catch (err) {
    if (err?.connectionStatus) {
      await markConnectionErrorStatus(
        userId,
        resolved.provider,
        err.connectionStatus,
        redactSecrets(err.message, [resolved.apiKey])
      );
    }
    if (err instanceof ProviderApiError) {
      throw err;
    }
    throw new ProviderApiError({
      message: redactSecrets(err?.message || 'AI request failed', [resolved.apiKey]),
      code: 'PROVIDER_ERROR',
      statusCode: 502,
      provider: resolved.provider,
    });
  }
}

/**
 * Stream a chat completion strictly using the authenticated user's connected BYOK credentials.
 * Never falls back to platform-owned API keys or another provider.
 */
export async function streamChatCompletion({
  userId,
  provider = null,
  modelId = null,
  messages = [],
  attachments = [],
  systemPrompt = 'You are Fantasy AI, a creative and precise AI studio assistant.',
  temperature = 0.7,
  maxTokens = 2048,
  signal,
  onToken,
}) {
  if (!userId) {
    throw new ProviderApiError({
      message: 'Authentication is required to stream AI responses.',
      code: 'UNAUTHORIZED',
      statusCode: 401,
    });
  }

  const resolved = await resolveUserProviderAndModel(userId, { provider, modelId });
  const adapter = getProviderAdapter(resolved.provider);
  const preparedMessages = applyAttachmentsToMessages(messages, attachments, resolved);

  try {
    const result = await adapter.streamResponse(resolved.apiKey, {
      model: resolved.model,
      messages: preparedMessages,
      systemPrompt,
      temperature,
      maxTokens,
      signal,
      onToken,
    });

    return {
      fullText: result.fullText,
      modelUsed: result.modelUsed || resolved.model,
      provider: resolved.provider,
    };
  } catch (err) {
    if (err?.connectionStatus) {
      await markConnectionErrorStatus(
        userId,
        resolved.provider,
        err.connectionStatus,
        redactSecrets(err.message, [resolved.apiKey])
      );
    }
    if (err instanceof ProviderApiError) {
      throw err;
    }
    throw new ProviderApiError({
      message: redactSecrets(err?.message || 'Streaming request failed', [resolved.apiKey]),
      code: 'PROVIDER_ERROR',
      statusCode: 502,
      provider: resolved.provider,
    });
  }
}
