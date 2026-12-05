# Fantasy AI — Supabase Backend Server (BYOK Architecture)

Node.js / Express backend API for **Fantasy AI**, connected to **Supabase PostgreSQL** and powering per-user **Bring Your Own API Key (BYOK)** AI orchestration.

---

## Supported AI Providers (BYOK Only)

Fantasy AI connects directly to official provider SDKs/APIs using each authenticated user's own encrypted credentials (never platform-owned AI keys):

1. **OpenAI** (`openai`) — Official `openai` SDK (`https://api.openai.com/v1`, Chat + Vision + DALL-E 3 + `tts-1`)
2. **Anthropic Claude** (`anthropic`) — Official `@anthropic-ai/sdk` (Chat + Vision)
3. **Google Gemini** (`gemini`) — Official Gemini `v1beta` REST API (`x-goog-api-key` header, Chat + Vision + Imagen 3)
4. **DeepSeek** (`deepseek`) — Official DeepSeek API (`https://api.deepseek.com`, Chat + Reasoner)

---

## Security Architecture

- **Strict Startup Validation** (`src/config/env.js`): Fails fast outside test mode (`NODE_ENV=test`) when `DATABASE_URL`, `JWT_SECRET` (>= 16 chars, no hardcoded fallbacks), or `ENCRYPTION_KEY` is missing or malformed.
- **HTTP & Brute-Force Hardening**: `helmet` security headers and strict `express-rate-limit` policies on `/api/auth/login`, `/register`, `/forgot-password`, `/reset-password`, and `/google`.
- **Short-Lived JWT + Rotating Refresh Tokens**: Short-lived access JWTs (`15m` default) paired with SHA-256 hashed rotating `refresh_tokens` (and reuse-detection revocation) plus single-use SHA-256 `password_reset_tokens`.
- **Google OAuth (`POST /api/auth/google`)**: Verified via `google-auth-library` checking `aud`, `iss`, and `email_verified === true`; safe linking without overwriting existing password accounts.
- **AES-256-GCM Envelope Encryption** (`src/utils/encryption.js`): Unique random 256-bit DEK per secret, AAD bound to `userId:provider:authType`, wrapped by master `ENCRYPTION_KEY`. Credentials never appear in logs, error responses (`redactSecrets`), or browser storage.

---

## Setup & Deployment

### 1. Configure `server/.env`
Copy `server/.env.example` to `server/.env`:
```env
DATABASE_URL=postgresql://postgres.<ref>:<url_encoded_password>@aws-1-ap-northeast-1.pooler.supabase.com:5432/postgres
PORT=5000
CLIENT_URL=http://localhost:5173
JWT_SECRET=<strong_random_secret_min_16_chars>
ENCRYPTION_KEY=<64_hex_char_32_byte_key>

# Optional Google OAuth (must match VITE_GOOGLE_CLIENT_ID on frontend)
GOOGLE_CLIENT_ID=

# Optional Mail Delivery (Resend OR SMTP; dev-only structured log fallback when unset)
MAIL_FROM=Fantasy AI <no-reply@fantasy-ai.app>
RESEND_API_KEY=
# SMTP_HOST=
# SMTP_PORT=587
# SMTP_USER=
# SMTP_PASS=
```

Generate a 32-byte key:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 2. Initialize / Migrate Database Schema
```bash
cd server
npm install
npm run init:db
```
Verifies and creates `users` (nullable `password_hash`, `auth_provider`, `google_sub`, `email_verified`, `preferences`), `credit_wallets`, `credit_transactions`, `projects`, `generations`, `provider_connections`, `password_reset_tokens`, `refresh_tokens`, `chat_threads`, `chat_messages`, and `waitlist`.

### 3. Run Automated Tests & Start Server
```bash
cd server
npm test
npm run dev   # or npm start in production
```

---

## Key API Endpoints

- **Auth & Account**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/google`, `POST /api/auth/refresh`, `POST /api/auth/logout`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `GET /api/auth/me`, `PUT /api/auth/profile`, `PUT /api/auth/password`, `GET / PUT /api/auth/preferences`
- **BYOK Connections & Models**: `GET /api/connections`, `POST /api/connections/:provider/api-key`, `POST /api/connections/:provider/test`, `DELETE /api/connections/:provider`, `GET /api/models`
- **Persistent Chat & SSE Streaming**: `GET / POST /api/chat/threads`, `GET /api/chat/threads/:id/messages`, `PATCH / PUT / DELETE /api/chat/threads/:id`, `POST /api/chat`, `POST /api/chat/stream`
- **Generation, Media Studios & Uploads**: `POST /api/uploads` (8 MB cap, strict allowlist `.txt/.md/.csv/.json/.pdf/.docx/.png/.jpg/.webp`), `POST /api/generate/campaign`, `/blog`, `/social`, `/seo`, `/image`, `/audio`, `/video-script`, `GET /api/generate/history`, `DELETE /api/generate/:id`
- **Projects, Analytics & Billing**: `GET / POST /api/projects`, `PUT /api/projects/:id`, `POST /api/projects/:id/duplicate`, `DELETE /api/projects/:id`, `GET /api/analytics/summary`, `GET /api/billing/wallet`, `GET /api/billing/history`, `POST /api/billing/waitlist`
