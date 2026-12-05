import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  decryptSecret,
  encryptSecret,
  maskApiKey,
  redactSecrets,
} from '../src/utils/encryption.js';

const TEST_MASTER_KEY = crypto.randomBytes(32).toString('hex');

test('AES-256-GCM envelope encryption round-trip succeeds for matching AAD owner', () => {
  process.env.ENCRYPTION_KEY = TEST_MASTER_KEY;
  const secret = 'sk-proj-test-secret-1234567890abcdef';
  const aad = 'user-1:openai:api_key';

  const encrypted = encryptSecret(secret, aad);
  assert.ok(!encrypted.includes(secret), 'Ciphertext must never contain plaintext secret');

  const envelope = JSON.parse(encrypted);
  assert.equal(envelope.v, 1);
  assert.equal(envelope.alg, 'aes-256-gcm-envelope');

  const decrypted = decryptSecret(encrypted, aad);
  assert.equal(decrypted, secret);
});

test('Decryption fails if AAD belongs to a different user (credential isolation)', () => {
  process.env.ENCRYPTION_KEY = TEST_MASTER_KEY;
  const secret = 'sk-ant-api03-user-a-key-9999';

  const encrypted = encryptSecret(secret, 'user-A:anthropic:api_key');
  assert.throws(
    () => decryptSecret(encrypted, 'user-B:anthropic:api_key'),
    /Unsupported state|unable to authenticate/i
  );
});

test('Decryption fails if ciphertext is tampered with', () => {
  process.env.ENCRYPTION_KEY = TEST_MASTER_KEY;
  const encrypted = encryptSecret('AIzaSyFakeGeminiKeyForTest12345', 'user-1:gemini:api_key');
  const parsed = JSON.parse(encrypted);
  // Flip one byte in ciphertext
  const ctBuf = Buffer.from(parsed.ct, 'base64');
  ctBuf[0] = ctBuf[0] ^ 0xff;
  parsed.ct = ctBuf.toString('base64');

  assert.throws(() => decryptSecret(JSON.stringify(parsed), 'user-1:gemini:api_key'));
});

test('Throws clear error when ENCRYPTION_KEY is missing', () => {
  const prev = process.env.ENCRYPTION_KEY;
  delete process.env.ENCRYPTION_KEY;
  try {
    assert.throws(() => encryptSecret('sk-test-1234567890'), /ENCRYPTION_KEY/);
  } finally {
    process.env.ENCRYPTION_KEY = prev;
  }
});

test('maskApiKey preserves prefix and last 4 chars while hiding middle', () => {
  assert.equal(maskApiKey('sk-proj-abcdef1234567890wxyz'), 'sk-••••••••••••wxyz');
  assert.equal(maskApiKey('sk-ant-api03-998877665544abcd'), 'sk-ant-••••••••••••abcd');
  assert.equal(maskApiKey('AIzaSyD1234567890efgh'), 'AIza••••••••••••efgh');
  assert.equal(maskApiKey('short'), '••••••••••••');
});

test('redactSecrets strips known secrets and standard key formats from logs/errors', () => {
  const secret = 'sk-proj-supersecretvalue98765';
  const msg = `Upstream failed with key ${secret} and Authorization: Bearer eyJhbGciOi.payload.sig`;
  const redacted = redactSecrets(msg, [secret]);
  assert.ok(!redacted.includes(secret));
  assert.ok(!redacted.includes('eyJhbGciOi.payload.sig'));
  assert.ok(redacted.includes('[REDACTED]'));
});
