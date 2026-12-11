// ---------------------------------------------------------------------------
// CINI Smart Diaper API server entrypoint.
//   • With DATABASE_URL: connects to PostgreSQL, auto-migrates + seeds, and
//     write-through persists every mutation.
//   • Without DATABASE_URL (or if the DB is unreachable): serves the same API
//     from an in-memory copy of the seed, so the app works end-to-end offline.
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
  let pool = null;
  let mode = 'memory';

  if (DATABASE_URL) {
    pool = createPool(DATABASE_URL);
    if (await canConnect(pool)) {
      mode = 'postgres';
      if (AUTO_MIGRATE) {
        await migrate(pool);
        console.log('[db] schema + seed applied');
      }
    } else {
      console.warn('[db] Could not reach PostgreSQL — falling back to in-memory store.');
    }
  } else {
    console.log('[db] No DATABASE_URL set — using in-memory store.');
  }

  const store = createStore({ pool, mode });
  await store.init();

  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/', (_req, res) => {
    res.json({ service: 'CINI Smart Diaper API', storage: store.mode, docs: '/api/health' });
  });
  app.use('/api', createApiRouter(store));

  app.use((req, res) => {
    res.status(404).json({ error: `Not found: ${req.method} ${req.path}` });
  });

  app.listen(PORT, () => {
    console.log(`[api] CINI Smart Diaper API listening on http://localhost:${PORT} (storage: ${store.mode})`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
