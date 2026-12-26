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
import { securityHeaders, requireHttps, corsOptions } from './security.js';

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
  app.disable('x-powered-by');
  if (process.env.TRUST_PROXY) app.set('trust proxy', process.env.TRUST_PROXY);
  app.use(securityHeaders);
  app.use(requireHttps);
  app.use(cors(corsOptions()));
  app.use(express.json({ limit: '50kb' }));
  setInterval(() => store.purgeExpiredSessions().catch(() => {}), 60 * 60 * 1000).unref();

  app.get('/', (_req, res) => {
    res.json({ service: 'CINI Smart Diaper API' });
  });
  app.use('/api', createApiRouter(store));

  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found.' });
  });

  // Errors raised before the API router (e.g. malformed JSON bodies).
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed JSON body.' });
    if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'Request too large.' });
    console.error('[api] unexpected error:', err?.message ?? err);
    res.status(500).json({ error: 'Something went wrong on the server.' });
  });

  app.listen(PORT, () => {
    console.log(`[api] CINI Smart Diaper API listening on http://localhost:${PORT} (postgres)`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
