import express from 'express';
import { query } from '../config/db.js';
import { authenticateToken } from '../middleware/auth.js';
import { generateCompletion } from '../services/aiRouter.js';
import {
  generateAudioWithByok,
  generateImageWithByok,
} from '../services/mediaService.js';
import { ProviderApiError } from '../services/providers/index.js';
import { redactSecrets } from '../utils/encryption.js';

const router = express.Router();

const WRITING_STYLE_INSTRUCTIONS = {
  default: 'Balanced, engaging, and crystal clear for modern digital audiences.',
  professional: 'Authoritative B2B executive tone: concise, strategic, data-minded, and business-oriented.',
  conversational: 'Relatable, energetic, punchy, and social-ready with natural human rhythm.',
  creative: 'Imaginative, vivid storytelling rich with sensory depth and striking metaphors.',
  technical: 'Structured, analytical, engineering-grade precision with clear architectural takeaways.',
};

function getStyleGuide(writingStyle) {
  return WRITING_STYLE_INSTRUCTIONS[writingStyle] || WRITING_STYLE_INSTRUCTIONS.default;
}

function handleGenerationError(res, error) {
  if (error instanceof ProviderApiError || error?.source === 'provider') {
    return res.status(error.statusCode || 400).json({
      error: redactSecrets(error.message),
      code: error.code,
      source: 'provider',
      provider: error.provider,
      connectionStatus: error.connectionStatus || null,
    });
  }

  console.error('[Generation Error]', redactSecrets(error?.message || error));
  return res.status(500).json({
    error: redactSecrets(error?.message || 'AI generation failed.'),
  });
}

async function logFailedGeneration({ userId, type, provider, prompt, modelUsed, errorMessage }) {
  try {
    await query(
      `INSERT INTO generations (user_id, type, provider, prompt, model_used, status, error_message, output, credits_used)
       VALUES ($1, $2, $3, $4, $5, 'failed', $6, '{}'::jsonb, 0)`,
      [
        userId,
        type,
        provider || null,
        prompt,
        modelUsed || null,
        redactSecrets(errorMessage || 'Generation failed'),
      ]
    );
  } catch {
    // Non-blocking audit log error
  }
}

/**
 * POST /api/generate/campaign
 * Chained 4-Stage Campaign Pipeline using the authenticated user's connected BYOK provider.
 */
router.post('/campaign', authenticateToken, async (req, res) => {
  const {
    prompt,
    writingStyle = 'default',
    provider = null,
    modelId,
    model,
    citationEnabled = false,
    projectId = null,
    attachments = [],
  } = req.body || {};

  const selectedModel = modelId || model || null;
  const userId = req.user.id;

  if (!prompt || !prompt.trim()) {
    return res.status(400).json({ error: 'Prompt is required.' });
  }

  const cleanPrompt = prompt.trim();
  const styleGuide = getStyleGuide(writingStyle);

  try {
    // ── STAGE 1: Strategy Brief (Strict JSON) ──────────────────────────────
    const stage1 = await generateCompletion({
      userId,
      provider,
      modelId: selectedModel,
      attachments: Array.isArray(attachments) ? attachments : [],
      temperature: 0.5,
      maxTokens: 900,
      expectJson: true,
      systemPrompt: `You are a Principal Brand Strategist at Fantasy AI.
Analyze the user's seed idea and extract a tight creative strategy brief.
Writing Style: ${styleGuide}
Return a JSON object with exact keys:
{
  "suggestedTitle": "string (compelling campaign headline)",
  "coreThesis": "string (2-3 sentences defining the central argument)",
  "targetAudienceAngle": "string (who this resonates with and why)",
  "keyHooks": ["string", "string", "string"],
  "visualMetaphors": ["string", "string", "string"],
  "toneNotes": "string"
}`,
      userPrompt: `Seed Idea: ${cleanPrompt}`,
    });

    const strategy = stage1.parsedJson;
    if (!strategy || !strategy.coreThesis || !Array.isArray(strategy.keyHooks)) {
      throw new ProviderApiError({
        message: 'Stage 1 Strategy Brief returned incomplete JSON fields.',
        code: 'INVALID_RESPONSE',
        statusCode: 502,
        provider: stage1.provider,
      });
    }

    const activeProvider = stage1.provider;
    const activeModel = stage1.modelUsed;

    // ── STAGE 2: Long-Form Publication-Ready Blog (Markdown) ───────────────
    const citationInstruction = citationEnabled
      ? 'Include relevant industry references, verifiable statistics framing, or a brief "Sources & Further Reading" section at the end.'
      : '';

    const stage2 = await generateCompletion({
      userId,
      provider: activeProvider,
      modelId: activeModel,
      temperature: 0.72,
      maxTokens: 2000,
      expectJson: false,
      systemPrompt: `You are a Senior Editorial Writer. Write a publication-ready, cohesive Markdown article grounded strictly in the provided Strategy Brief.
Writing Style: ${styleGuide}
${citationInstruction}
Requirements:
- Start directly with an engaging introduction (do not repeat the H1 title unless as part of the opening).
- Include 3-4 clear Markdown section headings (## ...), actionable insights, and a concise strategic conclusion.
- Keep formatting crisp and readable.`,
      userPrompt: `Topic: ${cleanPrompt}
Title: ${strategy.suggestedTitle || cleanPrompt}
Core Thesis: ${strategy.coreThesis}
Target Audience Angle: ${strategy.targetAudienceAngle}
Key Hooks to weave in:
- ${strategy.keyHooks.join('\n- ')}
Tone Notes: ${strategy.toneNotes || styleGuide}`,
    });

    const blogDraft = stage2.text;
    if (!blogDraft || blogDraft.length < 50) {
      throw new ProviderApiError({
        message: 'Stage 2 Blog generation returned insufficient content.',
        code: 'INVALID_RESPONSE',
        statusCode: 502,
        provider: activeProvider,
      });
    }

    // ── STAGE 3: Platform-Native Social Posts distilled from Stage 2 ────────
    const stage3 = await generateCompletion({
      userId,
      provider: activeProvider,
      modelId: activeModel,
      temperature: 0.75,
      maxTokens: 1100,
      expectJson: true,
      systemPrompt: `You are a Multi-Platform Social Media Strategist.
Distill the provided blog article into 3 platform-native posts sharing the exact same narrative thread:
1. LinkedIn post (thought-leadership hook, structured insight, clear takeaway)
2. X/Twitter post (sharp, punchy, high-engagement hook under 280 chars or crisp mini-thread starter)
3. Instagram caption (story-driven opening, emotional/visual resonance, relevant hashtags)

Writing Style: ${styleGuide}
Return ONLY valid JSON with exact keys:
{
  "linkedin": "string",
  "twitter": "string",
  "instagram": "string"
}`,
      userPrompt: `Article Title: ${strategy.suggestedTitle || cleanPrompt}

Article Draft to Distill:
${blogDraft.slice(0, 4500)}`,
    });

    const socialJson = stage3.parsedJson;
    if (!socialJson || !socialJson.linkedin || !socialJson.twitter || !socialJson.instagram) {
      throw new ProviderApiError({
        message: 'Stage 3 Social Posts returned incomplete JSON fields.',
        code: 'INVALID_RESPONSE',
        statusCode: 502,
        provider: activeProvider,
      });
    }

    const socialPosts = [
      `[LinkedIn]\n${socialJson.linkedin}`,
      `[X / Twitter]\n${socialJson.twitter}`,
      `[Instagram]\n${socialJson.instagram}`,
    ];

    // ── STAGE 4: 8k Cinematic Text-to-Image Prompt ──────────────────────────
    const stage4 = await generateCompletion({
      userId,
      provider: activeProvider,
      modelId: activeModel,
      temperature: 0.7,
      maxTokens: 350,
      expectJson: true,
      systemPrompt: `You are a Visual Art Director specializing in 8k editorial photography and 3D concept art.
Synthesize ONE cohesive, detailed text-to-image generation prompt grounded in the Strategy Brief's visual metaphors and the blog narrative. Include subject composition, lighting, lens/camera details, atmosphere, color palette, and 8k quality descriptors.
Return ONLY valid JSON:
{
  "imagePrompt": "string"
}`,
      userPrompt: `Campaign Topic: ${strategy.suggestedTitle || cleanPrompt}
Core Thesis: ${strategy.coreThesis}
Visual Metaphors: ${(strategy.visualMetaphors || []).join(', ')}
Blog Excerpt: ${blogDraft.slice(0, 600)}`,
    });

    const imagePromptText = stage4.parsedJson?.imagePrompt;
    if (!imagePromptText) {
      throw new ProviderApiError({
        message: 'Stage 4 Image Prompt returned empty output.',
        code: 'INVALID_RESPONSE',
        statusCode: 502,
        provider: activeProvider,
      });
    }

    const finalTitle = strategy.suggestedTitle || cleanPrompt;
    const output = {
      title: finalTitle,
      blog: blogDraft,
      socialPosts,
      imagePrompt: imagePromptText,
      strategy,
      provider: activeProvider,
      modelUsed: activeModel,
      billingMode: 'byok',
      creditsSpent: 0,
    };

    let linkedProject = null;
    if (projectId) {
      const updateRes = await query(
        `UPDATE projects
         SET data = $1::jsonb, updated_at = NOW()
         WHERE id = $2 AND user_id = $3
         RETURNING *`,
        [JSON.stringify(output), projectId, userId]
      );
      linkedProject = updateRes.rows[0] || null;
    }

    if (!linkedProject) {
      const projRes = await query(
        `INSERT INTO projects (user_id, title, description, project_type, data)
         VALUES ($1, $2, $3, 'Campaign', $4::jsonb)
         RETURNING *`,
        [userId, finalTitle, `Generated with ${activeModel} (${activeProvider})`, JSON.stringify(output)]
      );
      linkedProject = projRes.rows[0];
    }

    const genRes = await query(
      `INSERT INTO generations (user_id, project_id, type, provider, prompt, model_used, status, output, credits_used)
       VALUES ($1, $2, 'omni_campaign', $3, $4, $5, 'completed', $6::jsonb, 0)
       RETURNING id, created_at`,
      [userId, linkedProject.id, activeProvider, cleanPrompt, activeModel, JSON.stringify(output)]
    );

    return res.json({
      success: true,
      data: output,
      provider: activeProvider,
      modelUsed: activeModel,
      billingMode: 'byok',
      creditsUsed: 0,
      generationId: genRes.rows[0].id,
      project: linkedProject,
    });
  } catch (err) {
    await logFailedGeneration({
      userId,
      type: 'omni_campaign',
      provider: err?.provider || provider,
      prompt: cleanPrompt,
      modelUsed: selectedModel,
      errorMessage: err?.message,
    });
    return handleGenerationError(res, err);
  }
});

/**
 * POST /api/generate/blog
 */
router.post('/blog', authenticateToken, async (req, res) => {
  const { prompt, writingStyle = 'default', provider = null, modelId, model, citationEnabled = false, attachments = [] } = req.body || {};
  const selectedModel = modelId || model || null;
  const userId = req.user.id;

  if (!prompt || !prompt.trim()) {
    return res.status(400).json({ error: 'Prompt is required.' });
  }

  const cleanPrompt = prompt.trim();
  try {
    const completion = await generateCompletion({
      userId,
      provider,
      modelId: selectedModel,
      attachments: Array.isArray(attachments) ? attachments : [],
      temperature: 0.7,
      maxTokens: 1800,
      expectJson: true,
      systemPrompt: `You are an expert Blog Writer.
Writing Style: ${getStyleGuide(writingStyle)}
${citationEnabled ? 'Include relevant reference citations where appropriate.' : ''}
Return ONLY valid JSON with exact keys:
{
  "title": "string",
  "outline": ["string", "string", "string"],
  "blog": "string (full markdown article)",
  "readingTimeMinutes": number
}`,
      userPrompt: `Write a comprehensive blog post about: ${cleanPrompt}`,
    });

    const parsed = completion.parsedJson;
    if (!parsed || !parsed.title || !parsed.blog) {
      throw new ProviderApiError({
        message: 'Blog generation returned invalid JSON structure.',
        code: 'INVALID_RESPONSE',
        statusCode: 502,
        provider: completion.provider,
      });
    }

    const output = {
      ...parsed,
      provider: completion.provider,
      modelUsed: completion.modelUsed,
      billingMode: 'byok',
      creditsSpent: 0,
    };

    const genRes = await query(
      `INSERT INTO generations (user_id, type, provider, prompt, model_used, status, output, credits_used)
       VALUES ($1, 'blog', $2, $3, $4, 'completed', $5::jsonb, 0)
       RETURNING id`,
      [userId, completion.provider, cleanPrompt, completion.modelUsed, JSON.stringify(output)]
    );

    return res.json({
      success: true,
      data: output,
      provider: completion.provider,
      modelUsed: completion.modelUsed,
      billingMode: 'byok',
      creditsUsed: 0,
      generationId: genRes.rows[0].id,
    });
  } catch (err) {
    await logFailedGeneration({
      userId,
      type: 'blog',
      provider: err?.provider || provider,
      prompt: cleanPrompt,
      modelUsed: selectedModel,
      errorMessage: err?.message,
    });
    return handleGenerationError(res, err);
  }
});

/**
 * POST /api/generate/social
 */
router.post('/social', authenticateToken, async (req, res) => {
  const { prompt, writingStyle = 'default', provider = null, modelId, model } = req.body || {};
  const selectedModel = modelId || model || null;
  const userId = req.user.id;

  if (!prompt || !prompt.trim()) {
    return res.status(400).json({ error: 'Prompt is required.' });
  }

  const cleanPrompt = prompt.trim();
  try {
    const completion = await generateCompletion({
      userId,
      provider,
      modelId: selectedModel,
      temperature: 0.75,
      maxTokens: 1100,
      expectJson: true,
      systemPrompt: `You are a Social Media Growth Strategist.
Writing Style: ${getStyleGuide(writingStyle)}
Return ONLY valid JSON with exact keys:
{
  "title": "string",
  "linkedin": "string",
  "twitter": "string",
  "instagram": "string"
}`,
      userPrompt: `Create a multi-platform social media pack for: ${cleanPrompt}`,
    });

    const parsed = completion.parsedJson;
    if (!parsed || !parsed.linkedin || !parsed.twitter || !parsed.instagram) {
      throw new ProviderApiError({
        message: 'Social generation returned invalid JSON structure.',
        code: 'INVALID_RESPONSE',
        statusCode: 502,
        provider: completion.provider,
      });
    }

    const output = {
      title: parsed.title || cleanPrompt,
      linkedin: parsed.linkedin,
      twitter: parsed.twitter,
      instagram: parsed.instagram,
      socialPosts: [
        `[LinkedIn]\n${parsed.linkedin}`,
        `[X / Twitter]\n${parsed.twitter}`,
        `[Instagram]\n${parsed.instagram}`,
      ],
      provider: completion.provider,
      modelUsed: completion.modelUsed,
      billingMode: 'byok',
      creditsSpent: 0,
    };

    const genRes = await query(
      `INSERT INTO generations (user_id, type, provider, prompt, model_used, status, output, credits_used)
       VALUES ($1, 'social', $2, $3, $4, 'completed', $5::jsonb, 0)
       RETURNING id`,
      [userId, completion.provider, cleanPrompt, completion.modelUsed, JSON.stringify(output)]
    );

    return res.json({
      success: true,
      data: output,
      provider: completion.provider,
      modelUsed: completion.modelUsed,
      billingMode: 'byok',
      creditsUsed: 0,
      generationId: genRes.rows[0].id,
    });
  } catch (err) {
    await logFailedGeneration({
      userId,
      type: 'social',
      provider: err?.provider || provider,
      prompt: cleanPrompt,
      modelUsed: selectedModel,
      errorMessage: err?.message,
    });
    return handleGenerationError(res, err);
  }
});

/**
 * POST /api/generate/seo
 */
router.post('/seo', authenticateToken, async (req, res) => {
  const { prompt, provider = null, modelId, model } = req.body || {};
  const selectedModel = modelId || model || null;
  const userId = req.user.id;

  if (!prompt || !prompt.trim()) {
    return res.status(400).json({ error: 'Prompt or topic is required.' });
  }

  const cleanPrompt = prompt.trim();
  try {
    const completion = await generateCompletion({
      userId,
      provider,
      modelId: selectedModel,
      temperature: 0.4,
      maxTokens: 1000,
      expectJson: true,
      systemPrompt: `You are a Technical SEO Specialist.
Generate an actionable SEO optimization blueprint for the user's topic or draft.
Return ONLY valid JSON with exact keys:
{
  "title": "string",
  "metaTitle": "string (under 60 characters)",
  "metaDescription": "string (140-160 characters)",
  "primaryKeywords": ["string", "string", "string"],
  "secondaryKeywords": ["string", "string", "string", "string"],
  "headingsOutline": ["string", "string", "string", "string"],
  "optimizationTips": ["string", "string", "string"]
}`,
      userPrompt: `Topic / Content to optimize for SEO: ${cleanPrompt}`,
    });

    const parsed = completion.parsedJson;
    if (!parsed || !parsed.metaTitle || !Array.isArray(parsed.primaryKeywords)) {
      throw new ProviderApiError({
        message: 'SEO generation returned invalid JSON structure.',
        code: 'INVALID_RESPONSE',
        statusCode: 502,
        provider: completion.provider,
      });
    }

    const output = {
      ...parsed,
      provider: completion.provider,
      modelUsed: completion.modelUsed,
      billingMode: 'byok',
      creditsSpent: 0,
    };

    const genRes = await query(
      `INSERT INTO generations (user_id, type, provider, prompt, model_used, status, output, credits_used)
       VALUES ($1, 'seo', $2, $3, $4, 'completed', $5::jsonb, 0)
       RETURNING id`,
      [userId, completion.provider, cleanPrompt, completion.modelUsed, JSON.stringify(output)]
    );

    return res.json({
      success: true,
      data: output,
      provider: completion.provider,
      modelUsed: completion.modelUsed,
      billingMode: 'byok',
      creditsUsed: 0,
      generationId: genRes.rows[0].id,
    });
  } catch (err) {
    await logFailedGeneration({
      userId,
      type: 'seo',
      provider: err?.provider || provider,
      prompt: cleanPrompt,
      modelUsed: selectedModel,
      errorMessage: err?.message,
    });
    return handleGenerationError(res, err);
  }
});

/**
 * POST /api/generate/image
 * Real BYOK image generation using connected OpenAI (DALL-E 3) or Gemini (Imagen 3).
 * Rejects Anthropic / DeepSeek with HTTP 400/403.
 */
router.post('/image', authenticateToken, async (req, res) => {
  const { prompt, provider = null, aspect = '1:1' } = req.body || {};
  const userId = req.user.id;

  if (!prompt || !prompt.trim()) {
    return res.status(400).json({ error: 'Image prompt is required.' });
  }

  const cleanPrompt = prompt.trim();
  try {
    const result = await generateImageWithByok({
      userId,
      prompt: cleanPrompt,
      provider,
      aspect,
    });

    const output = {
      title: cleanPrompt.slice(0, 72),
      imageUrl: result.imageUrl,
      revisedPrompt: result.revisedPrompt || cleanPrompt,
      aspect,
      size: result.size,
      provider: result.provider,
      modelUsed: result.modelUsed,
      billingMode: 'byok',
    };

    const genRes = await query(
      `INSERT INTO generations (user_id, type, provider, prompt, model_used, status, output, credits_used)
       VALUES ($1, 'image', $2, $3, $4, 'completed', $5::jsonb, 0)
       RETURNING id, created_at`,
      [userId, result.provider, cleanPrompt, result.modelUsed, JSON.stringify(output)]
    );

    return res.json({
      success: true,
      data: output,
      provider: result.provider,
      modelUsed: result.modelUsed,
      generationId: genRes.rows[0].id,
    });
  } catch (err) {
    await logFailedGeneration({
      userId,
      type: 'image',
      provider: err?.provider || provider || null,
      prompt: cleanPrompt,
      modelUsed: null,
      errorMessage: err?.message,
    });
    return handleGenerationError(res, err);
  }
});

/**
 * POST /api/generate/audio
 * Real BYOK Speech synthesis using user's connected OpenAI key (/v1/audio/speech)
 */
router.post('/audio', authenticateToken, async (req, res) => {
  const { text, prompt, voice = 'alloy', speed = 1.0 } = req.body || {};
  const inputText = String(text ?? prompt ?? '').trim();
  const userId = req.user.id;

  if (!inputText) {
    return res.status(400).json({ error: 'Narration script text is required.' });
  }

  try {
    const result = await generateAudioWithByok({
      userId,
      text: inputText,
      voice,
      speed,
    });

    const output = {
      title: inputText.slice(0, 64),
      script: inputText,
      voice: result.voice,
      audioUrl: result.audioUrl,
      mimeType: result.mimeType,
      provider: 'openai',
      modelUsed: result.modelUsed,
      billingMode: 'byok',
    };

    const genRes = await query(
      `INSERT INTO generations (user_id, type, provider, prompt, model_used, status, output, credits_used)
       VALUES ($1, 'audio', 'openai', $2, $3, 'completed', $4::jsonb, 0)
       RETURNING id, created_at`,
      [userId, inputText, result.modelUsed, JSON.stringify(output)]
    );

    return res.json({
      success: true,
      data: output,
      provider: 'openai',
      modelUsed: result.modelUsed,
      generationId: genRes.rows[0].id,
    });
  } catch (err) {
    await logFailedGeneration({
      userId,
      type: 'audio',
      provider: 'openai',
      prompt: inputText,
      modelUsed: 'tts-1',
      errorMessage: err?.message,
    });
    return handleGenerationError(res, err);
  }
});

/**
 * POST /api/generate/video-script
 * Real BYOK structured scene/storyboard script generator (honestly scoped as AI Storyboard & Motion Script)
 */
router.post('/video-script', authenticateToken, async (req, res) => {
  const {
    prompt,
    aspect = '16:9',
    duration = '45s',
    provider = null,
    modelId,
    model,
  } = req.body || {};
  const selectedModel = modelId || model || null;
  const userId = req.user.id;

  if (!prompt || !prompt.trim()) {
    return res.status(400).json({ error: 'Concept prompt is required for storyboard generation.' });
  }

  const cleanPrompt = prompt.trim();
  try {
    const completion = await generateCompletion({
      userId,
      provider,
      modelId: selectedModel,
      temperature: 0.65,
      maxTokens: 1600,
      expectJson: true,
      systemPrompt: `You are a Creative Director writing an AI Storyboard & Motion Script (${aspect}, target total duration ${duration}).
Return ONLY valid JSON with exact structure:
{
  "title": "string",
  "aspect": "${aspect}",
  "totalDuration": "string",
  "scenes": [
    {
      "sceneNum": 1,
      "title": "string",
      "visual": "string (detailed camera direction & shot composition)",
      "voiceover": "string (exact narration line)",
      "duration": "string (e.g. 8s)"
    }
  ]
}`,
      userPrompt: `Write a structured multi-scene storyboard script for: ${cleanPrompt}`,
    });

    const parsed = completion.parsedJson;
    if (!parsed || !Array.isArray(parsed.scenes) || parsed.scenes.length === 0) {
      throw new ProviderApiError({
        message: 'Storyboard generation returned invalid scene structure.',
        code: 'INVALID_RESPONSE',
        statusCode: 502,
        provider: completion.provider,
      });
    }

    const output = {
      title: parsed.title || cleanPrompt.slice(0, 72),
      aspect: parsed.aspect || aspect,
      duration: parsed.totalDuration || duration,
      scenes: parsed.scenes,
      provider: completion.provider,
      modelUsed: completion.modelUsed,
      billingMode: 'byok',
    };

    const genRes = await query(
      `INSERT INTO generations (user_id, type, provider, prompt, model_used, status, output, credits_used)
       VALUES ($1, 'video', $2, $3, $4, 'completed', $5::jsonb, 0)
       RETURNING id, created_at`,
      [userId, completion.provider, cleanPrompt, completion.modelUsed, JSON.stringify(output)]
    );

    return res.json({
      success: true,
      data: output,
      provider: completion.provider,
      modelUsed: completion.modelUsed,
      generationId: genRes.rows[0].id,
    });
  } catch (err) {
    await logFailedGeneration({
      userId,
      type: 'video',
      provider: err?.provider || provider,
      prompt: cleanPrompt,
      modelUsed: selectedModel,
      errorMessage: err?.message,
    });
    return handleGenerationError(res, err);
  }
});

/**
 * GET /api/generate/history
 * Supports optional ?type=&search=&limit=&offset= filtering scoped to the authenticated user
 */
router.get('/history', authenticateToken, async (req, res) => {
  try {
    const { type, search } = req.query;
    const limit = Math.min(Math.max(parseInt(req.query.limit || '50', 10) || 50, 1), 100);
    const offset = Math.max(parseInt(req.query.offset || '0', 10) || 0, 0);

    const conditions = ['user_id = $1'];
    const params = [req.user.id];

    if (type && String(type).toLowerCase() !== 'all') {
      params.push(String(type).trim().toLowerCase());
      conditions.push(`LOWER(type) = $${params.length}`);
    }

    if (search && String(search).trim()) {
      params.push(`%${String(search).trim()}%`);
      conditions.push(`(prompt ILIKE $${params.length} OR model_used ILIKE $${params.length})`);
    }

    params.push(limit);
    const limitIdx = params.length;
    params.push(offset);
    const offsetIdx = params.length;

    const result = await query(
      `SELECT id, user_id, project_id, type, provider, prompt, model_used, status, error_message, output, credits_used, created_at
       FROM generations
       WHERE ${conditions.join(' AND ')}
       ORDER BY created_at DESC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      params
    );

    res.json({ success: true, history: result.rows });
  } catch (error) {
    console.error('[History Error]', redactSecrets(error?.message || error));
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

/**
 * DELETE /api/generate/:id
 * Deletes a generation record owned by the authenticated user
 */
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const result = await query(
      'DELETE FROM generations WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.user.id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Generation not found' });
    }
    res.json({ success: true, deletedId: req.params.id });
  } catch (error) {
    console.error('[Delete Generation Error]', redactSecrets(error?.message || error));
    res.status(500).json({ error: 'Failed to delete generation' });
  }
});

export default router;
