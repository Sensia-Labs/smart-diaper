// ---------------------------------------------------------------------------
// Provision a clinical staff account (the app starts with an empty database,
// so staff accounts are created by an administrator with this CLI).
//
// Usage:
//   node scripts/create-staff.js \
//     --name "Dr. Claire Vance" \
//     --email claire.vance@hospital.org \
//     --phone "+1 555 010 1000" \
//     --password "change-me" \
//     --role "NICU Charge Nurse" \
//     [--add-baby NICU-B04-892 --weeks 29 --days 4]
//
// --add-baby creates a NICU baby and authorizes this staff member for it.
// ---------------------------------------------------------------------------
import 'dotenv/config';
import { createPool, canConnect } from '../src/db.js';
import { hashPassword, makeId, passwordProblem } from '../src/auth.js';

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const url = process.env.DATABASE_URL?.trim();
if (!url) {
  console.error('DATABASE_URL is not set. Copy server/.env.example to server/.env and configure it.');
  process.exit(1);
}

const pool = createPool(url);
if (!(await canConnect(pool))) {
  console.error(`Could not connect to PostgreSQL at ${url.replace(/:[^:@/]+@/, ':***@')}`);
  await pool.end();
  process.exit(1);
}

const name = arg('name');
const email = arg('email');
const password = arg('password');
const phone = arg('phone') ?? '';
const role = arg('role') ?? 'NICU Clinical Staff';
if (!name || !email || !password) {
  console.error('Missing required arguments: --name, --email, --password.');
  await pool.end();
  process.exit(1);
}

const normalizedEmail = email.trim().toLowerCase();
const existing = await pool.query('SELECT id FROM staff_users WHERE lower(email)=$1', [normalizedEmail]);
if (existing.rowCount) {
  console.error(`A staff account with email ${normalizedEmail} already exists (id: ${existing.rows[0].id}).`);
  await pool.end();
  process.exit(1);
}

if (passwordProblem(password)) {
  console.error(passwordProblem(password));
  process.exit(1);
}
const { salt, hash } = hashPassword(password);
const staffId = makeId('staff');
await pool.query(
  'INSERT INTO staff_users (id, name, email, phone, role, password_hash, password_salt, verification_status, verified_at) VALUES ($1,$2,$3,$4,$5,$6,$7,\'approved\',now())',
  [staffId, name, email.trim().toLowerCase(), phone, role, hash, salt],
);

const babyId = arg('add-baby');
if (babyId) {
  const weeks = Number(arg('weeks') ?? 0);
  const days = Number(arg('days') ?? 0);
  await pool.query(
    'INSERT INTO babies (id, gestational_weeks, gestational_days) VALUES ($1,$2,$3) ON CONFLICT (id) DO NOTHING',
    [babyId, weeks, days],
  );
  await pool.query(
    'INSERT INTO baby_staff (baby_id, staff_id) VALUES ($1,$2) ON CONFLICT DO NOTHING',
    [babyId, staffId],
  );
}

console.log(`Created staff user: ${name} <${email.trim().toLowerCase()}> (id: ${staffId})`);
if (babyId) console.log(`Authorized for baby: ${babyId}`);
await pool.end();
