import { normalizeProviderError, ProviderApiError } from './baseProvider.js';

const PROVIDER_ID = 'gemini';
const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';

const EXCLUDED_GEMINI_PATTERNS = [
  /embedding/i,
  /^aqa/i,
  /imagen/i,
  /veo/i,
  /tts/i,
  /native-audio/i,
  /robotics/i,
  /computer-use/i,
];

export function isCompatibleGeminiChatModel(rawModel) {
  const id = (rawModel?.name || '').replace(/^models\//, '');
  if (!id) return false;
  if (EXCLUDED_GEMINI_PATTERNS.some((rx) => rx.test(id))) return false;
  const methods = rawModel?.supportedGenerationMethods || [];
  return Array.isArray(methods) && methods.includes('generateContent');
}

export function classifyGeminiModel(rawModel) {
  const id = (rawModel.name || '').replace(/^models\//, '');
  const lower = id.toLowerCase();
  const methods = rawModel.supportedGenerationMethods || [];

  return {
    id,
    name: rawModel.displayName || id,
    provider: PROVIDER_ID,
    contextWindow: rawModel.inputTokenLimit || null,
    capabilities: {
      chat: true,
      streaming: methods.includes('streamGenerateContent') || true,
      vision: lower.includes('gemini'),
      jsonMode: lower.includes('gemini'),
      reasoning: lower.includes('2.5') || lower.includes('thinking') || lower.includes('pro'),
    },
  };
}

async function parseGeminiError(response) {
  let errJson = {};
  try {
    errJson = await response.json();
  } catch {
    errJson = {};
  }
  const message = errJson?.error?.message || `Gemini API returned HTTP ${response.status}`;
  const err = new Error(message);
  err.status = response.status;
  err.code = errJson?.error?.status || '';
  return err;
}

function buildGeminiPayload({ messages = [], systemPrompt = '', temperature = 0.7, maxTokens = 2048, expectJson = false }) {
  const contents = messages.map((m) => {
    const parts = [];
    const text = String(m.content || '');
    if (text) parts.push({ text });
    if (Array.isArray(m.images)) {
      for (const img of m.images) {
        if (img?.base64Data && img?.mimeType) {
          parts.push({
            inlineData: {
              mimeType: img.mimeType,
              data: img.base64Data,
            },
          });
        }
      }
    }
    return {
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: parts.length > 0 ? parts : [{ text: '' }],
    };
  });

  const payload = {
    contents,
    generationConfig: {
      temperature,
      maxOutputTokens: maxTokens,
      ...(expectJson ? { responseMimeType: 'application/json' } : {}),
    },
  };

  if (systemPrompt) {
    payload.systemInstruction = {
      parts: [
        {
          text: expectJson
            ? `${systemPrompt}\n\nCRITICAL: Respond ONLY with valid JSON.`
            : systemPrompt,
        },
      ],
    };
  }

  return payload;
}

export function createGeminiProvider(fetchImpl = fetch) {
  return {
    provider: PROVIDER_ID,

    async listModels(apiKey) {
      try {
        const response = await fetchImpl(`${GEMINI_BASE_URL}/models?pageSize=100`, {
          method: 'GET',
          headers: {
            'x-goog-api-key': apiKey,
          },
          signal: AbortSignal.timeout(20000),
        });

        if (!response.ok) {
          throw await parseGeminiError(response);
        }

        const data = await response.json();
        const rawModels = Array.isArray(data?.models) ? data.models : [];

        return rawModels
          .filter(isCompatibleGeminiChatModel)
          .map(classifyGeminiModel);
      } catch (err) {
        throw normalizeProviderError(PROVIDER_ID, err);
      }
    },

    async validateCredentials(apiKey) {
      if (!apiKey || typeof apiKey !== 'string' || !apiKey.trim()) {
        throw new ProviderApiError({
          message: 'Google Gemini API key cannot be empty.',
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
      const cleanModel = String(model || '').replace(/^models\//, '');
      try {
        const response = await fetchImpl(
          `${GEMINI_BASE_URL}/models/${encodeURIComponent(cleanModel)}:generateContent`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': apiKey,
            },
            body: JSON.stringify(
              buildGeminiPayload({ messages, systemPrompt, temperature, maxTokens, expectJson })
            ),
            signal: AbortSignal.timeout(60000),
          }
        );

        if (!response.ok) {
          throw await parseGeminiError(response);
        }

        const data = await response.json();
        const parts = data?.candidates?.[0]?.content?.parts || [];
        const text = parts.map((p) => p.text || '').join('').trim();

        return { text, modelUsed: cleanModel, provider: PROVIDER_ID };
      } catch (err) {
        throw normalizeProviderError(PROVIDER_ID, err, cleanModel);
      }
    },

    async streamResponse(
      apiKey,
      { model, messages = [], systemPrompt = '', temperature = 0.7, maxTokens = 2048, signal, onToken }
    ) {
      const cleanModel = String(model || '').replace(/^models\//, '');
      try {
        const response = await fetchImpl(
          `${GEMINI_BASE_URL}/models/${encodeURIComponent(cleanModel)}:streamGenerateContent?alt=sse`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': apiKey,
            },
            body: JSON.stringify(
              buildGeminiPayload({ messages, systemPrompt, temperature, maxTokens, expectJson: false })
            ),
            signal,
          }
        );

        if (!response.ok) {
          throw await parseGeminiError(response);
        }

        if (!response.body) {
          throw new Error('Gemini streaming body unavailable.');
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let buffer = '';
        let fullText = '';

        try {
          while (true) {
            const { value, done } = await reader.read();
            if (done || signal?.aborted) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split(/\r?\n/);
            buffer = lines.pop() ?? '';

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed || !trimmed.startsWith('data:')) continue;
              const jsonText = trimmed.slice(5).trim();
              if (!jsonText || jsonText === '[DONE]') continue;

              let chunk;
              try {
                chunk = JSON.parse(jsonText);
              } catch {
                continue;
              }

              const parts = chunk?.candidates?.[0]?.content?.parts || [];
              for (const part of parts) {
                if (part?.text) {
                  fullText += part.text;
                  onToken?.(part.text);
                }
              }
            }
          }
        } finally {
          reader.releaseLock();
        }

        return { fullText, modelUsed: cleanModel, provider: PROVIDER_ID };
      } catch (err) {
        throw normalizeProviderError(PROVIDER_ID, err, cleanModel);
      }
    },
  };
}

export const geminiProvider = createGeminiProvider();
