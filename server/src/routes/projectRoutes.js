import express from 'express';
import { query } from '../config/db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/projects
 * Fetches all projects for authenticated user
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await query(
      `SELECT * FROM projects WHERE user_id = $1 ORDER BY is_pinned DESC, updated_at DESC`,
      [req.user.id]
    );
    res.json({ success: true, projects: result.rows });
  } catch (error) {
    console.error('[Get Projects Error]', error);
    res.status(500).json({ error: 'Failed to fetch projects' });
  }
});

/**
 * POST /api/projects
 * Creates a new project
 */
router.post('/', authenticateToken, async (req, res) => {
  const { title, description, projectType = 'Campaign', tags = [], data = {} } = req.body;

  try {
    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Project title is required' });
    }

    const result = await query(
      `INSERT INTO projects (user_id, title, description, project_type, tags, data)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [req.user.id, title.trim(), description || '', projectType, tags, data]
    );

    res.status(201).json({ success: true, project: result.rows[0] });
  } catch (error) {
    console.error('[Create Project Error]', error);
    res.status(500).json({ error: 'Failed to create project' });
  }
});

/**
 * PUT /api/projects/:id
 * Updates a project owned by the authenticated user
 */
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const existingRes = await query(
      'SELECT * FROM projects WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );
    const existing = existingRes.rows[0];
    if (!existing) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const { title, description, projectType, isPinned, tags, data } = req.body || {};
    const nextTitle = title !== undefined ? String(title).trim() : existing.title;
    if (!nextTitle) {
      return res.status(400).json({ error: 'Project title cannot be empty' });
    }

    const updated = await query(
      `UPDATE projects
       SET title = $1,
           description = $2,
           project_type = $3,
           is_pinned = $4,
           tags = $5,
           data = $6,
           updated_at = NOW()
       WHERE id = $7 AND user_id = $8
       RETURNING *`,
      [
        nextTitle,
        description !== undefined ? String(description) : existing.description,
        projectType !== undefined ? String(projectType) : existing.project_type,
        isPinned !== undefined ? Boolean(isPinned) : existing.is_pinned,
        Array.isArray(tags) ? tags : existing.tags,
        data !== undefined ? data : existing.data,
        req.params.id,
        req.user.id,
      ]
    );

    res.json({ success: true, project: updated.rows[0] });
  } catch (error) {
    console.error('[Update Project Error]', error);
    res.status(500).json({ error: 'Failed to update project' });
  }
});

/**
 * POST /api/projects/:id/duplicate
 * Duplicates a project owned by the authenticated user
 */
router.post('/:id/duplicate', authenticateToken, async (req, res) => {
  try {
    const existingRes = await query(
      'SELECT * FROM projects WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );
    const existing = existingRes.rows[0];
    if (!existing) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const copyRes = await query(
      `INSERT INTO projects (user_id, title, description, project_type, is_pinned, tags, data)
       VALUES ($1, $2, $3, $4, FALSE, $5, $6)
       RETURNING *`,
      [
        req.user.id,
        `${existing.title} (Copy)`.slice(0, 255),
        existing.description || '',
        existing.project_type || 'Campaign',
        existing.tags || [],
        existing.data || {},
      ]
    );

    res.status(201).json({ success: true, project: copyRes.rows[0] });
  } catch (error) {
    console.error('[Duplicate Project Error]', error);
    res.status(500).json({ error: 'Failed to duplicate project' });
  }
});

/**
 * DELETE /api/projects/:id
 * Deletes a project owned by user
 */
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const result = await query(
      `DELETE FROM projects WHERE id = $1 AND user_id = $2 RETURNING id`,
      [req.params.id, req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    res.json({ success: true, deletedId: req.params.id });
  } catch (error) {
    console.error('[Delete Project Error]', error);
    res.status(500).json({ error: 'Failed to delete project' });
  }
});

export default router;
