import OpenAI from 'openai';
import { normalizeProviderError, ProviderApiError } from './baseProvider.js';

const PROVIDER_ID = 'deepseek';
const DEEPSEEK_BASE_URL = 'https://api.deepseek.com';

export function classifyDeepSeekModel(rawModel) {
  const id = rawModel.id;
  const lower = id.toLowerCase();
  const isReasoner = lower.includes('reasoner') || lower.includes('r1');

  return {
    id,
    name: id,
    provider: PROVIDER_ID,
    capabilities: {
      chat: true,
      streaming: true,
      vision: false,
      jsonMode: !isReasoner,
      reasoning: isReasoner,
    },
  };
}

function defaultClientFactory(apiKey) {
  return new OpenAI({
    apiKey,
    baseURL: DEEPSEEK_BASE_URL,
    timeout: 60000,
    maxRetries: 1,
  });
}

function stripReasoningTags(text) {
  if (!text) return '';
  return text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
}

export function createDeepSeekProvider(clientFactory = defaultClientFactory) {
  return {
    provider: PROVIDER_ID,

    async listModels(apiKey) {
      try {
        const client = clientFactory(apiKey);
        const page = await client.models.list();
        const rawModels = Array.isArray(page?.data) ? page.data : [];

        return rawModels
          .filter((m) => m?.id && m.id.toLowerCase().includes('deepseek'))
          .map(classifyDeepSeekModel);
      } catch (err) {
        throw normalizeProviderError(PROVIDER_ID, err);
      }
    },

    async validateCredentials(apiKey) {
      if (!apiKey || typeof apiKey !== 'string' || !apiKey.trim()) {
        throw new ProviderApiError({
          message: 'DeepSeek API key cannot be empty.',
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
        const isReasoner = String(model).toLowerCase().includes('reasoner') || String(model).toLowerCase().includes('r1');
        const formatted = [
          ...(systemPrompt
            ? [
                {
                  role: 'system',
                  content: expectJson
                    ? `${systemPrompt}\n\nCRITICAL: Respond ONLY with valid raw JSON.`
                    : systemPrompt,
                },
              ]
            : []),
          ...messages.map((m) => ({
            role: m.role === 'assistant' ? 'assistant' : 'user',
            content: String(m.content || ''),
          })),
        ];

        const params = {
          model,
          messages: formatted,
          max_tokens: maxTokens,
          ...(!isReasoner ? { temperature } : {}),
          ...(expectJson && !isReasoner ? { response_format: { type: 'json_object' } } : {}),
        };

        const completion = await client.chat.completions.create(params);
        const rawText = completion.choices?.[0]?.message?.content || '';
        const text = stripReasoningTags(rawText);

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
        const isReasoner = String(model).toLowerCase().includes('reasoner') || String(model).toLowerCase().includes('r1');
        const formatted = [
          ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
          ...messages.map((m) => ({
            role: m.role === 'assistant' ? 'assistant' : 'user',
            content: String(m.content || ''),
          })),
        ];

        const stream = await client.chat.completions.create(
          {
            model,
            messages: formatted,
            max_tokens: maxTokens,
            stream: true,
            ...(!isReasoner ? { temperature } : {}),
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

export const deepseekProvider = createDeepSeekProvider();
