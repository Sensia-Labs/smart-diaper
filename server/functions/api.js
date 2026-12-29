// ---------------------------------------------------------------------------
// The API as a Neon Function: same Express app as the local server.
// Neon provides DATABASE_URL; SESSION_SECRET and APP_TIME_ZONE come from neon.ts.
// The tables are created beforehand with `npm run db:setup`.
// ---------------------------------------------------------------------------
import inject from 'light-my-request';
import { createApp } from '../src/app.js';
import { createPool } from '../src/db.js';
import { createSessions } from '../src/auth.js';
import { createStore } from '../src/store.js';

// Times of care are written by the server: use the families' time zone.
process.env.TZ = process.env.APP_TIME_ZONE || 'Africa/Douala';

const secret = process.env.SESSION_SECRET?.trim() || '';
if (secret.length < 32) throw new Error('SESSION_SECRET is missing or too short (32 characters minimum).');

const app = createApp(createStore(createPool(process.env.DATABASE_URL, 5)), createSessions(secret));

const NO_BODY = new Set([204, 205, 304]);

/** Neon passes a web Request and expects a web Response; Express uses Node's own objects. */
const handler = {
  async fetch(request) {
    const { pathname, search } = new URL(request.url);
    const body = Buffer.from(await request.arrayBuffer());
    const res = await inject(app, {
      method: request.method,
      url: pathname + search,
      headers: Object.fromEntries(request.headers),
      payload: body.length ? body : undefined,
    });
    const headers = new Headers();
    for (const [name, value] of Object.entries(res.headers)) {
      if (['connection', 'transfer-encoding'].includes(name)) continue;
      for (const v of [value].flat()) headers.append(name, String(v));
    }
    return new Response(NO_BODY.has(res.statusCode) ? null : res.rawPayload, { status: res.statusCode, headers });
  },
};
export default handler;
