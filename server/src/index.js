// ---------------------------------------------------------------------------
// CINI Smart Diaper API server (PostgreSQL required).
//   • Applies the schema on startup (no seed data — the app starts empty).
//   • For local use. Online, functions/api.js runs the same app on Neon.
//   • Every request reads/writes the database; there is no mock fallback.
// ---------------------------------------------------------------------------
import 'dotenv/config';
import { createPool, canConnect, migrate } from './db.js';
import { createStore } from './store.js';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT) || 4000;
const DATABASE_URL = process.env.DATABASE_URL?.trim() || '';
const AUTO_MIGRATE = process.env.AUTO_MIGRATE !== 'false';

async function main() {
  if (!DATABASE_URL) {
    console.error('[db] DATABASE_URL is not set. Copy server/.env.example to server/.env and configure it.');
    process.exit(1);
  }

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
  const app = createApp(store);

  app.listen(PORT, () => {
    console.log(`[api] CINI Smart Diaper API listening on http://localhost:${PORT} (postgres)`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
