// ---------------------------------------------------------------------------
// One-off database setup: applies database/schema.sql + database/seed.sql to
// the PostgreSQL database named by DATABASE_URL.
// Usage:  npm run db:setup   (after copying .env.example to .env)
// ---------------------------------------------------------------------------
import 'dotenv/config';
import { createPool, canConnect, migrate } from '../src/db.js';

const url = process.env.DATABASE_URL?.trim();
if (!url) {
  console.error('DATABASE_URL is not set. Copy server/.env.example to server/.env and configure it.');
  process.exit(1);
}

const pool = createPool(url);
if (!(await canConnect(pool))) {
  console.error(`Could not connect to PostgreSQL at ${url.replace(/:[^:@/]+@/, ':***@')}`);
  await pool.end();
  process.exit(1);
}

await migrate(pool);
console.log('Database schema + seed applied successfully.');
await pool.end();
