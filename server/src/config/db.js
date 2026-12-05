import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const connectionString = process.env.DATABASE_URL;

if (!connectionString && process.env.NODE_ENV !== 'test') {
  console.error('[Database] ERROR: DATABASE_URL is not defined in your server/.env file!');
}

/**
 * PostgreSQL Connection Pool for Supabase
 * SSL is required when connecting to Supabase Pooler
 */
const realPool = new Pool({
  connectionString,
  ssl: {
    rejectUnauthorized: false, // Required for Supabase connection pooler
  },
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

realPool.on('error', (err) => {
  console.error('[PostgreSQL] Unexpected pool client error:', err.message);
});

let customTestDb = null;

export function setDbForTest(mockDb) {
  customTestDb = mockDb;
}

export function resetDbForTest() {
  customTestDb = null;
}

export const pool = {
  connect: (...args) => {
    if (customTestDb?.pool) {
      return customTestDb.pool.connect(...args);
    }
    return realPool.connect(...args);
  },
  query: (...args) => {
    if (customTestDb?.query) {
      return customTestDb.query(...args);
    }
    return realPool.query(...args);
  },
};

export async function query(text, params) {
  if (customTestDb?.query) {
    return customTestDb.query(text, params);
  }

  try {
    const res = await realPool.query(text, params);
    return res;
  } catch (error) {
    console.error('[PostgreSQL Query Error]:', { text, error: error.message });
    throw error;
  }
}

export async function testConnection() {
  const client = await pool.connect();
  try {
    const res = await client.query('SELECT current_database(), current_user, version()');
    return {
      database: res.rows[0].current_database,
      user: res.rows[0].current_user,
      version: res.rows[0].version,
    };
  } finally {
    client.release();
  }
}
