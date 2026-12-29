-- =============================================================================
-- CINI Smart Diaper — PostgreSQL schema
-- -----------------------------------------------------------------------------
-- A single-file schema for the CINI NICU + parent care app.
-- Ids are human-readable TEXT primary keys. Column names are snake_case; the
-- API (server/src/store.js) maps every row to the camelCase shapes in
-- src/types/cini.ts before sending it to the app.
-- =============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- Staff & authorization scoping
-- ---------------------------------------------------------------------------
-- Hospital administrators: manage staff accounts and baby assignments
CREATE TABLE IF NOT EXISTS admin_users (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS staff_users (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  phone         TEXT NOT NULL DEFAULT '',
  role          TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS babies (
  id                 TEXT PRIMARY KEY,
  gestational_weeks  INTEGER NOT NULL,
  gestational_days   INTEGER NOT NULL,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Many-to-many: which staff members are authorized for which baby
CREATE TABLE IF NOT EXISTS baby_staff (
  baby_id  TEXT NOT NULL REFERENCES babies(id) ON DELETE CASCADE,
  staff_id TEXT NOT NULL REFERENCES staff_users(id) ON DELETE CASCADE,
  PRIMARY KEY (baby_id, staff_id)
);

-- ---------------------------------------------------------------------------
-- Devices
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS diaper_devices (
  id                TEXT PRIMARY KEY,
  baby_id           TEXT NOT NULL REFERENCES babies(id) ON DELETE CASCADE,
  battery_pct       INTEGER NOT NULL,
  ble_rssi_dbm      INTEGER,
  connected         BOOLEAN NOT NULL DEFAULT false,
  last_sync         TEXT NOT NULL,
  moisture_level    TEXT NOT NULL CHECK (moisture_level IN ('dry', 'high')),
  last_detected_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS garment_devices (
  id             TEXT PRIMARY KEY,
  baby_id        TEXT NOT NULL REFERENCES babies(id) ON DELETE CASCADE,
  battery_pct    INTEGER NOT NULL,
  connected      BOOLEAN NOT NULL DEFAULT false,
  last_seen      TEXT NOT NULL,
  temp_c         NUMERIC(4,1) NOT NULL,
  spo2           INTEGER NOT NULL,
  signal_quality TEXT NOT NULL
);

-- ---------------------------------------------------------------------------
-- Alerts
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS alerts (
  id               TEXT PRIMARY KEY,
  baby_id          TEXT NOT NULL REFERENCES babies(id) ON DELETE CASCADE,
  family           TEXT NOT NULL CHECK (family IN ('care', 'technical')),
  title            TEXT NOT NULL,
  detail           TEXT NOT NULL,
  meta             TEXT NOT NULL,
  raised_at        TEXT NOT NULL,
  status           TEXT NOT NULL CHECK (status IN ('active', 'resolved')),
  acknowledged_by  TEXT,
  acknowledged_at  TEXT,
  resolved_at      TEXT
);

-- ---------------------------------------------------------------------------
-- Staff care records & moisture timeline
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS care_records (
  id             TEXT PRIMARY KEY,
  baby_id        TEXT NOT NULL REFERENCES babies(id) ON DELETE CASCADE,
  diaper_changed BOOLEAN NOT NULL DEFAULT false,
  diaper_checked BOOLEAN NOT NULL DEFAULT false,
  skin_inspected BOOLEAN NOT NULL DEFAULT false,
  saved_at       TEXT NOT NULL,
  saved_by       TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS moisture_points (
  id                TEXT PRIMARY KEY,
  baby_id           TEXT NOT NULL REFERENCES babies(id) ON DELETE CASCADE,
  t                 TEXT NOT NULL,
  relative_moisture INTEGER NOT NULL,
  marker            TEXT CHECK (marker IN ('humidity', 'alert', 'changed')),
  marker_label      TEXT
);

-- ---------------------------------------------------------------------------
-- Parent app
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS parent_accounts (
  id                TEXT PRIMARY KEY,
  name              TEXT NOT NULL,
  email             TEXT NOT NULL UNIQUE,
  phone             TEXT NOT NULL DEFAULT '',
  role              TEXT NOT NULL DEFAULT 'Parent',
  shared_caregivers TEXT NOT NULL DEFAULT '',
  password_hash     TEXT NOT NULL,
  password_salt     TEXT NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS parent_babies (
  id                    TEXT PRIMARY KEY,
  account_id            TEXT NOT NULL REFERENCES parent_accounts(id) ON DELETE CASCADE,
  name                  TEXT NOT NULL,
  age_months            INTEGER NOT NULL DEFAULT 0,
  age_subtitle          TEXT NOT NULL DEFAULT '',
  birth_date_label      TEXT NOT NULL DEFAULT '',
  diaper_connected      BOOLEAN NOT NULL DEFAULT false,
  diaper_battery_pct    INTEGER NOT NULL DEFAULT 0,
  moisture_detected     BOOLEAN NOT NULL DEFAULT false,
  moisture_detected_at  TEXT NOT NULL DEFAULT '',
  last_changed_at       TEXT NOT NULL DEFAULT '',
  last_changed_ago      TEXT NOT NULL DEFAULT '',
  diaper_changes_today  INTEGER NOT NULL DEFAULT 0,
  feeds_today           INTEGER NOT NULL DEFAULT 0,
  sleep_today_label     TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS diaper_logs (
  id           TEXT PRIMARY KEY,
  baby_id      TEXT NOT NULL REFERENCES parent_babies(id) ON DELETE CASCADE,
  type         TEXT NOT NULL CHECK (type IN ('Wet', 'Dirty', 'Both')),
  time_label   TEXT NOT NULL,
  skin_checked BOOLEAN NOT NULL DEFAULT false,
  notes        TEXT,
  logged_by    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS feed_logs (
  id         TEXT PRIMARY KEY,
  baby_id    TEXT NOT NULL REFERENCES parent_babies(id) ON DELETE CASCADE,
  time_label TEXT NOT NULL,
  amount_ml  INTEGER NOT NULL,
  method     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sleep_logs (
  id             TEXT PRIMARY KEY,
  baby_id        TEXT NOT NULL REFERENCES parent_babies(id) ON DELETE CASCADE,
  title          TEXT NOT NULL,
  time_label     TEXT NOT NULL,
  duration_label TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS parent_notifications (
  id         TEXT PRIMARY KEY,
  baby_id    TEXT NOT NULL REFERENCES parent_babies(id) ON DELETE CASCADE,
  family     TEXT NOT NULL CHECK (family IN ('care', 'device')),
  title      TEXT NOT NULL,
  body       TEXT NOT NULL,
  time_label TEXT NOT NULL,
  grp        TEXT NOT NULL CHECK (grp IN ('TODAY', 'EARLIER')),
  unread     BOOLEAN NOT NULL DEFAULT true,
  icon       TEXT NOT NULL CHECK (icon IN ('diaper', 'book', 'bluetooth'))
);

-- ---------------------------------------------------------------------------
-- Insertion timestamps. The *_label / *_at TEXT columns are display strings
-- ("2:15 PM", "14:32:10") that do not sort chronologically, so lists are
-- ordered by created_at instead. ALTER ... IF NOT EXISTS upgrades databases
-- created before these columns existed.
-- ---------------------------------------------------------------------------
ALTER TABLE alerts               ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE care_records         ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE moisture_points      ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE diaper_logs          ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE feed_logs            ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE sleep_logs           ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE parent_notifications ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- Useful indexes
CREATE INDEX IF NOT EXISTS idx_diaper_devices_baby   ON diaper_devices(baby_id);
CREATE INDEX IF NOT EXISTS idx_garment_devices_baby  ON garment_devices(baby_id);
CREATE INDEX IF NOT EXISTS idx_alerts_baby_status    ON alerts(baby_id, status);
CREATE INDEX IF NOT EXISTS idx_care_records_baby     ON care_records(baby_id);
CREATE INDEX IF NOT EXISTS idx_moisture_points_baby  ON moisture_points(baby_id);
CREATE INDEX IF NOT EXISTS idx_diaper_logs_baby      ON diaper_logs(baby_id);
CREATE INDEX IF NOT EXISTS idx_feed_logs_baby        ON feed_logs(baby_id);
CREATE INDEX IF NOT EXISTS idx_sleep_logs_baby       ON sleep_logs(baby_id);
CREATE INDEX IF NOT EXISTS idx_notifications_baby    ON parent_notifications(baby_id);
CREATE INDEX IF NOT EXISTS idx_parent_babies_account ON parent_babies(account_id);

COMMIT;

-- Sign-in sessions. Only the SHA-256 of each token is stored.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash  TEXT PRIMARY KEY,
  kind        TEXT NOT NULL CHECK (kind IN ('staff', 'parent', 'admin')),
  user_id     TEXT NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (kind, user_id);

-- Upgrades for databases created before these columns existed (safe to re-run).
ALTER TABLE parent_babies ADD COLUMN IF NOT EXISTS sensor_id TEXT NOT NULL DEFAULT '';
ALTER TABLE parent_accounts ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE staff_users ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS location TEXT NOT NULL DEFAULT '';
ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS last_sign_in_at TIMESTAMPTZ;
ALTER TABLE staff_users ADD COLUMN IF NOT EXISTS last_sign_in_at TIMESTAMPTZ;
ALTER TABLE parent_accounts ADD COLUMN IF NOT EXISTS last_sign_in_at TIMESTAMPTZ;
-- Parents sign themselves up, so they start unverified until an admin checks them.
ALTER TABLE parent_accounts ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ;
ALTER TABLE parent_accounts ADD COLUMN IF NOT EXISTS verified_by TEXT;

-- Staff sign themselves up too. They see no patient data until an admin approves
-- their verification request. Accounts that existed before this column were created
-- by an admin, so they are approved once, when the column is first added. Running
-- this file again must never approve anyone.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                 WHERE table_schema = current_schema() AND table_name = 'staff_users' AND column_name = 'verification_status') THEN
    ALTER TABLE staff_users ADD COLUMN verification_status TEXT NOT NULL DEFAULT 'none'
      CHECK (verification_status IN ('none', 'pending', 'approved', 'rejected'));
    ALTER TABLE staff_users ADD COLUMN verified_at TIMESTAMPTZ;
    UPDATE staff_users SET verification_status = 'approved', verified_at = now();
  END IF;
  -- Sensors used to be marked "connected" as soon as their label was typed in.
  -- Only a real reading counts now.
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                 WHERE table_schema = current_schema() AND table_name = 'diaper_devices' AND column_name = 'last_reading_at') THEN
    ALTER TABLE diaper_devices ADD COLUMN last_reading_at TIMESTAMPTZ;
    UPDATE diaper_devices SET connected = false;
  END IF;
END $$;
-- Last measured value; empty again after a change, until the next reading.
ALTER TABLE diaper_devices ADD COLUMN IF NOT EXISTS moisture_pct INTEGER;
ALTER TABLE staff_users ADD COLUMN IF NOT EXISTS verified_by TEXT;
ALTER TABLE staff_users ADD COLUMN IF NOT EXISTS requested_at TIMESTAMPTZ;
ALTER TABLE staff_users ADD COLUMN IF NOT EXISTS professional_id TEXT NOT NULL DEFAULT '';
ALTER TABLE staff_users ADD COLUMN IF NOT EXISTS department TEXT NOT NULL DEFAULT '';
ALTER TABLE staff_users ADD COLUMN IF NOT EXISTS request_message TEXT NOT NULL DEFAULT '';
ALTER TABLE staff_users ADD COLUMN IF NOT EXISTS reject_reason TEXT NOT NULL DEFAULT '';

-- A sensor that has sent nothing yet has no battery, temperature or SpO2 value.
ALTER TABLE diaper_devices ALTER COLUMN battery_pct DROP NOT NULL;
ALTER TABLE garment_devices ALTER COLUMN battery_pct DROP NOT NULL;
ALTER TABLE garment_devices ALTER COLUMN temp_c DROP NOT NULL;
ALTER TABLE garment_devices ALTER COLUMN spo2 DROP NOT NULL;

-- What raised an alert ('humidity', 'offline', 'battery', '' = older alerts), who
-- handled it, and real timestamps (the *_at TEXT columns are server-clock labels).
ALTER TABLE alerts ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT '';
ALTER TABLE alerts ADD COLUMN IF NOT EXISTS acknowledged_by_id TEXT;
ALTER TABLE alerts ADD COLUMN IF NOT EXISTS acknowledged_ts TIMESTAMPTZ;
ALTER TABLE alerts ADD COLUMN IF NOT EXISTS resolved_ts TIMESTAMPTZ;
ALTER TABLE care_records ADD COLUMN IF NOT EXISTS saved_by_id TEXT;
-- One open alert of each kind per baby, even if two readings arrive together.
CREATE UNIQUE INDEX IF NOT EXISTS idx_alerts_one_open ON alerts (baby_id, kind) WHERE status = 'active' AND kind <> '';
CREATE INDEX IF NOT EXISTS idx_moisture_points_time ON moisture_points (baby_id, created_at);
