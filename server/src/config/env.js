import crypto from 'crypto';

const MIN_JWT_SECRET_LENGTH = 16;
const ENCRYPTION_KEY_BYTES = 32;

/**
 * Resolve and validate the JWT signing secret dynamically.
 * Reads process.env.JWT_SECRET on demand so test suites can configure env vars before requests.
 */
export function getJwtSecret() {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is required and has no fallback.');
  }
  if (secret.length < MIN_JWT_SECRET_LENGTH) {
    throw new Error(`JWT_SECRET must be at least ${MIN_JWT_SECRET_LENGTH} characters long.`);
  }
  return secret;
}

/**
 * Validate ENCRYPTION_KEY format (64 hex chars or base64 decoding to 32 bytes).
 */
export function validateEncryptionKeyFormat(rawKey = process.env.ENCRYPTION_KEY) {
  const raw = rawKey?.trim();
  if (!raw) {
    throw new Error('ENCRYPTION_KEY environment variable is required.');
  }
  const keyBuffer = /^[0-9a-fA-F]{64}$/.test(raw)
    ? Buffer.from(raw, 'hex')
    : Buffer.from(raw, 'base64');

  if (keyBuffer.length !== ENCRYPTION_KEY_BYTES) {
    throw new Error(
      'ENCRYPTION_KEY must decode to exactly 32 bytes (64 hex characters or 44 base64 characters).'
    );
  }
  return true;
}

/**
 * Validate required runtime environment variables at server startup.
 * Fails fast outside test mode (`NODE_ENV === 'test'`).
 */
export function validateRequiredEnv({ force = false } = {}) {
  if (!force && (process.env.NODE_ENV === 'test' || Boolean(process.env.NODE_TEST_CONTEXT))) {
    return { skipped: true };
  }

  const errors = [];

  const dbUrl = process.env.DATABASE_URL?.trim();
  if (!dbUrl) {
    errors.push('DATABASE_URL is missing.');
  } else if (
    !/^postgres(ql)?:\/\//i.test(dbUrl) ||
    dbUrl.includes('[YOUR-DATABASE-PASSWORD]') ||
    dbUrl.includes('<db_password>')
  ) {
    errors.push('DATABASE_URL must be a valid PostgreSQL connection URI without placeholder passwords.');
  }

  try {
    getJwtSecret();
  } catch (err) {
    errors.push(err.message);
  }

  try {
    validateEncryptionKeyFormat();
  } catch (err) {
    errors.push(err.message);
  }

  if (errors.length > 0) {
    throw new Error(`Invalid environment configuration:\n - ${errors.join('\n - ')}`);
  }

  return { skipped: false };
}

/**
 * Hash opaque tokens (refresh / password reset) using SHA-256 hex digest.
 */
export function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}
