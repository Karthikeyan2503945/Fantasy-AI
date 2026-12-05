import crypto from 'crypto';

const ENVELOPE_VERSION = 1;
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;
const KEY_LENGTH = 32;

/**
 * Derive and validate the 32-byte master key (KEK) from ENCRYPTION_KEY env var.
 * Accepts 64-character hex string or base64-encoded 32 bytes.
 */
function getMasterKey() {
  const raw = process.env.ENCRYPTION_KEY?.trim();
  if (!raw) {
    throw new Error(
      'ENCRYPTION_KEY environment variable is not configured. Cannot encrypt or decrypt provider credentials.'
    );
  }

  let keyBuffer;
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    keyBuffer = Buffer.from(raw, 'hex');
  } else {
    keyBuffer = Buffer.from(raw, 'base64');
  }

  if (keyBuffer.length !== KEY_LENGTH) {
    throw new Error(
      'ENCRYPTION_KEY must decode to exactly 32 bytes (64 hex characters or 44 base64 characters).'
    );
  }

  return keyBuffer;
}

/**
 * Encrypt plaintext using AES-256-GCM Envelope Encryption.
 * 1. Generates a unique 256-bit Data Encryption Key (DEK) per secret.
 * 2. Encrypts the secret with DEK + AAD (userId:provider:authType).
 * 3. Wraps (encrypts) the DEK with the master KEK + AAD.
 *
 * @param {string} plaintext
 * @param {string} [aadContext=''] - Additional Authenticated Data binding ciphertext to owner/provider
 * @returns {string} Serialized JSON envelope
 */
export function encryptSecret(plaintext, aadContext = '') {
  if (!plaintext || typeof plaintext !== 'string') {
    throw new Error('Cannot encrypt an empty secret.');
  }

  const masterKey = getMasterKey();
  const aad = Buffer.from(aadContext, 'utf8');

  // Generate unique per-credential Data Encryption Key (DEK)
  const dek = crypto.randomBytes(KEY_LENGTH);

  // Encrypt the secret with DEK
  const dataIv = crypto.randomBytes(IV_LENGTH);
  const dataCipher = crypto.createCipheriv(ALGORITHM, dek, dataIv);
  if (aad.length > 0) dataCipher.setAAD(aad);
  const encryptedData = Buffer.concat([
    dataCipher.update(plaintext, 'utf8'),
    dataCipher.final(),
  ]);
  const dataTag = dataCipher.getAuthTag();

  // Wrap DEK with master KEK
  const dekIv = crypto.randomBytes(IV_LENGTH);
  const dekCipher = crypto.createCipheriv(ALGORITHM, masterKey, dekIv);
  if (aad.length > 0) dekCipher.setAAD(aad);
  const wrappedDek = Buffer.concat([dekCipher.update(dek), dekCipher.final()]);
  const dekTag = dekCipher.getAuthTag();

  // Clear raw DEK buffer from memory
  dek.fill(0);

  return JSON.stringify({
    v: ENVELOPE_VERSION,
    alg: 'aes-256-gcm-envelope',
    iv: dataIv.toString('base64'),
    tag: dataTag.toString('base64'),
    ct: encryptedData.toString('base64'),
    dekIv: dekIv.toString('base64'),
    dekTag: dekTag.toString('base64'),
    wrappedDek: wrappedDek.toString('base64'),
  });
}

/**
 * Decrypt an AES-256-GCM envelope ciphertext.
 * Fails immediately if ciphertext, tags, or AAD owner binding do not match.
 *
 * @param {string} serializedEnvelope
 * @param {string} [aadContext='']
 * @returns {string} Decrypted plaintext API key
 */
export function decryptSecret(serializedEnvelope, aadContext = '') {
  if (!serializedEnvelope || typeof serializedEnvelope !== 'string') {
    throw new Error('Encrypted credential payload is missing.');
  }

  let envelope;
  try {
    envelope = JSON.parse(serializedEnvelope);
  } catch {
    throw new Error('Stored credential envelope is corrupted.');
  }

  if (envelope?.v !== ENVELOPE_VERSION || envelope?.alg !== 'aes-256-gcm-envelope') {
    throw new Error('Unsupported credential envelope version or algorithm.');
  }

  const masterKey = getMasterKey();
  const aad = Buffer.from(aadContext, 'utf8');

  // Unwrap DEK using master KEK
  const dekIv = Buffer.from(envelope.dekIv, 'base64');
  const dekTag = Buffer.from(envelope.dekTag, 'base64');
  const wrappedDek = Buffer.from(envelope.wrappedDek, 'base64');

  const dekDecipher = crypto.createDecipheriv(ALGORITHM, masterKey, dekIv);
  if (aad.length > 0) dekDecipher.setAAD(aad);
  dekDecipher.setAuthTag(dekTag);
  const dek = Buffer.concat([dekDecipher.update(wrappedDek), dekDecipher.final()]);

  try {
    // Decrypt API key using DEK
    const dataIv = Buffer.from(envelope.iv, 'base64');
    const dataTag = Buffer.from(envelope.tag, 'base64');
    const ct = Buffer.from(envelope.ct, 'base64');

    const dataDecipher = crypto.createDecipheriv(ALGORITHM, dek, dataIv);
    if (aad.length > 0) dataDecipher.setAAD(aad);
    dataDecipher.setAuthTag(dataTag);

    const plaintext = Buffer.concat([dataDecipher.update(ct), dataDecipher.final()]);
    return plaintext.toString('utf8');
  } finally {
    dek.fill(0);
  }
}

/**
 * Mask an API key for safe display in UI and API responses (e.g., "sk-••••••••••••1234").
 * Never reveals middle characters or keys shorter than 9 characters.
 */
export function maskApiKey(apiKey) {
  if (!apiKey || typeof apiKey !== 'string') return '';
  const trimmed = apiKey.trim();
  if (trimmed.length <= 8) {
    return '••••••••••••';
  }

  const last4 = trimmed.slice(-4);
  // Preserve non-secret prefix token if recognizable (sk-ant-, sk-proj-, sk-, AIza)
  let prefix = '';
  if (trimmed.startsWith('sk-ant-')) {
    prefix = 'sk-ant-';
  } else if (trimmed.startsWith('sk-')) {
    prefix = 'sk-';
  } else if (trimmed.startsWith('AIza')) {
    prefix = 'AIza';
  } else {
    prefix = trimmed.slice(0, 3);
  }

  return `${prefix}••••••••••••${last4}`;
}

/**
 * Redact API keys and authorization headers from strings before logging or returning errors.
 */
export function redactSecrets(input, knownSecrets = []) {
  if (!input) return '';
  let text = typeof input === 'string' ? input : String(input.message || input);

  for (const secret of knownSecrets) {
    if (typeof secret === 'string' && secret.trim().length > 4) {
      text = text.split(secret.trim()).join('[REDACTED]');
    }
  }

  // Redact common provider API key formats
  text = text
    .replace(/sk-(?:ant|proj|svcacct|live|test)?-[A-Za-z0-9_-]{8,}/g, '[REDACTED_KEY]')
    .replace(/\bsk-[A-Za-z0-9_-]{12,}/g, '[REDACTED_KEY]')
    .replace(/\bAIza[0-9A-Za-z_-]{15,}/g, '[REDACTED_KEY]')
    .replace(/(Bearer\s+)[A-Za-z0-9._-]+/gi, '$1[REDACTED_TOKEN]');

  return text;
}
