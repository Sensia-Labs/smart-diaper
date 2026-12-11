// ---------------------------------------------------------------------------
// CINI Smart Diaper API server (PostgreSQL required).
//   • Applies the schema on startup (no seed data — the app starts empty).
//   • Every request reads/writes the database; there is no mock fallback.
// ---------------------------------------------------------------------------
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { createPool, canConnect, migrate } from './db.js';
import { createStore } from './store.js';
import { createApiRouter } from './routes.js';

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
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/', (_req, res) => {
    res.json({ service: 'CINI Smart Diaper API', storage: 'postgres', docs: '/api/health' });
  });
  app.use('/api', createApiRouter(store));

  app.use((req, res) => {
    res.status(404).json({ error: `Not found: ${req.method} ${req.path}` });
  });

  app.listen(PORT, () => {
    console.log(`[api] CINI Smart Diaper API listening on http://localhost:${PORT} (postgres)`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
