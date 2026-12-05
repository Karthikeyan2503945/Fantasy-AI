import { pool } from '../config/db.js';

export class InsufficientCreditsError extends Error {
  constructor(message, currentBalance = 0, requiredCredits = 0) {
    super(message);
    this.name = 'InsufficientCreditsError';
    this.statusCode = 402;
    this.currentBalance = currentBalance;
    this.requiredCredits = requiredCredits;
  }
}

/**
 * Atomically check and reserve (deduct) credits inside a PostgreSQL transaction.
 * Locks the user's wallet row with SELECT ... FOR UPDATE to prevent race conditions.
 *
 * @param {string} userId - UUID of the authenticated user
 * @param {number} cost - Credit amount to deduct (0 for BYOK)
 * @param {string} description - Human-readable description for credit_transactions
 * @param {string} [actionType='generation'] - Action category stored in credit_transactions
 * @param {string|null} [referenceId=null] - Optional UUID linking to generation/project
 * @returns {Promise<{success: boolean, remainingCredits: number, deducted: number, byok: boolean}>}
 */
export async function reserveCredits(
  userId,
  cost,
  description,
  actionType = 'generation',
  referenceId = null
) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    let walletRes = await client.query(
      `SELECT balance FROM credit_wallets WHERE user_id = $1 FOR UPDATE`,
      [userId]
    );

    if (walletRes.rows.length === 0) {
      // Backfill wallet from users.credits if a user record exists without a wallet row
      const userRes = await client.query(
        `SELECT credits FROM users WHERE id = $1 FOR UPDATE`,
        [userId]
      );
      if (userRes.rows.length === 0) {
        await client.query('ROLLBACK');
        throw new InsufficientCreditsError('User credit wallet not found.', 0, cost);
      }
      const initialBalance = Math.max(0, userRes.rows[0].credits ?? 0);
      await client.query(
        `INSERT INTO credit_wallets (user_id, balance, monthly_allowance)
         VALUES ($1, $2, 100)
         ON CONFLICT (user_id) DO NOTHING`,
        [userId, initialBalance]
      );
      walletRes = await client.query(
        `SELECT balance FROM credit_wallets WHERE user_id = $1 FOR UPDATE`,
        [userId]
      );
    }

    const currentBalance = walletRes.rows[0]?.balance ?? 0;

    // BYOK or zero-cost operations skip deduction
    if (cost <= 0) {
      await client.query('COMMIT');
      return {
        success: true,
        remainingCredits: currentBalance,
        deducted: 0,
        byok: true,
      };
    }

    if (currentBalance < cost) {
      await client.query('ROLLBACK');
      throw new InsufficientCreditsError(
        `Insufficient credits. This action requires ${cost} credits, but your current balance is ${currentBalance}.`,
        currentBalance,
        cost
      );
    }

    const newBalance = currentBalance - cost;

    await client.query(
      `UPDATE credit_wallets SET balance = $1 WHERE user_id = $2`,
      [newBalance, userId]
    );

    await client.query(
      `UPDATE users SET credits = $1, updated_at = NOW() WHERE id = $2`,
      [newBalance, userId]
    );

    await client.query(
      `INSERT INTO credit_transactions (user_id, amount, direction, action_type, reference_id, balance_after, description)
       VALUES ($1, $2, 'debit', $3, $4, $5, $6)`,
      [userId, cost, actionType, referenceId, newBalance, description]
    );

    await client.query('COMMIT');

    return {
      success: true,
      remainingCredits: newBalance,
      deducted: cost,
      byok: false,
    };
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // Ignore rollback errors if transaction was already closed
    }
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Atomically refund credits when an upstream AI generation or stream fails.
 *
 * @param {string} userId - UUID of the authenticated user
 * @param {number} cost - Credit amount to refund
 * @param {string} reason - Reason logged in credit_transactions
 * @param {string} [actionType='refund'] - Action type for ledger audit
 * @param {string|null} [referenceId=null] - Optional UUID reference
 * @returns {Promise<{success: boolean, remainingCredits: number|null, refunded: number}>}
 */
export async function refundCredits(
  userId,
  cost,
  reason,
  actionType = 'refund',
  referenceId = null
) {
  if (!cost || cost <= 0) {
    return { success: true, remainingCredits: null, refunded: 0 };
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const walletRes = await client.query(
      `SELECT balance FROM credit_wallets WHERE user_id = $1 FOR UPDATE`,
      [userId]
    );

    if (walletRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return { success: false, remainingCredits: null, refunded: 0 };
    }

    const currentBalance = walletRes.rows[0].balance ?? 0;
    const newBalance = currentBalance + cost;

    await client.query(
      `UPDATE credit_wallets SET balance = $1 WHERE user_id = $2`,
      [newBalance, userId]
    );

    await client.query(
      `UPDATE users SET credits = $1, updated_at = NOW() WHERE id = $2`,
      [newBalance, userId]
    );

    await client.query(
      `INSERT INTO credit_transactions (user_id, amount, direction, action_type, reference_id, balance_after, description)
       VALUES ($1, $2, 'credit', $3, $4, $5, $6)`,
      [userId, cost, actionType, referenceId, newBalance, `Refund: ${reason}`]
    );

    await client.query('COMMIT');

    return {
      success: true,
      remainingCredits: newBalance,
      refunded: cost,
    };
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // Ignore rollback errors
    }
    console.error('[CreditLedger] Refund failed:', error.message);
    return { success: false, remainingCredits: null, refunded: 0 };
  } finally {
    client.release();
  }
}
