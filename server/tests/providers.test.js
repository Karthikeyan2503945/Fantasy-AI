import test from 'node:test';
import assert from 'node:assert/strict';
import { createOpenAIProvider } from '../src/services/providers/openaiProvider.js';
import { createAnthropicProvider } from '../src/services/providers/anthropicProvider.js';
import { createGeminiProvider } from '../src/services/providers/geminiProvider.js';
import { createDeepSeekProvider } from '../src/services/providers/deepseekProvider.js';
import { normalizeProviderError } from '../src/services/providers/baseProvider.js';

test('OpenAI adapter filters out non-chat models and annotates capabilities', async () => {
  const mockOpenAI = createOpenAIProvider(() => ({
    models: {
      list: async () => ({
        data: [
          { id: 'gpt-4o', created: 200 },
          { id: 'gpt-4o-mini', created: 190 },
          { id: 'o3-mini', created: 210 },
          { id: 'whisper-1', created: 100 },
          { id: 'tts-1', created: 100 },
          { id: 'dall-e-3', created: 100 },
          { id: 'text-embedding-3-large', created: 100 },
          { id: 'omni-moderation-latest', created: 100 },
          { id: 'gpt-3.5-turbo-instruct', created: 100 },
        ],
      }),
    },
  }));

  const res = await mockOpenAI.validateCredentials('sk-test-openai');
  assert.equal(res.valid, true);
  const ids = res.models.map((m) => m.id);
  assert.deepEqual(ids.sort(), ['gpt-4o', 'gpt-4o-mini', 'o3-mini']);

  const o3 = res.models.find((m) => m.id === 'o3-mini');
  assert.equal(o3.capabilities.reasoning, true);
  assert.equal(o3.capabilities.chat, true);
});

test('Anthropic adapter lists Claude models and streams messages', async () => {
  const mockAnthropic = createAnthropicProvider(() => ({
    models: {
      list: async () => ({
        data: [
          { id: 'claude-3-5-sonnet-latest', display_name: 'Claude 3.5 Sonnet' },
          { id: 'claude-3-5-haiku-latest', display_name: 'Claude 3.5 Haiku' },
        ],
      }),
    },
    messages: {
      stream: async function* () {
        yield { type: 'content_block_delta', delta: { type: 'text_delta', text: 'Hello ' } };
        yield { type: 'content_block_delta', delta: { type: 'text_delta', text: 'Claude!' } };
      },
    },
  }));

  const val = await mockAnthropic.validateCredentials('sk-ant-test');
  assert.equal(val.models.length, 2);
  assert.equal(val.models[0].provider, 'anthropic');

  const tokens = [];
  const streamRes = await mockAnthropic.streamResponse('sk-ant-test', {
    model: 'claude-3-5-sonnet-latest',
    messages: [{ role: 'user', content: 'Hi' }],
    onToken: (t) => tokens.push(t),
  });
  assert.equal(tokens.join(''), 'Hello Claude!');
  assert.equal(streamRes.fullText, 'Hello Claude!');
});

test('Gemini adapter discovers generateContent models and excludes embeddings/imagen using header auth', async () => {
  let capturedHeaders = null;
  let capturedUrl = '';
  const mockFetch = async (url, opts) => {
    capturedUrl = url;
    capturedHeaders = opts.headers;
    return {
      ok: true,
      json: async () => ({
        models: [
          {
            name: 'models/gemini-2.0-flash',
            displayName: 'Gemini 2.0 Flash',
            inputTokenLimit: 1048576,
            supportedGenerationMethods: ['generateContent', 'streamGenerateContent'],
          },
          {
            name: 'models/text-embedding-004',
            displayName: 'Embedding 004',
            supportedGenerationMethods: ['embedContent'],
          },
          {
            name: 'models/imagen-3.0-generate-002',
            displayName: 'Imagen 3',
            supportedGenerationMethods: ['predict'],
          },
        ],
      }),
    };
  };

  const mockGemini = createGeminiProvider(mockFetch);
  const res = await mockGemini.validateCredentials('AIzaTestGeminiKey12345');

  assert.ok(!capturedUrl.includes('AIzaTestGeminiKey12345'), 'Key must not appear in URL');
  assert.equal(capturedHeaders['x-goog-api-key'], 'AIzaTestGeminiKey12345');
  assert.equal(res.models.length, 1);
  assert.equal(res.models[0].id, 'gemini-2.0-flash');
  assert.equal(res.models[0].contextWindow, 1048576);
});

test('DeepSeek adapter discovers models and strips <think> blocks from deepseek-reasoner output', async () => {
  const mockDeepSeek = createDeepSeekProvider(() => ({
    models: {
      list: async () => ({
        data: [{ id: 'deepseek-chat' }, { id: 'deepseek-reasoner' }],
      }),
    },
    chat: {
      completions: {
        create: async () => ({
          choices: [
            {
              message: {
                content: '<think>Internal chain of thought</think>\nFinal clean answer.',
              },
            },
          ],
        }),
      },
    },
  }));

  const models = await mockDeepSeek.listModels('sk-ds-test');
  assert.equal(models.length, 2);
  const reasoner = models.find((m) => m.id === 'deepseek-reasoner');
  assert.equal(reasoner.capabilities.reasoning, true);

  const gen = await mockDeepSeek.generateResponse('sk-ds-test', {
    model: 'deepseek-reasoner',
    messages: [{ role: 'user', content: 'Explain' }],
  });
  assert.equal(gen.text, 'Final clean answer.');
});

test('normalizeProviderError classifies invalid, revoked, quota, rate limit, model, and timeout errors', () => {
  const invalid = normalizeProviderError('openai', { status: 401, message: 'Incorrect API key sk-secret1234567890' });
  assert.equal(invalid.code, 'INVALID_KEY');
  assert.equal(invalid.connectionStatus, 'invalid');
  assert.ok(!invalid.message.includes('sk-secret1234567890'));

  const revoked = normalizeProviderError('anthropic', { status: 401, message: 'This API key has been revoked' });
  assert.equal(revoked.code, 'REVOKED_KEY');
  assert.equal(revoked.connectionStatus, 'revoked');

  const quota = normalizeProviderError('openai', { status: 429, message: 'You exceeded your current quota / insufficient_quota' });
  assert.equal(quota.code, 'INSUFFICIENT_PROVIDER_CREDITS');
  assert.equal(quota.statusCode, 402);

  const rate = normalizeProviderError('gemini', { status: 429, message: 'Rate limit exceeded' });
  assert.equal(rate.code, 'RATE_LIMITED');
  assert.equal(rate.statusCode, 429);

  const timeout = normalizeProviderError('deepseek', { code: 'ETIMEDOUT', message: 'Request timed out' });
  assert.equal(timeout.code, 'TIMEOUT');
  assert.equal(timeout.statusCode, 504);

  const unsupported = normalizeProviderError('openai', { status: 404, message: 'model_not_found' }, 'gpt-99');
  assert.equal(unsupported.code, 'UNSUPPORTED_MODEL');
  assert.equal(unsupported.statusCode, 400);
});
