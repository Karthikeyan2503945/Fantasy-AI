# Fantasy AI — Production Full-Stack BYOK Workspace

**Fantasy AI** is a single Bring-Your-Own-API-Key (BYOK) creative platform where users can generate blogs, social campaigns, images, audio, storyboard scripts, SEO blueprints, and manage persistent project records across multiple AI models — built with **React 18 + Vite 6 + Tailwind CSS v4** (`Fantasy-AI/`) and **Node.js + Express + Supabase PostgreSQL** (`server/`).

## Key Capabilities

- **4 Exclusive BYOK Providers**: OpenAI, Anthropic Claude, Google Gemini, and DeepSeek encrypted at rest with AES-256-GCM envelope encryption (`server/src/utils/encryption.js`). No platform-owned API keys are used for AI inference.
- **Hardened Authentication**: Required startup env validation, `helmet`, auth route rate limiting, short-lived JWTs + rotating SHA-256 refresh tokens, password reset emails (`/reset-password`), profile & password management, and optional Google OAuth (`GOOGLE_CLIENT_ID` / `VITE_GOOGLE_CLIENT_ID`).
- **Full Persistence**: PostgreSQL-backed `chat_threads` & `chat_messages` with SSE streaming & auto-titling, `projects` (edit, duplicate, delete), `generations` history/library vault, workspace `preferences`, and real telemetry in `GET /api/analytics/summary`.
- **Multimodal & Document Uploads**: `POST /api/uploads` extracts text from `.txt`, `.md`, `.csv`, `.json`, `.pdf`, and `.docx` and forwards vision images (`.png`, `.jpg`, `.webp`) to OpenAI, Anthropic Claude, and Google Gemini.
- **Honest Media Studios & Billing**: Real BYOK image generation (`POST /api/generate/image`, OpenAI DALL-E 3 / Gemini Imagen), OpenAI Text-to-Speech (`POST /api/generate/audio`), LLM Storyboard & Motion Scripts (`POST /api/generate/video-script`), and PostgreSQL-persisted Pro Waitlist (`POST /api/billing/waitlist`).

## Environment Variables

See `server/.env.example` and `Fantasy-AI/.env.example`:
- Backend (`server/.env`): `DATABASE_URL`, `JWT_SECRET` (>= 16 chars), `ENCRYPTION_KEY` (64 hex chars / 32 bytes), `CLIENT_URL`, optional `GOOGLE_CLIENT_ID`, optional `RESEND_API_KEY` or `SMTP_*`.
- Frontend (`Fantasy-AI/.env`): `VITE_API_URL`, optional `VITE_GOOGLE_CLIENT_ID` (leave unset to hide Google Sign-In button).

## Local Development & Verification

```bash
# 1. Initialize database schema on Supabase PostgreSQL
cd server
npm install
npm run init:db

# 2. Run backend test suite & start API server
npm test
npm run dev

# 3. Run frontend lint, tests, production build & dev server
cd ../Fantasy-AI
npm install
npm run lint
npm test
npm run build
npm run dev
```
