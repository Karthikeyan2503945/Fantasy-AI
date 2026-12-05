import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import { fileURLToPath } from 'url';
import { testConnection } from './config/db.js';
import { validateRequiredEnv } from './config/env.js';
import { initDb } from './database/initDb.js';
import { authenticateToken } from './middleware/auth.js';

// Route Imports
import authRoutes from './routes/authRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import generationRoutes from './routes/generationRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import billingRoutes from './routes/billingRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import connectionRoutes, { getAvailableModelsHandler } from './routes/connectionRoutes.js';
import { redactSecrets } from './utils/encryption.js';

dotenv.config();

export function createApp() {
  validateRequiredEnv();
  const app = express();
  const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

  app.use(helmet());

  // CORS Configuration
  app.use(
    cors({
      origin: [CLIENT_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'],
      credentials: true,
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(express.json({ limit: '12mb' }));

  const authStrictRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: Number(process.env.AUTH_RATE_LIMIT_MAX || 25),
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many authentication attempts. Please wait a few minutes before trying again.',
    },
  });

  // Rate limiting for AI generation, chat, and connection test routes
  const aiRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many AI requests. Please wait a minute before trying again.',
    },
  });

  // Health Check Endpoint
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      database: 'Supabase PostgreSQL',
      timestamp: new Date().toISOString(),
      service: 'Fantasy AI Backend',
    });
  });

  // Mount Routes
  app.use(
    [
      '/api/auth/login',
      '/api/auth/register',
      '/api/auth/forgot-password',
      '/api/auth/reset-password',
      '/api/auth/google',
    ],
    authStrictRateLimiter
  );
  app.use('/api/auth', authRoutes);
  app.use('/api/projects', projectRoutes);
  app.use('/api/connections', aiRateLimiter, connectionRoutes);
  app.get('/api/models', authenticateToken, getAvailableModelsHandler);
  app.use('/api/generate', aiRateLimiter, generationRoutes);
  app.use('/api/chat', aiRateLimiter, chatRoutes);
  app.use('/api/billing', billingRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/uploads', uploadRoutes);

  // Global Error Handler (redacts any accidental key substrings)
  app.use((err, req, res, next) => {
    console.error('[Unhandled Server Error]', redactSecrets(err?.message || err));
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

const app = createApp();

async function startServer() {
  const PORT = process.env.PORT || 5000;

  console.log('\n====================================================');
  console.log('       FANTASY AI — SUPABASE BACKEND SERVER          ');
  console.log('====================================================');

  try {
    validateRequiredEnv({ force: true });
  } catch (envErr) {
    console.error(`❌ [Startup Error] ${envErr.message}`);
    process.exit(1);
  }

  try {
    console.log('Connecting to Supabase PostgreSQL pooler...');
    const dbInfo = await testConnection();
    console.log(`✅ [Supabase] Connected successfully!`);
    console.log(`   Database: ${dbInfo.database}`);
    console.log(`   User:     ${dbInfo.user}`);

    await initDb();
  } catch (error) {
    console.error('❌ [Supabase] Failed to connect to database:');
    console.error(`   ${error.message}`);
  }

  app.listen(PORT, () => {
    console.log(`🚀 [Server] Fantasy AI API listening on http://localhost:${PORT}`);
    console.log(`🔗 [Server] Health Check: http://localhost:${PORT}/api/health\n`);
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  startServer();
}

export default app;
