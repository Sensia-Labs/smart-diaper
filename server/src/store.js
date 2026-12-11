// ---------------------------------------------------------------------------
// PostgreSQL data store. Every read and write is a direct SQL query — there
// is no in-memory copy and no bundled demo data. The database is the single
// source of truth.
// ---------------------------------------------------------------------------
import { hashPassword, verifyPassword, makeId } from './auth.js';

function hms() {
  return new Date().toTimeString().slice(0, 8); // HH:MM:SS
}
function hm12() {
  return new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export function createStore(pool) {
  // ---- Auth ---------------------------------------------------------------
  async function signInStaff(identifier, password) {
    const id = String(identifier ?? '').trim();
    const { rows } = await pool.query(
      'SELECT * FROM staff_users WHERE lower(email) = lower($1) OR phone = $1',
      [id],
    );
    const u = rows[0];
    if (!u || !verifyPassword(password, u.password_salt, u.password_hash)) return null;
    return { id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role };
  }

  async function signUpParent({ name, email, password }) {
    const normalizedEmail = String(email ?? '').trim().toLowerCase();
    const { salt, hash } = hashPassword(password);
    const id = makeId('parent');
    try {
      await pool.query(
        `INSERT INTO parent_accounts (id, name, email, phone, role, shared_caregivers, password_hash, password_salt)
         VALUES ($1,$2,$3,'','Parent','',$4,$5)`,
        [id, String(name ?? '').trim(), normalizedEmail, hash, salt],
      );
    } catch (e) {
      if (e.code === '23505') throw new Error('An account with that email already exists.');
      throw e;
    }
    return { id, name: String(name ?? '').trim(), email: normalizedEmail, phone: '', role: 'Parent', sharedCaregivers: '' };
  }

  async function signInParent(email, password) {
    const { rows } = await pool.query('SELECT * FROM parent_accounts WHERE lower(email) = lower($1)', [String(email ?? '').trim()]);
    const u = rows[0];
    if (!u || !verifyPassword(password, u.password_salt, u.password_hash)) return null;
    return { id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role, sharedCaregivers: u.shared_caregivers };
  }

  // ---- Scoped bootstraps ----------------------------------------------------
  async function staffBootstrap(staffId) {
    const babyRows = await pool.query(
      `SELECT b.id, b.gestational_weeks, b.gestational_days,
              COALESCE(array_agg(bs.staff_id) FILTER (WHERE bs.staff_id IS NOT NULL), '{}') AS staff_ids
       FROM babies b
       JOIN baby_staff bs ON bs.baby_id = b.id
       WHERE bs.staff_id = $1
       GROUP BY b.id
       ORDER BY b.id`,
      [staffId],
    );
    const babies = babyRows.rows.map((b) => ({
      id: b.id,
      gestationalAge: { weeks: b.gestational_weeks, days: b.gestational_days },
      authorizedStaffIds: b.staff_ids,
    }));
    const ids = babies.map((b) => b.id);
    if (ids.length === 0) {
      return { babies: [], diapers: [], garments: [], alerts: [], careRecords: [], moisturePoints: [] };
    }
    const inList = ids.map((_, i) => `$${i + 1}`).join(',');
    const [diapers, garments, alerts, careRecords, moisturePoints] = await Promise.all([
      pool.query(`SELECT * FROM diaper_devices WHERE baby_id IN (${inList})`, ids).then((r) => r.rows),
      pool.query(`SELECT * FROM garment_devices WHERE baby_id IN (${inList})`, ids).then((r) => r.rows),
      pool.query(`SELECT * FROM alerts WHERE baby_id IN (${inList}) ORDER BY raised_at DESC`, ids).then((r) => r.rows),
      pool.query(`SELECT * FROM care_records WHERE baby_id IN (${inList}) ORDER BY saved_at DESC`, ids).then((r) => r.rows),
      pool.query(`SELECT * FROM moisture_points WHERE baby_id IN (${inList}) ORDER BY t`, ids).then((r) => r.rows),
    ]);
    return { babies, diapers, garments, alerts, careRecords, moisturePoints };
  }

  async function parentBootstrap(accountId) {
    const accountRows = await pool.query(
      'SELECT id, name, email, phone, role, shared_caregivers FROM parent_accounts WHERE id = $1',
      [accountId],
    );
    const account = accountRows.rows[0] ?? null;
    if (!account) return { account: null, babies: [], diaperLogs: [], feedLogs: [], sleepLogs: [], notifications: [] };

    const babyRows = await pool.query('SELECT * FROM parent_babies WHERE account_id = $1 ORDER BY name', [accountId]);
    const babies = babyRows.rows;
    const ids = babies.map((b) => b.id);
    if (ids.length === 0) {
      return { account, babies: [], diaperLogs: [], feedLogs: [], sleepLogs: [], notifications: [] };
    }
    const inList = ids.map((_, i) => `$${i + 1}`).join(',');
    const [diaperLogs, feedLogs, sleepLogs, notifications] = await Promise.all([
      pool.query(`SELECT * FROM diaper_logs WHERE baby_id IN (${inList}) ORDER BY time_label DESC`, ids).then((r) => r.rows),
      pool.query(`SELECT * FROM feed_logs WHERE baby_id IN (${inList}) ORDER BY time_label DESC`, ids).then((r) => r.rows),
      pool.query(`SELECT * FROM sleep_logs WHERE baby_id IN (${inList}) ORDER BY time_label DESC`, ids).then((r) => r.rows),
      pool.query(`SELECT id, baby_id, family, title, body, time_label, grp AS "group", unread, icon FROM parent_notifications WHERE baby_id IN (${inList}) ORDER BY time_label DESC`, ids).then((r) => r.rows),
    ]);
    return { account, babies, diaperLogs, feedLogs, sleepLogs, notifications };
  }

  // ---- Staff mutations ------------------------------------------------------
  async function acknowledgeAlert(id, by, at = hms()) {
    await pool.query('UPDATE alerts SET acknowledged_by=$1, acknowledged_at=$2 WHERE id=$3', [by, at, id]);
    const { rows } = await pool.query('SELECT * FROM alerts WHERE id=$1', [id]);
    return rows[0];
  }

  async function saveCareRecord({ babyId, diaperChanged, diaperChecked, skinInspected, savedBy, savedAt = hms() }) {
    const id = makeId('care');
    await pool.query(
      `INSERT INTO care_records (id, baby_id, diaper_changed, diaper_checked, skin_inspected, saved_at, saved_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [id, babyId, diaperChanged, diaperChecked, skinInspected, savedAt, savedBy],
    );

    if (diaperChanged) {
      await pool.query("UPDATE diaper_devices SET moisture_level='dry', last_sync=$1 WHERE baby_id=$2", [savedAt, babyId]);
      await pool.query(
        'INSERT INTO moisture_points (id, baby_id, t, relative_moisture, marker, marker_label) VALUES ($1,$2,$3,$4,$5,$6)',
        [makeId('mp'), babyId, savedAt.slice(0, 5), 15, 'changed', `${savedAt.slice(0, 5)} Changed`],
      );
      await pool.query("UPDATE alerts SET status='resolved', resolved_at=$1 WHERE baby_id=$2 AND family='care' AND status='active'", [savedAt, babyId]);
    }

    return { id, babyId, diaperChanged, diaperChecked, skinInspected, savedAt, savedBy };
  }

  async function pairOrSwapSensor({ babyId, deviceType, newSensorId, now = hms() }) {
    if (deviceType === 'diaper') {
      await pool.query('UPDATE diaper_devices SET id=$1, connected=true, ble_rssi_dbm=-56, last_sync=$2 WHERE baby_id=$3', [newSensorId, now, babyId]);
    } else {
      await pool.query("UPDATE garment_devices SET id=$1, connected=true, battery_pct=92, last_seen=$2, signal_quality='Good Signal' WHERE baby_id=$3", [newSensorId, now, babyId]);
      await pool.query("UPDATE alerts SET status='resolved', resolved_at=$1 WHERE baby_id=$2 AND family='technical' AND status='active'", [now, babyId]);
    }
    return { ok: true };
  }

  // ---- Parent mutations -----------------------------------------------------
  async function createParentBaby({ accountId, name, birthDateLabel }) {
    const id = makeId('baby');
    const safeName = String(name ?? '').trim() || 'Baby';
    const label = String(birthDateLabel ?? '').trim();
    await pool.query(
      `INSERT INTO parent_babies (id, account_id, name, age_months, age_subtitle, birth_date_label)
       VALUES ($1,$2,$3,0,$4,$5)`,
      [id, accountId, safeName, `${safeName} · Your little one`, label],
    );
    return { id, name: safeName, ageMonths: 0, ageSubtitle: `${safeName} · Your little one`, birthDateLabel: label };
  }

  async function logDiaperChange({ babyId, type, timeLabel, skinChecked, notes, loggedBy = 'Logged by you' }) {
    const id = makeId('dl');
    await pool.query(
      'INSERT INTO diaper_logs (id, baby_id, type, time_label, skin_checked, notes, logged_by) VALUES ($1,$2,$3,$4,$5,$6,$7)',
      [id, babyId, type, timeLabel, skinChecked, notes?.trim() || null, loggedBy],
    );
    await pool.query(
      "UPDATE parent_babies SET moisture_detected=false, last_changed_at=$1, last_changed_ago='Just now', diaper_changes_today=diaper_changes_today+1 WHERE id=$2",
      [timeLabel, babyId],
    );
    return { id, babyId, type, timeLabel, skinChecked, notes: notes?.trim() || null, loggedBy };
  }

  async function logFeedOrSleep({ babyId, kind, detail, amountMl, now = hm12() }) {
    if (kind === 'feed') {
      const ml = amountMl || 120;
      const id = makeId('fl');
      await pool.query('INSERT INTO feed_logs (id, baby_id, time_label, amount_ml, method) VALUES ($1,$2,$3,$4,$5)', [id, babyId, now, ml, detail || 'Bottle feed']);
      await pool.query('UPDATE parent_babies SET feeds_today=feeds_today+1 WHERE id=$1', [babyId]);
      return { id, babyId, timeLabel: now, amountMl: ml, method: detail || 'Bottle feed' };
    }
    const id = makeId('sl');
    await pool.query('INSERT INTO sleep_logs (id, baby_id, title, time_label, duration_label) VALUES ($1,$2,$3,$4,$5)', [id, babyId, 'Woke up from a nap', now, detail || '1h 30m']);
    return { id, babyId, title: 'Woke up from a nap', timeLabel: now, durationLabel: detail || '1h 30m' };
  }

  async function markNotificationRead(id /* null = all for account */, accountId) {
    if (id == null) {
      await pool.query(
        'UPDATE parent_notifications SET unread=false WHERE baby_id IN (SELECT id FROM parent_babies WHERE account_id=$1)',
        [accountId],
      );
    } else {
      await pool.query('UPDATE parent_notifications SET unread=false WHERE id=$1', [id]);
    }
    return { ok: true };
  }

  async function updateParentAccount(accountId, updates) {
    const current = await pool.query('SELECT * FROM parent_accounts WHERE id=$1', [accountId]);
    const a = current.rows[0];
    if (!a) throw new Error('Account not found');
    const next = {
      name: updates.name ?? a.name,
      email: updates.email ?? a.email,
      phone: updates.phone ?? a.phone,
      role: updates.role ?? a.role,
      sharedCaregivers: updates.sharedCaregivers ?? a.shared_caregivers,
    };
    await pool.query('UPDATE parent_accounts SET name=$1, email=$2, phone=$3, role=$4, shared_caregivers=$5 WHERE id=$6', [next.name, next.email, next.phone, next.role, next.sharedCaregivers, accountId]);
    return { id: accountId, name: next.name, email: next.email, phone: next.phone, role: next.role, sharedCaregivers: next.sharedCaregivers };
  }

  return {
    signInStaff,
    signUpParent,
    signInParent,
    staffBootstrap,
    parentBootstrap,
    acknowledgeAlert,
    saveCareRecord,
    pairOrSwapSensor,
    createParentBaby,
    logDiaperChange,
    logFeedOrSleep,
    markNotificationRead,
    updateParentAccount,
  };
}
