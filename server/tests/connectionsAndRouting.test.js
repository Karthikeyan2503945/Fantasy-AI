import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/server.js';
import { resetDbForTest, setDbForTest } from '../src/config/db.js';
import {
  ProviderApiError,
  resetProviderAdapters,
  setProviderAdaptersForTest,
} from '../src/services/providers/index.js';

const USER_A = '11111111-1111-4111-8111-111111111111';
const USER_B = '22222222-2222-4222-8222-222222222222';
const JWT_SECRET = 'test_jwt_secret_for_automated_suite';

function signToken(userId, username) {
  return jwt.sign({ id: userId, username, email: `${username}@fantasy-ai.app` }, JWT_SECRET);
}

function createInMemoryDb() {
  const connections = new Map(); // key: `${userId}:${provider}:${authType}`
  const projects = [];
  const generations = [];

  async function runQuery(sql, params = []) {
    const normalized = sql.replace(/\s+/g, ' ').trim();

    // List user connections
    if (normalized.startsWith('SELECT id, user_id, provider, auth_type, masked_key, status') && normalized.includes('FROM provider_connections')) {
      const userId = params[0];
      const rows = [...connections.values()].filter((c) => c.user_id === userId);
      return { rows, rowCount: rows.length };
    }

    // List connected rows for models / resolution
    if (normalized.startsWith('SELECT id, user_id, provider, auth_type, encrypted_credentials, status, discovered_models FROM provider_connections WHERE user_id = $1 AND status =')) {
      const userId = params[0];
      const rows = [...connections.values()].filter(
        (c) => c.user_id === userId && c.status === 'connected'
      );
      return { rows, rowCount: rows.length };
    }

    if (normalized.startsWith('SELECT provider, discovered_models FROM provider_connections WHERE user_id = $1 AND status =')) {
      const userId = params[0];
      const rows = [...connections.values()].filter(
        (c) => c.user_id === userId && c.status === 'connected'
      );
      return { rows, rowCount: rows.length };
    }

    // Get specific connection with encrypted_credentials
    if (normalized.startsWith('SELECT') && normalized.includes('FROM provider_connections') && normalized.includes('AND provider = $2 AND auth_type = \'api_key\'')) {
      const [userId, provider] = params;
      const row = connections.get(`${userId}:${provider}:api_key`);
      return { rows: row ? [row] : [], rowCount: row ? 1 : 0 };
    }

    // Upsert provider connection
    if (normalized.startsWith('INSERT INTO provider_connections')) {
      const [userId, provider, encryptedCredentials, maskedKey, modelsJson] = params;
      const key = `${userId}:${provider}:api_key`;
      const existing = connections.get(key);
      const row = {
        id: existing?.id || crypto.randomUUID(),
        user_id: userId,
        provider,
        auth_type: 'api_key',
        encrypted_credentials: encryptedCredentials,
        masked_key: maskedKey,
        status: 'connected',
        last_validated_at: new Date().toISOString(),
        last_error: null,
        discovered_models: JSON.parse(modelsJson),
        created_at: existing?.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      connections.set(key, row);
      return { rows: [row], rowCount: 1 };
    }

    // Update connection status on test / runtime error
    if (normalized.startsWith('UPDATE provider_connections SET status = \'connected\'')) {
      const [id, userId, modelsJson] = params;
      for (const row of connections.values()) {
        if (row.id === id && row.user_id === userId) {
          row.status = 'connected';
          row.last_validated_at = new Date().toISOString();
          row.last_error = null;
          row.discovered_models = JSON.parse(modelsJson);
          return { rows: [row], rowCount: 1 };
        }
      }
      return { rows: [], rowCount: 0 };
    }

    if (normalized.startsWith('UPDATE provider_connections SET status = $3')) {
      const [arg1, arg2, status, lastError] = params;
      for (const row of connections.values()) {
        if ((row.id === arg1 && row.user_id === arg2) || (row.user_id === arg1 && row.provider === arg2)) {
          row.status = status;
          row.last_error = lastError;
          return { rows: [row], rowCount: 1 };
        }
      }
      return { rows: [], rowCount: 0 };
    }

    // Delete connection
    if (normalized.startsWith('DELETE FROM provider_connections WHERE user_id = $1 AND provider = $2')) {
      const [userId, provider] = params;
      const key = `${userId}:${provider}:api_key`;
      const existed = connections.has(key);
      connections.delete(key);
      return { rows: existed ? [{ id: 'deleted' }] : [], rowCount: existed ? 1 : 0 };
    }

    // Insert project
    if (normalized.startsWith('INSERT INTO projects')) {
      const [userId, title, description, dataJson] = params;
      const proj = {
        id: crypto.randomUUID(),
        user_id: userId,
        title,
        description,
        project_type: 'Campaign',
        data: JSON.parse(dataJson),
        created_at: new Date().toISOString(),
      };
      projects.push(proj);
      return { rows: [proj], rowCount: 1 };
    }

    // Insert generation
    if (normalized.startsWith('INSERT INTO generations')) {
      const gen = { id: crypto.randomUUID(), sql: normalized, params, created_at: new Date().toISOString() };
      generations.push(gen);
      return { rows: [gen], rowCount: 1 };
    }

    return { rows: [], rowCount: 0 };
  }

  return {
    connections,
    projects,
    generations,
    query: runQuery,
    pool: {
      connect: async () => ({
        query: async (sql, params) => {
          const clean = sql.trim().toUpperCase();
          if (clean === 'BEGIN' || clean === 'COMMIT' || clean === 'ROLLBACK') {
            return { rows: [], rowCount: 0 };
          }
          return runQuery(sql, params);
        },
        release: () => {},
      }),
    },
  };
}

function createMockAdapters(usedCredentialsLog) {
  return {
    openai: {
      provider: 'openai',
      async validateCredentials(apiKey) {
        if (!apiKey.startsWith('sk-valid-openai')) {
          throw new ProviderApiError({
            message: 'Invalid OpenAI API key.',
            code: 'INVALID_KEY',
            statusCode: 422,
            provider: 'openai',
            connectionStatus: 'invalid',
          });
        }
        return {
          valid: true,
          models: [
            {
              id: 'gpt-4o',
              name: 'gpt-4o',
              provider: 'openai',
              capabilities: { chat: true, streaming: true, vision: true, jsonMode: true, reasoning: false },
            },
          ],
        };
      },
      async listModels(apiKey) {
        return (await this.validateCredentials(apiKey)).models;
      },
      async generateResponse(apiKey, { model, expectJson, systemPrompt }) {
        usedCredentialsLog.push({ provider: 'openai', model, apiKey });
        const sysLower = systemPrompt.toLowerCase();
        if (expectJson && sysLower.includes('principal brand strategist')) {
          return {
            text: JSON.stringify({
              suggestedTitle: 'Solar Horizons',
              coreThesis: 'Clean energy scales quickly.',
              targetAudienceAngle: 'Engineers',
              keyHooks: ['Hook 1', 'Hook 2', 'Hook 3'],
              visualMetaphors: ['Solar prism', 'Cosmic aurora', 'Glass tower'],
              toneNotes: 'Crisp',
            }),
            modelUsed: model,
            provider: 'openai',
          };
        }
        if (expectJson && systemPrompt.includes('Social Media Strategist')) {
          return {
            text: JSON.stringify({
              linkedin: 'LinkedIn insight on Solar Horizons',
              twitter: 'X insight on Solar Horizons',
              instagram: 'IG insight on Solar Horizons',
            }),
            modelUsed: model,
            provider: 'openai',
          };
        }
        if (expectJson && systemPrompt.includes('Visual Art Director')) {
          return {
            text: JSON.stringify({ imagePrompt: 'Cinematic 8k solar prism in dark space' }),
            modelUsed: model,
            provider: 'openai',
          };
        }
        return {
          text: '## Solar Horizons\n\nDetailed publication-ready Markdown article generated exclusively with User A OpenAI credentials.',
          modelUsed: model,
          provider: 'openai',
        };
      },
      async streamResponse(apiKey, { model, onToken }) {
        usedCredentialsLog.push({ provider: 'openai', model, apiKey });
        onToken('Hello ');
        onToken('from ');
        onToken('UserA-OpenAI!');
        return { fullText: 'Hello from UserA-OpenAI!', modelUsed: model, provider: 'openai' };
      },
    },
    anthropic: {
      provider: 'anthropic',
      async validateCredentials(apiKey) {
        if (!apiKey.startsWith('sk-ant-valid')) {
          throw new ProviderApiError({
            message: 'Your Anthropic Claude API key has been revoked.',
            code: 'REVOKED_KEY',
            statusCode: 422,
            provider: 'anthropic',
            connectionStatus: 'revoked',
          });
        }
        return {
          valid: true,
          models: [
            {
              id: 'claude-3-5-sonnet-latest',
              name: 'Claude 3.5 Sonnet',
              provider: 'anthropic',
              capabilities: { chat: true, streaming: true, vision: true, jsonMode: true, reasoning: false },
            },
          ],
        };
      },
      async listModels(apiKey) {
        return (await this.validateCredentials(apiKey)).models;
      },
      async generateResponse(apiKey, { model }) {
        usedCredentialsLog.push({ provider: 'anthropic', model, apiKey });
        if (apiKey === 'sk-ant-valid-quota-empty') {
          throw new ProviderApiError({
            message: 'Your Anthropic Claude API account has insufficient credits or quota.',
            code: 'INSUFFICIENT_PROVIDER_CREDITS',
            statusCode: 402,
            provider: 'anthropic',
          });
        }
        return { text: 'Reply from UserB-Anthropic', modelUsed: model, provider: 'anthropic' };
      },
      async streamResponse(apiKey, { model, onToken }) {
        usedCredentialsLog.push({ provider: 'anthropic', model, apiKey });
        onToken('Streaming ');
        onToken('UserB-Claude!');
        return { fullText: 'Streaming UserB-Claude!', modelUsed: model, provider: 'anthropic' };
      },
    },
  };
}

test('End-to-end BYOK connection lifecycle, isolation, models, chat, streaming, campaign & secret safety', async (t) => {
  process.env.JWT_SECRET = JWT_SECRET;
  process.env.ENCRYPTION_KEY = crypto.randomBytes(32).toString('hex');

  const dbMock = createInMemoryDb();
  const usedCredentialsLog = [];
  setDbForTest(dbMock);
  setProviderAdaptersForTest(createMockAdapters(usedCredentialsLog));

  // Capture console logs to verify secrets never appear in logs
  const capturedLogs = [];
  const origLog = console.log;
  const origErr = console.error;
  console.log = (...args) => capturedLogs.push(args.join(' '));
  console.error = (...args) => capturedLogs.push(args.join(' '));

  const app = createApp();
  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  t.after(() => {
    console.log = origLog;
    console.error = origErr;
    server.close();
    resetDbForTest();
    resetProviderAdapters();
  });

  const tokenA = signToken(USER_A, 'alice');
  const tokenB = signToken(USER_B, 'bob');

  const USER_A_SECRET = 'sk-valid-openai-alice-secret-8888';
  const USER_A_NEW_SECRET = 'sk-valid-openai-alice-rotated-9999';
  const USER_B_SECRET = 'sk-ant-valid-bob-secret-7777';

  // 1. Unauthenticated requests rejected with 401
  const unauthRes = await fetch(`${baseUrl}/connections`);
  assert.equal(unauthRes.status, 401);

  // 2. Unsupported provider (e.g. openrouter) rejected with 400
  const unsupportedRes = await fetch(`${baseUrl}/connections/openrouter/api-key`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
    body: JSON.stringify({ apiKey: 'sk-or-1234567890' }),
  });
  assert.equal(unsupportedRes.status, 400);

  // 3. Invalid API key rejected with 422 and NOT stored in DB
  const invalidKeyRes = await fetch(`${baseUrl}/connections/openai/api-key`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
    body: JSON.stringify({ apiKey: 'sk-bad-key-123456' }),
  });
  assert.equal(invalidKeyRes.status, 422);
  assert.equal(dbMock.connections.size, 0);

  // 4. User A connects valid OpenAI key -> encrypted in DB, masked in response
  const connectARes = await fetch(`${baseUrl}/connections/openai/api-key`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
    body: JSON.stringify({ apiKey: USER_A_SECRET }),
  });
  assert.equal(connectARes.status, 200);
  const connectAData = await connectARes.json();
  assert.equal(connectAData.connection.connected, true);
  assert.equal(connectAData.connection.maskedKey, 'sk-••••••••••••8888');
  assert.ok(!JSON.stringify(connectAData).includes(USER_A_SECRET));

  const storedRowA = dbMock.connections.get(`${USER_A}:openai:api_key`);
  assert.ok(storedRowA);
  assert.ok(!storedRowA.encrypted_credentials.includes(USER_A_SECRET));

  // 5. User B connects valid Anthropic key simultaneously
  const connectBRes = await fetch(`${baseUrl}/connections/anthropic/api-key`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
    body: JSON.stringify({ apiKey: USER_B_SECRET }),
  });
  assert.equal(connectBRes.status, 200);

  // 6. User-level credential isolation: User A only sees OpenAI models; User B only sees Anthropic models
  const modelsARes = await fetch(`${baseUrl}/models`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  const modelsAData = await modelsARes.json();
  assert.deepEqual(modelsAData.connectedProviders, ['openai']);
  assert.equal(modelsAData.models[0].id, 'gpt-4o');

  const modelsBRes = await fetch(`${baseUrl}/models`, {
    headers: { Authorization: `Bearer ${tokenB}` },
  });
  const modelsBData = await modelsBRes.json();
  assert.deepEqual(modelsBData.connectedProviders, ['anthropic']);
  assert.equal(modelsBData.models[0].id, 'claude-3-5-sonnet-latest');

  // 7. User B cannot use User A's OpenAI connection (no silent cross-provider fallback!)
  const crossAccessRes = await fetch(`${baseUrl}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
    body: JSON.stringify({
      provider: 'openai',
      model: 'gpt-4o',
      messages: [{ role: 'user', content: 'Attempt unauthorized provider' }],
    }),
  });
  assert.equal(crossAccessRes.status, 400);
  const crossErr = await crossAccessRes.json();
  assert.equal(crossErr.code, 'PROVIDER_NOT_CONNECTED');

  // 8. User A updates/replaces OpenAI key -> new key is used for subsequent requests
  const replaceRes = await fetch(`${baseUrl}/connections/openai/api-key`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
    body: JSON.stringify({ apiKey: USER_A_NEW_SECRET }),
  });
  assert.equal(replaceRes.status, 200);
  const replaceData = await replaceRes.json();
  assert.equal(replaceData.connection.maskedKey, 'sk-••••••••••••9999');

  // 9. Test stored connection
  const testConnRes = await fetch(`${baseUrl}/connections/openai/test`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  assert.equal(testConnRes.status, 200);

  // 10. Normal chat & SSE streaming for User A and User B simultaneously
  const chatBRes = await fetch(`${baseUrl}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
    body: JSON.stringify({
      provider: 'anthropic',
      model: 'claude-3-5-sonnet-latest',
      messages: [{ role: 'user', content: 'Hello Claude' }],
    }),
  });
  assert.equal(chatBRes.status, 200);
  const chatBData = await chatBRes.json();
  assert.equal(chatBData.reply, 'Reply from UserB-Anthropic');
  assert.equal(chatBData.billingMode, 'byok');

  const streamARes = await fetch(`${baseUrl}/chat/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
    body: JSON.stringify({
      provider: 'openai',
      model: 'gpt-4o',
      messages: [{ role: 'user', content: 'Stream test' }],
    }),
  });
  assert.equal(streamARes.status, 200);
  const sseText = await streamARes.text();
  assert.ok(sseText.includes('UserA-OpenAI!'));
  assert.ok(sseText.includes('[DONE]'));

  // 11. Chained 4-stage campaign generation uses User A's rotated OpenAI key
  const campaignRes = await fetch(`${baseUrl}/generate/campaign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
    body: JSON.stringify({
      prompt: 'Solar Horizons',
      provider: 'openai',
      modelId: 'gpt-4o',
    }),
  });
  const campaignData = await campaignRes.json();
  assert.equal(campaignRes.status, 200, `Unexpected campaign error: ${JSON.stringify(campaignData)}`);
  assert.equal(campaignData.data.title, 'Solar Horizons');
  assert.equal(campaignData.creditsUsed, 0);
  assert.equal(campaignData.billingMode, 'byok');

  // Verify the exact decrypted keys were passed per user
  assert.ok(
    usedCredentialsLog.some((u) => u.provider === 'anthropic' && u.apiKey === USER_B_SECRET)
  );
  assert.ok(
    usedCredentialsLog.some((u) => u.provider === 'openai' && u.apiKey === USER_A_NEW_SECRET)
  );

  // 12. Provider insufficient quota error reported cleanly without falling back
  await fetch(`${baseUrl}/connections/anthropic/api-key`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
    body: JSON.stringify({ apiKey: 'sk-ant-valid-quota-empty' }),
  });
  const quotaFailRes = await fetch(`${baseUrl}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
    body: JSON.stringify({
      provider: 'anthropic',
      model: 'claude-3-5-sonnet-latest',
      messages: [{ role: 'user', content: 'Hi' }],
    }),
  });
  assert.equal(quotaFailRes.status, 402);
  const quotaErr = await quotaFailRes.json();
  assert.equal(quotaErr.source, 'provider');
  assert.equal(quotaErr.code, 'INSUFFICIENT_PROVIDER_CREDITS');

  // 13. Disconnect OpenAI for User A -> removes stored credential & empties User A models
  const delRes = await fetch(`${baseUrl}/connections/openai`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  assert.equal(delRes.status, 200);
  assert.equal(dbMock.connections.has(`${USER_A}:openai:api_key`), false);

  const modelsAfterDel = await (
    await fetch(`${baseUrl}/models`, { headers: { Authorization: `Bearer ${tokenA}` } })
  ).json();
  assert.equal(modelsAfterDel.models.length, 0);

  // 14. GET /api/connections never leaks raw secrets
  const listConnsB = await (
    await fetch(`${baseUrl}/connections`, { headers: { Authorization: `Bearer ${tokenB}` } })
  ).json();
  const listJsonStr = JSON.stringify(listConnsB);
  assert.ok(!listJsonStr.includes(USER_B_SECRET));
  assert.ok(!listJsonStr.includes('sk-ant-valid-quota-empty'));
  assert.ok(!listJsonStr.includes('encrypted_credentials'));

  // 15. Verify zero secret leakage in logs
  const allLogs = capturedLogs.join('\n');
  assert.ok(!allLogs.includes(USER_A_SECRET));
  assert.ok(!allLogs.includes(USER_A_NEW_SECRET));
  assert.ok(!allLogs.includes(USER_B_SECRET));
  assert.ok(!allLogs.includes('sk-ant-valid-quota-empty'));
});
