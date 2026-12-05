import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import {
  disconnectProvider,
  listUserAvailableModels,
  listUserConnections,
  saveProviderApiKey,
  testProviderConnection,
} from '../services/connectionService.js';
import { ProviderApiError } from '../services/providers/index.js';
import { redactSecrets } from '../utils/encryption.js';

const router = express.Router();

function sendConnectionError(res, error) {
  if (error instanceof ProviderApiError || error?.source === 'provider') {
    return res.status(error.statusCode || 400).json({
      error: redactSecrets(error.message),
      code: error.code,
      source: 'provider',
      provider: error.provider,
      connectionStatus: error.connectionStatus || null,
    });
  }

  console.error('[Connection Route Error]', redactSecrets(error?.message || error));
  return res.status(500).json({
    error: 'Failed to process provider connection request.',
  });
}

/**
 * GET /api/connections
 * Return all supported providers and the authenticated user's connection metadata (never secrets).
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    const connections = await listUserConnections(req.user.id);
    res.json({ success: true, connections });
  } catch (error) {
    sendConnectionError(res, error);
  }
});

/**
 * POST /api/connections/:provider/api-key
 * Validate, encrypt (AES-256-GCM envelope), and save/replace a user's API key.
 */
router.post('/:provider/api-key', authenticateToken, async (req, res) => {
  const { provider } = req.params;
  const { apiKey } = req.body || {};

  try {
    const connection = await saveProviderApiKey(req.user.id, provider, apiKey);
    res.status(200).json({
      success: true,
      connection,
      models: connection.models,
    });
  } catch (error) {
    sendConnectionError(res, error);
  }
});

/**
 * POST /api/connections/:provider/test
 * Test an existing saved provider connection for the authenticated user.
 */
router.post('/:provider/test', authenticateToken, async (req, res) => {
  const { provider } = req.params;

  try {
    const result = await testProviderConnection(req.user.id, provider);
    res.json({
      success: true,
      valid: result.valid,
      connection: result.connection,
      models: result.models,
    });
  } catch (error) {
    sendConnectionError(res, error);
  }
});

/**
 * DELETE /api/connections/:provider
 * Disconnect a provider and remove its encrypted credentials from the database.
 */
router.delete('/:provider', authenticateToken, async (req, res) => {
  const { provider } = req.params;

  try {
    const result = await disconnectProvider(req.user.id, provider);
    res.json(result);
  } catch (error) {
    sendConnectionError(res, error);
  }
});

export default router;

/**
 * Separate handler for GET /api/models
 */
export async function getAvailableModelsHandler(req, res) {
  try {
    const refresh = req.query?.refresh === 'true';
    const data = await listUserAvailableModels(req.user.id, { refresh });
    res.json({
      success: true,
      models: data.models,
      connectedProviders: data.connectedProviders,
    });
  } catch (error) {
    sendConnectionError(res, error);
  }
}
