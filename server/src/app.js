// ---------------------------------------------------------------------------
// The Express app, shared by the local server (index.js) and the Neon Function
// (functions/api.js).
// ---------------------------------------------------------------------------
import express from 'express';
import cors from 'cors';
import { createApiRouter } from './routes.js';
import { securityHeaders, requireHttps, corsOptions } from './security.js';

export function createApp(store, { ipLimits = true } = {}) {
  const app = express();
  app.disable('x-powered-by');
  if (process.env.TRUST_PROXY) app.set('trust proxy', process.env.TRUST_PROXY);
  app.use(securityHeaders);
  app.use(requireHttps);
  app.use(cors(corsOptions()));
  app.use(express.json({ limit: '50kb' }));
  setInterval(() => store.purgeExpiredSessions().catch(() => {}), 60 * 60 * 1000).unref();

  app.get('/', (_req, res) => {
    res.json({ service: 'Smart Diaper API' });
  });
  app.use('/api', createApiRouter(store, { ipLimits }));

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

  return app;
}
