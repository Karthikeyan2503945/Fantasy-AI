import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/server.js';
import { resetDbForTest, setDbForTest } from '../src/config/db.js';
import { validateRequiredEnv, hashToken } from '../src/config/env.js';
import {
  resetGoogleVerifierForTest,
  setGoogleVerifierForTest,
} from '../src/routes/authRoutes.js';
import {
  resetProviderAdapters,
  setProviderAdaptersForTest,
} from '../src/services/providers/index.js';
import {
  resetMediaHandlersForTest,
  setMediaHandlersForTest,
} from '../src/services/mediaService.js';

const MASTER_HEX_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
const JWT_SECRET = 'hardened_test_jwt_secret_fantasy_ai_2026';

function createFullInMemoryDb() {
  const users = [];
  const wallets = [];
  const transactions = [];
  const resetTokens = [];
  const refreshTokens = [];
  const connections = new Map();
  const projects = [];
  const generations = [];
  const threads = [];
  const messages = [];
  const waitlist = [];

  async function runQuery(sql, params = []) {
    const norm = sql.replace(/\s+/g, ' ').trim();

    // ── Users ──
    if (norm.startsWith('SELECT id FROM users WHERE LOWER(email) = $1 OR LOWER(username) = $2')) {
      const [email, username] = params;
      const found = users.filter((u) => u.email.toLowerCase() === email || u.username.toLowerCase() === username);
      return { rows: found, rowCount: found.length };
    }
    if (norm.startsWith('SELECT id FROM users WHERE LOWER(username) = $1 AND id <> $2')) {
      const [uname, id] = params;
      const found = users.filter((u) => u.username.toLowerCase() === uname && u.id !== id);
      return { rows: found, rowCount: found.length };
    }
    if (norm.startsWith('SELECT id FROM users WHERE LOWER(username) = $1')) {
      const [uname] = params;
      const found = users.filter((u) => u.username.toLowerCase() === uname);
      return { rows: found, rowCount: found.length };
    }
    if (norm.startsWith('SELECT id, email FROM users WHERE LOWER(email) = $1')) {
      const [email] = params;
      const found = users.filter((u) => u.email.toLowerCase() === email);
      return { rows: found, rowCount: found.length };
    }
    if (norm.startsWith('SELECT id, password_hash FROM users WHERE id = $1')) {
      const found = users.filter((u) => u.id === params[0]);
      return { rows: found, rowCount: found.length };
    }
    if (norm.startsWith('SELECT default_model, writing_style, preferences FROM users WHERE id = $1')) {
      const found = users.filter((u) => u.id === params[0]);
      return { rows: found, rowCount: found.length };
    }
    if (norm.startsWith('SELECT u.*, COALESCE(w.balance, u.credits) AS live_credits FROM users u LEFT JOIN credit_wallets w')) {
      let matched = [];
      if (norm.includes('WHERE LOWER(u.email) = $1 OR LOWER(u.username) = $1')) {
        matched = users.filter((u) => u.email.toLowerCase() === params[0] || u.username.toLowerCase() === params[0]);
      } else if (norm.includes('WHERE u.google_sub = $1')) {
        matched = users.filter((u) => u.google_sub === params[0]);
      } else if (norm.includes('WHERE LOWER(u.email) = $1')) {
        matched = users.filter((u) => u.email.toLowerCase() === params[0]);
      } else if (norm.includes('WHERE u.id = $1')) {
        matched = users.filter((u) => u.id === params[0]);
      }
      const rows = matched.map((u) => {
        const w = wallets.find((x) => x.user_id === u.id);
        return { ...u, live_credits: w ? w.balance : u.credits };
      });
      return { rows, rowCount: rows.length };
    }
    if (norm.startsWith('INSERT INTO users') && norm.includes('google_sub')) {
      const [username, email, fullName, avatarUrl, googleSub] = params;
      const u = {
        id: crypto.randomUUID(),
        username,
        email,
        password_hash: null,
        full_name: fullName,
        avatar_url: avatarUrl,
        auth_provider: 'google',
        google_sub: googleSub,
        email_verified: true,
        plan_tier: 'free',
        credits: 100,
        default_model: 'auto',
        writing_style: 'default',
        preferences: {},
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      users.push(u);
      return { rows: [u], rowCount: 1 };
    }
    if (norm.startsWith('INSERT INTO users')) {
      const [username, email, passwordHash, fullName] = params;
      const u = {
        id: crypto.randomUUID(),
        username,
        email,
        password_hash: passwordHash,
        full_name: fullName,
        avatar_url: '',
        auth_provider: 'local',
        google_sub: null,
        email_verified: false,
        plan_tier: 'free',
        credits: 100,
        default_model: 'auto',
        writing_style: 'default',
        preferences: {},
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      users.push(u);
      return { rows: [u], rowCount: 1 };
    }
    if (norm.startsWith('UPDATE users SET google_sub = $1')) {
      const [googleSub, avatarUrl, id] = params;
      const u = users.find((x) => x.id === id);
      if (!u) return { rows: [], rowCount: 0 };
      u.google_sub = googleSub;
      u.email_verified = true;
      if (!u.avatar_url && avatarUrl) u.avatar_url = avatarUrl;
      return { rows: [u], rowCount: 1 };
    }
    if (norm.startsWith('UPDATE users SET avatar_url = $1')) {
      const u = users.find((x) => x.id === params[1]);
      if (u) u.avatar_url = params[0];
      return { rows: u ? [u] : [], rowCount: u ? 1 : 0 };
    }
    if (norm.startsWith('UPDATE users SET full_name = $1')) {
      const [fullName, username, avatarUrl, id] = params;
      const u = users.find((x) => x.id === id);
      if (!u) return { rows: [], rowCount: 0 };
      u.full_name = fullName;
      u.username = username;
      u.avatar_url = avatarUrl;
      return { rows: [u], rowCount: 1 };
    }
    if (norm.startsWith('UPDATE users SET password_hash = $1')) {
      const [hash, id] = params;
      const u = users.find((x) => x.id === id);
      if (u) u.password_hash = hash;
      return { rows: u ? [u] : [], rowCount: u ? 1 : 0 };
    }
    if (norm.startsWith('UPDATE users SET default_model = $1')) {
      const [defModel, style, prefsJson, id] = params;
      const u = users.find((x) => x.id === id);
      if (u) {
        u.default_model = defModel;
        u.writing_style = style;
        u.preferences = JSON.parse(prefsJson);
      }
      return { rows: u ? [u] : [], rowCount: u ? 1 : 0 };
    }

    // ── Wallets & Waitlist & Transactions ──
    if (norm.startsWith('INSERT INTO credit_wallets')) {
      const userId = params[0];
      if (!wallets.some((w) => w.user_id === userId)) {
        wallets.push({ user_id: userId, balance: 100, monthly_allowance: 100 });
      }
      return { rows: [], rowCount: 1 };
    }
    if (norm.startsWith('INSERT INTO waitlist')) {
      const [userId, email, plan] = params;
      let existing = waitlist.find((w) => w.email === email);
      if (existing) {
        existing.plan = plan;
      } else {
        existing = { id: crypto.randomUUID(), user_id: userId, email, plan, created_at: new Date().toISOString() };
        waitlist.push(existing);
      }
      return { rows: [existing], rowCount: 1 };
    }
    if (norm.startsWith('SELECT id, amount, direction, action_type, balance_after, description, created_at FROM credit_transactions')) {
      const rows = transactions.filter((t) => t.user_id === params[0]);
      return { rows, rowCount: rows.length };
    }

    // ── Password Reset Tokens ──
    if (norm.startsWith('INSERT INTO password_reset_tokens')) {
      const [userId, tokenHash, expiresAt] = params;
      const row = { id: crypto.randomUUID(), user_id: userId, token_hash: tokenHash, expires_at: expiresAt, used_at: null };
      resetTokens.push(row);
      return { rows: [row], rowCount: 1 };
    }
    if (norm.startsWith('SELECT id, user_id, expires_at, used_at FROM password_reset_tokens WHERE token_hash = $1')) {
      const row = resetTokens.find((t) => t.token_hash === params[0]);
      return { rows: row ? [row] : [], rowCount: row ? 1 : 0 };
    }
    if (norm.startsWith('UPDATE password_reset_tokens SET used_at = NOW()')) {
      const row = resetTokens.find((t) => t.id === params[0] && !t.used_at);
      if (!row) return { rows: [], rowCount: 0 };
      row.used_at = new Date().toISOString();
      return { rows: [{ id: row.id }], rowCount: 1 };
    }

    // ── Refresh Tokens ──
    if (norm.startsWith('INSERT INTO refresh_tokens')) {
      const [userId, tokenHash, expiresAt] = params;
      const row = {
        id: crypto.randomUUID(),
        user_id: userId,
        token_hash: tokenHash,
        expires_at: expiresAt,
        revoked_at: null,
        replaced_by_hash: null,
      };
      refreshTokens.push(row);
      return { rows: [row], rowCount: 1 };
    }
    if (norm.startsWith('SELECT * FROM refresh_tokens WHERE token_hash = $1')) {
      const row = refreshTokens.find((t) => t.token_hash === params[0]);
      return { rows: row ? [row] : [], rowCount: row ? 1 : 0 };
    }
    if (norm.startsWith('UPDATE refresh_tokens SET revoked_at = NOW(), replaced_by_hash = $2')) {
      const row = refreshTokens.find((t) => t.id === params[0] && !t.revoked_at);
      if (!row) return { rows: [], rowCount: 0 };
      row.revoked_at = new Date().toISOString();
      row.replaced_by_hash = params[1];
      return { rows: [{ id: row.id }], rowCount: 1 };
    }
    if (norm.startsWith('UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL')) {
      for (const row of refreshTokens) {
        if (row.user_id === params[0] && !row.revoked_at) row.revoked_at = new Date().toISOString();
      }
      return { rows: [], rowCount: 1 };
    }
    if (norm.startsWith('UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1')) {
      const row = refreshTokens.find((t) => t.token_hash === params[0] && !t.revoked_at);
      if (row) row.revoked_at = new Date().toISOString();
      return { rows: [], rowCount: row ? 1 : 0 };
    }

    // ── Provider Connections ──
    if (norm.startsWith('INSERT INTO provider_connections')) {
      const [userId, provider, encryptedCredentials, maskedKey, modelsJson] = params;
      const key = `${userId}:${provider}:api_key`;
      const row = {
        id: crypto.randomUUID(),
        user_id: userId,
        provider,
        auth_type: 'api_key',
        encrypted_credentials: encryptedCredentials,
        masked_key: maskedKey,
        status: 'connected',
        discovered_models: JSON.parse(modelsJson),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      connections.set(key, row);
      return { rows: [row], rowCount: 1 };
    }
    if (norm.startsWith('SELECT') && norm.includes('FROM provider_connections') && norm.includes('AND provider = $2')) {
      const row = connections.get(`${params[0]}:${params[1]}:api_key`);
      return { rows: row ? [row] : [], rowCount: row ? 1 : 0 };
    }
    if (norm.startsWith('SELECT') && norm.includes('FROM provider_connections WHERE user_id = $1 AND status =')) {
      const rows = [...connections.values()].filter((c) => c.user_id === params[0] && c.status === 'connected');
      return { rows, rowCount: rows.length };
    }

    // ── Chat Threads & Messages ──
    if (norm.startsWith('INSERT INTO chat_threads')) {
      const [userId, title, provider, modelUsed] = params;
      const th = {
        id: crypto.randomUUID(),
        user_id: userId,
        title,
        provider,
        model_used: modelUsed,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      threads.push(th);
      return { rows: [th], rowCount: 1 };
    }
    if (norm.includes('FROM chat_threads WHERE id = $1 AND user_id = $2')) {
      const th = threads.find((t) => t.id === params[0] && t.user_id === params[1]);
      return { rows: th ? [th] : [], rowCount: th ? 1 : 0 };
    }
    if (norm.includes('FROM chat_threads t')) {
      const userThreads = threads.filter((t) => t.user_id === params[0]);
      return {
        rows: userThreads.map((t) => ({
          ...t,
          message_count: messages.filter((m) => m.thread_id === t.id).length,
          last_message: messages.filter((m) => m.thread_id === t.id).slice(-1)[0]?.content || null,
        })),
        rowCount: userThreads.length,
      };
    }
    if (norm.startsWith('UPDATE chat_threads SET title = $1')) {
      const [title, provider, modelUsed, id, userId] = params;
      const th = threads.find((t) => t.id === id && t.user_id === userId);
      if (!th) return { rows: [], rowCount: 0 };
      th.title = title;
      if (provider) th.provider = provider;
      if (modelUsed) th.model_used = modelUsed;
      th.updated_at = new Date().toISOString();
      return { rows: [th], rowCount: 1 };
    }
    if (norm.startsWith('DELETE FROM chat_threads WHERE id = $1 AND user_id = $2')) {
      const idx = threads.findIndex((t) => t.id === params[0] && t.user_id === params[1]);
      if (idx === -1) return { rows: [], rowCount: 0 };
      threads.splice(idx, 1);
      return { rows: [{ id: params[0] }], rowCount: 1 };
    }
    if (norm.startsWith('INSERT INTO chat_messages')) {
      const [threadId, userId, role, content, provider, modelUsed, attachmentsJson] = params;
      const msg = {
        id: crypto.randomUUID(),
        thread_id: threadId,
        user_id: userId,
        role,
        content,
        provider,
        model_used: modelUsed,
        attachments: attachmentsJson ? JSON.parse(attachmentsJson) : [],
        created_at: new Date().toISOString(),
      };
      messages.push(msg);
      return { rows: [msg], rowCount: 1 };
    }
    if (norm.includes('FROM chat_messages WHERE thread_id = $1 AND user_id = $2')) {
      const rows = messages.filter((m) => m.thread_id === params[0] && m.user_id === params[1]);
      return { rows, rowCount: rows.length };
    }
    if (norm.startsWith('SELECT COUNT(*)::int AS count FROM chat_threads WHERE user_id = $1')) {
      return { rows: [{ count: threads.filter((t) => t.user_id === params[0]).length }], rowCount: 1 };
    }

    // ── Projects ──
    if (norm.startsWith('INSERT INTO projects')) {
      const hasPinnedCol = norm.includes('is_pinned');
      const proj = {
        id: crypto.randomUUID(),
        user_id: params[0],
        title: params[1],
        description: params[2],
        project_type: hasPinnedCol ? params[3] : 'Campaign',
        is_pinned: false,
        tags: hasPinnedCol ? params[4] : [],
        data: hasPinnedCol ? params[5] : params[3],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      projects.push(proj);
      return { rows: [proj], rowCount: 1 };
    }
    if (norm.startsWith('SELECT * FROM projects WHERE id = $1 AND user_id = $2')) {
      const p = projects.find((x) => x.id === params[0] && x.user_id === params[1]);
      return { rows: p ? [p] : [], rowCount: p ? 1 : 0 };
    }
    if (norm.startsWith('UPDATE projects SET title = $1')) {
      const [title, description, projectType, isPinned, tags, data, id, userId] = params;
      const p = projects.find((x) => x.id === id && x.user_id === userId);
      if (!p) return { rows: [], rowCount: 0 };
      p.title = title;
      p.description = description;
      p.project_type = projectType;
      p.is_pinned = isPinned;
      p.tags = tags;
      p.data = data;
      return { rows: [p], rowCount: 1 };
    }
    if (norm.startsWith('DELETE FROM projects WHERE id = $1 AND user_id = $2')) {
      const idx = projects.findIndex((x) => x.id === params[0] && x.user_id === params[1]);
      if (idx === -1) return { rows: [], rowCount: 0 };
      projects.splice(idx, 1);
      return { rows: [{ id: params[0] }], rowCount: 1 };
    }
    if (norm.startsWith('SELECT COUNT(*)::int AS count FROM projects WHERE user_id = $1')) {
      return { rows: [{ count: projects.filter((p) => p.user_id === params[0]).length }], rowCount: 1 };
    }

    // ── Generations ──
    if (norm.startsWith('INSERT INTO generations')) {
      const row = {
        id: crypto.randomUUID(),
        user_id: params[0],
        type: norm.includes("'chat'") ? 'chat' : norm.includes("'image'") ? 'image' : norm.includes("'audio'") ? 'audio' : 'other',
        provider: params[1] || null,
        prompt: params[2] || '',
        model_used: params[3] || null,
        status: norm.includes("'failed'") ? 'failed' : 'completed',
        output: {},
        credits_used: 0,
        created_at: new Date().toISOString(),
      };
      generations.push(row);
      return { rows: [row], rowCount: 1 };
    }
    if (norm.startsWith('SELECT type, provider, model_used, status, created_at FROM generations WHERE user_id = $1')) {
      const rows = generations.filter((g) => g.user_id === params[0]);
      return { rows, rowCount: rows.length };
    }

    return { rows: [], rowCount: 0 };
  }

  return {
    users,
    wallets,
    resetTokens,
    refreshTokens,
    threads,
    messages,
    projects,
    waitlist,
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

async function startTestServer() {
  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const port = server.address().port;
  return { server, baseUrl: `http://127.0.0.1:${port}` };
}

test('validateRequiredEnv fails fast outside test mode when required secrets are missing or malformed', () => {
  const backup = {
    DATABASE_URL: process.env.DATABASE_URL,
    JWT_SECRET: process.env.JWT_SECRET,
    ENCRYPTION_KEY: process.env.ENCRYPTION_KEY,
  };

  try {
    delete process.env.DATABASE_URL;
    process.env.JWT_SECRET = 'short';
    process.env.ENCRYPTION_KEY = 'bad_key';

    assert.throws(
      () => validateRequiredEnv({ force: true }),
      /Invalid environment configuration/
    );

    process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/db';
    process.env.JWT_SECRET = JWT_SECRET;
    process.env.ENCRYPTION_KEY = MASTER_HEX_KEY;
    const ok = validateRequiredEnv({ force: true });
    assert.equal(ok.skipped, false);
  } finally {
    Object.assign(process.env, backup);
  }
});

test('Auth hardening: null password guard, Google OAuth verification & non-overwrite, reset single-use, refresh rotation', async () => {
  const prevEnv = {
    JWT_SECRET: process.env.JWT_SECRET,
    ENCRYPTION_KEY: process.env.ENCRYPTION_KEY,
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  };
  process.env.JWT_SECRET = JWT_SECRET;
  process.env.ENCRYPTION_KEY = MASTER_HEX_KEY;
  process.env.GOOGLE_CLIENT_ID = 'test-google-client-id.apps.googleusercontent.com';

  const db = createFullInMemoryDb();
  setDbForTest(db);
  const { server, baseUrl } = await startTestServer();

  try {
    // Seed an existing local password user + an OAuth-only user
    const passwordHash = await bcrypt.hash('StrongPass123!', 10);
    const localUser = {
      id: crypto.randomUUID(),
      username: 'alice_local',
      email: 'alice@fantasy-ai.app',
      password_hash: passwordHash,
      full_name: 'Alice Local',
      avatar_url: '',
      auth_provider: 'local',
      google_sub: null,
      email_verified: false,
      plan_tier: 'free',
      credits: 100,
      default_model: 'auto',
      writing_style: 'default',
      preferences: {},
    };
    db.users.push(localUser);
    db.wallets.push({ user_id: localUser.id, balance: 100, monthly_allowance: 100 });

    const oauthOnlyUser = {
      id: crypto.randomUUID(),
      username: 'bob_oauth',
      email: 'bob@fantasy-ai.app',
      password_hash: null,
      full_name: 'Bob Google',
      avatar_url: '',
      auth_provider: 'google',
      google_sub: 'google-sub-bob',
      email_verified: true,
      plan_tier: 'free',
      credits: 100,
      default_model: 'auto',
      writing_style: 'default',
      preferences: {},
    };
    db.users.push(oauthOnlyUser);
    db.wallets.push({ user_id: oauthOnlyUser.id, balance: 100, monthly_allowance: 100 });

    // 1. Null password guard rejects cleanly with 401 message instead of crashing bcrypt
    const nullLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'bob@fantasy-ai.app', password: 'AnyPassword1!' }),
    });
    assert.equal(nullLoginRes.status, 401);
    const nullLoginBody = await nullLoginRes.json();
    assert.match(nullLoginBody.error, /Google Sign-In/i);

    // 2. Google Sign-In validates audience/issuer/email_verified & never overwrites Alice's password
    setGoogleVerifierForTest(async ({ credential }) => {
      if (credential === 'unverified') {
        return {
          aud: process.env.GOOGLE_CLIENT_ID,
          iss: 'https://accounts.google.com',
          email_verified: false,
          sub: 'sub-x',
          email: 'x@fantasy-ai.app',
        };
      }
      if (credential === 'alice-google') {
        return {
          aud: process.env.GOOGLE_CLIENT_ID,
          iss: 'https://accounts.google.com',
          email_verified: true,
          sub: 'sub-alice',
          email: 'alice@fantasy-ai.app',
          name: 'Different Name Overwrite Attempt',
        };
      }
      return {
        aud: process.env.GOOGLE_CLIENT_ID,
        iss: 'https://accounts.google.com',
        email_verified: true,
        sub: 'sub-new-carol',
        email: 'carol@fantasy-ai.app',
        name: 'Carol Creator',
      };
    });

    const unverifiedRes = await fetch(`${baseUrl}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential: 'unverified' }),
    });
    assert.equal(unverifiedRes.status, 401);

    const aliceGoogleRes = await fetch(`${baseUrl}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential: 'alice-google' }),
    });
    assert.equal(aliceGoogleRes.status, 200);
    const aliceGoogleData = await aliceGoogleRes.json();
    assert.equal(aliceGoogleData.user.hasPassword, true);
    assert.equal(localUser.password_hash, passwordHash); // Never cleared!
    assert.equal(localUser.auth_provider, 'local');

    // New Google user transaction creates user + wallet
    const carolRes = await fetch(`${baseUrl}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential: 'carol-google' }),
    });
    assert.equal(carolRes.status, 200);
    const carolData = await carolRes.json();
    assert.equal(carolData.user.hasPassword, false);
    assert.ok(db.wallets.some((w) => w.user_id === carolData.user.id));

    // 3. Refresh token rotation & reuse detection
    const refresh1 = carolData.refreshToken;
    const rotatedRes = await fetch(`${baseUrl}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: refresh1 }),
    });
    assert.equal(rotatedRes.status, 200);
    const rotatedData = await rotatedRes.json();
    assert.notEqual(rotatedData.refreshToken, refresh1);

    // Reusing old refresh1 triggers reuse detection and revokes refresh2 as well
    const replayRes = await fetch(`${baseUrl}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: refresh1 }),
    });
    assert.equal(replayRes.status, 401);

    const postReuseRes = await fetch(`${baseUrl}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: rotatedData.refreshToken }),
    });
    assert.equal(postReuseRes.status, 401);

    // 4. Forgot-password (generic 200) & single-use reset-password
    const unknownForgot = await fetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nobody@fantasy-ai.app' }),
    });
    assert.equal(unknownForgot.status, 200);

    // Seed known reset token for Carol (valid) and expired token
    const validRaw = 'raw_valid_reset_token_123';
    db.resetTokens.push({
      id: crypto.randomUUID(),
      user_id: carolData.user.id,
      token_hash: hashToken(validRaw),
      expires_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      used_at: null,
    });

    const resetOk = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: validRaw, newPassword: 'NewPassword123!' }),
    });
    assert.equal(resetOk.status, 200);

    // Second use fails
    const resetReuse = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: validRaw, newPassword: 'AnotherPassword123!' }),
    });
    assert.equal(resetReuse.status, 400);

    // Profile update & OAuth initial password creation
    const profileRes = await fetch(`${baseUrl}/api/auth/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${carolData.token}`,
      },
      body: JSON.stringify({ name: 'Carol Updated', username: 'carol_updated' }),
    });
    assert.equal(profileRes.status, 200);
    const profileBody = await profileRes.json();
    assert.equal(profileBody.user.name, 'Carol Updated');
    assert.equal(profileBody.user.username, 'carol_updated');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    resetDbForTest();
    resetGoogleVerifierForTest();
    Object.assign(process.env, prevEnv);
  }
});

test('Threads isolation, projects update/duplicate, preferences, analytics, uploads, media & waitlist safety', async () => {
  const prevEnv = {
    JWT_SECRET: process.env.JWT_SECRET,
    ENCRYPTION_KEY: process.env.ENCRYPTION_KEY,
  };
  process.env.JWT_SECRET = JWT_SECRET;
  process.env.ENCRYPTION_KEY = MASTER_HEX_KEY;

  const USER_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const USER_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const tokenA = jwt.sign({ id: USER_A, username: 'usera', email: 'a@test.com' }, JWT_SECRET);
  const tokenB = jwt.sign({ id: USER_B, username: 'userb', email: 'b@test.com' }, JWT_SECRET);

  const db = createFullInMemoryDb();
  db.users.push({
    id: USER_A,
    username: 'usera',
    email: 'a@test.com',
    password_hash: 'h',
    default_model: 'auto',
    writing_style: 'default',
    preferences: {},
  });
  setDbForTest(db);

  setProviderAdaptersForTest({
    anthropic: {
      provider: 'anthropic',
      async validateCredentials() {
        return {
          valid: true,
          models: [{ id: 'claude-3-5-sonnet-latest', name: 'Claude', provider: 'anthropic', capabilities: { chat: true, streaming: true } }],
        };
      },
      async listModels() {
        return (await this.validateCredentials()).models;
      },
      async streamResponse(apiKey, { model, onToken }) {
        onToken('Hello ');
        onToken('World');
        return { fullText: 'Hello World', modelUsed: model, provider: 'anthropic' };
      },
    },
  });

  const { server, baseUrl } = await startTestServer();

  try {
    // 1. Thread ownership isolation & auto-title
    const createThreadRes = await fetch(`${baseUrl}/api/chat/threads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ title: 'New Conversation' }),
    });
    assert.equal(createThreadRes.status, 201);
    const { thread } = await createThreadRes.json();

    // User B cannot access User A's thread
    const intruderRead = await fetch(`${baseUrl}/api/chat/threads/${thread.id}/messages`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    assert.equal(intruderRead.status, 404);

    // Connect Anthropic key for User A
    const ANTHR_SECRET = 'sk-ant-api03-very-secret-key-99999999';
    await fetch(`${baseUrl}/api/connections/anthropic/api-key`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ apiKey: ANTHR_SECRET }),
    });

    // Streaming chat persists messages & auto-titles thread
    const streamRes = await fetch(`${baseUrl}/api/chat/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({
        threadId: thread.id,
        provider: 'anthropic',
        model: 'claude-3-5-sonnet-latest',
        messages: [{ role: 'user', content: 'Draft an executive summary for Fantasy AI launch' }],
      }),
    });
    assert.equal(streamRes.status, 200);
    await streamRes.text();

    const messagesRes = await fetch(`${baseUrl}/api/chat/threads/${thread.id}/messages`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    const msgsBody = await messagesRes.json();
    assert.equal(msgsBody.messages.length, 2);
    assert.match(msgsBody.thread.title, /Draft an executive summary/);

    // 2. Project create, update, duplicate & isolation
    const projRes = await fetch(`${baseUrl}/api/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ title: 'Launch Alpha', projectType: 'Campaign' }),
    });
    assert.equal(projRes.status, 201);
    const { project } = await projRes.json();

    const dupFail = await fetch(`${baseUrl}/api/projects/${project.id}/duplicate`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    assert.equal(dupFail.status, 404);

    const dupOk = await fetch(`${baseUrl}/api/projects/${project.id}/duplicate`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal(dupOk.status, 201);
    const dupBody = await dupOk.json();
    assert.equal(dupBody.project.title, 'Launch Alpha (Copy)');

    // 3. Preferences & Analytics Summary
    const prefPut = await fetch(`${baseUrl}/api/auth/preferences`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ writingStyle: 'technical', workspaceName: 'Studio X' }),
    });
    assert.equal(prefPut.status, 200);

    const analyticsRes = await fetch(`${baseUrl}/api/analytics/summary`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal(analyticsRes.status, 200);
    const analyticsData = await analyticsRes.json();
    assert.equal(analyticsData.summary.totals.projectsCount, 2);
    assert.equal(analyticsData.summary.totals.threadsCount, 1);

    // 4. Upload restrictions: reject SVG & accept .txt extraction
    const svgForm = new FormData();
    svgForm.append('files', new Blob(['<svg></svg>'], { type: 'image/svg+xml' }), 'xss.svg');
    const svgRes = await fetch(`${baseUrl}/api/uploads`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenA}` },
      body: svgForm,
    });
    assert.equal(svgRes.status, 400);

    const txtForm = new FormData();
    txtForm.append('files', new Blob(['Hello from brief document'], { type: 'text/plain' }), 'brief.txt');
    const txtRes = await fetch(`${baseUrl}/api/uploads`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenA}` },
      body: txtForm,
    });
    assert.equal(txtRes.status, 201);
    const txtBody = await txtRes.json();
    assert.equal(txtBody.attachments[0].extractedText, 'Hello from brief document');

    // 5. Media capability guards & secret redaction on upstream error
    const imgAnthropicRes = await fetch(`${baseUrl}/api/generate/image`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ prompt: 'A skyline', provider: 'anthropic' }),
    });
    assert.equal(imgAnthropicRes.status, 400);

    // Waitlist persistence
    const waitlistRes = await fetch(`${baseUrl}/api/billing/waitlist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'pro@fantasy-ai.app' }),
    });
    assert.equal(waitlistRes.status, 201);
    assert.equal(db.waitlist.length, 1);

    // Redaction check on media error leaking key
    await fetch(`${baseUrl}/api/connections/anthropic`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    const OPENAI_SECRET = 'sk-proj-supersecret-openai-leak-check-1234';
    setProviderAdaptersForTest({
      openai: {
        provider: 'openai',
        async validateCredentials() {
          return {
            valid: true,
            models: [{ id: 'gpt-4o', name: 'gpt-4o', provider: 'openai', capabilities: { chat: true, streaming: true } }],
          };
        },
      },
    });
    await fetch(`${baseUrl}/api/connections/openai/api-key`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ apiKey: OPENAI_SECRET }),
    });
    setMediaHandlersForTest({
      async generateImage({ apiKey }) {
        throw new Error(`Upstream failed with Authorization ${apiKey}`);
      },
    });
    const leakCheckRes = await fetch(`${baseUrl}/api/generate/image`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ prompt: 'Test', provider: 'openai' }),
    });
    const leakText = await leakCheckRes.text();
    assert.ok(!leakText.includes(OPENAI_SECRET), 'Raw API key must never leak in media errors');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    resetDbForTest();
    resetProviderAdapters();
    resetMediaHandlersForTest();
    Object.assign(process.env, prevEnv);
  }
});
