# Fantasy AI — Complete Backend Architecture & Implementation Roadmap

> **Target Platform:** Fantasy AI Creative Studio (`React 18` + `Vite 6` + `Tailwind CSS v4` + `Framer Motion`)  
> **Purpose:** Comprehensive, step-by-step technical blueprint for architecting, building, and integrating the complete production backend for Fantasy AI.

---

## Table of Contents

1. [Executive Summary & Current State Analysis](#1-executive-summary--current-state-analysis)
2. [Recommended Tech Stack Choices](#2-recommended-tech-stack-choices)
3. [Database Architecture & Complete SQL Schemas](#3-database-architecture--complete-sql-schemas)
4. [Authentication & User Management Engine](#4-authentication--user-management-engine)
5. [Credit Wallet & Usage Metering Engine](#5-credit-wallet--usage-metering-engine)
6. [AI Orchestration & Multi-Model Pipelines](#6-ai-orchestration--multi-model-pipelines)
7. [Media Generation & Cloud Storage (Images, Video, Audio)](#7-media-generation--cloud-storage-images-video-audio)
8. [Stripe Subscription Billing & Webhook Processing](#8-stripe-subscription-billing--webhook-processing)
9. [Complete REST API Specification](#9-complete-rest-api-specification)
10. [Frontend-to-Backend Integration Guide (Connecting Current Views)](#10-frontend-to-backend-integration-guide-connecting-current-views)
11. [Security, Rate Limiting & Production Hardening](#11-security-rate-limiting--production-hardening)
12. [Step-by-Step Implementation Roadmap (5 Execution Phases)](#12-step-by-step-implementation-roadmap-5-execution-phases)

---

## 1. Executive Summary & Current State Analysis

### What the Frontend Already Has:
- **Routing & Navigation**: Fully built landing page (`/`), authentication gate (`/login`), and responsive dashboard (`/app` with 12 dynamic sub-views: `home`, `spark`, `chat`, `library`, `images`, `video`, `audio`, `analytics`, `projects`, `history`, `settings`, `profile`, `pricing`).
- **Simulated State in `AuthContext`**: `login`, `register`, and `logout` simulate asynchronous network latency with `setTimeout` and save session tokens into `localStorage`/`sessionStorage`.
- **Pre-installed Library**: `@supabase/supabase-js` (`^2.45.1`) is already in `package.json`, ready to connect to a PostgreSQL database.
- **Model Selector UI**: Frontend supports switching between `ChatGPT-4o`, `Claude 3.5 Sonnet`, `Gemini 1.5 Pro`, and `DeepSeek R1`.
- **Generation Logic**: `handleGenerate` currently returns a mock omni-channel pack (blog, social posts, image prompt) after a 1.8-second simulated delay and decrements a local credit counter.

### What the Backend Must Provide:
1. **True User Authentication**: Secure password hashing, JWT issue/refresh or session cookies, email verification, and password recovery tokens.
2. **Persistent Relational Database**: Storing user profiles, projects, generation history, chat threads, media assets, and usage telemetry.
3. **Transactional Credit Wallet**: Atomic credit deductions with concurrency locks to prevent race conditions or double-spending.
4. **Live AI Model Gateways**: Server-side proxies to OpenAI, Anthropic, Google Gemini, Replicate, Stability AI, and ElevenLabs.
5. **Streaming Server-Sent Events (SSE)**: For typewriter token streaming in `ChatView` and `PromptComposer`.
6. **Object Storage**: S3/R2 presigned URLs for prompt file attachments and storing generated image, audio, and video files.
7. **Stripe Billing Automation**: Webhooks to automatically renew monthly credits, handle plan upgrades, and process one-off credit packs.

---

## 2. Recommended Tech Stack Choices

You can choose between two modern production setups:

### Option A: Node.js / Express or Fastify + PostgreSQL / Supabase (Fastest & Recommended)
*Matches your existing JavaScript ecosystem and utilizes `@supabase/supabase-js` already installed.*

- **Runtime**: Node.js (v20+ LTS) or Bun
- **Framework**: Express.js or Fastify (or NestJS for enterprise structure)
- **Database**: PostgreSQL (hosted on Supabase, Neon, or Railway)
- **ORM / Query Builder**: Prisma ORM or Drizzle ORM
- **Cache / Rate Limiting**: Upstash Redis or local Redis instance
- **Storage**: AWS S3, Cloudflare R2, or Supabase Storage
- **Payments**: Stripe Node SDK (`stripe`)
- **Email**: Resend, SendGrid, or AWS SES

### Option B: Python (FastAPI + Celery + PostgreSQL)
*Ideal if you want advanced local AI pipelines, LangChain, or custom model fine-tuning.*

- **Framework**: FastAPI (async Python 3.11+)
- **Async Workers**: Celery or ARQ with Redis (for long-running image/video generation jobs)
- **Database**: PostgreSQL via SQLAlchemy (asyncpg) or Tortoise ORM
- **AI Libraries**: `openai`, `anthropic`, `google-generativeai`, `fal-client`, `replicate`

---

## 3. Database Architecture & Complete SQL Schemas

Run the following DDL script in PostgreSQL to initialize the entire relational database:

```sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- 1. USERS & PROFILES
-- ============================================================================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255), -- NULL if logged in strictly via OAuth (Google/GitHub)
    full_name VARCHAR(100),
    avatar_url TEXT,
    role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('user', 'admin', 'editor')),
    plan_tier VARCHAR(20) DEFAULT 'free' CHECK (plan_tier IN ('free', 'starter', 'creator', 'agency')),
    is_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE user_settings (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    default_model VARCHAR(50) DEFAULT 'chatgpt-4o',
    writing_style VARCHAR(50) DEFAULT 'default',
    citation_enabled BOOLEAN DEFAULT FALSE,
    theme VARCHAR(20) DEFAULT 'dark',
    custom_openai_key TEXT,    -- Encrypted at rest (AES-256)
    custom_anthropic_key TEXT, -- Encrypted at rest (AES-256)
    custom_replicate_key TEXT, -- Encrypted at rest (AES-256)
    email_notifications BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- 2. CREDIT WALLET & LEDGER (TRANSACTIONAL SAFETY)
-- ============================================================================
CREATE TABLE credit_wallets (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    balance INT NOT NULL DEFAULT 100 CHECK (balance >= 0),
    monthly_allowance INT NOT NULL DEFAULT 100,
    renewed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '30 days')
);

CREATE TABLE credit_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    amount INT NOT NULL, -- Negative for deduction, positive for purchase/grant
    direction VARCHAR(10) NOT NULL CHECK (direction IN ('debit', 'credit')),
    action_type VARCHAR(50) NOT NULL, -- 'campaign_gen', 'image_gen', 'chat_turn', 'video_script', 'plan_renewal', 'stripe_purchase'
    reference_id UUID, -- References generation_id or payment_id
    balance_after INT NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_credit_transactions_user ON credit_transactions(user_id, created_at DESC);

-- ============================================================================
-- 3. PROJECTS & WORKSPACES
-- ============================================================================
CREATE TABLE projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    project_type VARCHAR(50) DEFAULT 'Campaign', -- 'Campaign', 'Blog', 'Social', 'Image', 'Audio', 'Video'
    is_pinned BOOLEAN DEFAULT FALSE,
    tags TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_projects_user ON projects(user_id, updated_at DESC);

-- ============================================================================
-- 4. GENERATIONS & DELIVERABLES
-- ============================================================================
CREATE TABLE generations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
    type VARCHAR(50) NOT NULL, -- 'campaign', 'blog', 'social', 'image', 'video_script', 'audio_tts', 'seo'
    model_used VARCHAR(50) NOT NULL,
    prompt TEXT NOT NULL,
    writing_style VARCHAR(50) DEFAULT 'default',
    output_payload JSONB NOT NULL, -- Contains structured blog, socialPosts, prompts, etc.
    credits_spent INT NOT NULL DEFAULT 0,
    status VARCHAR(20) DEFAULT 'completed' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_generations_user ON generations(user_id, created_at DESC);
CREATE INDEX idx_generations_project ON generations(project_id);

-- ============================================================================
-- 5. CHAT CONVERSATIONS & MESSAGES
-- ============================================================================
CREATE TABLE chat_threads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL DEFAULT 'New Creative Session',
    model VARCHAR(50) NOT NULL DEFAULT 'chatgpt-4o',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE chat_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    thread_id UUID NOT NULL REFERENCES chat_threads(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
    content TEXT NOT NULL,
    tokens_used INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_chat_messages_thread ON chat_messages(thread_id, created_at ASC);

-- ============================================================================
-- 6. MEDIA ASSETS (IMAGES, VIDEOS, AUDIO FILES)
-- ============================================================================
CREATE TABLE media_assets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
    media_type VARCHAR(20) NOT NULL CHECK (media_type IN ('image', 'video', 'audio')),
    storage_path TEXT NOT NULL, -- e.g. "users/{userId}/images/{id}.webp"
    public_url TEXT NOT NULL,
    prompt TEXT,
    aspect_ratio VARCHAR(20) DEFAULT '1:1',
    dimensions VARCHAR(30), -- e.g. "1024x1024"
    file_size_bytes BIGINT,
    mime_type VARCHAR(100),
    metadata JSONB DEFAULT '{}', -- Seed, cfg_scale, sampler, duration_seconds
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_media_assets_user ON media_assets(user_id, created_at DESC);

-- ============================================================================
-- 7. STRIPE SUBSCRIPTIONS & BILLING
-- ============================================================================
CREATE TABLE subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    stripe_customer_id VARCHAR(255) UNIQUE NOT NULL,
    stripe_subscription_id VARCHAR(255) UNIQUE,
    stripe_price_id VARCHAR(255),
    plan_tier VARCHAR(20) NOT NULL DEFAULT 'free',
    status VARCHAR(50) NOT NULL DEFAULT 'active', -- 'active', 'trialing', 'past_due', 'canceled', 'unpaid'
    current_period_start TIMESTAMP WITH TIME ZONE,
    current_period_end TIMESTAMP WITH TIME ZONE,
    cancel_at_period_end BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- 8. ROW LEVEL SECURITY (RLS) POLICIES (FOR SUPABASE)
-- ============================================================================
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE generations ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

-- Users can only read & update their own records
CREATE POLICY "Users own data" ON users FOR ALL USING (auth.uid() = id);
CREATE POLICY "Users own settings" ON user_settings FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users view credit wallet" ON credit_wallets FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users view credit history" ON credit_transactions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users manage projects" ON projects FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users manage generations" ON generations FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users manage chat threads" ON chat_threads FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users manage chat messages" ON chat_messages FOR ALL USING (
    EXISTS (SELECT 1 FROM chat_threads WHERE chat_threads.id = chat_messages.thread_id AND chat_threads.user_id = auth.uid())
);
CREATE POLICY "Users manage media assets" ON media_assets FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users view subscriptions" ON subscriptions FOR SELECT USING (auth.uid() = user_id);
```

---

## 4. Authentication & User Management Engine

The frontend expects an authentication system that:
1. Validates username, email, and password.
2. Returns a user profile `{ id, username, email, name, initials, plan_tier }`.
3. Issues secure JWT credentials or session cookies.
4. Allows password resets via email tokens.

### Backend Implementation (Node.js / Express Example):

```javascript
// src/controllers/authController.js
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { db } from '../db/client.js';

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = '7d';

export async function register(req, res) {
  const { username, email, password } = req.body;

  // 1. Validation
  if (!username || !email || !password || password.length < 8) {
    return res.status(400).json({ error: 'Invalid registration parameters.' });
  }

  // 2. Check collision
  const existing = await db.query(
    'SELECT id FROM users WHERE email = $1 OR username = $2',
    [email.toLowerCase(), username.toLowerCase()]
  );
  if (existing.rows.length > 0) {
    return res.status(409).json({ error: 'Email or username already registered.' });
  }

  // 3. Hash password
  const salt = await bcrypt.genSalt(12);
  const passwordHash = await bcrypt.hash(password, salt);

  // 4. Atomic Transaction: Insert user + wallet + settings
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    
    const userRes = await client.query(
      `INSERT INTO users (username, email, password_hash, full_name)
       VALUES ($1, $2, $3, $4)
       RETURNING id, username, email, full_name, role, plan_tier, created_at`,
      [username.toLowerCase(), email.toLowerCase(), passwordHash, username]
    );
    const newUser = userRes.rows[0];

    // Grant 100 free initial credits
    await client.query(
      `INSERT INTO credit_wallets (user_id, balance, monthly_allowance)
       VALUES ($1, 100, 100)`,
      [newUser.id]
    );

    // Create default settings
    await client.query(
      `INSERT INTO user_settings (user_id) VALUES ($1)`,
      [newUser.id]
    );

    await client.query('COMMIT');

    // 5. Generate JWT Token
    const token = jwt.sign(
      { sub: newUser.id, email: newUser.email, role: newUser.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return res.status(201).json({
      success: true,
      token,
      user: {
        id: newUser.id,
        username: newUser.username,
        name: newUser.full_name,
        email: newUser.email,
        initials: newUser.username.slice(0, 2).toUpperCase(),
        planTier: newUser.plan_tier,
      },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Registration error:', err);
    return res.status(500).json({ error: 'Server error during registration.' });
  } finally {
    client.release();
  }
}

export async function login(req, res) {
  const { identifier, password } = req.body;

  const userRes = await db.query(
    `SELECT u.*, w.balance as credits
     FROM users u
     LEFT JOIN credit_wallets w ON w.user_id = u.id
     WHERE LOWER(u.email) = LOWER($1) OR LOWER(u.username) = LOWER($1)`,
    [identifier.trim()]
  );

  const user = userRes.rows[0];
  if (!user || !user.password_hash) {
    return res.status(401).json({ error: 'Invalid credentials.' });
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    return res.status(401).json({ error: 'Invalid credentials.' });
  }

  const token = jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );

  return res.json({
    success: true,
    token,
    user: {
      id: user.id,
      username: user.username,
      name: user.full_name,
      email: user.email,
      initials: user.username.slice(0, 2).toUpperCase(),
      planTier: user.plan_tier,
      credits: user.credits ?? 0,
    },
  });
}
```

---

## 5. Credit Wallet & Usage Metering Engine

A core requirement of Fantasy AI is its credit economy:
- Every generation action costs credits.
- Users must not be allowed to submit prompts if their balance is insufficient.
- Credit checks must be **strictly atomic** (preventing two simultaneous clicks from draining a wallet into negative balance).

### Feature Cost Matrix:

| Action / View | Route / Feature | Credit Cost | Output Deliverable |
| :--- | :--- | :--- | :--- |
| **Omni Campaign** | Main Composer (`handleGenerate`) | **26 Credits** | Blog + 3 Social Posts + Image Prompt |
| **Blog Generator** | Quick Action / Pipeline | **5 Credits** | Full Markdown Blog Post Draft |
| **Social Pack** | Quick Action / Pipeline | **3 Credits** | Platform-formatted Social Posts (LinkedIn/X) |
| **Text-to-Image** | `ImagesView` (Flux/SD3) | **20 Credits** | 1024x1024 Generated WebP Image |
| **Video Script** | `VideoView` / Script Engine | **10 Credits** | Structured 4-Scene Storyboard Script |
| **Video Render** | `VideoView` (Luma/Runway) | **50 Credits** | 5s High-definition MP4 Video File |
| **Voiceover / TTS**| `AudioView` (ElevenLabs) | **15 Credits** | Natural Voice MP3 Audio File |
| **SEO Optimizer** | Quick Action / Pipeline | **2 Credits** | Meta Tags, Keyword Analysis, Headings |
| **AI Chat Turn** | `ChatView` | **1 Credit** | Conversational Assistant Response |

### PostgreSQL Stored Procedure for Safe Credit Deduction:

```sql
CREATE OR REPLACE FUNCTION deduct_user_credits(
    p_user_id UUID,
    p_amount INT,
    p_action_type VARCHAR(50),
    p_description TEXT,
    p_reference_id UUID DEFAULT NULL
)
RETURNS TABLE(new_balance INT, success BOOLEAN, message TEXT) AS $$
DECLARE
    v_current_balance INT;
    v_updated_balance INT;
BEGIN
    -- Lock the specific row for update to prevent concurrent double-spend
    SELECT balance INTO v_current_balance
    FROM credit_wallets
    WHERE user_id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN QUERY SELECT 0, FALSE, 'Credit wallet not found.';
        RETURN;
    END IF;

    IF v_current_balance < p_amount THEN
        RETURN QUERY SELECT v_current_balance, FALSE, 'Insufficient credits.';
        RETURN;
    END IF;

    v_updated_balance := v_current_balance - p_amount;

    -- Update balance
    UPDATE credit_wallets
    SET balance = v_updated_balance
    WHERE user_id = p_user_id;

    -- Log transaction ledger
    INSERT INTO credit_transactions (
        user_id, amount, direction, action_type, reference_id, balance_after, description
    ) VALUES (
        p_user_id, p_amount, 'debit', p_action_type, p_reference_id, v_updated_balance, p_description
    );

    RETURN QUERY SELECT v_updated_balance, TRUE, 'Deduction successful.';
END;
$$ LANGUAGE plpgsql;
```

---

## 6. AI Orchestration & Multi-Model Pipelines

The backend needs dedicated orchestration services connecting to AI model providers.

### 1. Main Omni-Channel Campaign Pipeline
When the user clicks **Generate** in `WorkspaceWelcome` / `PromptComposer`:
- Backend receives: `{ prompt, writingStyle, modelId, citationEnabled }`.
- Deducts 26 credits atomically.
- Calls OpenAI or Anthropic using **Structured Outputs (JSON Schema)** to guarantee reliable JSON format matching the frontend's expected `{ title, blog, socialPosts, imagePrompt }`.

```javascript
// src/services/aiCampaignService.js
import OpenAI from 'openai';
import { z } from 'zod';
import { zodResponseFormat } from 'openai/helpers/zod';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Define exact schema expected by frontend ResultsPanel.jsx
const CampaignSchema = z.object({
  title: z.string().describe('Engaging headline for the creative campaign'),
  blog: z.string().describe('Complete multi-paragraph structured markdown blog post with section headers'),
  socialPosts: z.array(z.string()).describe('List of 3 platform-tailored social media posts with emojis and hashtags'),
  imagePrompt: z.string().describe('Detailed cinematic 8k text-to-image prompt with visual descriptors'),
});

export async function generateOmniCampaign({ prompt, writingStyle, model = 'gpt-4o' }) {
  const systemPrompt = `You are Fantasy AI's creative engine. 
Transform the user's idea into an omni-channel production suite.
Selected writing style: ${writingStyle}.
Always write polished, professional, high-converting copy.`;

  const completion = await openai.beta.chat.completions.parse({
    model: 'gpt-4o-2024-08-06',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `Creative Idea: ${prompt}` },
    ],
    response_format: zodResponseFormat(CampaignSchema, 'campaign_pack'),
    temperature: 0.7,
  });

  return completion.choices[0].message.parsed;
}
```

### 2. Streaming Chat Pipeline (Server-Sent Events)
For `ChatView.jsx`, stream tokens in real time:

```javascript
// src/routes/chatRoutes.js
router.post('/stream', authenticateToken, async (req, res) => {
  const { threadId, message, model = 'gpt-4o' } = req.body;
  const userId = req.user.id;

  // Deduct 1 credit
  const deduction = await deductCredits(userId, 1, 'chat_turn', 'AI Chat interaction');
  if (!deduction.success) {
    return res.status(402).json({ error: 'Insufficient credits' });
  }

  // Set SSE Headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const stream = await openai.chat.completions.create({
    model,
    messages: [
      { role: 'system', content: 'You are Fantasy AI, an expert creative partner.' },
      { role: 'user', content: message }
    ],
    stream: true,
  });

  let fullResponse = '';
  for await (const chunk of stream) {
    const content = chunk.choices[0]?.delta?.content || '';
    if (content) {
      fullResponse += content;
      res.write(`data: ${JSON.stringify({ text: content })}\n\n`);
    }
  }

  // Save conversation to DB
  await saveChatTurn(threadId, userId, message, fullResponse);

  res.write('data: [DONE]\n\n');
  res.end();
});
```

---

## 7. Media Generation & Cloud Storage (Images, Video, Audio)

For `ImagesView.jsx`, `VideoView.jsx`, and `AudioView.jsx`:

### 1. Image Generation Integration (Flux / Stability AI / DALL-E 3)
```javascript
// src/services/imageService.js
import Replicate from 'replicate';
import { uploadFromUrlToS3 } from '../utils/s3Uploader.js';

const replicate = new Replicate({ auth: process.env.REPLICATE_API_TOKEN });

export async function generateFluxImage({ prompt, aspectRatio = '1:1', style = 'cinematic' }) {
  // Use Black Forest Labs FLUX.1 [schnell] or [dev]
  const output = await replicate.run(
    "black-forest-labs/flux-schnell",
    {
      input: {
        prompt: `${prompt}, ${style} style, 8k resolution, photorealistic, dramatic cosmic lighting`,
        aspect_ratio: aspectRatio,
        output_format: "webp",
        output_quality: 90,
      }
    }
  );

  const temporaryUrl = output[0];
  // Persist permanently to Cloudflare R2 / AWS S3
  const permanentUrl = await uploadFromUrlToS3(temporaryUrl, `images/${Date.now()}.webp`);
  return permanentUrl;
}
```

### 2. Voiceover & Text-to-Speech (ElevenLabs)
```javascript
// src/services/audioService.js
import axios from 'axios';
import { uploadBufferToS3 } from '../utils/s3Uploader.js';

export async function generateSpeech({ text, voiceId = '21m00Tcm4TlvDq8ikWAM' }) {
  const response = await axios({
    method: 'POST',
    url: `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
    data: {
      text,
      model_id: 'eleven_multilingual_v2',
      voice_settings: { stability: 0.5, similarity_boost: 0.75 }
    },
    headers: {
      'xi-api-key': process.env.ELEVENLABS_API_KEY,
      'Content-Type': 'application/json',
    },
    responseType: 'arraybuffer'
  });

  const s3Url = await uploadBufferToS3(response.data, `audio/${Date.now()}.mp3`, 'audio/mpeg');
  return s3Url;
}
```

---

## 8. Stripe Subscription Billing & Webhook Processing

Matches the three tiers defined in `src/config/pricingConfig.js`:

1. **Starter Plan** (`$19/mo`): `500 Credits/mo`
2. **Creator Pro** (`$49/mo`): `2,000 Credits/mo`
3. **Agency Studio** (`$149/mo`): `10,000 Credits/mo`

### Webhook Event Listener (`/api/webhooks/stripe`):

```javascript
// src/routes/stripeWebhook.js
import express from 'express';
import Stripe from 'stripe';
import { db } from '../db/client.js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const router = express.Router();

router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  switch (event.type) {
    // 1. Initial checkout success -> upgrade tier & allocate credits
    case 'checkout.session.completed': {
      const session = event.data.object;
      const userId = session.metadata.userId;
      const planTier = session.metadata.planTier;
      const creditAllowance = parseInt(session.metadata.credits, 10);

      await db.query(
        `UPDATE users SET plan_tier = $1 WHERE id = $2`,
        [planTier, userId]
      );

      await db.query(
        `UPDATE credit_wallets 
         SET balance = balance + $1, monthly_allowance = $1, renewed_at = NOW() 
         WHERE user_id = $2`,
        [creditAllowance, userId]
      );
      break;
    }

    // 2. Monthly recurring renewal -> replenish monthly credits
    case 'invoice.payment_succeeded': {
      const invoice = event.data.object;
      const customerId = invoice.customer;
      
      const userRes = await db.query(
        `SELECT user_id, plan_tier FROM subscriptions WHERE stripe_customer_id = $1`,
        [customerId]
      );
      if (userRes.rows.length > 0) {
        const { user_id, plan_tier } = userRes.rows[0];
        const creditsMap = { starter: 500, creator: 2000, agency: 10000 };
        const creditsToAdd = creditsMap[plan_tier] || 100;

        await db.query(
          `UPDATE credit_wallets 
           SET balance = balance + $1, renewed_at = NOW() 
           WHERE user_id = $2`,
          [creditsToAdd, user_id]
        );
      }
      break;
    }

    // 3. Subscription cancellation -> reset to free tier on period end
    case 'customer.subscription.deleted': {
      const subscription = event.data.object;
      await db.query(
        `UPDATE users u 
         SET plan_tier = 'free'
         FROM subscriptions s
         WHERE s.stripe_subscription_id = $1 AND u.id = s.user_id`,
        [subscription.id]
      );
      break;
    }
  }

  res.json({ received: true });
});

export default router;
```

---

## 9. Complete REST API Specification

### Authentication Endpoints (`/api/auth`)
- `POST /api/auth/register` — Register new user with username, email, password.
- `POST /api/auth/login` — Sign in with identifier & password; returns JWT & user profile.
- `GET /api/auth/me` — Verify token and return current session user with live wallet balance.
- `POST /api/auth/forgot-password` — Generate secure password-reset token & dispatch email.
- `POST /api/auth/reset-password` — Validate reset token & save new hashed password.
- `POST /api/auth/logout` — Invalidate session/refresh token.

### User & Settings Endpoints (`/api/user`)
- `GET /api/user/profile` — Fetch user profile, avatar, and active subscription info.
- `PUT /api/user/profile` — Update display name, email, avatar image.
- `GET /api/user/settings` — Get default model, style preferences, and masked API keys.
- `PUT /api/user/settings` — Update preferences or custom encrypted provider keys.

### Creative Generation Endpoints (`/api/generate`)
- `POST /api/generate/campaign` — Main Composer: Omni-channel pack (blog, social, image prompt). Cost: 26 credits.
- `POST /api/generate/blog` — Quick Action: Comprehensive blog post draft. Cost: 5 credits.
- `POST /api/generate/social` — Quick Action: Social media campaign pack. Cost: 3 credits.
- `POST /api/generate/seo` — Quick Action: SEO keyword analysis & meta tags. Cost: 2 credits.
- `POST /api/generate/video-script` — VideoView: 4-scene video script & storyboard. Cost: 10 credits.

### Conversational AI Endpoints (`/api/chat`)
- `GET /api/chat/threads` — List all user chat conversation threads.
- `POST /api/chat/threads` — Create a new conversation thread.
- `GET /api/chat/threads/:threadId` — Load messages for a conversation.
- `POST /api/chat/stream` — SSE streaming endpoint for multi-turn assistant chat. Cost: 1 credit.
- `DELETE /api/chat/threads/:threadId` — Delete conversation thread.

### Media Studio Endpoints (`/api/media`)
- `POST /api/media/images` — Generate image via Flux / SD3 / DALL-E. Cost: 20 credits.
- `GET /api/media/images` — List user's generated image gallery with prompts and metadata.
- `POST /api/media/audio/tts` — Generate voiceover audio file via ElevenLabs. Cost: 15 credits.
- `POST /api/media/video` — Generate short video via Runway/Luma. Cost: 50 credits.
- `DELETE /api/media/:assetId` — Delete a media asset from storage and DB.

### Projects & Library Endpoints (`/api/projects`)
- `GET /api/projects` — List user projects with generation count, tags, and timestamps.
- `POST /api/projects` — Create a new project folder.
- `GET /api/projects/:id` — Get project details and all associated generated deliverables.
- `PUT /api/projects/:id` — Update project title, tags, or pin status.
- `DELETE /api/projects/:id` — Delete project and dissociate deliverables.

### Credits & Billing Endpoints (`/api/billing`)
- `GET /api/billing/wallet` — Get current credit balance, renewal date, and usage statistics.
- `GET /api/billing/history` — Get paginated ledger of credit deductions and top-ups.
- `POST /api/billing/checkout-session` — Create Stripe checkout session for plan upgrade.
- `POST /api/billing/customer-portal` — Get link to Stripe Customer Portal for managing subscription.
- `POST /api/webhooks/stripe` — Stripe webhook receiver for automated fulfillment.

### Telemetry & Analytics (`/api/analytics`)
- `GET /api/analytics/overview` — Get credits spent per category, token count, and velocity stats for `AnalyticsView.jsx`.

---

## 10. Frontend-to-Backend Integration Guide

Here is how you connect the existing React frontend components to your new backend:

### Step 1: Create an API Client Helper (`src/services/apiClient.js`)

```javascript
// src/services/apiClient.js
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export async function apiRequest(endpoint, { method = 'GET', body = null, headers = {} } = {}) {
  const token = localStorage.getItem('fantasy_ai_jwt');
  
  const config = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  };

  if (body) {
    config.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Network request failed');
  }

  return data;
}
```

### Step 2: Wire `AuthContext.jsx` to Real Endpoints

Replace the simulated `setTimeout` functions in `src/context/AuthContext.jsx`:

```javascript
// In src/context/AuthContext.jsx
import { apiRequest } from '../services/apiClient';

const login = async ({ identifier, password }) => {
  const res = await apiRequest('/auth/login', {
    method: 'POST',
    body: { identifier, password },
  });

  if (res.success) {
    localStorage.setItem('fantasy_ai_jwt', res.token);
    setUser(res.user);
    return { success: true, user: res.user };
  }
};

const register = async ({ username, email, password }) => {
  const res = await apiRequest('/auth/register', {
    method: 'POST',
    body: { username, email, password },
  });

  if (res.success) {
    localStorage.setItem('fantasy_ai_jwt', res.token);
    setUser(res.user);
    return { success: true, user: res.user };
  }
};
```

### Step 3: Wire `handleGenerate` in `DashboardPage.jsx`

Replace lines 132–172 of `DashboardPage.jsx`:

```javascript
// In src/pages/DashboardPage.jsx
const handleGenerate = async (idea) => {
  if (!idea.trim() || isGenerating) return;
  setIsGenerating(true);

  try {
    const response = await apiRequest('/generate/campaign', {
      method: 'POST',
      body: {
        prompt: idea,
        writingStyle,
        modelId: activeModelId,
        citationEnabled,
      },
    });

    setGeneratedPack(response.data);
    setCredits(response.newBalance);
    
    // Add to project list
    setProjects((prev) => [response.project, ...prev]);
    toast.success('Campaign generated successfully!');
  } catch (err) {
    toast.error(err.message || 'Generation failed. Please check credits.');
  } finally {
    setIsGenerating(false);
  }
};
```

---

## 11. Security, Rate Limiting & Production Hardening

1. **Environment Variables**: Never store secret keys in the frontend. All AI provider keys (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `REPLICATE_API_TOKEN`, `STRIPE_SECRET_KEY`) must remain strictly in backend `.env`.
2. **CORS Configuration**: Restrict allowed origins to your production domain and local dev:
   ```javascript
   app.use(cors({
     origin: ['http://localhost:5173', 'https://fantasy-ai.app', 'https://your-domain.vercel.app'],
     credentials: true
   }));
   ```
3. **Rate Limiting**: Prevent abuse using Redis token bucket rate limiting on generation routes:
   - General endpoints: 100 requests per 15 minutes per IP.
   - Generation endpoints: 10 requests per minute per user.
4. **Input Sanitization**: Strip harmful prompt injection phrases and guard against XSS before executing LLM completions or storing into PostgreSQL.
5. **Database Connection Pooling**: Configure PgBouncer or Supabase transaction pooler to handle traffic spikes.

---

## 12. Step-by-Step Implementation Roadmap (5 Execution Phases)

### Phase 1: Database Setup & Authentication (Days 1–3)
- [ ] Create a Supabase project or PostgreSQL database instance.
- [ ] Run the SQL schema script provided in Section 3.
- [ ] Build Express / Fastify server with `/api/auth/register`, `/api/auth/login`, and `/api/auth/me`.
- [ ] Connect `AuthContext.jsx` in the frontend so accounts are stored in PostgreSQL.

### Phase 2: Credit Wallet & Database Persistence (Days 4–6)
- [ ] Implement the `deduct_user_credits` stored procedure in PostgreSQL.
- [ ] Build `/api/billing/wallet` and `/api/billing/history` endpoints.
- [ ] Connect `CreditsCard.jsx` and workspace toolbar to display live balance from the DB.
- [ ] Build `/api/projects` CRUD endpoints so user projects persist across browser refreshes.

### Phase 3: Core AI Pipelines & Streaming (Days 7–10)
- [ ] Create `/api/generate/campaign` endpoint using OpenAI Structured Outputs (Zod).
- [ ] Connect `DashboardPage.jsx` `handleGenerate` to the real API.
- [ ] Build `/api/chat/stream` SSE endpoint and integrate with `ChatView.jsx`.
- [ ] Connect the quick-action pipelines (`Blog`, `Social Pack`, `SEO`).

### Phase 4: Media Studio & Cloud Storage (Days 11–14)
- [ ] Configure Cloudflare R2 or AWS S3 bucket with public read access.
- [ ] Build image generation endpoint (`/api/media/images`) with Flux / Replicate and connect `ImagesView.jsx`.
- [ ] Build audio generation endpoint (`/api/media/audio/tts`) with ElevenLabs and connect `AudioView.jsx`.
- [ ] Build script generation endpoint and connect `VideoView.jsx`.

### Phase 5: Stripe Billing & Production Deployment (Days 15–18)
- [ ] Configure Stripe products for Starter ($19), Creator ($49), and Agency ($149).
- [ ] Build `/api/billing/checkout-session` and `/api/billing/customer-portal`.
- [ ] Implement `/api/webhooks/stripe` listener with signature verification.
- [ ] Deploy backend to Railway, Render, or AWS ECS.
- [ ] Connect custom domain and point frontend `VITE_API_URL` to the production backend.
