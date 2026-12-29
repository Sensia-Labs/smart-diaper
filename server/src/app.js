// ---------------------------------------------------------------------------
// The Express app, shared by the local server (index.js) and the Neon Function
// (functions/api.js).
// ---------------------------------------------------------------------------
import express from 'express';
import cors from 'cors';
import { createApiRouter } from './routes.js';

export function createApp(store, sessions) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/', (_req, res) => {
    res.json({ service: 'Smart Diaper API', storage: 'postgres', docs: '/api/health' });
  });
  app.use('/api', createApiRouter(store, sessions));

  app.use((req, res) => {
    res.status(404).json({ error: `Not found: ${req.method} ${req.path}` });
  });

  // Errors raised before the API router (e.g. malformed JSON bodies).
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed JSON body.' });
    console.error('[api] unexpected error:', err);
    res.status(500).json({ error: 'Something went wrong on the server.' });
  });

  return app;
}
