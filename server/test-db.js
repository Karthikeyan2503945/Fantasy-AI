import dotenv from 'dotenv';
import { testConnection } from './src/config/db.js';
import { initDb } from './src/database/initDb.js';

dotenv.config();

const dbUrl = process.env.DATABASE_URL;

console.log('\n====================================================');
console.log('     FANTASY AI — SUPABASE CONNECTION TESTER        ');
console.log('====================================================\n');

if (!dbUrl) {
  console.error('❌ DATABASE_URL is not set in your server/.env file.');
  process.exit(1);
}

if (dbUrl.includes('[YOUR-DATABASE-PASSWORD]') || dbUrl.includes('<db_password>')) {
  console.log('⚠️  ACTION REQUIRED:');
  console.log('   Your connection string in server/.env still has the "[YOUR-DATABASE-PASSWORD]" placeholder.');
  console.log('   Please replace "[YOUR-DATABASE-PASSWORD]" with your actual Supabase database password.');
  console.log('\n   Current URI:');
  console.log(`   ${dbUrl}`);
  console.log('\n   Once updated, re-run: npm run test:db\n');
  process.exit(1);
}

console.log('Connecting to Supabase PostgreSQL cluster...');
console.log('Host: aws-1-ap-northeast-1.pooler.supabase.com:5432\n');

try {
  const dbInfo = await testConnection();
  console.log('🎉 SUCCESS! Connected to Supabase PostgreSQL database.');
  console.log(`   Database: ${dbInfo.database}`);
  console.log(`   User:     ${dbInfo.user}`);

  console.log('\nVerifying database schema...');
  await initDb();

  console.log('\n✅ Your Supabase database is connected, migrated, and ready to use!');
  console.log('You can now start the server with:');
  console.log('   npm run dev\n');
  process.exit(0);
} catch (error) {
  console.error('\n❌ Connection failed:');
  console.error(`   Message: ${error.message}\n`);

  if (error.message.includes('password authentication failed')) {
    console.log('👉 Cause: Incorrect database password.');
    console.log('   Double-check your password in Supabase Dashboard (Settings -> Database -> Database Password).');
    console.log('   If your password contains special characters (@, #, :, /, ?), URL-encode them.');
  } else if (error.message.includes('ENOTFOUND') || error.message.includes('getaddrinfo')) {
    console.log('👉 Cause: Network or hostname issue. Check your internet connection.');
  }

  process.exit(1);
}
