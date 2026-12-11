// ---------------------------------------------------------------------------
// Data store. Two modes:
//   • memory    — operates on an in-memory copy of the seed (no DB needed)
//   • postgres  — loads the seed from PostgreSQL, then write-through persists
//                 every mutation back to the database.
// Both expose the exact same async interface used by the routes.
// ---------------------------------------------------------------------------
import * as seed from './data.js';

const clone = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));

function hms() {
  return new Date().toTimeString().slice(0, 8); // HH:MM:SS
}
function hm12() {
  return new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export function createStore({ pool = null, mode = 'memory' } = {}) {
  const isPg = mode === 'postgres' && pool;

  // Mutable working state, seeded either from the DB or the static dataset.
  const state = {
    staffUsers: clone(seed.staffUsers),
    babies: clone(seed.babies),
    diapers: clone(seed.diapers),
    garments: clone(seed.garments),
    alerts: clone(seed.alerts),
    careRecords: clone(seed.careRecords),
    moisturePoints: clone(seed.moisturePoints),
    parentAccount: clone(seed.parentAccount),
    parentBabies: clone(seed.parentBabies),
    diaperLogs: clone(seed.diaperLogs),
    feedLogs: clone(seed.feedLogs),
    sleepLogs: clone(seed.sleepLogs),
    parentNotifications: clone(seed.parentNotifications),
  };

  async function loadFromPostgres() {
    const one = (sql) => pool.query(sql).then((r) => r.rows);

    const [staffRows, babyRows, diaperRows, garmentRows, alertRows, careRows, moistureRows,
      accountRows, parentBabyRows, diaperLogRows, feedRows, sleepRows, notifRows] =
      await Promise.all([
        one('SELECT * FROM staff_users'),
        one('SELECT b.id, b.gestational_weeks, b.gestational_days, COALESCE(array_agg(bs.staff_id) FILTER (WHERE bs.staff_id IS NOT NULL), \'{}\') AS staff_ids FROM babies b LEFT JOIN baby_staff bs ON bs.baby_id = b.id GROUP BY b.id ORDER BY b.id'),
        one('SELECT * FROM diaper_devices'),
        one('SELECT * FROM garment_devices'),
        one('SELECT * FROM alerts'),
        one('SELECT * FROM care_records'),
        one('SELECT * FROM moisture_points'),
        one('SELECT * FROM parent_accounts LIMIT 1'),
        one('SELECT * FROM parent_babies'),
        one('SELECT * FROM diaper_logs'),
        one('SELECT * FROM feed_logs'),
        one('SELECT * FROM sleep_logs'),
        one('SELECT id, baby_id, family, title, body, time_label, grp AS "group", unread, icon FROM parent_notifications'),
      ]);

    state.staffUsers = staffRows;
    state.babies = babyRows.map((b) => ({
      id: b.id,
      gestationalAge: { weeks: b.gestational_weeks, days: b.gestational_days },
      authorizedStaffIds: b.staff_ids,
    }));
    state.diapers = diaperRows;
    state.garments = garmentRows;
    state.alerts = alertRows;
    state.careRecords = careRows;
    state.moisturePoints = moistureRows;
    state.parentAccount = accountRows[0] ?? state.parentAccount;
    state.parentBabies = parentBabyRows;
    state.diaperLogs = diaperLogRows;
    state.feedLogs = feedRows;
    state.sleepLogs = sleepRows;
    state.parentNotifications = notifRows;
  }

  return {
    get mode() {
      return isPg ? 'postgres' : 'memory';
    },

    async init() {
      if (isPg) await loadFromPostgres();
    },

    bootstrap() {
      return clone(state);
    },

    // ---- Staff auth ---------------------------------------------------------
    async signInStaff(email) {
      const normalized = String(email ?? '').trim().toLowerCase();
      const match = state.staffUsers.find((u) => u.email.toLowerCase() === normalized);
      if (match) return match;
      return {
        id: 'staff-claire',
        name: normalized ? normalized.split('@')[0] : 'Dr. Claire Vance',
        email: normalized || 'claire.vance@hospital.org',
        role: 'NICU Clinical Staff',
      };
    },

    // ---- Staff mutations -----------------------------------------------------
    async acknowledgeAlert(id, by, at = hms()) {
      state.alerts = state.alerts.map((a) =>
        a.id === id ? { ...a, acknowledgedBy: by, acknowledgedAt: at } : a,
      );
      if (isPg) {
        await pool.query('UPDATE alerts SET acknowledged_by=$1, acknowledged_at=$2 WHERE id=$3', [by, at, id]);
      }
      return state.alerts.find((a) => a.id === id);
    },

    async saveCareRecord({ babyId, diaperChanged, diaperChecked, skinInspected, savedBy, savedAt = hms() }) {
      const record = {
        id: `care-${Date.now()}`,
        babyId,
        diaperChanged,
        diaperChecked,
        skinInspected,
        savedAt,
        savedBy,
      };
      state.careRecords = [record, ...state.careRecords];

      if (diaperChanged) {
        state.diapers = state.diapers.map((d) =>
          d.babyId === babyId ? { ...d, moistureLevel: 'dry', lastSync: savedAt } : d,
        );
        state.moisturePoints = [
          {
            id: `mp-${Date.now()}`,
            babyId,
            t: savedAt.slice(0, 5),
            relativeMoisture: 15,
            marker: 'changed',
            markerLabel: `${savedAt.slice(0, 5)} Changed`,
          },
          ...state.moisturePoints,
        ];
        state.alerts = state.alerts.map((a) =>
          a.babyId === babyId && a.family === 'care' && a.status === 'active'
            ? { ...a, status: 'resolved', resolvedAt: savedAt }
            : a,
        );

        if (isPg) {
          await pool.query(
            'INSERT INTO care_records (id, baby_id, diaper_changed, diaper_checked, skin_inspected, saved_at, saved_by) VALUES ($1,$2,$3,$4,$5,$6,$7)',
            [record.id, babyId, diaperChanged, diaperChecked, skinInspected, savedAt, savedBy],
          );
          await pool.query("UPDATE diaper_devices SET moisture_level='dry', last_sync=$1 WHERE baby_id=$2", [savedAt, babyId]);
          await pool.query(
            'INSERT INTO moisture_points (id, baby_id, t, relative_moisture, marker, marker_label) VALUES ($1,$2,$3,$4,$5,$6)',
            [state.moisturePoints[0].id, babyId, savedAt.slice(0, 5), 15, 'changed', `${savedAt.slice(0, 5)} Changed`],
          );
          await pool.query("UPDATE alerts SET status='resolved', resolved_at=$1 WHERE baby_id=$2 AND family='care' AND status='active'", [savedAt, babyId]);
        }
      } else if (isPg) {
        await pool.query(
          'INSERT INTO care_records (id, baby_id, diaper_changed, diaper_checked, skin_inspected, saved_at, saved_by) VALUES ($1,$2,$3,$4,$5,$6,$7)',
          [record.id, babyId, diaperChanged, diaperChecked, skinInspected, savedAt, savedBy],
        );
      }

      return record;
    },

    async pairOrSwapSensor({ babyId, deviceType, newSensorId, now = hms() }) {
      if (deviceType === 'diaper') {
        state.diapers = state.diapers.map((d) =>
          d.babyId === babyId
            ? { ...d, id: newSensorId, connected: true, bleRssiDbm: -56, lastSync: now }
            : d,
        );
        if (isPg) {
          await pool.query(
            'UPDATE diaper_devices SET id=$1, connected=true, ble_rssi_dbm=-56, last_sync=$2 WHERE baby_id=$3',
            [newSensorId, now, babyId],
          );
        }
      } else {
        state.garments = state.garments.map((g) =>
          g.babyId === babyId
            ? { ...g, id: newSensorId, connected: true, batteryPct: 92, lastSeen: now, signalQuality: 'Good Signal' }
            : g,
        );
        state.alerts = state.alerts.map((a) =>
          a.babyId === babyId && a.family === 'technical' && a.status === 'active'
            ? { ...a, status: 'resolved', resolvedAt: now }
            : a,
        );
        if (isPg) {
          await pool.query(
            "UPDATE garment_devices SET id=$1, connected=true, battery_pct=92, last_seen=$2, signal_quality='Good Signal' WHERE baby_id=$3",
            [newSensorId, now, babyId],
          );
          await pool.query("UPDATE alerts SET status='resolved', resolved_at=$1 WHERE baby_id=$2 AND family='technical' AND status='active'", [now, babyId]);
        }
      }
      return { ok: true };
    },

    // ---- Parent mutations -----------------------------------------------------
    async logDiaperChange({ babyId, type, timeLabel, skinChecked, notes, loggedBy = 'Logged by you' }) {
      const entry = {
        id: `dl-${Date.now()}`,
        babyId,
        type,
        timeLabel,
        skinChecked,
        notes: notes?.trim() || null,
        loggedBy,
      };
      state.diaperLogs = [entry, ...state.diaperLogs];
      state.parentBabies = state.parentBabies.map((b) =>
        b.id === babyId
          ? { ...b, moistureDetected: false, lastChangedAt: timeLabel, lastChangedAgo: 'Just now', diaperChangesToday: b.diaperChangesToday + 1 }
          : b,
      );
      if (isPg) {
        await pool.query(
          'INSERT INTO diaper_logs (id, baby_id, type, time_label, skin_checked, notes, logged_by) VALUES ($1,$2,$3,$4,$5,$6,$7)',
          [entry.id, babyId, type, timeLabel, skinChecked, entry.notes, loggedBy],
        );
        await pool.query(
          "UPDATE parent_babies SET moisture_detected=false, last_changed_at=$1, last_changed_ago='Just now', diaper_changes_today=diaper_changes_today+1 WHERE id=$2",
          [timeLabel, babyId],
        );
      }
      return entry;
    },

    async logFeedOrSleep({ babyId, kind, detail, amountMl, now = hm12() }) {
      if (kind === 'feed') {
        const ml = amountMl || 120;
        const entry = { id: `fl-${Date.now()}`, babyId, timeLabel: now, amountMl: ml, method: detail || 'Bottle feed' };
        state.feedLogs = [entry, ...state.feedLogs];
        state.parentBabies = state.parentBabies.map((b) =>
          b.id === babyId ? { ...b, feedsToday: b.feedsToday + 1 } : b,
        );
        if (isPg) {
          await pool.query('INSERT INTO feed_logs (id, baby_id, time_label, amount_ml, method) VALUES ($1,$2,$3,$4,$5)', [entry.id, babyId, now, ml, entry.method]);
          await pool.query('UPDATE parent_babies SET feeds_today=feeds_today+1 WHERE id=$1', [babyId]);
        }
        return entry;
      }
      const entry = { id: `sl-${Date.now()}`, babyId, title: 'Woke up from a nap', timeLabel: now, durationLabel: detail || '1h 30m' };
      state.sleepLogs = [entry, ...state.sleepLogs];
      if (isPg) {
        await pool.query('INSERT INTO sleep_logs (id, baby_id, title, time_label, duration_label) VALUES ($1,$2,$3,$4,$5)', [entry.id, babyId, entry.title, now, entry.durationLabel]);
      }
      return entry;
    },

    async markNotificationRead(id /* null = all */) {
      state.parentNotifications = state.parentNotifications.map((n) =>
        id == null || n.id === id ? { ...n, unread: false } : n,
      );
      if (isPg) {
        if (id == null) await pool.query('UPDATE parent_notifications SET unread=false');
        else await pool.query('UPDATE parent_notifications SET unread=false WHERE id=$1', [id]);
      }
      return state.parentNotifications;
    },

    async updateParentAccount(updates) {
      state.parentAccount = { ...state.parentAccount, ...updates };
      if (isPg) {
        await pool.query(
          'UPDATE parent_accounts SET name=$1, email=$2, phone=$3, role=$4, shared_caregivers=$5 WHERE id=$6',
          [state.parentAccount.name, state.parentAccount.email, state.parentAccount.phone, state.parentAccount.role, state.parentAccount.sharedCaregivers, state.parentAccount.id],
        );
      }
      return state.parentAccount;
    },
  };
}
