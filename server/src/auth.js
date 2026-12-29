// ---------------------------------------------------------------------------
// Password hashing (scrypt) and session tokens. Node's built-in crypto only.
// ---------------------------------------------------------------------------
import { randomBytes, scrypt, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';

const KEYLEN = 64;
const scryptAsync = promisify(scrypt);

/** Sync version, used by the CLI scripts only. */
export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(String(password), salt, KEYLEN).toString('hex');
  return { salt, hash };
}

/** Async versions for the API, so hashing never blocks other requests. */
export async function hashPasswordAsync(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = (await scryptAsync(String(password), salt, KEYLEN)).toString('hex');
  return { salt, hash };
}

export async function verifyPasswordAsync(password, salt, hash) {
  const candidate = await scryptAsync(String(password), salt, KEYLEN);
  const expected = Buffer.from(hash, 'hex');
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

/** Burns the same time as a real check, so unknown emails can't be detected by timing. */
const DUMMY = hashPassword('timing-equaliser');
export async function verifyDummy(password) {
  await verifyPasswordAsync(password, DUMMY.salt, DUMMY.hash);
  return false;
}

export function makeId(prefix) {
  return `${prefix}-${randomBytes(6).toString('hex')}`;
}

/** Random session token (sent to the client) and its SHA-256 (stored in the DB). */
export function newSessionToken() {
  const token = randomBytes(32).toString('base64url');
  return { token, tokenHash: hashToken(token) };
}
export const hashToken = (token) => createHash('sha256').update(String(token)).digest('hex');

// ---- Password rule -----------------------------------------------------------
const COMMON = new Set([
  'password', 'password1', 'password123', '123456789', '1234567890', 'qwertyuiop', 'azertyuiop',
  'iloveyou12', 'motdepasse', 'motdepasse1', 'baby123456', 'smartdiaper', 'letmein123', 'welcome123',
]);
/** Returns an error message, or null when the password is acceptable. */
export function passwordProblem(password) {
  const p = String(password ?? '');
  if (p.length < 10) return 'Password must be at least 10 characters.';
  if (p.length > 128) return 'Password must be at most 128 characters.';
  if (!/[A-Za-z]/.test(p) || !/[0-9]/.test(p)) return 'Password must contain letters and numbers.';
  if (/^(.)\1+$/.test(p) || COMMON.has(p.toLowerCase())) return 'This password is too common. Choose another one.';
  return null;
}
