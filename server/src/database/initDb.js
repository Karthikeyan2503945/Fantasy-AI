import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { query } from '../config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function initDb() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');

  console.log('[Supabase] Initializing database tables...');
  try {
    await query(sql);
    console.log('[Supabase] ✅ Tables verified and ready (users, credit_wallets, projects, generations, provider_connections).');
  } catch (error) {
    console.error('[Supabase] Table initialization error:', error.message);
    throw error;
  }
}

// Allow direct CLI execution: node src/database/initDb.js
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  initDb()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}
