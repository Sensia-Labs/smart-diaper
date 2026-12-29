// ---------------------------------------------------------------------------
// PostgreSQL connection + migration helpers.
// ---------------------------------------------------------------------------
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import pg from 'pg';

const { Pool } = pg;
const __dirname = dirname(fileURLToPath(import.meta.url));

export function createPool(connectionString, max = 10) {
  const pool = new Pool({
    connectionString,
    max,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 15000,
  });
  // Hosted databases (Neon) close idle connections. The pool reconnects by
  // itself, but without this handler Node would stop the whole server.
  pool.on('error', (err) => console.warn('[db] idle connection closed:', err.message));
  return pool;
}

export async function canConnect(pool) {
  try {
    const { rows } = await pool.query('SELECT 1 AS ok');
    return rows[0]?.ok === 1;
  } catch (err) {
    console.error('[db]', err.message);
    return false;
  }
}

/** Apply schema.sql (idempotent: CREATE TABLE IF NOT EXISTS). No seed data. */
export async function migrate(pool) {
  const schema = readFileSync(join(__dirname, '..', '..', 'database', 'schema.sql'), 'utf8');
  await pool.query(schema);
}
