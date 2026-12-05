import OpenAI from 'openai';
import { normalizeProviderError, ProviderApiError } from './baseProvider.js';

const PROVIDER_ID = 'openai';

const EXCLUDED_MODEL_PATTERNS = [
  /embedding/i,
  /whisper/i,
  /tts/i,
  /dall-e/i,
  /moderation/i,
  /babbage/i,
  /davinci/i,
  /curie/i,
  /^ada/i,
  /sora/i,
  /realtime/i,
  /transcribe/i,
  /-audio/i,
  /-instruct/i,
  /image/i,
  /search-preview/i,
];

const CHAT_MODEL_ALLOW_PATTERN = /^(gpt-|o1|o3|o4|chatgpt-)/i;

export function isCompatibleOpenAIChatModel(modelId) {
  if (!modelId || typeof modelId !== 'string') return false;
  if (EXCLUDED_MODEL_PATTERNS.some((rx) => rx.test(modelId))) return false;
  return CHAT_MODEL_ALLOW_PATTERN.test(modelId);
}

export function classifyOpenAIModel(rawModel) {
  const id = rawModel.id;
  const lower = id.toLowerCase();
  const isReasoning = /^o[134]/i.test(lower);
  const supportsVision =
    lower.includes('gpt-4o') ||
    lower.includes('gpt-4.1') ||
    lower.includes('gpt-4.5') ||
    lower.includes('gpt-5') ||
    lower.includes('gpt-4-turbo') ||
    lower.includes('vision') ||
    /^o[134]/i.test(lower);

  return {
    id,
    name: id,
    provider: PROVIDER_ID,
    capabilities: {
      chat: true,
      streaming: true,
      vision: supportsVision,
      jsonMode: !lower.startsWith('o1-mini') && !lower.startsWith('o1-preview'),
      reasoning: isReasoning,
    },
    created: rawModel.created || null,
  };
}

function defaultClientFactory(apiKey) {
  return new OpenAI({
    apiKey,
    baseURL: 'https://api.openai.com/v1',
    timeout: 60000,
    maxRetries: 1,
  });
}

function formatOpenAIMessageContent(message) {
  const text = String(message?.content || '');
  const images = Array.isArray(message?.images) ? message.images : [];
  if (images.length === 0) return text;

  const parts = [];
  if (text) parts.push({ type: 'text', text });
  for (const img of images) {
    if (img?.base64Data && img?.mimeType) {
      parts.push({
        type: 'image_url',
        image_url: { url: `data:${img.mimeType};base64,${img.base64Data}` },
      });
    }
  }
  return parts.length > 0 ? parts : text;
}

export function createOpenAIProvider(clientFactory = defaultClientFactory) {
  return {
    provider: PROVIDER_ID,

    async listModels(apiKey) {
      try {
        const client = clientFactory(apiKey);
        const page = await client.models.list();
        const rawModels = Array.isArray(page?.data) ? page.data : [];

        const compatible = rawModels
          .filter((m) => isCompatibleOpenAIChatModel(m.id))
          .map(classifyOpenAIModel)
          .sort((a, b) => (b.created || 0) - (a.created || 0));

        return compatible;
      } catch (err) {
        throw normalizeProviderError(PROVIDER_ID, err);
      }
    },

    async validateCredentials(apiKey) {
      if (!apiKey || typeof apiKey !== 'string' || !apiKey.trim()) {
        throw new ProviderApiError({
          message: 'OpenAI API key cannot be empty.',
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
        const formatted = [
          ...(systemPrompt
            ? [
                {
                  role: 'system',
                  content: expectJson
                    ? `${systemPrompt}\n\nCRITICAL: Respond ONLY with a valid JSON object.`
                    : systemPrompt,
                },
              ]
            : []),
          ...messages.map((m) => ({
            role: m.role === 'assistant' ? 'assistant' : 'user',
            content: formatOpenAIMessageContent(m),
          })),
        ];

        const isReasoning = /^o[134]/i.test(model);
        const params = {
          model,
          messages: formatted,
          ...(isReasoning ? { max_completion_tokens: maxTokens } : { max_tokens: maxTokens, temperature }),
          ...(expectJson && !isReasoning ? { response_format: { type: 'json_object' } } : {}),
        };

        let completion;
        try {
          completion = await client.chat.completions.create(params);
        } catch (err) {
          if (params.response_format && err?.status === 400) {
            delete params.response_format;
            completion = await client.chat.completions.create(params);
          } else {
            throw err;
          }
        }

        const text = completion.choices?.[0]?.message?.content?.trim() || '';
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
        const formatted = [
          ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
          ...messages.map((m) => ({
            role: m.role === 'assistant' ? 'assistant' : 'user',
            content: formatOpenAIMessageContent(m),
          })),
        ];

        const isReasoning = /^o[134]/i.test(model);
        const stream = await client.chat.completions.create(
          {
            model,
            messages: formatted,
            stream: true,
            ...(isReasoning ? { max_completion_tokens: maxTokens } : { max_tokens: maxTokens, temperature }),
          },
          { signal }
        );

        let fullText = '';
        for await (const chunk of stream) {
          if (signal?.aborted) break;
          const delta = chunk.choices?.[0]?.delta?.content || '';
          if (delta) {
            fullText += delta;
            onToken?.(delta);
          }
        }

        return { fullText, modelUsed: model, provider: PROVIDER_ID };
      } catch (err) {
        throw normalizeProviderError(PROVIDER_ID, err, model);
      }
    },
  };
}

export const openaiProvider = createOpenAIProvider();
