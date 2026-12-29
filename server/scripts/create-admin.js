// ---------------------------------------------------------------------------
// Create the hospital administrator account (or change its password).
//
//   npm --prefix server run create-admin -- --name "Hospital Admin" --email admin@example.org
//
// The password is chosen at random and shown once. To choose it yourself, set
// ADMIN_PASSWORD (12 characters minimum) in the environment.
// ---------------------------------------------------------------------------
import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { createPool, canConnect } from '../src/db.js';
import { hashPassword, makeId } from '../src/auth.js';

const arg = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
const fail = (message) => { console.error(message); process.exit(1); };

const url = process.env.DATABASE_URL?.trim();
const name = arg('name')?.trim();
const email = arg('email')?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || randomBytes(12).toString('base64url');
if (!url) fail('DATABASE_URL is not set in server/.env.');
if (!name || !email?.includes('@')) fail('Usage: create-admin --name "Hospital Admin" --email admin@example.org');
if (password.length < 12) fail('ADMIN_PASSWORD must be at least 12 characters.');

const pool = createPool(url);
if (!(await canConnect(pool))) fail('Could not connect to the database.');
const { salt, hash } = hashPassword(password);
await pool.query(
  `INSERT INTO admin_users (id, name, email, password_hash, password_salt) VALUES ($1,$2,$3,$4,$5)
   ON CONFLICT (email) DO UPDATE SET name=$2, password_hash=$4, password_salt=$5`,
  [makeId('admin'), name, email, hash, salt],
);
console.log(`Administrator ready: ${email}`);
if (!process.env.ADMIN_PASSWORD) console.log(`Password (shown once): ${password}`);
await pool.end();
