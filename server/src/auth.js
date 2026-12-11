// ---------------------------------------------------------------------------
// Password hashing using Node's built-in crypto (scrypt). No external deps.
// ---------------------------------------------------------------------------
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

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

export function makeId(prefix) {
  return `${prefix}-${randomBytes(6).toString('hex')}`;
}
