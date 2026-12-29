// ---------------------------------------------------------------------------
// Optional DEVELOPMENT seed — creates free demo login accounts so you can run
// and explore the app locally. Not loaded automatically; run it explicitly:
//
//   node scripts/seed-demo.js
//
// Demo credentials (printed at the end):
//   Staff  → email  claire.vance@hospital.org  (or phone +1 555 010 1000)
//            password  Staff@123
//   Admin  → email  admin@cini.health      password  Admin@123
//   Parent → email  parent@cini.health
//            password  Parent@123
//
// Idempotent: re-running is safe.
// ---------------------------------------------------------------------------
import 'dotenv/config';
import { createPool, canConnect } from '../src/db.js';
import { hashPassword } from '../src/auth.js';

// Demo accounts have public passwords: never create them on a real server.
if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEED !== 'true') {
  console.error('[seed-demo] Refusing to create demo accounts with public passwords when NODE_ENV=production.');
  process.exit(1);
}

const url = process.env.DATABASE_URL?.trim();
if (!url) {
  console.error('DATABASE_URL is not set. Copy server/.env.example to server/.env and configure it.');
  process.exit(1);
}

// The demo passwords are public (README): never on an online database.
if (!/@(localhost|127\.0\.0\.1)[:/]/.test(url) && !process.argv.includes('--online')) {
  console.error('This database is online and the demo passwords are public. Use create-admin instead,');
  console.error('or add --online if this is only a throwaway test database.');
  process.exit(1);
}

const pool = createPool(url);
if (!(await canConnect(pool))) {
  console.error(`Could not connect to PostgreSQL at ${url.replace(/:[^:@/]+@/, ':***@')}`);
  await pool.end();
  process.exit(1);
}

const STAFF_EMAIL = 'claire.vance@hospital.org';
const STAFF_PHONE = '+1 555 010 1000';
const STAFF_PASSWORD = 'Staff@123';
const PARENT_EMAIL = 'parent@cini.health';
const PARENT_PASSWORD = 'Parent@123';

// ---- Admin ------------------------------------------------------------------
const admin = hashPassword('Admin@123');
await pool.query(
  `INSERT INTO admin_users (id, name, email, password_hash, password_salt)
   VALUES ($1,$2,$3,$4,$5) ON CONFLICT (email) DO NOTHING`,
  ['admin-demo', 'Hospital Admin', 'admin@cini.health', admin.hash, admin.salt],
);

// ---- Staff + one authorized baby -----------------------------------------
const staff = hashPassword(STAFF_PASSWORD);
await pool.query(
  `INSERT INTO staff_users (id, name, email, phone, role, password_hash, password_salt, verification_status, verified_at)
   VALUES ($1,$2,$3,$4,$5,$6,$7,'approved',now())
   ON CONFLICT (email) DO NOTHING`,
  ['staff-demo', 'Dr. Claire Vance', STAFF_EMAIL, STAFF_PHONE, 'NICU Charge Nurse', staff.hash, staff.salt],
);

await pool.query(
  'INSERT INTO babies (id, gestational_weeks, gestational_days) VALUES ($1,$2,$3) ON CONFLICT (id) DO NOTHING',
  ['NICU-B04-892', 29, 4],
);
await pool.query(
  'INSERT INTO baby_staff (baby_id, staff_id) VALUES ($1,$2) ON CONFLICT DO NOTHING',
  ['NICU-B04-892', 'staff-demo'],
);
await pool.query(
  `INSERT INTO diaper_devices (id, baby_id, battery_pct, ble_rssi_dbm, connected, last_sync, moisture_level, last_detected_at, last_reading_at)
   VALUES ('SD-0892','NICU-B04-892',94,-58,true,'14:32:10','dry','11:45:00',now()) ON CONFLICT (id) DO NOTHING`,
);
await pool.query(
  `INSERT INTO garment_devices (id, baby_id, battery_pct, connected, last_seen, temp_c, spo2, signal_quality)
   VALUES ('SG-0892','NICU-B04-892',84,true,'14:32:08',36.8,97,'Good Signal') ON CONFLICT (id) DO NOTHING`,
);

// ---- Parent + one baby ----------------------------------------------------
const parent = hashPassword(PARENT_PASSWORD);
await pool.query(
  `INSERT INTO parent_accounts (id, name, email, phone, role, shared_caregivers, password_hash, password_salt)
   VALUES ($1,$2,$3,'','Parent','',$4,$5)
   ON CONFLICT (email) DO NOTHING`,
  ['parent-demo', 'Demo Parent', PARENT_EMAIL, parent.hash, parent.salt],
);
await pool.query(
  `INSERT INTO parent_babies (id, account_id, name, age_months, age_subtitle, birth_date_label)
   VALUES ('baby-demo','parent-demo','Noah',3,'3 months · Your little one','Born 1 February') ON CONFLICT (id) DO NOTHING`,
);

console.log('\n==========================================================');
console.log(' Demo accounts created (safe to re-run)');
console.log('----------------------------------------------------------');
console.log(' Admin   email:   admin@cini.health');
console.log('         password:Admin@123');
console.log('----------------------------------------------------------');
console.log(` Staff   email:   ${STAFF_EMAIL}`);
console.log(`         phone:   ${STAFF_PHONE}`);
console.log(`         password:${STAFF_PASSWORD}`);
console.log('----------------------------------------------------------');
console.log(` Parent  email:   ${PARENT_EMAIL}`);
console.log(`         password:${PARENT_PASSWORD}`);
console.log('==========================================================\n');

await pool.end();
