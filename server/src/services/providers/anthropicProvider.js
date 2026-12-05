import Anthropic from '@anthropic-ai/sdk';
import { normalizeProviderError, ProviderApiError } from './baseProvider.js';

const PROVIDER_ID = 'anthropic';

export function classifyAnthropicModel(rawModel) {
  const id = rawModel.id;
  const lower = id.toLowerCase();

  return {
    id,
    name: rawModel.display_name || id,
    provider: PROVIDER_ID,
    capabilities: {
      chat: true,
      streaming: true,
      vision: lower.includes('claude-3') || lower.includes('claude-4') || lower.includes('sonnet-4') || lower.includes('opus-4') || lower.includes('haiku-4'),
      jsonMode: true,
      reasoning: lower.includes('3-7') || lower.includes('4') || lower.includes('opus'),
    },
    created: rawModel.created_at || null,
  };
}

function defaultClientFactory(apiKey) {
  return new Anthropic({
    apiKey,
    timeout: 60000,
    maxRetries: 1,
  });
}

function formatAnthropicMessageContent(message) {
  const text = String(message?.content || '');
  const images = Array.isArray(message?.images) ? message.images : [];
  if (images.length === 0) return text;

  const blocks = [];
  for (const img of images) {
    if (img?.base64Data && img?.mimeType) {
      blocks.push({
        type: 'image',
        source: {
          type: 'base64',
          media_type: img.mimeType,
          data: img.base64Data,
        },
      });
    }
  }
  if (text) {
    blocks.push({ type: 'text', text });
  }
  return blocks.length > 0 ? blocks : text;
}

export function createAnthropicProvider(clientFactory = defaultClientFactory) {
  return {
    provider: PROVIDER_ID,

    async listModels(apiKey) {
      try {
        const client = clientFactory(apiKey);
        const page = await client.models.list({ limit: 50 });
        const rawModels = Array.isArray(page?.data) ? page.data : [];

        return rawModels
          .filter((m) => m?.id && m.id.toLowerCase().includes('claude'))
          .map(classifyAnthropicModel);
      } catch (err) {
        throw normalizeProviderError(PROVIDER_ID, err);
      }
    },

    async validateCredentials(apiKey) {
      if (!apiKey || typeof apiKey !== 'string' || !apiKey.trim()) {
        throw new ProviderApiError({
          message: 'Anthropic API key cannot be empty.',
          code: 'INVALID_KEY',
          statusCode: 422,
          provider: PROVIDER_ID,
          connectionStatus: 'invalid',
        });
      }
      const models = await this.listModels(apiKey.trim());
      return { valid: true, models };
    },

    async generateResponse(
      apiKey,
      { model, messages = [], systemPrompt = '', temperature = 0.7, maxTokens = 2048, expectJson = false }
    ) {
      try {
        const client = clientFactory(apiKey);
        const systemText = expectJson
          ? `${systemPrompt}\n\nCRITICAL: Respond ONLY with valid raw JSON. Do not include text or markdown outside the JSON object.`
          : systemPrompt;

        const response = await client.messages.create({
          model,
          max_tokens: maxTokens,
          temperature,
          ...(systemText ? { system: systemText } : {}),
          messages: messages.map((m) => ({
            role: m.role === 'assistant' ? 'assistant' : 'user',
            content: formatAnthropicMessageContent(m),
          })),
        });

        const text = (response.content || [])
          .filter((b) => b.type === 'text')
          .map((b) => b.text)
          .join('\n')
          .trim();

        return { text, modelUsed: model, provider: PROVIDER_ID };
      } catch (err) {
        throw normalizeProviderError(PROVIDER_ID, err, model);
      }
    },

    async streamResponse(
      apiKey,
      { model, messages = [], systemPrompt = '', temperature = 0.7, maxTokens = 2048, signal, onToken }
    ) {
      try {
        const client = clientFactory(apiKey);
        const stream = client.messages.stream(
          {
            model,
            max_tokens: maxTokens,
            temperature,
            ...(systemPrompt ? { system: systemPrompt } : {}),
            messages: messages.map((m) => ({
              role: m.role === 'assistant' ? 'assistant' : 'user',
              content: formatAnthropicMessageContent(m),
            })),
          },
          { signal }
        );

        let fullText = '';
        for await (const event of stream) {
          if (signal?.aborted) break;
          if (event.type === 'content_block_delta' && event.delta?.type === 'text_delta') {
            const delta = event.delta.text;
            if (delta) {
              fullText += delta;
              onToken?.(delta);
            }
          }
        }

        return { fullText, modelUsed: model, provider: PROVIDER_ID };
      } catch (err) {
        throw normalizeProviderError(PROVIDER_ID, err, model);
      }
    },
  };
}

export const anthropicProvider = createAnthropicProvider();
