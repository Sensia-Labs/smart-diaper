// ---------------------------------------------------------------------------
// PostgreSQL connection + migration helpers.
// ---------------------------------------------------------------------------
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import pg from 'pg';

const { Pool } = pg;
const __dirname = dirname(fileURLToPath(import.meta.url));

export function createPool(connectionString) {
  return new Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 30000,
  });
}

export async function canConnect(pool) {
  try {
    const { rows } = await pool.query('SELECT 1 AS ok');
    return rows[0]?.ok === 1;
  } catch {
    return false;
  }
}

/** Apply schema.sql + seed.sql (idempotent: schema uses IF NOT EXISTS, seed truncates). */
export async function migrate(pool) {
  const schema = readFileSync(join(__dirname, '..', '..', 'database', 'schema.sql'), 'utf8');
  const seed = readFileSync(join(__dirname, '..', '..', 'database', 'seed.sql'), 'utf8');
  await pool.query(schema);
  await pool.query(seed);
}
