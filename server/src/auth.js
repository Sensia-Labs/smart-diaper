// ---------------------------------------------------------------------------
// Password hashing (scrypt) and signed session tokens (HMAC-SHA256), using
// Node's built-in crypto. No external deps.
// ---------------------------------------------------------------------------
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const KEYLEN = 64;

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(String(password), salt, KEYLEN).toString('hex');
  return { salt, hash };
}

export function verifyPassword(password, salt, hash) {
  const candidate = scryptSync(String(password), salt, KEYLEN);
  const expected = Buffer.from(hash, 'hex');
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

const SESSION_DAYS = 30;

/** Signs and checks session tokens. Only this server can produce a valid one. */
export function createSessions(secret) {
  const sign = (body) => createHmac('sha256', secret).update(body).digest();
  return {
    issue(role, id, name) {
      const exp = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
      const body = Buffer.from(JSON.stringify({ role, id, name, exp })).toString('base64url');
      return `${body}.${sign(body).toString('base64url')}`;
    },
    /** Returns { role, id, name } or null when missing, altered or expired. */
    read(token) {
      const [body, signature, extra] = String(token ?? '').split('.');
      if (!body || !signature || extra !== undefined) return null;
      const given = Buffer.from(signature, 'base64url');
      const expected = sign(body);
      if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
      const session = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
      return session.exp > Date.now() ? session : null;
    },
  };
}

export function makeId(prefix) {
  return `${prefix}-${randomBytes(6).toString('hex')}`;
}
