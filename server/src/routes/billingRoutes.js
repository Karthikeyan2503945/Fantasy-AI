import express from 'express';
import jwt from 'jsonwebtoken';
import { query } from '../config/db.js';
import { getJwtSecret } from '../config/env.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/billing/wallet
 * Returns current credit wallet state
 */
router.get('/wallet', authenticateToken, async (req, res) => {
  try {
    const result = await query(
      `SELECT w.balance, w.monthly_allowance, w.renewed_at, w.expires_at, u.plan_tier
       FROM credit_wallets w
       JOIN users u ON u.id = w.user_id
       WHERE w.user_id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.json({
        success: true,
        wallet: {
          balance: 100,
          monthly_allowance: 100,
          monthlyAllowance: 100,
          plan_tier: 'free',
          planTier: 'free',
          billingMode: 'byok',
        },
      });
    }

    const row = result.rows[0];
    res.json({
      success: true,
      wallet: {
        ...row,
        monthlyAllowance: row.monthly_allowance,
        planTier: row.plan_tier,
        billingMode: 'byok',
      },
    });
  } catch (error) {
    console.error('[Wallet Error]', error);
    res.status(500).json({ error: 'Failed to fetch credit wallet' });
  }
});

/**
 * GET /api/billing/history
 * Returns credit transaction audit log
 */
router.get('/history', authenticateToken, async (req, res) => {
  try {
    const result = await query(
      `SELECT * FROM credit_transactions WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50`,
      [req.user.id]
    );

    res.json({ success: true, transactions: result.rows });
  } catch (error) {
    console.error('[Billing History Error]', error);
    res.status(500).json({ error: 'Failed to fetch billing history' });
  }
});

/**
 * POST /api/billing/waitlist
 * Persists Pro waitlist signups in PostgreSQL
 */
router.post('/waitlist', async (req, res) => {
  const email = req.body?.email?.trim()?.toLowerCase();
  const plan = String(req.body?.plan || 'pro').trim().toLowerCase() || 'pro';

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  let optionalUserId = null;
  const authHeader = req.headers?.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      const decoded = jwt.verify(authHeader.slice(7), getJwtSecret());
      optionalUserId = decoded?.id || null;
    } catch {
      // Ignore expired/invalid token for optional attribution
    }
  }

  try {
    const result = await query(
      `INSERT INTO waitlist (user_id, email, plan)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE SET plan = EXCLUDED.plan
       RETURNING id, email, plan, created_at`,
      [optionalUserId, email, plan]
    );

    res.status(201).json({
      success: true,
      entry: result.rows[0],
      message: `Saved ${email} to the Fantasy Pro waitlist.`,
    });
  } catch (error) {
    console.error('[Waitlist Error]', error.message);
    res.status(500).json({ error: 'Unable to save waitlist signup right now.' });
  }
});

export default router;
