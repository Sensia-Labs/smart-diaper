// ---------------------------------------------------------------------------
// PostgreSQL data store. Every read and write is a direct SQL query — there
// is no in-memory copy and no bundled demo data. The database is the single
// source of truth.
//
// The database uses snake_case columns; the app (src/types/cini.ts) expects
// camelCase objects. Every row leaving this module goes through one of the
// `to*` mappers below so the API contract matches the frontend types exactly.
// ---------------------------------------------------------------------------
import { hashPasswordAsync, verifyPasswordAsync, verifyDummy, makeId, newSessionToken, hashToken, passwordProblem } from './auth.js';
import { cleanText, cleanEmail } from './security.js';

function hms() {
  return new Date().toTimeString().slice(0, 8); // HH:MM:SS
}
function hm12() {
  return new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

/** Thrown for bad input; routes turn it into a 4xx response. */
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function addDurationLabels(current, extra) {
  const toMinutes = (label) => {
    const hours = /(\d+)\s*h/i.exec(label ?? '');
    const minutes = /(\d+)\s*m/i.exec(label ?? '');
    return (hours ? Number(hours[1]) * 60 : 0) + (minutes ? Number(minutes[1]) : 0);
  };
  const total = toMinutes(current) + toMinutes(extra);
  if (!total) return current || extra;
  return `${Math.floor(total / 60)}h ${total % 60}m`;
}

// ---- Row → API object mappers ----------------------------------------------
const opt = (v) => (v == null ? undefined : v);

const toStaffUser = (u) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role });

const toParentAccount = (a) => ({
  id: a.id,
  name: a.name,
  email: a.email,
  phone: a.phone,
  role: a.role,
  sharedCaregivers: a.shared_caregivers,
  createdAt: a.created_at ? new Date(a.created_at).toISOString() : undefined,
});

const toDiaperDevice = (d) => ({
  id: d.id,
  babyId: d.baby_id,
  batteryPct: d.battery_pct,
  bleRssiDbm: d.ble_rssi_dbm,
  connected: d.connected,
  lastSync: d.last_sync,
  moistureLevel: d.moisture_level,
  lastDetectedAt: d.last_detected_at,
});

const toGarmentDevice = (g) => ({
  id: g.id,
  babyId: g.baby_id,
  batteryPct: g.battery_pct,
  connected: g.connected,
  lastSeen: g.last_seen,
  tempC: Number(g.temp_c), // NUMERIC arrives from pg as a string
  spo2: g.spo2,
  signalQuality: g.signal_quality,
});

const toAlert = (a) => ({
  id: a.id,
  babyId: a.baby_id,
  family: a.family,
  title: a.title,
  detail: a.detail,
  meta: a.meta,
  raisedAt: a.raised_at,
  status: a.status,
  acknowledgedBy: opt(a.acknowledged_by),
  acknowledgedAt: opt(a.acknowledged_at),
  resolvedAt: opt(a.resolved_at),
});

const toCareRecord = (r) => ({
  id: r.id,
  babyId: r.baby_id,
  diaperChanged: r.diaper_changed,
  diaperChecked: r.diaper_checked,
  skinInspected: r.skin_inspected,
  savedAt: r.saved_at,
  savedBy: r.saved_by,
});

const toMoisturePoint = (p) => ({
  id: p.id,
  babyId: p.baby_id,
  t: p.t,
  relativeMoisture: p.relative_moisture,
  marker: opt(p.marker),
  markerLabel: opt(p.marker_label),
});

const toParentBaby = (b) => ({
  id: b.id,
  name: b.name,
  ageMonths: b.age_months,
  ageSubtitle: b.age_subtitle,
  birthDateLabel: b.birth_date_label,
  diaperConnected: b.diaper_connected,
  diaperBatteryPct: b.diaper_battery_pct,
  moistureDetected: b.moisture_detected,
  moistureDetectedAt: b.moisture_detected_at,
  lastChangedAt: b.last_changed_at,
  lastChangedAgo: b.last_changed_ago,
  diaperChangesToday: b.diaper_changes_today,
  feedsToday: b.feeds_today,
  sleepTodayLabel: b.sleep_today_label,
  sensorId: b.sensor_id ?? '',
});

const toDiaperLog = (l) => ({
  id: l.id,
  babyId: l.baby_id,
  type: l.type,
  timeLabel: l.time_label,
  skinChecked: l.skin_checked,
  notes: opt(l.notes),
  loggedBy: l.logged_by,
});

const toFeedLog = (f) => ({ id: f.id, babyId: f.baby_id, timeLabel: f.time_label, amountMl: f.amount_ml, method: f.method });

const toSleepLog = (s) => ({ id: s.id, babyId: s.baby_id, title: s.title, timeLabel: s.time_label, durationLabel: s.duration_label });

const toNotification = (n) => ({
  id: n.id,
  babyId: n.baby_id,
  family: n.family,
  title: n.title,
  body: n.body,
  timeLabel: n.time_label,
  group: n.grp,
  unread: n.unread,
  icon: n.icon,
});

export function createStore(pool) {
  const inList = (ids) => ids.map((_, i) => `$${i + 1}`).join(',');

  // Ownership checks: a caller may only write to a baby they can see.
  async function assertStaffBaby(staffId, babyId) {
    if (!staffId) throw new HttpError(401, 'Sign in required.');
    const { rowCount } = await pool.query('SELECT 1 FROM baby_staff WHERE staff_id=$1 AND baby_id=$2', [staffId, babyId]);
    if (!rowCount) throw new HttpError(403, 'You are not authorized for this baby.');
  }
  async function assertParentBaby(accountId, babyId) {
    if (!accountId) throw new HttpError(401, 'Sign in required.');
    const { rowCount } = await pool.query('SELECT 1 FROM parent_babies WHERE account_id=$1 AND id=$2', [accountId, babyId]);
    if (!rowCount) throw new HttpError(403, 'This baby does not belong to your account.');
  }

  // ---- Auth ---------------------------------------------------------------
  async function signInStaff(identifier, password) {
    const id = String(identifier ?? '').trim();
    if (!id || !password) return null;
    const { rows } = await pool.query(
      'SELECT * FROM staff_users WHERE lower(email) = lower($1) OR phone = $1',
      [id],
    );
    const u = rows[0];
    if (!u) return verifyDummy(password).then(() => null);
    if (!(await verifyPasswordAsync(password, u.password_salt, u.password_hash))) return null;
    return toStaffUser(u);
  }

  async function signUpParent({ name, email, password }) {
    const normalizedEmail = cleanEmail(email);
    const safeName = cleanText(name, { field: 'Your name', max: 80, required: true });
    const weak = passwordProblem(password);
    if (weak) throw new HttpError(400, weak);
    const { salt, hash } = await hashPasswordAsync(password);
    const id = makeId('parent');
    try {
      await pool.query(
        `INSERT INTO parent_accounts (id, name, email, phone, role, shared_caregivers, password_hash, password_salt)
         VALUES ($1,$2,$3,'','Parent','',$4,$5)`,
        [id, safeName, normalizedEmail, hash, salt],
      );
    } catch (e) {
      // Same wording as other refusals, so sign-up can't be used to test which emails exist.
      if (e.code === '23505') throw new HttpError(400, 'We could not create an account with these details. If you already have one, sign in instead.');
      throw e;
    }
    return { id, name: safeName, email: normalizedEmail, phone: '', role: 'Parent', sharedCaregivers: '', createdAt: new Date().toISOString() };
  }

  async function signInParent(email, password) {
    if (!email || !password) return null;
    const { rows } = await pool.query('SELECT * FROM parent_accounts WHERE lower(email) = lower($1)', [String(email).trim()]);
    const u = rows[0];
    if (!u) return verifyDummy(password).then(() => null);
    if (!(await verifyPasswordAsync(password, u.password_salt, u.password_hash))) return null;
    return toParentAccount(u);
  }

  // ---- Admin ----------------------------------------------------------------
  async function signInAdmin(email, password) {
    if (!email || !password) return null;
    const { rows } = await pool.query('SELECT * FROM admin_users WHERE lower(email) = lower($1)', [String(email).trim()]);
    const a = rows[0];
    if (!a) return verifyDummy(password).then(() => null);
    if (!(await verifyPasswordAsync(password, a.password_salt, a.password_hash))) return null;
    return { id: a.id, name: a.name, email: a.email };
  }

  async function adminSetParentVerified(adminId, accountId, verified) {
    await assertAdmin(adminId);
    const { rowCount } = await pool.query(
      verified
        ? 'UPDATE parent_accounts SET verified_at = now(), verified_by = $2 WHERE id = $1'
        : 'UPDATE parent_accounts SET verified_at = NULL, verified_by = NULL WHERE id = $1',
      verified ? [accountId, adminId] : [accountId],
    );
    if (!rowCount) throw new HttpError(404, 'Parent account not found.');
    return { ok: true };
  }

  async function adminProfile(adminId) {
    const { rows } = await pool.query('SELECT id, name, email, location, created_at, last_sign_in_at FROM admin_users WHERE id=$1', [adminId ?? '']);
    const a = rows[0];
    if (!a) throw new HttpError(401, 'Admin session expired. Sign in again.');
    return {
      id: a.id, name: a.name, email: a.email, location: a.location,
      createdAt: new Date(a.created_at).toISOString(),
      lastSignInAt: a.last_sign_in_at ? new Date(a.last_sign_in_at).toISOString() : null,
    };
  }

  async function adminUpdateProfile(adminId, { name, location } = {}) {
    await assertAdmin(adminId);
    const cleanName = cleanText(name, { field: 'Name', max: 80, required: true });
    const cleanLocation = cleanText(location, { max: 120 });
    await pool.query('UPDATE admin_users SET name=$2, location=$3 WHERE id=$1', [adminId, cleanName, cleanLocation]);
    return adminProfile(adminId);
  }

  async function assertAdmin(adminId) {
    const { rowCount } = await pool.query('SELECT 1 FROM admin_users WHERE id=$1', [adminId ?? '']);
    if (!rowCount) throw new HttpError(401, 'Admin session expired. Sign in again.');
  }

  async function adminOverview(adminId) {
    await assertAdmin(adminId);
    const [staff, babies, parents, pbabies] = await Promise.all([
      pool.query(`SELECT s.*, COALESCE((SELECT array_agg(baby_id ORDER BY baby_id) FROM baby_staff WHERE staff_id = s.id), '{}') AS baby_ids
                  FROM staff_users s ORDER BY s.name`),
      pool.query(`SELECT b.id, b.gestational_weeks, b.gestational_days,
                         COALESCE((SELECT array_agg(staff_id ORDER BY staff_id) FROM baby_staff WHERE baby_id = b.id), '{}') AS staff_ids,
                         d.id AS diaper_id, d.connected AS diaper_connected,
                         (SELECT count(*) FROM alerts a WHERE a.baby_id = b.id AND a.status = 'active')::int AS active_alerts
                  FROM babies b LEFT JOIN diaper_devices d ON d.baby_id = b.id ORDER BY b.id`),
      pool.query(`SELECT p.id, p.name, p.email, p.phone, p.shared_caregivers, p.created_at, p.last_sign_in_at, p.verified_at,
                         (SELECT count(*) FROM parent_babies pb WHERE pb.account_id = p.id)::int AS baby_count
                  FROM parent_accounts p ORDER BY p.name`),
      pool.query(`SELECT id, account_id, name, birth_date_label, age_subtitle, diaper_connected, sensor_id FROM parent_babies ORDER BY name`),
    ]);
    const iso = (v) => (v ? new Date(v).toISOString() : null);
    return {
      staff: staff.rows.map((r) => ({ ...toStaffUser(r), babyIds: r.baby_ids, createdAt: iso(r.created_at), lastSignInAt: iso(r.last_sign_in_at) })),
      babies: babies.rows.map((r) => ({
        id: r.id,
        gestationalAge: { weeks: r.gestational_weeks, days: r.gestational_days },
        authorizedStaffIds: r.staff_ids,
        diaperId: r.diaper_id ?? null,
        diaperConnected: r.diaper_id ? r.diaper_connected : null,
        activeAlerts: r.active_alerts,
      })),
      parents: parents.rows.map((r) => ({
        id: r.id, name: r.name, email: r.email, phone: r.phone, babyCount: r.baby_count,
        sharedCaregivers: r.shared_caregivers, createdAt: iso(r.created_at), lastSignInAt: iso(r.last_sign_in_at),
        verifiedAt: iso(r.verified_at),
        babies: pbabies.rows.filter((b) => b.account_id === r.id).map((b) => ({
          id: b.id, name: b.name, birthDateLabel: b.birth_date_label, ageSubtitle: b.age_subtitle,
          diaperConnected: b.diaper_connected, sensorId: b.sensor_id || undefined,
        })),
      })),
    };
  }

  async function adminBabyRecords(adminId) {
    await assertAdmin(adminId);
    const [babies, staff, diapers, garments, alerts, care] = await Promise.all([
      pool.query('SELECT * FROM babies ORDER BY id'),
      pool.query('SELECT baby_id, staff_id FROM baby_staff ORDER BY staff_id'),
      pool.query('SELECT * FROM diaper_devices'),
      pool.query('SELECT * FROM garment_devices'),
      pool.query('SELECT * FROM alerts ORDER BY created_at DESC, raised_at DESC'),
      pool.query('SELECT * FROM care_records ORDER BY created_at DESC'),
    ]);
    return babies.rows.map((b) => ({
      id: b.id,
      gestationalAge: { weeks: b.gestational_weeks, days: b.gestational_days },
      authorizedStaffIds: staff.rows.filter((r) => r.baby_id === b.id).map((r) => r.staff_id),
      diaper: diapers.rows.filter((d) => d.baby_id === b.id).map(toDiaperDevice)[0] ?? null,
      garment: garments.rows.filter((g) => g.baby_id === b.id).map(toGarmentDevice)[0] ?? null,
      alerts: alerts.rows.filter((a) => a.baby_id === b.id).map(toAlert),
      careRecords: care.rows.filter((r) => r.baby_id === b.id).map(toCareRecord),
    }));
  }

  async function adminCreateStaff(adminId, { name, email, phone, role, password }) {
    await assertAdmin(adminId);
    const safeEmail = cleanEmail(email);
    name = cleanText(name, { field: 'Name', max: 80, required: true });
    phone = cleanText(phone, { max: 30 });
    role = cleanText(role, { max: 60 });
    const weak = passwordProblem(password);
    if (weak) throw new HttpError(400, weak);
    const { salt, hash } = await hashPasswordAsync(password);
    try {
      await pool.query(
        'INSERT INTO staff_users (id, name, email, phone, role, password_hash, password_salt) VALUES ($1,$2,$3,$4,$5,$6,$7)',
        [makeId('staff'), String(name).trim(), safeEmail, String(phone ?? '').trim(), String(role ?? '').trim() || 'NICU Nurse', hash, salt],
      );
    } catch (e) {
      if (e.code === '23505') throw new HttpError(409, 'A staff account with that email already exists.');
      throw e;
    }
    return { ok: true };
  }

  async function adminSetStaffBabies(adminId, staffId, babyIds) {
    await assertAdmin(adminId);
    const ids = Array.isArray(babyIds) ? babyIds.map(String) : [];
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const { rowCount } = await client.query('SELECT 1 FROM staff_users WHERE id=$1', [staffId]);
      if (!rowCount) throw new HttpError(404, 'Staff member not found.');
      await client.query('DELETE FROM baby_staff WHERE staff_id=$1', [staffId]);
      for (const babyId of ids) {
        await client.query('INSERT INTO baby_staff (baby_id, staff_id) SELECT $1, $2 WHERE EXISTS (SELECT 1 FROM babies WHERE id=$1)', [babyId, staffId]);
      }
      await client.query('COMMIT');
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
    return { ok: true };
  }

  async function adminDeleteStaff(adminId, staffId) {
    await assertAdmin(adminId);
    const { rowCount } = await pool.query('DELETE FROM staff_users WHERE id=$1', [staffId]);
    if (!rowCount) throw new HttpError(404, 'Staff member not found.');
    return { ok: true };
  }

  async function adminCreateBaby(adminId, { id, weeks, days }) {
    await assertAdmin(adminId);
    const babyId = String(id ?? '').trim().toUpperCase();
    if (babyId && !/^[A-Z0-9-]{3,40}$/.test(babyId)) throw new HttpError(400, 'Baby IDs use letters, numbers and dashes only.');
    const w = Number(weeks);
    const d = Number(days);
    if (!babyId) throw new HttpError(400, 'Enter a baby ID, for example NICU-B12-450.');
    if (!(w >= 20 && w <= 45) || !(d >= 0 && d <= 6)) throw new HttpError(400, 'Gestational age must be 20–45 weeks and 0–6 days.');
    try {
      await pool.query('INSERT INTO babies (id, gestational_weeks, gestational_days) VALUES ($1,$2,$3)', [babyId, w, d]);
    } catch (e) {
      if (e.code === '23505') throw new HttpError(409, 'A baby with that ID already exists.');
      throw e;
    }
    return { ok: true };
  }

  // ---- Scoped bootstraps ----------------------------------------------------
  async function staffBootstrap(staffId) {
    const staffRows = await pool.query('SELECT * FROM staff_users WHERE id=$1', [staffId]);
    const user = staffRows.rows[0] ? toStaffUser(staffRows.rows[0]) : null;
    const babyRows = await pool.query(
      `SELECT b.id, b.gestational_weeks, b.gestational_days,
              (SELECT array_agg(x.staff_id ORDER BY x.staff_id) FROM baby_staff x WHERE x.baby_id = b.id) AS staff_ids
       FROM babies b
       JOIN baby_staff bs ON bs.baby_id = b.id
       WHERE bs.staff_id = $1
       ORDER BY b.id`,
      [staffId],
    );
    const babies = babyRows.rows.map((b) => ({
      id: b.id,
      gestationalAge: { weeks: b.gestational_weeks, days: b.gestational_days },
      authorizedStaffIds: b.staff_ids ?? [],
    }));
    const ids = babies.map((b) => b.id);
    if (ids.length === 0) {
      return { user, babies: [], diapers: [], garments: [], alerts: [], careRecords: [], moisturePoints: [] };
    }
    const list = inList(ids);
    const [diapers, garments, alerts, careRecords, moisturePoints] = await Promise.all([
      pool.query(`SELECT * FROM diaper_devices WHERE baby_id IN (${list})`, ids).then((r) => r.rows.map(toDiaperDevice)),
      pool.query(`SELECT * FROM garment_devices WHERE baby_id IN (${list})`, ids).then((r) => r.rows.map(toGarmentDevice)),
      pool.query(`SELECT * FROM alerts WHERE baby_id IN (${list}) ORDER BY created_at DESC, raised_at DESC`, ids).then((r) => r.rows.map(toAlert)),
      pool.query(`SELECT * FROM care_records WHERE baby_id IN (${list}) ORDER BY created_at DESC`, ids).then((r) => r.rows.map(toCareRecord)),
      pool.query(`SELECT * FROM moisture_points WHERE baby_id IN (${list}) ORDER BY created_at, t`, ids).then((r) => r.rows.map(toMoisturePoint)),
    ]);
    return { user, babies, diapers, garments, alerts, careRecords, moisturePoints };
  }

  async function parentBootstrap(accountId) {
    const empty = { babies: [], diaperLogs: [], feedLogs: [], sleepLogs: [], notifications: [] };
    const accountRows = await pool.query('SELECT * FROM parent_accounts WHERE id = $1', [accountId]);
    if (!accountRows.rows[0]) return { account: null, ...empty };
    const account = toParentAccount(accountRows.rows[0]);

    const babyRows = await pool.query('SELECT * FROM parent_babies WHERE account_id = $1 ORDER BY name', [accountId]);
    const babies = babyRows.rows.map(toParentBaby);
    const ids = babies.map((b) => b.id);
    if (ids.length === 0) return { account, ...empty };

    const list = inList(ids);
    const [diaperLogs, feedLogs, sleepLogs, notifications] = await Promise.all([
      pool.query(`SELECT * FROM diaper_logs WHERE baby_id IN (${list}) ORDER BY created_at DESC`, ids).then((r) => r.rows.map(toDiaperLog)),
      pool.query(`SELECT * FROM feed_logs WHERE baby_id IN (${list}) ORDER BY created_at DESC`, ids).then((r) => r.rows.map(toFeedLog)),
      pool.query(`SELECT * FROM sleep_logs WHERE baby_id IN (${list}) ORDER BY created_at DESC`, ids).then((r) => r.rows.map(toSleepLog)),
      pool.query(`SELECT * FROM parent_notifications WHERE baby_id IN (${list}) ORDER BY created_at DESC`, ids).then((r) => r.rows.map(toNotification)),
    ]);
    return { account, babies, diaperLogs, feedLogs, sleepLogs, notifications };
  }

  // ---- Staff mutations ------------------------------------------------------
  async function acknowledgeAlert(id, by, staffId) {
    const { rows } = await pool.query('SELECT baby_id FROM alerts WHERE id=$1', [id]);
    if (!rows[0]) return null;
    await assertStaffBaby(staffId, rows[0].baby_id);
    const updated = await pool.query(
      'UPDATE alerts SET acknowledged_by=$1, acknowledged_at=$2 WHERE id=$3 RETURNING *',
      [by || 'Clinical Staff', hms(), id],
    );
    return toAlert(updated.rows[0]);
  }

  async function saveCareRecord({ staffId, babyId, diaperChanged, diaperChecked, skinInspected, savedBy }) {
    if (!babyId) throw new HttpError(400, 'babyId is required.');
    if (!diaperChanged && !diaperChecked && !skinInspected) {
      throw new HttpError(400, 'Select at least one completed care action.');
    }
    await assertStaffBaby(staffId, babyId);
    const savedAt = hms();
    const by = cleanText(savedBy, { max: 80 }) || 'Clinical Staff';
    const id = makeId('care');
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        `INSERT INTO care_records (id, baby_id, diaper_changed, diaper_checked, skin_inspected, saved_at, saved_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [id, babyId, diaperChanged, diaperChecked, skinInspected, savedAt, by],
      );
      if (diaperChanged) {
        await client.query("UPDATE diaper_devices SET moisture_level='dry', last_sync=$1 WHERE baby_id=$2", [savedAt, babyId]);
        await client.query(
          'INSERT INTO moisture_points (id, baby_id, t, relative_moisture, marker, marker_label) VALUES ($1,$2,$3,$4,$5,$6)',
          [makeId('mp'), babyId, savedAt.slice(0, 5), 15, 'changed', `${savedAt.slice(0, 5)} Changed`],
        );
        await client.query(
          "UPDATE alerts SET status='resolved', resolved_at=$1 WHERE baby_id=$2 AND family='care' AND status='active'",
          [savedAt, babyId],
        );
      }
      await client.query('COMMIT');
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
    return { id, babyId, diaperChanged, diaperChecked, skinInspected, savedAt, savedBy: by };
  }

  async function pairOrSwapSensor({ staffId, babyId, deviceType, newSensorId }) {
    const sensorId = String(newSensorId ?? '').trim();
    if (!babyId || !sensorId) throw new HttpError(400, 'babyId and newSensorId are required.');
    if (deviceType !== 'diaper' && deviceType !== 'garment') {
      throw new HttpError(400, "deviceType must be 'diaper' or 'garment'.");
    }
    await assertStaffBaby(staffId, babyId);
    const now = hms();
    const table = deviceType === 'diaper' ? 'diaper_devices' : 'garment_devices';

    // The sensor label must not already belong to another baby.
    const clash = await pool.query(`SELECT baby_id FROM ${table} WHERE id=$1 AND baby_id<>$2`, [sensorId, babyId]);
    if (clash.rowCount) throw new HttpError(409, `Sensor ${sensorId} is already paired to another baby.`);

    if (deviceType === 'diaper') {
      const r = await pool.query(
        'UPDATE diaper_devices SET id=$1, connected=true, ble_rssi_dbm=-56, last_sync=$2 WHERE baby_id=$3',
        [sensorId, now, babyId],
      );
      if (!r.rowCount) {
        // First pairing for this baby: create the device row.
        await pool.query(
          `INSERT INTO diaper_devices (id, baby_id, battery_pct, ble_rssi_dbm, connected, last_sync, moisture_level, last_detected_at)
           VALUES ($1,$2,100,-56,true,$3,'dry','')`,
          [sensorId, babyId, now],
        );
      }
    } else {
      const r = await pool.query(
        "UPDATE garment_devices SET id=$1, connected=true, battery_pct=92, last_seen=$2, signal_quality='Good Signal' WHERE baby_id=$3",
        [sensorId, now, babyId],
      );
      if (!r.rowCount) {
        await pool.query(
          `INSERT INTO garment_devices (id, baby_id, battery_pct, connected, last_seen, temp_c, spo2, signal_quality)
           VALUES ($1,$2,92,true,$3,36.8,97,'Good Signal')`,
          [sensorId, babyId, now],
        );
      }
      await pool.query(
        "UPDATE alerts SET status='resolved', resolved_at=$1 WHERE baby_id=$2 AND family='technical' AND status='active'",
        [now, babyId],
      );
    }
    return { ok: true };
  }

  // ---- Parent mutations -----------------------------------------------------
  async function createParentBaby({ accountId, name, birthDateLabel }) {
    const exists = await pool.query('SELECT 1 FROM parent_accounts WHERE id=$1', [accountId]);
    if (!exists.rowCount) throw new HttpError(404, 'Account not found.');
    const id = makeId('baby');
    const safeName = cleanText(name, { max: 60 }) || 'Baby';
    const label = cleanText(birthDateLabel, { max: 60 });
    const { rows } = await pool.query(
      `INSERT INTO parent_babies (id, account_id, name, age_months, age_subtitle, birth_date_label)
       VALUES ($1,$2,$3,0,$4,$5) RETURNING *`,
      [id, accountId, safeName, `${safeName} · Your little one`, label],
    );
    return toParentBaby(rows[0]);
  }

  async function setParentSensor({ accountId, babyId, connected, sensorId }) {
    await assertParentBaby(accountId, babyId);
    const id = connected ? String(sensorId ?? '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 40) : '';
    if (id) {
      const clash = await pool.query('SELECT name FROM parent_babies WHERE account_id=$1 AND id<>$2 AND sensor_id=$3', [accountId, babyId, id]);
      if (clash.rowCount) throw new HttpError(409, `That module already belongs to ${clash.rows[0].name}. Each child needs their own.`);
    }
    const { rows } = await pool.query(
      `UPDATE parent_babies SET diaper_connected=$2, diaper_battery_pct=$3, sensor_id=$4 WHERE id=$1 RETURNING *`,
      [babyId, !!connected, connected ? 92 : 0, id],
    );
    return toParentBaby(rows[0]);
  }

  async function logDiaperChange({ accountId, babyId, type, timeLabel, skinChecked, notes, loggedBy = 'Logged by you' }) {
    if (!babyId) throw new HttpError(400, 'babyId is required.');
    if (!['Wet', 'Dirty', 'Both'].includes(type)) throw new HttpError(400, "type must be 'Wet', 'Dirty' or 'Both'.");
    await assertParentBaby(accountId, babyId);
    const label = String(timeLabel ?? '').trim().slice(0, 40) || hm12();
    // Back-filled entries from yesterday go in the journal but not in today's totals.
    const earlier = label.startsWith('Yesterday');
    const at = earlier ? `yesterday at ${label.slice('Yesterday, '.length)}` : `at ${label}`;
    const cleanNotes = cleanText(notes, { max: 500 }) || null;
    const id = makeId('dl');
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        'INSERT INTO diaper_logs (id, baby_id, type, time_label, skin_checked, notes, logged_by) VALUES ($1,$2,$3,$4,$5,$6,$7)',
        [id, babyId, type, label, skinChecked, cleanNotes, loggedBy],
      );
      if (!earlier) {
        await client.query(
          "UPDATE parent_babies SET moisture_detected=false, last_changed_at=$1, last_changed_ago='Just now', diaper_changes_today=diaper_changes_today+1 WHERE id=$2",
          [label, babyId],
        );
      }
      // Same side effects the app shows immediately, so they survive a reload.
      await client.query(
        "UPDATE parent_notifications SET unread=false WHERE baby_id=$1 AND title='Moisture detected'",
        [babyId],
      );
      await client.query(
        `INSERT INTO parent_notifications (id, baby_id, family, title, body, time_label, grp, unread, icon)
         VALUES ($1,$2,'care','Diaper change logged',$3,'Just now','TODAY',true,'book')`,
        [makeId('pn'), babyId, `A ${type.toLowerCase()} diaper change was recorded ${at}.`],
      );
      await client.query('COMMIT');
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
    return { id, babyId, type, timeLabel: label, skinChecked, notes: cleanNotes ?? undefined, loggedBy };
  }

  async function logFeedOrSleep({ accountId, babyId, kind, detail, amountMl, timeLabel }) {
    if (!babyId) throw new HttpError(400, 'babyId is required.');
    if (kind !== 'feed' && kind !== 'sleep') throw new HttpError(400, "kind must be 'feed' or 'sleep'.");
    await assertParentBaby(accountId, babyId);
    const now = String(timeLabel ?? '').trim().slice(0, 40) || hm12();
    const earlier = now.startsWith('Yesterday');
    if (kind === 'feed') {
      const ml = amountMl > 0 ? Math.round(amountMl) : 120;
      const id = makeId('fl');
      await pool.query('INSERT INTO feed_logs (id, baby_id, time_label, amount_ml, method) VALUES ($1,$2,$3,$4,$5)', [id, babyId, now, ml, cleanText(detail, { max: 60 }) || 'Bottle feed']);
      if (!earlier) await pool.query('UPDATE parent_babies SET feeds_today=feeds_today+1 WHERE id=$1', [babyId]);
      return { id, babyId, timeLabel: now, amountMl: ml, method: cleanText(detail, { max: 60 }) || 'Bottle feed' };
    }
    const duration = cleanText(detail, { max: 20 }) || '1h 30m';
    const id = makeId('sl');
    await pool.query('INSERT INTO sleep_logs (id, baby_id, title, time_label, duration_label) VALUES ($1,$2,$3,$4,$5)', [id, babyId, 'Woke up from a nap', now, duration]);
    if (!earlier) {
      const { rows } = await pool.query('SELECT sleep_today_label FROM parent_babies WHERE id=$1', [babyId]);
      await pool.query('UPDATE parent_babies SET sleep_today_label=$1 WHERE id=$2', [
        addDurationLabels(rows[0]?.sleep_today_label ?? '', duration),
        babyId,
      ]);
    }
    return { id, babyId, title: 'Woke up from a nap', timeLabel: now, durationLabel: duration };
  }

  async function markNotificationRead(id /* null = all for account */, accountId) {
    if (!accountId) throw new HttpError(400, 'accountId is required.');
    if (id == null) {
      await pool.query(
        'UPDATE parent_notifications SET unread=false WHERE baby_id IN (SELECT id FROM parent_babies WHERE account_id=$1)',
        [accountId],
      );
    } else {
      // Scoped to the caller's babies so one account cannot touch another's.
      await pool.query(
        'UPDATE parent_notifications SET unread=false WHERE id=$1 AND baby_id IN (SELECT id FROM parent_babies WHERE account_id=$2)',
        [id, accountId],
      );
    }
    return { ok: true };
  }

  async function updateParentAccount(accountId, updates) {
    const current = await pool.query('SELECT * FROM parent_accounts WHERE id=$1', [accountId]);
    const a = current.rows[0];
    if (!a) throw new HttpError(404, 'Account not found.');
    // The role is set by the system, never by the user.
    const next = {
      name: typeof updates.name === 'string' ? cleanText(updates.name, { max: 80 }) || a.name : a.name,
      email: typeof updates.email === 'string' ? cleanEmail(updates.email) : a.email,
      phone: typeof updates.phone === 'string' ? cleanText(updates.phone, { max: 30 }) : a.phone,
      role: a.role,
      sharedCaregivers: typeof updates.sharedCaregivers === 'string' ? cleanText(updates.sharedCaregivers, { max: 600 }) : a.shared_caregivers,
    };
    try {
      const { rows } = await pool.query(
        'UPDATE parent_accounts SET name=$1, email=$2, phone=$3, role=$4, shared_caregivers=$5 WHERE id=$6 RETURNING *',
        [next.name, next.email, next.phone, next.role, next.sharedCaregivers, accountId],
      );
      return toParentAccount(rows[0]);
    } catch (e) {
      if (e.code === '23505') throw new HttpError(409, 'Another account already uses that email.');
      throw e;
    }
  }

  // ---- Sessions -------------------------------------------------------------
  const SESSION_HOURS = { staff: 12, admin: 8, parent: 24 * 30 };
  async function createSession(kind, userId) {
    const { token, tokenHash } = newSessionToken();
    await pool.query(
      `INSERT INTO sessions (token_hash, kind, user_id, expires_at) VALUES ($1,$2,$3, now() + make_interval(hours => $4))`,
      [tokenHash, kind, userId, SESSION_HOURS[kind]],
    );
    const table = { staff: 'staff_users', parent: 'parent_accounts', admin: 'admin_users' }[kind];
    await pool.query(`UPDATE ${table} SET last_sign_in_at = now() WHERE id=$1`, [userId]);
    return token;
  }
  async function resolveSession(token) {
    if (!token) return null;
    const { rows } = await pool.query(
      `SELECT s.kind, s.user_id, u.name FROM sessions s LEFT JOIN staff_users u ON s.kind='staff' AND u.id=s.user_id
       WHERE s.token_hash=$1 AND s.expires_at > now()`,
      [hashToken(token)],
    );
    return rows[0] ? { kind: rows[0].kind, userId: rows[0].user_id, name: rows[0].name } : null;
  }
  async function deleteSession(token) {
    await pool.query('DELETE FROM sessions WHERE token_hash=$1', [hashToken(token)]);
  }
  async function purgeExpiredSessions() {
    await pool.query('DELETE FROM sessions WHERE expires_at <= now()');
  }

  return {
    createSession,
    resolveSession,
    deleteSession,
    purgeExpiredSessions,
    signInAdmin,
    adminOverview,
    adminProfile,
    adminSetParentVerified,
    adminUpdateProfile,
    adminBabyRecords,
    adminCreateStaff,
    adminSetStaffBabies,
    adminDeleteStaff,
    adminCreateBaby,
    signInStaff,
    signUpParent,
    signInParent,
    staffBootstrap,
    parentBootstrap,
    acknowledgeAlert,
    saveCareRecord,
    pairOrSwapSensor,
    createParentBaby,
    setParentSensor,
    logDiaperChange,
    logFeedOrSleep,
    markNotificationRead,
    updateParentAccount,
  };
}
