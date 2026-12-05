import express from 'express';
import { query } from '../config/db.js';
import { authenticateToken } from '../middleware/auth.js';
import {
  generateCompletion,
  streamChatCompletion,
} from '../services/aiRouter.js';
import { ProviderApiError } from '../services/providers/index.js';
import { redactSecrets } from '../utils/encryption.js';

const router = express.Router();
const MAX_CONTEXT_TURNS = 16;

function normalizeContextMessages(messages) {
  if (!Array.isArray(messages) || messages.length === 0) return [];
  return messages
    .slice(-MAX_CONTEXT_TURNS)
    .map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: String(m.content ?? m.text ?? '').trim(),
      attachments: Array.isArray(m.attachments) ? m.attachments : undefined,
    }))
    .filter((m) => m.content.length > 0 || (Array.isArray(m.attachments) && m.attachments.length > 0));
}

function buildAutoTitle(promptText) {
  const clean = String(promptText || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return 'New Conversation';
  if (clean.length <= 48) return clean;
  const slice = clean.slice(0, 48);
  const lastSpace = slice.lastIndexOf(' ');
  return `${(lastSpace > 20 ? slice.slice(0, lastSpace) : slice).trim()}...`;
}

async function recordChatUsage({
  userId,
  provider = null,
  modelUsed = null,
  prompt = '',
  reply = '',
  status = 'completed',
  errorMessage = null,
}) {
  try {
    await query(
      `INSERT INTO generations (user_id, type, provider, prompt, model_used, status, error_message, output, credits_used)
       VALUES ($1, 'chat', $2, $3, $4, $5, $6, $7::jsonb, 0)`,
      [
        userId,
        provider,
        prompt,
        modelUsed,
        status,
        errorMessage ? redactSecrets(errorMessage) : null,
        JSON.stringify({ reply, modelUsed, provider }),
      ]
    );
  } catch (err) {
    console.error('[Chat Usage Record Warning]', err.message);
  }
}

async function resolveOwnedThread(threadId, userId) {
  const res = await query(
    'SELECT id, user_id, title, provider, model_used, created_at, updated_at FROM chat_threads WHERE id = $1 AND user_id = $2',
    [threadId, userId]
  );
  return res.rows[0] || null;
}

async function persistThreadTurn({
  thread,
  userId,
  userPrompt,
  assistantReply,
  provider,
  modelUsed,
  attachments = [],
}) {
  if (!thread) return null;

  await query(
    `INSERT INTO chat_messages (thread_id, user_id, role, content, provider, model_used, attachments)
     VALUES ($1, $2, 'user', $3, $4, $5, $6::jsonb)`,
    [thread.id, userId, userPrompt, provider, modelUsed, JSON.stringify(attachments || [])]
  );

  await query(
    `INSERT INTO chat_messages (thread_id, user_id, role, content, provider, model_used, attachments)
     VALUES ($1, $2, 'assistant', $3, $4, $5, '[]'::jsonb)`,
    [thread.id, userId, assistantReply, provider, modelUsed]
  );

  const shouldAutoTitle = !thread.title || thread.title === 'New Conversation';
  const nextTitle = shouldAutoTitle ? buildAutoTitle(userPrompt) : thread.title;

  const updated = await query(
    `UPDATE chat_threads
     SET title = $1,
         provider = COALESCE($2, provider),
         model_used = COALESCE($3, model_used),
         updated_at = NOW()
     WHERE id = $4 AND user_id = $5
     RETURNING id, title, provider, model_used, updated_at`,
    [nextTitle, provider, modelUsed, thread.id, userId]
  );

  return updated.rows[0] || { id: thread.id, title: nextTitle };
}

// ── Persistent Chat Thread Routes ────────────────────────────────────────────

/**
 * GET /api/chat/threads
 */
router.get('/threads', authenticateToken, async (req, res) => {
  try {
    const result = await query(
      `SELECT t.id, t.title, t.provider, t.model_used, t.created_at, t.updated_at,
              COUNT(m.id)::int AS message_count,
              (
                SELECT cm.content
                FROM chat_messages cm
                WHERE cm.thread_id = t.id
                ORDER BY cm.created_at DESC
                LIMIT 1
              ) AS last_message
       FROM chat_threads t
       LEFT JOIN chat_messages m ON m.thread_id = t.id
       WHERE t.user_id = $1
       GROUP BY t.id
       ORDER BY t.updated_at DESC
       LIMIT 100`,
      [req.user.id]
    );
    res.json({ success: true, threads: result.rows });
  } catch (error) {
    console.error('[List Chat Threads Error]', error.message);
    res.status(500).json({ error: 'Failed to load chat threads.' });
  }
});

/**
 * POST /api/chat/threads
 */
router.post('/threads', authenticateToken, async (req, res) => {
  try {
    const { title = 'New Conversation', provider = null, modelUsed = null } = req.body || {};
    const cleanTitle = String(title).trim().slice(0, 180) || 'New Conversation';

    const result = await query(
      `INSERT INTO chat_threads (user_id, title, provider, model_used)
       VALUES ($1, $2, $3, $4)
       RETURNING id, user_id, title, provider, model_used, created_at, updated_at`,
      [req.user.id, cleanTitle, provider, modelUsed]
    );

    res.status(201).json({ success: true, thread: result.rows[0] });
  } catch (error) {
    console.error('[Create Chat Thread Error]', error.message);
    res.status(500).json({ error: 'Failed to create chat thread.' });
  }
});

/**
 * GET /api/chat/threads/:id/messages
 */
router.get('/threads/:id/messages', authenticateToken, async (req, res) => {
  try {
    const thread = await resolveOwnedThread(req.params.id, req.user.id);
    if (!thread) {
      return res.status(404).json({ error: 'Chat thread not found.' });
    }

    const messagesRes = await query(
      `SELECT id, thread_id, role, content, provider, model_used, attachments, created_at
       FROM chat_messages
       WHERE thread_id = $1 AND user_id = $2
       ORDER BY created_at ASC`,
      [req.params.id, req.user.id]
    );

    res.json({
      success: true,
      thread,
      messages: messagesRes.rows,
    });
  } catch (error) {
    console.error('[Get Thread Messages Error]', error.message);
    res.status(500).json({ error: 'Failed to load thread messages.' });
  }
});

async function handleUpdateThread(req, res) {
  try {
    const existing = await resolveOwnedThread(req.params.id, req.user.id);
    if (!existing) {
      return res.status(404).json({ error: 'Chat thread not found.' });
    }

    const nextTitle =
      req.body?.title !== undefined
        ? String(req.body.title).trim().slice(0, 180) || existing.title
        : existing.title;
    const nextProvider = req.body?.provider !== undefined ? req.body.provider : existing.provider;
    const nextModel = req.body?.modelUsed !== undefined ? req.body.modelUsed : existing.model_used;

    const updated = await query(
      `UPDATE chat_threads
       SET title = $1, provider = $2, model_used = $3, updated_at = NOW()
       WHERE id = $4 AND user_id = $5
       RETURNING id, user_id, title, provider, model_used, created_at, updated_at`,
      [nextTitle, nextProvider, nextModel, req.params.id, req.user.id]
    );

    res.json({ success: true, thread: updated.rows[0] });
  } catch (error) {
    console.error('[Update Chat Thread Error]', error.message);
    res.status(500).json({ error: 'Failed to update chat thread.' });
  }
}

router.patch('/threads/:id', authenticateToken, handleUpdateThread);
router.put('/threads/:id', authenticateToken, handleUpdateThread);

/**
 * DELETE /api/chat/threads/:id
 */
router.delete('/threads/:id', authenticateToken, async (req, res) => {
  try {
    const result = await query(
      'DELETE FROM chat_threads WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.user.id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Chat thread not found.' });
    }
    res.json({ success: true, deletedId: req.params.id });
  } catch (error) {
    console.error('[Delete Chat Thread Error]', error.message);
    res.status(500).json({ error: 'Failed to delete chat thread.' });
  }
});

// ── Chat Completion & SSE Streaming Routes ───────────────────────────────────

/**
 * POST /api/chat (Normal non-streaming chat completion via user's connected BYOK provider)
 */
router.post('/', authenticateToken, async (req, res) => {
  const { messages, model, modelId, provider, systemPrompt, threadId, attachments } = req.body || {};
  const selectedModel = modelId || model || null;
  const userId = req.user.id;
  const contextMessages = normalizeContextMessages(messages);

  if (contextMessages.length === 0) {
    return res.status(400).json({ error: 'A non-empty messages array is required.' });
  }

  let ownedThread = null;
  if (threadId) {
    ownedThread = await resolveOwnedThread(threadId, userId);
    if (!ownedThread) {
      return res.status(404).json({ error: 'Chat thread not found.' });
    }
  }

  const latestPrompt = contextMessages[contextMessages.length - 1].content;

  try {
    const result = await generateCompletion({
      userId,
      provider: provider || null,
      modelId: selectedModel,
      messages: contextMessages,
      attachments: Array.isArray(attachments) ? attachments : undefined,
      systemPrompt:
        systemPrompt ||
        'You are Fantasy AI, an expert creative strategist and AI studio assistant. Provide clear, helpful, well-structured responses.',
    });

    await recordChatUsage({
      userId,
      provider: result.provider,
      modelUsed: result.modelUsed,
      prompt: latestPrompt,
      reply: result.text,
      status: 'completed',
    });

    let updatedThread = null;
    if (ownedThread) {
      updatedThread = await persistThreadTurn({
        thread: ownedThread,
        userId,
        userPrompt: latestPrompt,
        assistantReply: result.text,
        provider: result.provider,
        modelUsed: result.modelUsed,
        attachments,
      });
    }

    return res.json({
      success: true,
      reply: result.text,
      provider: result.provider,
      modelUsed: result.modelUsed,
      billingMode: 'byok',
      ...(updatedThread ? { thread: updatedThread } : {}),
    });
  } catch (err) {
    await recordChatUsage({
      userId,
      provider: err?.provider || provider || null,
      modelUsed: selectedModel,
      prompt: latestPrompt,
      status: 'failed',
      errorMessage: err?.message,
    });

    if (err instanceof ProviderApiError || err?.source === 'provider') {
      return res.status(err.statusCode || 400).json({
        error: redactSecrets(err.message),
        code: err.code,
        source: 'provider',
        provider: err.provider,
        connectionStatus: err.connectionStatus || null,
      });
    }

    return res.status(500).json({ error: 'Failed to generate chat response.' });
  }
});

/**
 * POST /api/chat/stream
 * Streams tokens incrementally via Server-Sent Events (SSE) using the user's connected BYOK provider.
 */
router.post('/stream', authenticateToken, async (req, res) => {
  const { messages, model, modelId, provider, systemPrompt, threadId, attachments } = req.body || {};
  const selectedModel = modelId || model || null;
  const userId = req.user.id;
  const contextMessages = normalizeContextMessages(messages);

  if (contextMessages.length === 0) {
    return res.status(400).json({ error: 'A non-empty messages array is required.' });
  }

  let ownedThread = null;
  if (threadId) {
    ownedThread = await resolveOwnedThread(threadId, userId);
    if (!ownedThread) {
      return res.status(404).json({ error: 'Chat thread not found.' });
    }
  }

  const latestPrompt = contextMessages[contextMessages.length - 1].content;

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const abortController = new AbortController();
  let clientDisconnected = false;
  let hasStreamedTokens = false;

  res.on('close', () => {
    if (!res.writableEnded) {
      clientDisconnected = true;
      abortController.abort();
    }
  });

  try {
    const result = await streamChatCompletion({
      userId,
      provider: provider || null,
      modelId: selectedModel,
      messages: contextMessages,
      attachments: Array.isArray(attachments) ? attachments : undefined,
      systemPrompt:
        systemPrompt ||
        'You are Fantasy AI, an expert creative strategist and AI studio partner. Provide clear, insightful, well-structured responses.',
      signal: abortController.signal,
      onToken: (token) => {
        if (clientDisconnected || res.writableEnded) return;
        hasStreamedTokens = true;
        res.write(`data: ${JSON.stringify({ token, text: token })}\n\n`);
      },
    });

    if (hasStreamedTokens && result.fullText) {
      await recordChatUsage({
        userId,
        provider: result.provider,
        modelUsed: result.modelUsed,
        prompt: latestPrompt,
        reply: result.fullText,
        status: 'completed',
      });
    }

    let updatedThread = null;
    if (ownedThread && result.fullText) {
      updatedThread = await persistThreadTurn({
        thread: ownedThread,
        userId,
        userPrompt: latestPrompt,
        assistantReply: result.fullText,
        provider: result.provider,
        modelUsed: result.modelUsed,
        attachments,
      });
    }

    if (!clientDisconnected && !res.writableEnded) {
      res.write(
        `data: ${JSON.stringify({
          done: true,
          provider: result.provider,
          modelUsed: result.modelUsed,
          billingMode: 'byok',
          ...(updatedThread ? { threadId: updatedThread.id, threadTitle: updatedThread.title } : {}),
        })}\n\n`
      );
      res.write('data: [DONE]\n\n');
      res.end();
    }
  } catch (err) {
    await recordChatUsage({
      userId,
      provider: err?.provider || provider || null,
      modelUsed: selectedModel,
      prompt: latestPrompt,
      status: 'failed',
      errorMessage: err?.message,
    });

    if (!clientDisconnected && !res.writableEnded) {
      res.write(
        `data: ${JSON.stringify({
          error: redactSecrets(err?.message || 'Chat stream failed.'),
          code: err?.code || 'PROVIDER_ERROR',
          source: err?.source || 'provider',
          provider: err?.provider || provider || null,
          connectionStatus: err?.connectionStatus || null,
        })}\n\n`
      );
      res.write('data: [DONE]\n\n');
      res.end();
    }
  }
});

export default router;
