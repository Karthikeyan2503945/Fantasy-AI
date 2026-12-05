import { pool, query } from '../config/db.js';
import {
  decryptSecret,
  encryptSecret,
  maskApiKey,
  redactSecrets,
} from '../utils/encryption.js';
import {
  assertSupportedProvider,
  getProviderAdapter,
  PROVIDER_META,
  ProviderApiError,
  SUPPORTED_PROVIDERS,
} from './providers/index.js';

function makeAad(userId, provider, authType = 'api_key') {
  return `${userId}:${provider}:${authType}`;
}

function sanitizeConnection(providerId, rows = []) {
  const meta = PROVIDER_META[providerId];
  const apiKeyRow = rows.find((r) => r.provider === providerId && r.auth_type === 'api_key') || null;
  const oauthRow = rows.find((r) => r.provider === providerId && r.auth_type === 'oauth') || null;
  const primaryRow = apiKeyRow || oauthRow;

  const models = Array.isArray(primaryRow?.discovered_models)
    ? primaryRow.discovered_models
    : [];

  return {
    provider: providerId,
    label: meta.label,
    keyPlaceholder: meta.keyPlaceholder,
    docsUrl: meta.docsUrl,
    billingNotice: meta.billingNotice,
    connected: Boolean(primaryRow && primaryRow.status === 'connected'),
    authType: primaryRow ? primaryRow.auth_type : null,
    status: primaryRow?.status || 'disconnected',
    maskedKey: apiKeyRow?.masked_key || null,
    lastValidatedAt: primaryRow?.last_validated_at || null,
    lastError: primaryRow?.last_error || null,
    modelCount: models.length,
    models,
    connections: {
      apiKey: apiKeyRow
        ? {
            connected: apiKeyRow.status === 'connected',
            status: apiKeyRow.status,
            maskedKey: apiKeyRow.masked_key,
            lastValidatedAt: apiKeyRow.last_validated_at,
            lastError: apiKeyRow.last_error,
            modelCount: Array.isArray(apiKeyRow.discovered_models)
              ? apiKeyRow.discovered_models.length
              : 0,
          }
        : null,
      oauth: oauthRow
        ? {
            connected: oauthRow.status === 'connected',
            status: oauthRow.status,
            lastValidatedAt: oauthRow.last_validated_at,
            lastError: oauthRow.last_error,
            modelCount: Array.isArray(oauthRow.discovered_models)
              ? oauthRow.discovered_models.length
              : 0,
          }
        : null,
    },
  };
}

/**
 * List connection statuses for all 4 supported providers for the authenticated user.
 * Never queries or returns encrypted_credentials.
 */
export async function listUserConnections(userId) {
  const res = await query(
    `SELECT id, user_id, provider, auth_type, masked_key, status,
            last_validated_at, last_error, discovered_models, created_at, updated_at
     FROM provider_connections
     WHERE user_id = $1`,
    [userId]
  );

  const rows = res.rows || [];
  return SUPPORTED_PROVIDERS.map((providerId) => sanitizeConnection(providerId, rows));
}

/**
 * Validate, encrypt (AES-256-GCM envelope), and save or replace a user's API key.
 */
export async function saveProviderApiKey(userId, provider, rawApiKey) {
  const cleanProvider = assertSupportedProvider(provider);
  const apiKey = typeof rawApiKey === 'string' ? rawApiKey.trim() : '';

  if (!apiKey || apiKey.length < 8) {
    throw new ProviderApiError({
      message: `Please enter a valid ${PROVIDER_META[cleanProvider].label} API key.`,
      code: 'INVALID_KEY',
      statusCode: 422,
      provider: cleanProvider,
      connectionStatus: 'invalid',
    });
  }

  const adapter = getProviderAdapter(cleanProvider);
  // Validate key with the provider and dynamically discover compatible models
  const validation = await adapter.validateCredentials(apiKey);
  const models = Array.isArray(validation?.models) ? validation.models : [];

  if (models.length === 0) {
    throw new ProviderApiError({
      message: `Your ${PROVIDER_META[cleanProvider].label} API key authenticated, but no compatible chat models are enabled on your account.`,
      code: 'UNSUPPORTED_MODEL',
      statusCode: 403,
      provider: cleanProvider,
      connectionStatus: 'error',
    });
  }

  const encryptedCredentials = encryptSecret(
    apiKey,
    makeAad(userId, cleanProvider, 'api_key')
  );
  const maskedKey = maskApiKey(apiKey);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const upsertRes = await client.query(
      `INSERT INTO provider_connections (
         user_id, provider, auth_type, encrypted_credentials, masked_key,
         status, last_validated_at, last_error, discovered_models, updated_at
       )
       VALUES ($1, $2, 'api_key', $3, $4, 'connected', NOW(), NULL, $5::jsonb, NOW())
       ON CONFLICT (user_id, provider, auth_type)
       DO UPDATE SET
         encrypted_credentials = EXCLUDED.encrypted_credentials,
         masked_key = EXCLUDED.masked_key,
         status = 'connected',
         last_validated_at = NOW(),
         last_error = NULL,
         discovered_models = EXCLUDED.discovered_models,
         updated_at = NOW()
       RETURNING id, user_id, provider, auth_type, masked_key, status,
                 last_validated_at, last_error, discovered_models, created_at, updated_at`,
      [userId, cleanProvider, encryptedCredentials, maskedKey, JSON.stringify(models)]
    );

    await client.query('COMMIT');
    return sanitizeConnection(cleanProvider, upsertRes.rows);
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

/**
 * Test a stored provider API key connection for the authenticated user.
 */
export async function testProviderConnection(userId, provider) {
  const cleanProvider = assertSupportedProvider(provider);

  const res = await query(
    `SELECT id, user_id, provider, auth_type, encrypted_credentials, masked_key, status
     FROM provider_connections
     WHERE user_id = $1 AND provider = $2 AND auth_type = 'api_key'`,
    [userId, cleanProvider]
  );

  const row = res.rows[0];
  if (!row) {
    throw new ProviderApiError({
      message: `${PROVIDER_META[cleanProvider].label} is not connected for your account.`,
      code: 'PROVIDER_NOT_CONNECTED',
      statusCode: 404,
      provider: cleanProvider,
      connectionStatus: 'disconnected',
    });
  }

  const apiKey = decryptSecret(
    row.encrypted_credentials,
    makeAad(userId, cleanProvider, 'api_key')
  );
  const adapter = getProviderAdapter(cleanProvider);

  try {
    const validation = await adapter.validateCredentials(apiKey);
    const models = Array.isArray(validation?.models) ? validation.models : [];

    const updatedRes = await query(
      `UPDATE provider_connections
       SET status = 'connected',
           last_validated_at = NOW(),
           last_error = NULL,
           discovered_models = $3::jsonb,
           updated_at = NOW()
       WHERE id = $1 AND user_id = $2
       RETURNING id, user_id, provider, auth_type, masked_key, status,
                 last_validated_at, last_error, discovered_models, created_at, updated_at`,
      [row.id, userId, JSON.stringify(models)]
    );

    return {
      valid: true,
      connection: sanitizeConnection(cleanProvider, updatedRes.rows),
      models,
    };
  } catch (err) {
    const safeError = redactSecrets(err?.message || 'Credential test failed', [apiKey]);
    const nextStatus = err?.connectionStatus || 'error';

    await query(
      `UPDATE provider_connections
       SET status = $3,
           last_validated_at = NOW(),
           last_error = $4,
           updated_at = NOW()
       WHERE id = $1 AND user_id = $2`,
      [row.id, userId, nextStatus, safeError]
    );

    throw err;
  }
}

/**
 * Disconnect an API key provider connection and permanently remove stored credentials.
 */
export async function disconnectProvider(userId, provider) {
  const cleanProvider = assertSupportedProvider(provider);

  const res = await query(
    `DELETE FROM provider_connections
     WHERE user_id = $1 AND provider = $2 AND auth_type = 'api_key'
     RETURNING id`,
    [userId, cleanProvider]
  );

  if (res.rowCount === 0) {
    throw new ProviderApiError({
      message: `No ${PROVIDER_META[cleanProvider].label} API key connection found to disconnect.`,
      code: 'PROVIDER_NOT_CONNECTED',
      statusCode: 404,
      provider: cleanProvider,
    });
  }

  return {
    success: true,
    provider: cleanProvider,
    connection: sanitizeConnection(cleanProvider, []),
  };
}

/**
 * Server-side only: Retrieve and decrypt the user's connected API key for inference.
 */
export async function getDecryptedProviderCredential(userId, provider) {
  const cleanProvider = assertSupportedProvider(provider);

  const res = await query(
    `SELECT id, user_id, provider, auth_type, encrypted_credentials, status, discovered_models
     FROM provider_connections
     WHERE user_id = $1 AND provider = $2 AND auth_type = 'api_key'`,
    [userId, cleanProvider]
  );

  const row = res.rows[0];
  if (!row) {
    throw new ProviderApiError({
      message: `Your ${PROVIDER_META[cleanProvider].label} account is not connected. Add your API key in Settings → AI Connections to use ${PROVIDER_META[cleanProvider].label} models.`,
      code: 'PROVIDER_NOT_CONNECTED',
      statusCode: 400,
      provider: cleanProvider,
      connectionStatus: 'disconnected',
    });
  }

  if (row.status === 'invalid' || row.status === 'revoked') {
    throw new ProviderApiError({
      message: `Your ${PROVIDER_META[cleanProvider].label} API key is marked as ${row.status}. Please update or re-test your key in Settings → AI Connections.`,
      code: row.status === 'revoked' ? 'REVOKED_KEY' : 'INVALID_KEY',
      statusCode: 422,
      provider: cleanProvider,
      connectionStatus: row.status,
    });
  }

  if (row.status !== 'connected') {
    throw new ProviderApiError({
      message: `Your ${PROVIDER_META[cleanProvider].label} connection is currently ${row.status}. Re-test or reconnect it in Settings → AI Connections.`,
      code: 'PROVIDER_NOT_CONNECTED',
      statusCode: 400,
      provider: cleanProvider,
      connectionStatus: row.status,
    });
  }

  const apiKey = decryptSecret(
    row.encrypted_credentials,
    makeAad(userId, cleanProvider, 'api_key')
  );

  return {
    connectionId: row.id,
    provider: cleanProvider,
    apiKey,
    discoveredModels: Array.isArray(row.discovered_models) ? row.discovered_models : [],
  };
}

/**
 * Update stored connection status after an upstream failure (never storing secrets).
 */
export async function markConnectionErrorStatus(userId, provider, status, message) {
  if (!userId || !provider || !status) return;
  try {
    await query(
      `UPDATE provider_connections
       SET status = $3,
           last_error = $4,
           updated_at = NOW()
       WHERE user_id = $1 AND provider = $2 AND auth_type = 'api_key'`,
      [userId, provider, status, redactSecrets(message || '')]
    );
  } catch (err) {
    console.error('[ConnectionService] Failed to update status:', err.message);
  }
}

/**
 * Aggregate dynamically discovered models across all of the authenticated user's connected providers.
 */
export async function listUserAvailableModels(userId, { refresh = false } = {}) {
  const res = await query(
    `SELECT id, user_id, provider, auth_type, encrypted_credentials, status, discovered_models
     FROM provider_connections
     WHERE user_id = $1 AND status = 'connected'`,
    [userId]
  );

  const rows = res.rows || [];
  const models = [];
  const connectedProviders = [];

  for (const row of rows) {
    if (!SUPPORTED_PROVIDERS.includes(row.provider)) continue;

    let providerModels = Array.isArray(row.discovered_models)
      ? row.discovered_models
      : [];

    if (refresh && row.auth_type === 'api_key') {
      try {
        const apiKey = decryptSecret(
          row.encrypted_credentials,
          makeAad(userId, row.provider, 'api_key')
        );
        const adapter = getProviderAdapter(row.provider);
        providerModels = await adapter.listModels(apiKey);
        await query(
          `UPDATE provider_connections
           SET discovered_models = $3::jsonb, last_validated_at = NOW(), last_error = NULL, updated_at = NOW()
           WHERE id = $1 AND user_id = $2`,
          [row.id, userId, JSON.stringify(providerModels)]
        );
      } catch (err) {
        const safeErr = redactSecrets(err?.message || 'Refresh failed');
        if (err?.connectionStatus) {
          await markConnectionErrorStatus(userId, row.provider, err.connectionStatus, safeErr);
          continue;
        }
      }
    }

    connectedProviders.push(row.provider);
    for (const model of providerModels) {
      models.push({
        ...model,
        provider: row.provider,
        providerLabel: PROVIDER_META[row.provider].label,
      });
    }
  }

  return {
    models,
    connectedProviders: [...new Set(connectedProviders)],
  };
}

/**
 * Infer provider from a model identifier strictly when the caller omitted `provider`.
 * Never falls back to an unrelated provider.
 */
export function inferProviderFromModelId(modelId) {
  const id = String(modelId || '').trim().toLowerCase();
  if (!id) return null;
  if (id.startsWith('claude')) return 'anthropic';
  if (id.startsWith('gemini') || id.startsWith('gemma')) return 'gemini';
  if (id.startsWith('deepseek')) return 'deepseek';
  if (id.startsWith('gpt-') || id.startsWith('chatgpt-') || /^o[134]/.test(id)) return 'openai';
  return null;
}

/**
 * Resolve and validate the exact (provider, model) pair against the user's active connections.
 * Never switches to another provider silently.
 */
export async function resolveUserProviderAndModel(userId, { provider, modelId } = {}) {
  const cleanModelId = typeof modelId === 'string' ? modelId.trim() : '';
  let targetProvider = provider ? assertSupportedProvider(provider) : null;

  if (!targetProvider && cleanModelId) {
    // First look in user's connected discovered_models for an exact ID match
    const connRes = await query(
      `SELECT provider, discovered_models
       FROM provider_connections
       WHERE user_id = $1 AND status = 'connected'`,
      [userId]
    );
    for (const row of connRes.rows) {
      const list = Array.isArray(row.discovered_models) ? row.discovered_models : [];
      if (list.some((m) => m.id === cleanModelId)) {
        targetProvider = row.provider;
        break;
      }
    }

    // Fallback to deterministic prefix inference for clear model IDs
    if (!targetProvider) {
      targetProvider = inferProviderFromModelId(cleanModelId);
    }
  }

  if (!targetProvider) {
    throw new ProviderApiError({
      message: 'Please select a model from a connected AI provider in Settings → AI Connections.',
      code: 'PROVIDER_NOT_CONNECTED',
      statusCode: 400,
    });
  }

  const credential = await getDecryptedProviderCredential(userId, targetProvider);
  const discovered = credential.discoveredModels;

  if (discovered.length === 0) {
    throw new ProviderApiError({
      message: `No compatible models found for your ${PROVIDER_META[targetProvider].label} connection. Click "Test" in AI Connections to refresh models.`,
      code: 'UNSUPPORTED_MODEL',
      statusCode: 400,
      provider: targetProvider,
    });
  }

  let resolvedModel = cleanModelId;
  if (!resolvedModel) {
    resolvedModel = discovered[0].id;
  } else {
    const matched = discovered.find((m) => m.id === resolvedModel);
    if (!matched) {
      throw new ProviderApiError({
        message: `Model "${resolvedModel}" is not available under your connected ${PROVIDER_META[targetProvider].label} API key.`,
        code: 'UNSUPPORTED_MODEL',
        statusCode: 400,
        provider: targetProvider,
      });
    }
  }

  return {
    provider: targetProvider,
    model: resolvedModel,
    apiKey: credential.apiKey,
    discoveredModels: discovered,
  };
}
