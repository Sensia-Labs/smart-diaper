// ---------------------------------------------------------------------------
// HTTP hardening: security headers, CORS allowlist, rate limiting, lockout,
// body-size errors and input validation helpers.
// ---------------------------------------------------------------------------
import { HttpError } from './store.js';

/** Security headers on every response (what `helmet` would set for a JSON API). */
export function securityHeaders(_req, res, next) {
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cache-Control', 'no-store');
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
}

/** In production, refuse plain-HTTP requests (behind a proxy that sets X-Forwarded-Proto). */
export function requireHttps(req, res, next) {
  if (process.env.NODE_ENV !== 'production' || process.env.ALLOW_HTTP === 'true') return next();
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') return next();
  return res.status(403).json({ error: 'HTTPS is required.' });
}

/** Only the app's own origins may call the API from a browser. */
export function corsOptions() {
  const fromEnv = (process.env.CORS_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  const allowed = new Set(fromEnv.length ? fromEnv : [
    'http://localhost:5173', 'http://localhost:5174', 'http://127.0.0.1:5173',
    'capacitor://localhost', 'https://localhost', 'http://localhost',
  ]);
  return {
    origin(origin, cb) {
      // No Origin header = not a browser (curl, server-to-server, native app): allowed.
      if (!origin || allowed.has(origin)) return cb(null, true);
      return cb(null, false);
    },
    allowedHeaders: ['Content-Type', 'Authorization'],
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    maxAge: 600,
  };
}

// ---- Rate limiting -------------------------------------------------------------
// In-memory sliding windows. Enough for one API process; use Redis when scaling out.
const buckets = new Map();
function hit(key, windowMs) {
  const now = Date.now();
  const list = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  list.push(now);
  buckets.set(key, list);
  return list.length;
}
setInterval(() => {
  const now = Date.now();
  for (const [k, list] of buckets) if (!list.some((t) => now - t < 60 * 60 * 1000)) buckets.delete(k);
}, 10 * 60 * 1000).unref();

/** Express middleware: at most `max` requests per IP per window on this route group. */
export function rateLimit({ name, max, windowMs }) {
  return (req, res, next) => {
    const count = hit(`${name}:${req.ip}`, windowMs);
    if (count > max) {
      res.setHeader('Retry-After', Math.ceil(windowMs / 1000));
      return res.status(429).json({ error: 'Too many attempts. Please wait a few minutes and try again.' });
    }
    next();
  };
}

// Per-account lockout: 5 failed sign-ins in 15 min locks that account for 15 min.
const LOCK_MAX = 5;
const LOCK_WINDOW = 15 * 60 * 1000;
const failures = new Map();
export function assertNotLocked(kind, identifier) {
  const key = `${kind}:${String(identifier ?? '').trim().toLowerCase()}`;
  const list = (failures.get(key) ?? []).filter((t) => Date.now() - t < LOCK_WINDOW);
  failures.set(key, list);
  if (list.length >= LOCK_MAX) {
    throw new HttpError(429, 'Too many failed attempts for this account. Try again in 15 minutes.');
  }
}
export function recordFailure(kind, identifier) {
  const key = `${kind}:${String(identifier ?? '').trim().toLowerCase()}`;
  failures.set(key, [...(failures.get(key) ?? []), Date.now()]);
}
export function clearFailures(kind, identifier) {
  failures.delete(`${kind}:${String(identifier ?? '').trim().toLowerCase()}`);
}

// ---- Input validation -------------------------------------------------------------
const TAGS = /[<>]/g;
/** Trimmed text, no HTML angle brackets, length-capped. Throws 400 when required and empty. */
export function cleanText(value, { field, max = 120, required = false } = {}) {
  const v = String(value ?? '').replace(TAGS, '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
  if (required && !v) throw new HttpError(400, `${field ?? 'This field'} is required.`);
  return v;
}
export function cleanEmail(value) {
  const v = String(value ?? '').trim().toLowerCase();
  if (v.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(v)) throw new HttpError(400, 'Please enter a valid email address.');
  return v;
}
