import express from 'express';
import { query } from '../config/db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

function buildLastSevenDaysSkeleton() {
  const days = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setUTCHours(0, 0, 0, 0);
    d.setUTCDate(d.getUTCDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
    days.push({ date: iso, label, count: 0 });
  }
  return days;
}

/**
 * GET /api/analytics/summary
 * Real database usage & activity breakdown for the authenticated user
 */
router.get('/summary', authenticateToken, async (req, res) => {
  const userId = req.user.id;

  try {
    const [genRes, projRes, threadRes, txRes] = await Promise.all([
      query(
        `SELECT type, provider, model_used, status, created_at
         FROM generations
         WHERE user_id = $1
         ORDER BY created_at DESC`,
        [userId]
      ),
      query('SELECT COUNT(*)::int AS count FROM projects WHERE user_id = $1', [userId]),
      query('SELECT COUNT(*)::int AS count FROM chat_threads WHERE user_id = $1', [userId]),
      query(
        `SELECT id, amount, direction, action_type, balance_after, description, created_at
         FROM credit_transactions
         WHERE user_id = $1
         ORDER BY created_at DESC
         LIMIT 15`,
        [userId]
      ),
    ]);

    const generations = genRes.rows || [];
    const byType = {};
    const providerMap = new Map();
    const modelMap = new Map();
    const days = buildLastSevenDaysSkeleton();
    const dayIndex = new Map(days.map((d) => [d.date, d]));

    let completedCount = 0;
    let failedCount = 0;

    for (const row of generations) {
      const typeKey = row.type || 'other';
      byType[typeKey] = (byType[typeKey] || 0) + 1;

      if (row.status === 'failed') {
        failedCount += 1;
      } else {
        completedCount += 1;
      }

      if (row.provider) {
        providerMap.set(row.provider, (providerMap.get(row.provider) || 0) + 1);
      }

      if (row.model_used) {
        const key = `${row.provider || 'unknown'}::${row.model_used}`;
        const existing = modelMap.get(key) || {
          model: row.model_used,
          provider: row.provider || null,
          count: 0,
        };
        existing.count += 1;
        modelMap.set(key, existing);
      }

      if (row.created_at) {
        const dayKey = new Date(row.created_at).toISOString().slice(0, 10);
        const target = dayIndex.get(dayKey);
        if (target) {
          target.count += 1;
        }
      }
    }

    const totalGenerations = generations.length;
    const successRate =
      totalGenerations > 0 ? Math.round((completedCount / totalGenerations) * 100) : 100;

    const byProvider = [...providerMap.entries()]
      .map(([provider, count]) => ({ provider, count }))
      .sort((a, b) => b.count - a.count);

    const byModel = [...modelMap.values()].sort((a, b) => b.count - a.count).slice(0, 8);

    res.json({
      success: true,
      summary: {
        totals: {
          totalGenerations,
          completedCount,
          failedCount,
          successRate,
          projectsCount: projRes.rows[0]?.count ?? 0,
          threadsCount: threadRes.rows[0]?.count ?? 0,
        },
        byType,
        byProvider,
        byModel,
        dailyActivity: days,
        recentTransactions: txRes.rows || [],
      },
    });
  } catch (error) {
    console.error('[Analytics Summary Error]', error.message);
    res.status(500).json({ error: 'Failed to load analytics summary.' });
  }
});

export default router;
