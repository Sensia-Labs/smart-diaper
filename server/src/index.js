// ---------------------------------------------------------------------------
// CINI Smart Diaper API server (PostgreSQL required).
//   • Applies the schema on startup (no seed data — the app starts empty).
//   • For local use. Online, functions/api.js runs the same app on Neon.
//   • Every request reads/writes the database; there is no mock fallback.
// ---------------------------------------------------------------------------
import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { createPool, canConnect, migrate } from './db.js';
import { createSessions } from './auth.js';
import { createStore } from './store.js';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT) || 4000;
const DATABASE_URL = process.env.DATABASE_URL?.trim() || '';
const AUTO_MIGRATE = process.env.AUTO_MIGRATE !== 'false';

/** The key that signs sessions. Changing it signs everyone out. */
function sessionSecret() {
  const secret = process.env.SESSION_SECRET?.trim() || '';
  if (secret.length >= 32) return secret;
  if (process.env.NODE_ENV === 'production') {
    console.error('[api] SESSION_SECRET is missing or too short (32 characters minimum).');
    process.exit(1);
  }
  console.warn('[api] SESSION_SECRET is not set: everyone is signed out at each restart (fine for development).');
  return randomBytes(32).toString('hex');
}

async function main() {
  if (!DATABASE_URL) {
    console.error('[db] DATABASE_URL is not set. Copy server/.env.example to server/.env and configure it.');
    process.exit(1);
  }

  const sessions = createSessions(sessionSecret());
  const pool = createPool(DATABASE_URL);
  if (!(await canConnect(pool))) {
    console.error(`[db] Could not connect to PostgreSQL at ${DATABASE_URL.replace(/:[^:@/]+@/, ':***@')}.`);
    await pool.end();
    process.exit(1);
  }

  if (AUTO_MIGRATE) {
    await migrate(pool);
    console.log('[db] schema applied');
  }

  const store = createStore(pool);
  const app = createApp(store, sessions);

  app.listen(PORT, () => {
    console.log(`[api] CINI Smart Diaper API listening on http://localhost:${PORT} (postgres)`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
