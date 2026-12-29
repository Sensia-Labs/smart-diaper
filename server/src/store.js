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

const iso = (v) => (v ? new Date(v).toISOString() : null);

const toStaffUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  phone: u.phone,
  role: u.role,
  verification: {
    status: u.verification_status,
    verifiedAt: iso(u.verified_at),
    requestedAt: iso(u.requested_at),
    professionalId: u.professional_id,
    department: u.department,
    message: u.request_message,
    rejectReason: u.reject_reason,
  },
});

/** Babies whose ID starts with TEST- are for trying the app: only they accept simulated
 *  readings, and they are left out of the hospital's statistics. */
const isTestBaby = (id) => String(id).startsWith('TEST-');
const MOISTURE_THRESHOLD = Number(process.env.MOISTURE_THRESHOLD) || 60;
const LOW_BATTERY = 20;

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
  lastReadingAt: iso(d.last_reading_at),
  moisturePct: d.moisture_pct ?? null,
});

const toGarmentDevice = (g) => ({
  id: g.id,
  babyId: g.baby_id,
  batteryPct: g.battery_pct,
  connected: g.connected,
  lastSeen: g.last_seen,
  tempC: g.temp_c == null ? null : Number(g.temp_c), // NUMERIC arrives from pg as a string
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
  kind: a.kind,
  createdAt: iso(a.created_at),
  acknowledgedTs: iso(a.acknowledged_ts),
  resolvedTs: iso(a.resolved_ts),
});

const toCareRecord = (r) => ({
  id: r.id,
  babyId: r.baby_id,
  diaperChanged: r.diaper_changed,
  diaperChecked: r.diaper_checked,
  skinInspected: r.skin_inspected,
  savedAt: r.saved_at,
  savedBy: r.saved_by,
  createdAt: iso(r.created_at),
});

const toMoisturePoint = (p) => ({
  id: p.id,
  babyId: p.baby_id,
  t: p.t,
  relativeMoisture: p.relative_moisture,
  marker: opt(p.marker),
  markerLabel: opt(p.marker_label),
  createdAt: iso(p.created_at),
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

  async function inTransaction(fn) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const out = await fn(client);
      await client.query('COMMIT');
      return out;
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  }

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
    // A phone number shared by two accounts identifies neither: use the email then.
    const u = rows.find((x) => x.email.toLowerCase() === id.toLowerCase()) ?? (rows.length === 1 ? rows[0] : undefined);
    if (!u) return verifyDummy(password).then(() => null);
    if (!(await verifyPasswordAsync(password, u.password_salt, u.password_hash))) return null;
    return toStaffUser(u);
  }

  /** Anyone can open a staff account, but it stays unverified: no patient data until an admin approves it. */
  async function signUpStaff({ name, email, phone, role, password }) {
    const safeEmail = cleanEmail(email);
    const safeName = cleanText(name, { field: 'Your name', max: 80, required: true });
    const safePhone = cleanText(phone, { max: 30 }).replace(/[^\d+ ().-]/g, '').trim();
    const safeRole = cleanText(role, { max: 60 }) || 'NICU Nurse';
    const weak = passwordProblem(password);
    if (weak) throw new HttpError(400, weak);
    const { salt, hash } = await hashPasswordAsync(password);
    // Same wording for a used email or phone, so sign-up can't be used to test which exist.
    const refused = () => new HttpError(400, 'We could not create an account with these details. If you already have one, sign in instead.');
    if (safePhone) {
      const { rowCount } = await pool.query('SELECT 1 FROM staff_users WHERE phone=$1', [safePhone]);
      if (rowCount) throw refused();
    }
    try {
      const { rows } = await pool.query(
        `INSERT INTO staff_users (id, name, email, phone, role, password_hash, password_salt, verification_status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,'none') RETURNING *`,
        [makeId('staff'), safeName, safeEmail, safePhone, safeRole, hash, salt],
      );
      return toStaffUser(rows[0]);
    } catch (e) {
      if (e.code === '23505') throw refused();
      throw e;
    }
  }

  /** Sends (or sends again after a refusal) the request an admin will check. */
  async function requestStaffVerification(staffId, { role, professionalId, department, message } = {}) {
    const values = [
      staffId,
      cleanText(role, { field: 'Your role', max: 60, required: true }),
      cleanText(professionalId, { field: 'Your professional ID', max: 60, required: true }),
      cleanText(department, { field: 'Your unit', max: 120, required: true }),
      cleanText(message, { max: 500 }),
    ];
    // Not while pending: what the admin reads is what the admin approves.
    const { rows } = await pool.query(
      `UPDATE staff_users SET verification_status='pending', requested_at=now(), role=$2, professional_id=$3,
              department=$4, request_message=$5, reject_reason=''
       WHERE id=$1 AND verification_status IN ('none','rejected') RETURNING *`,
      values,
    );
    if (!rows[0]) throw new HttpError(409, 'Your request has already been sent.');
    return toStaffUser(rows[0]);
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
    await markStaleSensors();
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

  /** approve / reject a pending request, or revoke a verified account. Takes effect on the next request. */
  async function adminSetStaffVerification(adminId, staffId, { action, reason } = {}) {
    await assertAdmin(adminId);
    const sql = {
      approve: `UPDATE staff_users SET verification_status='approved', verified_at=now(), verified_by=$2, reject_reason=$3
                WHERE id=$1 AND verification_status='pending'`,
      reject: `UPDATE staff_users SET verification_status='rejected', verified_at=NULL, verified_by=$2, reject_reason=$3
               WHERE id=$1 AND verification_status='pending'`,
      revoke: `UPDATE staff_users SET verification_status='rejected', verified_at=NULL, verified_by=$2, reject_reason=$3
               WHERE id=$1 AND verification_status='approved'`,
    }[action];
    if (!sql) throw new HttpError(400, 'Unknown action.');
    const { rowCount } = await pool.query(sql, [staffId, adminId, action === 'approve' ? '' : cleanText(reason, { max: 300 })]);
    if (!rowCount) throw new HttpError(409, 'This request has already been handled.');
    return { ok: true };
  }

  /** Whole-hospital figures for the last `days` days. Test babies are excluded; family data is counted, never listed. */
  async function adminStats(adminId, { days, timeZone } = {}) {
    await assertAdmin(adminId);
    await markStaleSensors();
    const n = [7, 30, 90].includes(Number(days)) ? Number(days) : 30;
    let tz = 'UTC';
    try { tz = new Intl.DateTimeFormat('en', { timeZone: String(timeZone || 'UTC') }).resolvedOptions().timeZone; } catch { /* unknown zone */ }
    // Midnight, n-1 days ago, on the admin's clock.
    const from = `((date_trunc('day', now() AT TIME ZONE $1) - make_interval(days => $2 - 1)) AT TIME ZONE $1)`;
    const real = "baby_id NOT LIKE 'TEST-%'";
    const p = [tz, n];
    const one = (sql, params = p) => pool.query(sql, params).then((r) => r.rows[0]);
    const daily = (table, extra = 'true') => `(SELECT count(*) FROM ${table} WHERE ${extra} AND created_at >= d.day AT TIME ZONE $1 AND created_at < (d.day + interval '1 day') AT TIME ZONE $1)::int`;
    const [staff, parents, babies, sensors, alerts, care, family, series, activity] = await Promise.all([
      one(`SELECT count(*)::int AS total,
                  count(*) FILTER (WHERE verification_status='approved')::int AS verified,
                  count(*) FILTER (WHERE verification_status='pending')::int AS pending,
                  count(*) FILTER (WHERE last_sign_in_at >= ${from})::int AS active,
                  count(*) FILTER (WHERE created_at >= ${from})::int AS new
           FROM staff_users`),
      one(`SELECT count(*)::int AS total, count(verified_at)::int AS verified,
                  count(*) FILTER (WHERE last_sign_in_at >= ${from})::int AS active,
                  count(*) FILTER (WHERE created_at >= ${from})::int AS new,
                  (SELECT count(*) FROM parent_babies)::int AS babies,
                  (SELECT count(*) FROM parent_babies WHERE diaper_connected)::int AS sensors
           FROM parent_accounts`),
      one(`SELECT count(*) FILTER (WHERE id NOT LIKE 'TEST-%')::int AS total,
                  count(*) FILTER (WHERE id LIKE 'TEST-%')::int AS test,
                  count(*) FILTER (WHERE id NOT LIKE 'TEST-%' AND created_at >= ${from})::int AS new,
                  count(*) FILTER (WHERE id NOT LIKE 'TEST-%' AND NOT EXISTS (
                    SELECT 1 FROM baby_staff bs JOIN staff_users s ON s.id=bs.staff_id AND s.verification_status='approved' WHERE bs.baby_id=babies.id))::int AS without_staff,
                  count(*) FILTER (WHERE id NOT LIKE 'TEST-%' AND gestational_weeks < 28)::int AS extremely,
                  count(*) FILTER (WHERE id NOT LIKE 'TEST-%' AND gestational_weeks BETWEEN 28 AND 31)::int AS very,
                  count(*) FILTER (WHERE id NOT LIKE 'TEST-%' AND gestational_weeks BETWEEN 32 AND 36)::int AS moderate,
                  count(*) FILTER (WHERE id NOT LIKE 'TEST-%' AND gestational_weeks >= 37)::int AS term
           FROM babies`),
      one(`SELECT count(*) FILTER (WHERE d.connected)::int AS online,
                  count(*) FILTER (WHERE d.id IS NOT NULL AND NOT d.connected AND d.last_reading_at IS NOT NULL)::int AS offline,
                  count(*) FILTER (WHERE d.id IS NOT NULL AND d.last_reading_at IS NULL)::int AS waiting,
                  count(*) FILTER (WHERE d.id IS NULL)::int AS none,
                  count(*) FILTER (WHERE d.battery_pct <= ${LOW_BATTERY})::int AS low_battery
           FROM babies b LEFT JOIN diaper_devices d ON d.baby_id=b.id WHERE b.id NOT LIKE 'TEST-%'`, []),
      one(`SELECT count(*)::int AS total,
                  count(*) FILTER (WHERE family='care')::int AS care,
                  count(*) FILTER (WHERE family='technical')::int AS technical,
                  count(*) FILTER (WHERE status='resolved')::int AS resolved,
                  count(*) FILTER (WHERE status='active' AND acknowledged_by IS NOT NULL)::int AS acknowledged,
                  count(*) FILTER (WHERE status='active' AND acknowledged_by IS NULL)::int AS unanswered,
                  percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM acknowledged_ts - created_at) / 60)::float AS median_ack_minutes,
                  (SELECT count(*) FROM alerts WHERE status='active' AND ${real})::int AS active_now
           FROM alerts WHERE ${real} AND created_at >= ${from}`),
      one(`SELECT count(*)::int AS total, count(*) FILTER (WHERE diaper_changed)::int AS changed,
                  count(*) FILTER (WHERE diaper_checked)::int AS checked, count(*) FILTER (WHERE skin_inspected)::int AS skin
           FROM care_records WHERE ${real} AND created_at >= ${from}`),
      one(`SELECT (SELECT count(*) FROM diaper_logs WHERE created_at >= ${from})::int AS diapers,
                  (SELECT count(*) FROM feed_logs WHERE created_at >= ${from})::int AS feeds,
                  (SELECT count(*) FROM sleep_logs WHERE created_at >= ${from})::int AS sleeps`),
      pool.query(`SELECT to_char(d.day, 'YYYY-MM-DD') AS day,
                         ${daily('alerts', `family='care' AND ${real}`)} AS care_alerts,
                         ${daily('alerts', `family='technical' AND ${real}`)} AS technical_alerts,
                         ${daily('care_records', real)} AS care_records,
                         ${daily('diaper_logs')} + ${daily('feed_logs')} + ${daily('sleep_logs')} AS family_logs,
                         ${daily('staff_users')} AS new_staff,
                         ${daily('parent_accounts')} AS new_parents
                  FROM generate_series(date_trunc('day', now() AT TIME ZONE $1) - make_interval(days => $2 - 1),
                                       date_trunc('day', now() AT TIME ZONE $1), interval '1 day') AS d(day) ORDER BY d.day`, p),
      pool.query(`SELECT s.id, s.name, s.role, s.last_sign_in_at,
                         (SELECT count(*) FROM baby_staff bs WHERE bs.staff_id=s.id AND bs.${real})::int AS babies,
                         (SELECT count(*) FROM care_records c WHERE c.saved_by_id=s.id AND c.${real} AND c.created_at >= ${from})::int AS care_records,
                         (SELECT count(*) FROM alerts a WHERE a.acknowledged_by_id=s.id AND a.${real} AND a.acknowledged_ts >= ${from})::int AS acknowledged
                  FROM staff_users s WHERE s.verification_status='approved' ORDER BY care_records DESC, acknowledged DESC, s.name`, p),
    ]);
    return {
      days: n,
      staff: { total: staff.total, verified: staff.verified, pending: staff.pending, unverified: staff.total - staff.verified - staff.pending, active: staff.active, new: staff.new },
      parents: { total: parents.total, verified: parents.verified, active: parents.active, new: parents.new, babies: parents.babies, sensors: parents.sensors },
      babies: {
        total: babies.total, test: babies.test, new: babies.new, withoutStaff: babies.without_staff,
        byTerm: { extremely: babies.extremely, very: babies.very, moderate: babies.moderate, term: babies.term },
      },
      sensors: { online: sensors.online, offline: sensors.offline, waiting: sensors.waiting, none: sensors.none, lowBattery: sensors.low_battery },
      alerts: {
        total: alerts.total, care: alerts.care, technical: alerts.technical, resolved: alerts.resolved,
        acknowledged: alerts.acknowledged, unanswered: alerts.unanswered, activeNow: alerts.active_now,
        medianAckMinutes: alerts.median_ack_minutes == null ? null : Math.round(alerts.median_ack_minutes * 10) / 10,
      },
      care: { total: care.total, changed: care.changed, checked: care.checked, skin: care.skin },
      family: { diapers: family.diapers, feeds: family.feeds, sleeps: family.sleeps },
      series: series.rows.map((r) => ({
        day: r.day, careAlerts: r.care_alerts, technicalAlerts: r.technical_alerts, careRecords: r.care_records,
        familyLogs: r.family_logs, newStaff: r.new_staff, newParents: r.new_parents,
      })),
      staffActivity: activity.rows.map((r) => ({
        id: r.id, name: r.name, role: r.role, lastSignInAt: iso(r.last_sign_in_at), babies: r.babies, careRecords: r.care_records, acknowledged: r.acknowledged,
      })),
    };
  }

  async function adminSetStaffBabies(adminId, staffId, babyIds) {
    await assertAdmin(adminId);
    const ids = Array.isArray(babyIds) ? babyIds.map(String) : [];
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query('SELECT verification_status FROM staff_users WHERE id=$1 FOR UPDATE', [staffId]);
      if (!rows[0]) throw new HttpError(404, 'Staff member not found.');
      if (rows[0].verification_status !== 'approved') throw new HttpError(409, 'Verify this account before giving access to a baby.');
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
    await pool.query("DELETE FROM sessions WHERE kind='staff' AND user_id=$1", [staffId]);
    return { ok: true };
  }

  // ---- NICU babies (verified staff) --------------------------------------------
  /** The member of staff who adds a baby is the first of its care team. */
  async function createNicuBaby(staffId, { id, weeks, days }) {
    const babyId = String(id ?? '').trim().toUpperCase();
    if (!babyId) throw new HttpError(400, 'Enter a baby ID, for example NICU-B12-450.');
    if (!/^[A-Z0-9-]{3,40}$/.test(babyId)) throw new HttpError(400, 'Baby IDs use letters, numbers and dashes only.');
    const w = Number(weeks);
    const d = Number(days);
    if (!Number.isInteger(w) || !Number.isInteger(d) || w < 20 || w > 45 || d < 0 || d > 6) {
      throw new HttpError(400, 'Gestational age must be 20–45 weeks and 0–6 days.');
    }
    const { rowCount } = await pool.query(
      `WITH b AS (INSERT INTO babies (id, gestational_weeks, gestational_days) VALUES ($1,$2,$3) ON CONFLICT (id) DO NOTHING RETURNING id)
       INSERT INTO baby_staff (baby_id, staff_id) SELECT id, $4 FROM b`,
      [babyId, w, d, staffId],
    );
    if (!rowCount) throw new HttpError(409, 'A baby with that ID already exists. Ask its care team to add you.');
    return { id: babyId };
  }

  async function addToCareTeam(staffId, babyId, colleagueId) {
    await assertStaffBaby(staffId, babyId);
    const { rowCount } = await pool.query(
      `INSERT INTO baby_staff (baby_id, staff_id) SELECT $1, id FROM staff_users WHERE id=$2 AND verification_status='approved'
       ON CONFLICT (baby_id, staff_id) DO UPDATE SET staff_id=EXCLUDED.staff_id`,
      [babyId, colleagueId],
    );
    if (!rowCount) throw new HttpError(404, 'Staff member not found.');
    return { ok: true };
  }

  async function removeFromCareTeam(staffId, babyId, colleagueId) {
    await assertStaffBaby(staffId, babyId);
    return inTransaction(async (client) => {
      // Lock the baby so two people leaving at once cannot empty the team.
      await client.query('SELECT 1 FROM babies WHERE id=$1 FOR UPDATE', [babyId]);
      const { rowCount } = await client.query(
        `SELECT 1 FROM baby_staff bs JOIN staff_users s ON s.id=bs.staff_id AND s.verification_status='approved'
         WHERE bs.baby_id=$1 AND bs.staff_id<>$2`,
        [babyId, colleagueId],
      );
      if (!rowCount) throw new HttpError(409, 'A baby must keep at least one person in its care team.');
      await client.query('DELETE FROM baby_staff WHERE baby_id=$1 AND staff_id=$2', [babyId, colleagueId]);
      return { ok: true };
    });
  }

  // ---- Scoped bootstraps ----------------------------------------------------
  async function staffBootstrap(staffId) {
    const staffRows = await pool.query('SELECT * FROM staff_users WHERE id=$1', [staffId]);
    const user = staffRows.rows[0] ? toStaffUser(staffRows.rows[0]) : null;
    const none = { babies: [], diapers: [], garments: [], alerts: [], careRecords: [], moisturePoints: [], colleagues: [] };
    if (user?.verification.status !== 'approved') return { user, ...none };
    await markStaleSensors();
    const { rows: colleagues } = await pool.query("SELECT id, name, role FROM staff_users WHERE verification_status='approved' ORDER BY name");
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
      return { user, ...none, colleagues };
    }
    const list = inList(ids);
    const [diapers, garments, alerts, careRecords, moisturePoints] = await Promise.all([
      pool.query(`SELECT * FROM diaper_devices WHERE baby_id IN (${list})`, ids).then((r) => r.rows.map(toDiaperDevice)),
      pool.query(`SELECT * FROM garment_devices WHERE baby_id IN (${list})`, ids).then((r) => r.rows.map(toGarmentDevice)),
      pool.query(`SELECT * FROM alerts WHERE baby_id IN (${list}) ORDER BY created_at DESC, raised_at DESC`, ids).then((r) => r.rows.map(toAlert)),
      pool.query(`SELECT * FROM care_records WHERE baby_id IN (${list}) ORDER BY created_at DESC`, ids).then((r) => r.rows.map(toCareRecord)),
      pool.query(`SELECT * FROM moisture_points WHERE baby_id IN (${list}) AND (marker IS NOT NULL OR created_at > now() - interval '48 hours') ORDER BY created_at, t`, ids).then((r) => r.rows.map(toMoisturePoint)),
    ]);
    return { user, babies, diapers, garments, alerts, careRecords, moisturePoints, colleagues };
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
      // The first person to answer keeps the credit.
      `UPDATE alerts SET acknowledged_by=COALESCE(acknowledged_by,$1), acknowledged_at=COALESCE(acknowledged_at,$2),
              acknowledged_by_id=CASE WHEN acknowledged_by IS NULL THEN $4 ELSE acknowledged_by_id END,
              acknowledged_ts=CASE WHEN acknowledged_by IS NULL THEN now() ELSE acknowledged_ts END
       WHERE id=$3 RETURNING *`,
      [by || 'Clinical Staff', hms(), id, staffId],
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
        `INSERT INTO care_records (id, baby_id, diaper_changed, diaper_checked, skin_inspected, saved_at, saved_by, saved_by_id)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [id, babyId, diaperChanged, diaperChecked, skinInspected, savedAt, by, staffId],
      );
      if (diaperChanged) {
        await client.query("UPDATE diaper_devices SET moisture_level='dry', moisture_pct=NULL WHERE baby_id=$1", [babyId]);
        await client.query(
          'INSERT INTO moisture_points (id, baby_id, t, relative_moisture, marker, marker_label) VALUES ($1,$2,$3,$4,$5,$6)',
          [makeId('mp'), babyId, savedAt.slice(0, 5), 0, 'changed', `${savedAt.slice(0, 5)} Changed`],
        );
        await client.query(
          "UPDATE alerts SET status='resolved', resolved_at=$1, resolved_ts=now() WHERE baby_id=$2 AND family='care' AND status='active'",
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
    return { id, babyId, diaperChanged, diaperChecked, skinInspected, savedAt, savedBy: by, createdAt: new Date().toISOString() };
  }

  async function pairOrSwapSensor({ staffId, babyId, deviceType, newSensorId }) {
    const sensorId = String(newSensorId ?? '').trim().toUpperCase();
    if (!babyId || !sensorId) throw new HttpError(400, 'babyId and newSensorId are required.');
    if (!/^[A-Z0-9-]{3,40}$/.test(sensorId)) throw new HttpError(400, 'Sensor labels use letters, numbers and dashes only.');
    if (deviceType !== 'diaper' && deviceType !== 'garment') {
      throw new HttpError(400, "deviceType must be 'diaper' or 'garment'.");
    }
    await assertStaffBaby(staffId, babyId);
    const table = deviceType === 'diaper' ? 'diaper_devices' : 'garment_devices';
    return inTransaction(async (client) => {
      // One pairing at a time per baby.
      await client.query('SELECT 1 FROM babies WHERE id=$1 FOR UPDATE', [babyId]);
      // The sensor label must not already belong to another baby.
      const current = await client.query(`SELECT id, baby_id FROM ${table} WHERE id=$1 OR baby_id=$2`, [sensorId, babyId]);
      if (current.rows.some((r) => r.baby_id !== babyId)) throw new HttpError(409, `Sensor ${sensorId} is already paired to another baby.`);
      if (current.rows.some((r) => r.id === sensorId)) return { ok: true };
      // A new sensor starts empty: it is "connected" only once it has sent a reading.
      await client.query(`DELETE FROM ${table} WHERE baby_id=$1`, [babyId]);
      if (deviceType === 'diaper') {
        await client.query(
          `INSERT INTO diaper_devices (id, baby_id, battery_pct, ble_rssi_dbm, connected, last_sync, moisture_level, last_detected_at)
           VALUES ($1,$2,NULL,NULL,false,'','dry','')`,
          [sensorId, babyId],
        );
      } else {
        await client.query(
          `INSERT INTO garment_devices (id, baby_id, battery_pct, connected, last_seen, temp_c, spo2, signal_quality)
           VALUES ($1,$2,NULL,false,'',NULL,NULL,'')`,
          [sensorId, babyId],
        );
      }
      await closeDeviceAlerts(client, babyId, deviceType);
      return { ok: true };
    }).catch((e) => {
      if (e.code === '23505') throw new HttpError(409, `Sensor ${sensorId} is already paired to another baby.`);
      throw e;
    });
  }

  async function unpairSensor({ staffId, babyId, deviceType }) {
    if (deviceType !== 'diaper' && deviceType !== 'garment') throw new HttpError(400, "deviceType must be 'diaper' or 'garment'.");
    await assertStaffBaby(staffId, babyId);
    await pool.query(`DELETE FROM ${deviceType === 'diaper' ? 'diaper_devices' : 'garment_devices'} WHERE baby_id=$1`, [babyId]);
    await closeDeviceAlerts(pool, babyId, deviceType);
    return { ok: true };
  }

  // ---- Sensor readings ------------------------------------------------------
  /** Alerts about a sensor that is no longer there have nothing left to report. */
  const closeDeviceAlerts = (db, babyId, deviceType) => db.query(
    `UPDATE alerts SET status='resolved', resolved_at=$1, resolved_ts=now()
     WHERE baby_id=$2 AND family='technical' AND status='active' AND kind ${deviceType === 'diaper' ? '<>' : '='} ''`,
    [hms(), babyId],
  );
  const closeAlert = (db, babyId, kind) => db.query(
    "UPDATE alerts SET status='resolved', resolved_at=$1, resolved_ts=now() WHERE baby_id=$2 AND kind=$3 AND status='active'",
    [hms(), babyId, kind],
  );
  const ALERTS = {
    humidity: ['care', 'High moisture detected', 'The smart diaper reports high moisture. Check and change the diaper if needed.'],
    offline: ['technical', 'Smart diaper sensor offline', 'The smart diaper sensor stopped sending readings. Check that it is in place and in range.'],
    battery: ['technical', 'Smart diaper battery low', 'The battery of the smart diaper sensor is low. Replace or recharge it soon.'],
  };
  /** Opens an alert unless one of the same kind is already open for this baby. */
  const openAlert = (db, babyId, kind) => {
    const [family, title, detail] = ALERTS[kind];
    return db.query(
      `INSERT INTO alerts (id, baby_id, family, title, detail, meta, raised_at, status, kind)
       VALUES ($1,$2,$3,$4,$5,$6,$7,'active',$8) ON CONFLICT (baby_id, kind) WHERE status='active' AND kind<>'' DO NOTHING`,
      [makeId('alert'), babyId, family, title, detail, `Smart Diaper · ${babyId}`, hms(), kind],
    );
  };

  /** One reading from the module at the bedside. */
  async function saveReading({ staffId, babyId, sensorId, moisturePct, batteryPct, rssi, simulated }) {
    const pct = Number(moisturePct);
    if (moisturePct == null || !Number.isFinite(pct) || pct < 0 || pct > 100) throw new HttpError(400, 'Malformed reading.');
    const num = (v, lo, hi) => (v != null && Number.isFinite(Number(v)) && Number(v) >= lo && Number(v) <= hi ? Math.round(Number(v)) : null);
    const battery = num(batteryPct, 0, 100);
    if (simulated && !isTestBaby(babyId)) throw new HttpError(403, 'Simulated readings are only allowed for a test baby (ID starting with TEST-).');
    await assertStaffBaby(staffId, babyId);
    return inTransaction(async (client) => {
      const { rows } = await client.query('SELECT * FROM diaper_devices WHERE baby_id=$1 FOR UPDATE', [babyId]);
      const d = rows[0];
      if (!d) throw new HttpError(409, 'Pair a sensor with this baby first.');
      // The sensor was swapped while this phone was still connected to the old one.
      if (sensorId && sensorId !== d.id) throw new HttpError(409, 'This sensor is no longer paired with this baby.');
      const level = pct >= MOISTURE_THRESHOLD ? 'high' : 'dry';
      const rising = level === 'high' && d.moisture_level !== 'high';
      const time = hms();
      const { rows: saved } = await client.query(
        `UPDATE diaper_devices SET connected=true, last_sync=$2, last_reading_at=now(), moisture_level=$3, moisture_pct=$7,
                battery_pct=COALESCE($4, battery_pct), ble_rssi_dbm=COALESCE($5, ble_rssi_dbm),
                last_detected_at=CASE WHEN $6 THEN $2 ELSE last_detected_at END
         WHERE baby_id=$1 RETURNING *`,
        [babyId, time, level, battery, num(rssi, -130, 0), rising, Math.round(pct)],
      );
      // The chart keeps one point a minute, plus every crossing of the threshold.
      const { rowCount: recent } = await client.query(
        "SELECT 1 FROM moisture_points WHERE baby_id=$1 AND marker IS DISTINCT FROM 'changed' AND created_at > now() - interval '55 seconds' LIMIT 1",
        [babyId],
      );
      if (!recent || level !== d.moisture_level) {
        await client.query(
          'INSERT INTO moisture_points (id, baby_id, t, relative_moisture, marker, marker_label) VALUES ($1,$2,$3,$4,$5,$6)',
          [makeId('mp'), babyId, time.slice(0, 5), Math.round(pct), rising ? 'alert' : null, rising ? `${time.slice(0, 5)} Alert raised` : null],
        );
      }
      if (rising) await openAlert(client, babyId, 'humidity');
      await closeAlert(client, babyId, 'offline');
      if (battery != null && battery <= LOW_BATTERY) await openAlert(client, babyId, 'battery');
      else if (battery != null && battery > LOW_BATTERY + 5) await closeAlert(client, babyId, 'battery');
      return toDiaperDevice(saved[0]);
    });
  }

  /** `lost`: the link dropped by itself, which deserves an alert. Stopping on purpose does not. */
  async function sensorDisconnected({ staffId, babyId, lost }) {
    await assertStaffBaby(staffId, babyId);
    const { rows } = await pool.query('UPDATE diaper_devices SET connected=false WHERE baby_id=$1 AND connected RETURNING id', [babyId]);
    if (rows[0] && lost) await openAlert(pool, babyId, 'offline');
    return { ok: true };
  }

  /** Nobody may be connected any more to say so: ten minutes of silence means offline. */
  async function markStaleSensors() {
    const { rows } = await pool.query(
      `UPDATE diaper_devices SET connected=false
       WHERE connected AND (last_reading_at IS NULL OR last_reading_at < now() - interval '10 minutes') RETURNING id, baby_id`,
    );
    for (const d of rows) await openAlert(pool, d.baby_id, 'offline');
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
      `SELECT s.kind, s.user_id, u.id AS staff_id, u.name, u.verification_status FROM sessions s LEFT JOIN staff_users u ON s.kind='staff' AND u.id=s.user_id
       WHERE s.token_hash=$1 AND s.expires_at > now()`,
      [hashToken(token)],
    );
    const s = rows[0];
    if (!s || (s.kind === 'staff' && !s.staff_id)) return null;
    return { kind: s.kind, userId: s.user_id, name: s.name, verified: s.verification_status === 'approved' };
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
    adminStats,
    adminSetStaffVerification,
    adminSetStaffBabies,
    adminDeleteStaff,
    createNicuBaby,
    addToCareTeam,
    removeFromCareTeam,
    signInStaff,
    signUpStaff,
    requestStaffVerification,
    signUpParent,
    signInParent,
    staffBootstrap,
    parentBootstrap,
    acknowledgeAlert,
    saveCareRecord,
    pairOrSwapSensor,
    unpairSensor,
    saveReading,
    sensorDisconnected,
    createParentBaby,
    setParentSensor,
    logDiaperChange,
    logFeedOrSleep,
    markNotificationRead,
    updateParentAccount,
  };
}
