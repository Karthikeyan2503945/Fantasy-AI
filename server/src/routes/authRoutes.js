import crypto from 'crypto';
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { query, pool } from '../config/db.js';
import { getJwtSecret, hashToken } from '../config/env.js';
import { authenticateToken } from '../middleware/auth.js';
import { sendPasswordResetEmail } from '../services/mailer.js';

const router = express.Router();

const ACCESS_TOKEN_EXPIRES_IN = process.env.JWT_ACCESS_EXPIRES_IN || '15m';
const REFRESH_TOKEN_TTL_DAYS = 30;
const REFRESH_COOKIE_NAME = 'fantasy_refresh_token';
const RESET_TOKEN_TTL_MINUTES = 30;
const MIN_PASSWORD_LENGTH = 8;
const GOOGLE_ISSUERS = new Set(['https://accounts.google.com', 'accounts.google.com']);

let customGoogleVerifier = null;

export function setGoogleVerifierForTest(verifierFn) {
  customGoogleVerifier = verifierFn;
}

export function resetGoogleVerifierForTest() {
  customGoogleVerifier = null;
}

function buildUserDto(row, liveCredits = null) {
  const username = row.username || 'user';
  return {
    id: row.id,
    username,
    name: row.full_name || username,
    email: row.email,
    initials: username.slice(0, 2).toUpperCase(),
    planTier: row.plan_tier || 'free',
    credits: liveCredits ?? row.live_credits ?? row.credits ?? 100,
    defaultModel: row.default_model || 'auto',
    writingStyle: row.writing_style || 'default',
    avatarUrl: row.avatar_url || '',
    authProvider: row.auth_provider || 'local',
    emailVerified: Boolean(row.email_verified),
    hasPassword: Boolean(row.password_hash),
    preferences: row.preferences && typeof row.preferences === 'object' ? row.preferences : {},
  };
}

function signAccessToken(user) {
  return jwt.sign(
    { id: user.id, username: user.username, email: user.email },
    getJwtSecret(),
    { expiresIn: ACCESS_TOKEN_EXPIRES_IN }
  );
}

function parseCookies(req) {
  const header = req.headers?.cookie;
  if (!header || typeof header !== 'string') return {};
  return header.split(';').reduce((acc, part) => {
    const idx = part.indexOf('=');
    if (idx === -1) return acc;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    if (key) acc[key] = val;
    return acc;
  }, {});
}

function setRefreshCookie(res, rawRefreshToken) {
  res.cookie(REFRESH_COOKIE_NAME, rawRefreshToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/api/auth',
    maxAge: REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
  });
}

function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/api/auth',
  });
}

async function createRefreshTokenForUser(userId, runner = query) {
  const rawToken = crypto.randomBytes(48).toString('hex');
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

  await runner(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [userId, tokenHash, expiresAt.toISOString()]
  );

  return { rawToken, tokenHash };
}

async function runInTransaction(work) {
  if (typeof pool?.connect === 'function') {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await work((sql, params) => client.query(sql, params));
      await client.query('COMMIT');
      return result;
    } catch (err) {
      try {
        await client.query('ROLLBACK');
      } catch {
        // Ignore rollback failure
      }
      throw err;
    } finally {
      client.release();
    }
  }
  return work(query);
}

async function generateUniqueUsername(baseSeed, runner = query) {
  const sanitized = (baseSeed || 'creator')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 28);
  const base = sanitized.length >= 3 ? sanitized : `user_${sanitized || 'creator'}`;

  const existing = await runner('SELECT id FROM users WHERE LOWER(username) = $1', [base]);
  if (existing.rows.length === 0) return base;

  for (let i = 0; i < 6; i++) {
    const candidate = `${base.slice(0, 24)}_${crypto.randomBytes(2).toString('hex')}`;
    const check = await runner('SELECT id FROM users WHERE LOWER(username) = $1', [candidate]);
    if (check.rows.length === 0) return candidate;
  }

  return `user_${crypto.randomUUID().slice(0, 8)}`;
}

async function verifyGoogleIdToken(credential) {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!clientId) {
    const err = new Error('Google Sign-In is not configured on the server.');
    err.status = 503;
    throw err;
  }

  if (customGoogleVerifier) {
    return customGoogleVerifier({ credential, clientId });
  }

  const client = new OAuth2Client(clientId);
  const ticket = await client.verifyIdToken({
    idToken: credential,
    audience: clientId,
  });
  return ticket.getPayload();
}

/**
 * POST /api/auth/register
 * Registers a new user and allocates initial wallet credits
 */
router.post('/register', async (req, res) => {
  const { username, email, password } = req.body;

  try {
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'All fields are required.' });
    }

    const cleanUsername = username.trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanUsername.length < 3 || !/^[a-z0-9_]+$/.test(cleanUsername)) {
      return res.status(400).json({
        error: 'Username must be at least 3 characters and contain only letters, numbers, or underscores.',
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
      return res.status(400).json({
        error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`,
      });
    }

    const existing = await query(
      'SELECT id FROM users WHERE LOWER(email) = $1 OR LOWER(username) = $2',
      [cleanEmail, cleanUsername]
    );

    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Username or email already registered.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const formattedName = cleanUsername.charAt(0).toUpperCase() + cleanUsername.slice(1);

    const newUser = await runInTransaction(async (txQuery) => {
      const userRes = await txQuery(
        `INSERT INTO users (username, email, password_hash, full_name, auth_provider, email_verified, plan_tier, credits)
         VALUES ($1, $2, $3, $4, 'local', FALSE, 'free', 100)
         RETURNING id, username, email, password_hash, full_name, avatar_url, auth_provider, email_verified, plan_tier, credits, default_model, writing_style, preferences, created_at`,
        [cleanUsername, cleanEmail, passwordHash, formattedName]
      );

      const created = userRes.rows[0];
      await txQuery(
        `INSERT INTO credit_wallets (user_id, balance, monthly_allowance)
         VALUES ($1, 100, 100)
         ON CONFLICT (user_id) DO NOTHING`,
        [created.id]
      );
      return created;
    });

    const token = signAccessToken(newUser);
    const { rawToken: refreshToken } = await createRefreshTokenForUser(newUser.id);
    setRefreshCookie(res, refreshToken);

    res.status(201).json({
      success: true,
      token,
      refreshToken,
      user: buildUserDto(newUser, newUser.credits),
    });
  } catch (error) {
    console.error('[Register Error]', error.message);
    res.status(500).json({ error: error.message || 'Server error during registration' });
  }
});

/**
 * POST /api/auth/login
 * Validates credentials (with null password_hash guard) and issues access + refresh tokens
 */
router.post('/login', async (req, res) => {
  const { identifier, password } = req.body;

  try {
    if (!identifier || !password) {
      return res.status(400).json({ error: 'Identifier and password are required.' });
    }

    const cleanIdentifier = identifier.trim().toLowerCase();

    const userRes = await query(
      `SELECT u.*, COALESCE(w.balance, u.credits) AS live_credits
       FROM users u
       LEFT JOIN credit_wallets w ON w.user_id = u.id
       WHERE LOWER(u.email) = $1 OR LOWER(u.username) = $1`,
      [cleanIdentifier]
    );

    const user = userRes.rows[0];
    if (!user) {
      return res.status(401).json({ error: 'Invalid username/email or password.' });
    }

    if (!user.password_hash) {
      return res.status(401).json({
        error: 'This account uses Google Sign-In and does not have a password yet. Sign in with Google or set a password via Forgot Password.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid username/email or password.' });
    }

    const token = signAccessToken(user);
    const { rawToken: refreshToken } = await createRefreshTokenForUser(user.id);
    setRefreshCookie(res, refreshToken);

    res.json({
      success: true,
      token,
      refreshToken,
      user: buildUserDto(user),
    });
  } catch (error) {
    console.error('[Login Error]', error.message);
    res.status(500).json({ error: error.message || 'Server error during login' });
  }
});

/**
 * POST /api/auth/google
 * Verifies Google ID token, matches by google_sub then verified email safely, or creates user + wallet
 */
router.post('/google', async (req, res) => {
  const credential = req.body?.credential || req.body?.idToken;

  try {
    if (!credential || typeof credential !== 'string') {
      return res.status(400).json({ error: 'Google credential token is required.' });
    }

    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    if (!clientId) {
      return res.status(503).json({ error: 'Google Sign-In is not configured on this server.' });
    }

    let payload;
    try {
      payload = await verifyGoogleIdToken(credential);
    } catch (verifyErr) {
      if (verifyErr.status === 503) {
        return res.status(503).json({ error: verifyErr.message });
      }
      return res.status(401).json({ error: 'Invalid or expired Google credential.' });
    }

    if (
      !payload ||
      payload.aud !== clientId ||
      !GOOGLE_ISSUERS.has(payload.iss) ||
      payload.email_verified !== true ||
      !payload.sub ||
      !payload.email
    ) {
      return res.status(401).json({ error: 'Google token verification failed strict security checks.' });
    }

    const cleanEmail = payload.email.trim().toLowerCase();
    const googleSub = String(payload.sub);

    const user = await runInTransaction(async (txQuery) => {
      // 1. Match by google_sub first
      const bySub = await txQuery(
        `SELECT u.*, COALESCE(w.balance, u.credits) AS live_credits
         FROM users u
         LEFT JOIN credit_wallets w ON w.user_id = u.id
         WHERE u.google_sub = $1`,
        [googleSub]
      );

      if (bySub.rows.length > 0) {
        const matched = bySub.rows[0];
        if (!matched.avatar_url && payload.picture) {
          await txQuery('UPDATE users SET avatar_url = $1, updated_at = NOW() WHERE id = $2', [
            payload.picture,
            matched.id,
          ]);
          matched.avatar_url = payload.picture;
        }
        return matched;
      }

      // 2. Match by verified email without overwriting existing password credentials/provider
      const byEmail = await txQuery(
        `SELECT u.*, COALESCE(w.balance, u.credits) AS live_credits
         FROM users u
         LEFT JOIN credit_wallets w ON w.user_id = u.id
         WHERE LOWER(u.email) = $1`,
        [cleanEmail]
      );

      if (byEmail.rows.length > 0) {
        const existing = byEmail.rows[0];
        if (existing.google_sub && existing.google_sub !== googleSub) {
          const conflictErr = new Error('This email is already linked to a different Google account.');
          conflictErr.status = 409;
          throw conflictErr;
        }

        const updatedRes = await txQuery(
          `UPDATE users
           SET google_sub = $1,
               email_verified = TRUE,
               avatar_url = COALESCE(NULLIF(avatar_url, ''), $2),
               updated_at = NOW()
           WHERE id = $3
           RETURNING *`,
          [googleSub, payload.picture || '', existing.id]
        );
        return {
          ...updatedRes.rows[0],
          live_credits: existing.live_credits,
        };
      }

      // 3. Create new Google user + credit wallet atomically
      const username = await generateUniqueUsername(cleanEmail.split('@')[0], txQuery);
      const displayName = payload.name?.trim() || username;
      const inserted = await txQuery(
        `INSERT INTO users (
           username, email, password_hash, full_name, avatar_url,
           auth_provider, google_sub, email_verified, plan_tier, credits
         )
         VALUES ($1, $2, NULL, $3, $4, 'google', $5, TRUE, 'free', 100)
         RETURNING *`,
        [username, cleanEmail, displayName, payload.picture || '', googleSub]
      );

      const created = inserted.rows[0];
      await txQuery(
        `INSERT INTO credit_wallets (user_id, balance, monthly_allowance)
         VALUES ($1, 100, 100)
         ON CONFLICT (user_id) DO NOTHING`,
        [created.id]
      );
      return { ...created, live_credits: 100 };
    });

    const token = signAccessToken(user);
    const { rawToken: refreshToken } = await createRefreshTokenForUser(user.id);
    setRefreshCookie(res, refreshToken);

    res.json({
      success: true,
      token,
      refreshToken,
      user: buildUserDto(user),
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ error: error.message });
    }
    console.error('[Google Auth Error]', error.message);
    res.status(500).json({ error: 'Server error during Google sign-in.' });
  }
});

/**
 * POST /api/auth/refresh
 * Rotates refresh token and returns fresh short-lived access JWT
 */
router.post('/refresh', async (req, res) => {
  const cookies = parseCookies(req);
  const rawRefreshToken = req.body?.refreshToken || cookies[REFRESH_COOKIE_NAME];

  if (!rawRefreshToken) {
    return res.status(401).json({ error: 'Refresh token is required.' });
  }

  try {
    const incomingHash = hashToken(rawRefreshToken);
    const tokenRes = await query(
      'SELECT * FROM refresh_tokens WHERE token_hash = $1',
      [incomingHash]
    );

    const record = tokenRes.rows[0];
    if (!record) {
      clearRefreshCookie(res);
      return res.status(401).json({ error: 'Invalid refresh token.' });
    }

    if (record.revoked_at) {
      await query(
        'UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL',
        [record.user_id]
      );
      clearRefreshCookie(res);
      return res.status(401).json({ error: 'Refresh token has been revoked. Please log in again.' });
    }

    if (new Date(record.expires_at) <= new Date()) {
      await query('UPDATE refresh_tokens SET revoked_at = NOW() WHERE id = $1', [record.id]);
      clearRefreshCookie(res);
      return res.status(401).json({ error: 'Refresh token expired. Please log in again.' });
    }

    const userRes = await query(
      `SELECT u.*, COALESCE(w.balance, u.credits) AS live_credits
       FROM users u
       LEFT JOIN credit_wallets w ON w.user_id = u.id
       WHERE u.id = $1`,
      [record.user_id]
    );

    const user = userRes.rows[0];
    if (!user) {
      clearRefreshCookie(res);
      return res.status(401).json({ error: 'Account no longer exists.' });
    }

    const newRawRefreshToken = crypto.randomBytes(48).toString('hex');
    const newRefreshHash = hashToken(newRawRefreshToken);
    const newExpiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

    await runInTransaction(async (txQuery) => {
      const revokeRes = await txQuery(
        `UPDATE refresh_tokens
         SET revoked_at = NOW(), replaced_by_hash = $2
         WHERE id = $1 AND revoked_at IS NULL
         RETURNING id`,
        [record.id, newRefreshHash]
      );

      if (revokeRes.rows.length === 0) {
        const err = new Error('Refresh token already consumed.');
        err.status = 401;
        throw err;
      }

      await txQuery(
        `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
         VALUES ($1, $2, $3)`,
        [user.id, newRefreshHash, newExpiresAt.toISOString()]
      );
    });

    const token = signAccessToken(user);
    setRefreshCookie(res, newRawRefreshToken);

    res.json({
      success: true,
      token,
      refreshToken: newRawRefreshToken,
      user: buildUserDto(user),
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ error: error.message });
    }
    console.error('[Refresh Error]', error.message);
    res.status(500).json({ error: 'Failed to refresh session.' });
  }
});

/**
 * POST /api/auth/logout
 * Revokes current refresh token and clears refresh cookie
 */
router.post('/logout', async (req, res) => {
  const cookies = parseCookies(req);
  const rawRefreshToken = req.body?.refreshToken || cookies[REFRESH_COOKIE_NAME];

  try {
    if (rawRefreshToken) {
      await query(
        `UPDATE refresh_tokens
         SET revoked_at = NOW()
         WHERE token_hash = $1 AND revoked_at IS NULL`,
        [hashToken(rawRefreshToken)]
      );
    }
  } catch (error) {
    console.error('[Logout Revoke Warning]', error.message);
  }

  clearRefreshCookie(res);
  res.json({ success: true });
});

/**
 * POST /api/auth/forgot-password
 * Always returns generic 200 to prevent email enumeration
 */
router.post('/forgot-password', async (req, res) => {
  const genericResponse = {
    success: true,
    message: 'If an account with that email exists, a password reset link has been sent.',
  };

  try {
    const email = req.body?.email?.trim()?.toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.json(genericResponse);
    }

    const userRes = await query('SELECT id, email FROM users WHERE LOWER(email) = $1', [email]);
    const user = userRes.rows[0];
    if (!user) {
      return res.json(genericResponse);
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000);

    await query(
      `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
       VALUES ($1, $2, $3)`,
      [user.id, tokenHash, expiresAt.toISOString()]
    );

    const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');
    const resetUrl = `${clientUrl}/reset-password?token=${rawToken}`;

    await sendPasswordResetEmail({ email: user.email, resetUrl });
    res.json(genericResponse);
  } catch (error) {
    console.error('[Forgot Password Error]', error.message);
    res.status(500).json({ error: 'Unable to process password reset request right now.' });
  }
});

/**
 * POST /api/auth/reset-password
 * Validates single-use, non-expired token, updates password hash, and revokes refresh tokens
 */
router.post('/reset-password', async (req, res) => {
  const rawToken = req.body?.token;
  const newPassword = req.body?.newPassword || req.body?.password;

  try {
    if (!rawToken || typeof rawToken !== 'string') {
      return res.status(400).json({ error: 'Reset token is required.' });
    }

    if (typeof newPassword !== 'string' || newPassword.length < MIN_PASSWORD_LENGTH) {
      return res.status(400).json({
        error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`,
      });
    }

    const tokenHash = hashToken(rawToken);
    const tokenRes = await query(
      `SELECT id, user_id, expires_at, used_at
       FROM password_reset_tokens
       WHERE token_hash = $1`,
      [tokenHash]
    );

    const tokenRow = tokenRes.rows[0];
    if (!tokenRow || tokenRow.used_at || new Date(tokenRow.expires_at) <= new Date()) {
      return res.status(400).json({ error: 'Password reset link is invalid or has expired.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    await runInTransaction(async (txQuery) => {
      const consumeRes = await txQuery(
        `UPDATE password_reset_tokens
         SET used_at = NOW()
         WHERE id = $1 AND used_at IS NULL
         RETURNING id`,
        [tokenRow.id]
      );

      if (consumeRes.rows.length === 0) {
        const err = new Error('Password reset link has already been used.');
        err.status = 400;
        throw err;
      }

      await txQuery(
        `UPDATE users
         SET password_hash = $1, updated_at = NOW()
         WHERE id = $2`,
        [passwordHash, tokenRow.user_id]
      );

      await txQuery(
        `UPDATE refresh_tokens
         SET revoked_at = NOW()
         WHERE user_id = $1 AND revoked_at IS NULL`,
        [tokenRow.user_id]
      );
    });

    clearRefreshCookie(res);
    res.json({
      success: true,
      message: 'Your password has been reset. You can now log in with your new password.',
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ error: error.message });
    }
    console.error('[Reset Password Error]', error.message);
    res.status(500).json({ error: 'Server error resetting password.' });
  }
});

/**
 * GET /api/auth/me
 * Returns current authenticated user and live balance
 */
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const userRes = await query(
      `SELECT u.*, COALESCE(w.balance, u.credits) AS live_credits
       FROM users u
       LEFT JOIN credit_wallets w ON w.user_id = u.id
       WHERE u.id = $1`,
      [req.user.id]
    );

    const user = userRes.rows[0];
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      success: true,
      user: buildUserDto(user),
    });
  } catch (error) {
    console.error('[Auth/Me Error]', error.message);
    res.status(500).json({ error: 'Server error retrieving user session' });
  }
});

/**
 * PUT /api/auth/profile
 * Updates full_name, username, and optional avatarUrl
 */
router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const { name, fullName, username, avatarUrl } = req.body;
    const desiredName = (fullName ?? name)?.trim();
    const desiredUsername = username?.trim().toLowerCase();

    if (desiredUsername !== undefined) {
      if (desiredUsername.length < 3 || !/^[a-z0-9_]+$/.test(desiredUsername)) {
        return res.status(400).json({
          error: 'Username must be at least 3 characters and contain only letters, numbers, or underscores.',
        });
      }

      const collision = await query(
        'SELECT id FROM users WHERE LOWER(username) = $1 AND id <> $2',
        [desiredUsername, req.user.id]
      );
      if (collision.rows.length > 0) {
        return res.status(409).json({ error: 'That username is already taken.' });
      }
    }

    const existingRes = await query(
      `SELECT u.*, COALESCE(w.balance, u.credits) AS live_credits
       FROM users u
       LEFT JOIN credit_wallets w ON w.user_id = u.id
       WHERE u.id = $1`,
      [req.user.id]
    );

    const current = existingRes.rows[0];
    if (!current) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const updatedRes = await query(
      `UPDATE users
       SET full_name = $1,
           username = $2,
           avatar_url = $3,
           updated_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [
        desiredName !== undefined ? desiredName : current.full_name,
        desiredUsername !== undefined ? desiredUsername : current.username,
        avatarUrl !== undefined ? String(avatarUrl) : current.avatar_url,
        req.user.id,
      ]
    );

    res.json({
      success: true,
      user: buildUserDto(updatedRes.rows[0], current.live_credits),
    });
  } catch (error) {
    console.error('[Update Profile Error]', error.message);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

/**
 * PUT /api/auth/password
 * Changes password or creates an initial password for OAuth-only accounts
 */
router.put('/password', authenticateToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (typeof newPassword !== 'string' || newPassword.length < MIN_PASSWORD_LENGTH) {
      return res.status(400).json({
        error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`,
      });
    }

    const userRes = await query('SELECT id, password_hash FROM users WHERE id = $1', [req.user.id]);
    const user = userRes.rows[0];
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    if (user.password_hash) {
      if (!currentPassword) {
        return res.status(400).json({ error: 'Current password is required.' });
      }
      const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
      if (!isMatch) {
        return res.status(401).json({ error: 'Current password is incorrect.' });
      }
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    await runInTransaction(async (txQuery) => {
      await txQuery(
        'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
        [passwordHash, req.user.id]
      );
      await txQuery(
        'UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL',
        [req.user.id]
      );
    });

    res.json({
      success: true,
      hasPassword: true,
      message: user.password_hash
        ? 'Password updated successfully.'
        : 'Password created. You can now sign in with email or Google.',
    });
  } catch (error) {
    console.error('[Update Password Error]', error.message);
    res.status(500).json({ error: 'Failed to update password.' });
  }
});

/**
 * GET /api/auth/preferences
 * Returns workspace & model preferences JSONB
 */
router.get('/preferences', authenticateToken, async (req, res) => {
  try {
    const prefRes = await query(
      'SELECT default_model, writing_style, preferences FROM users WHERE id = $1',
      [req.user.id]
    );
    const row = prefRes.rows[0];
    if (!row) {
      return res.status(404).json({ error: 'User not found.' });
    }

    res.json({
      success: true,
      preferences: {
        defaultModel: row.default_model || 'auto',
        writingStyle: row.writing_style || 'default',
        ...(row.preferences && typeof row.preferences === 'object' ? row.preferences : {}),
      },
    });
  } catch (error) {
    console.error('[Get Preferences Error]', error.message);
    res.status(500).json({ error: 'Failed to load preferences.' });
  }
});

/**
 * PUT /api/auth/preferences
 * Saves workspace & model preferences JSONB
 */
router.put('/preferences', authenticateToken, async (req, res) => {
  try {
    const incoming = req.body && typeof req.body === 'object' ? req.body : {};
    const currentRes = await query(
      'SELECT default_model, writing_style, preferences FROM users WHERE id = $1',
      [req.user.id]
    );
    const current = currentRes.rows[0];
    if (!current) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const nextDefaultModel = incoming.defaultModel ?? current.default_model ?? 'auto';
    const nextWritingStyle = incoming.writingStyle ?? current.writing_style ?? 'default';

    const mergedPrefs = {
      ...(current.preferences && typeof current.preferences === 'object' ? current.preferences : {}),
      ...(incoming.preferences && typeof incoming.preferences === 'object' ? incoming.preferences : incoming),
    };
    delete mergedPrefs.defaultModel;
    delete mergedPrefs.writingStyle;

    await query(
      `UPDATE users
       SET default_model = $1,
           writing_style = $2,
           preferences = $3::jsonb,
           updated_at = NOW()
       WHERE id = $4`,
      [String(nextDefaultModel), String(nextWritingStyle), JSON.stringify(mergedPrefs), req.user.id]
    );

    res.json({
      success: true,
      preferences: {
        defaultModel: nextDefaultModel,
        writingStyle: nextWritingStyle,
        ...mergedPrefs,
      },
    });
  } catch (error) {
    console.error('[Save Preferences Error]', error.message);
    res.status(500).json({ error: 'Failed to save preferences.' });
  }
});

export default router;
