-- =============================================================================
-- CINI Smart Diaper — PostgreSQL seed data
-- -----------------------------------------------------------------------------
-- Mirrors src/data/mockData.ts exactly so the API and the offline demo agree.
-- Safe to re-run: truncates tables first (in FK order), then re-inserts.
-- =============================================================================

BEGIN;

TRUNCATE parent_notifications, sleep_logs, feed_logs, diaper_logs,
         parent_babies, parent_accounts,
         moisture_points, care_records, alerts,
         garment_devices, diaper_devices,
         baby_staff, babies, staff_users
RESTART IDENTITY CASCADE;

-- ---------------------------------------------------------------------------
-- Staff
-- ---------------------------------------------------------------------------
INSERT INTO staff_users (id, name, email, role) VALUES
  ('staff-claire', 'Dr. Claire Vance', 'claire.vance@hospital.org', 'NICU Charge Nurse');

INSERT INTO babies (id, gestational_weeks, gestational_days) VALUES
  ('NICU-B04-892', 29, 4),
  ('NICU-B02-415', 31, 2),
  ('NICU-B07-206', 28, 6),
  ('NICU-B09-511', 32, 1); -- unauthorized for Dr. Claire (scoping demo)

INSERT INTO baby_staff (baby_id, staff_id) VALUES
  ('NICU-B04-892', 'staff-claire'),
  ('NICU-B02-415', 'staff-claire'),
  ('NICU-B07-206', 'staff-claire');

-- ---------------------------------------------------------------------------
-- Devices
-- ---------------------------------------------------------------------------
INSERT INTO diaper_devices (id, baby_id, battery_pct, ble_rssi_dbm, connected, last_sync, moisture_level, last_detected_at) VALUES
  ('SD-0892', 'NICU-B04-892', 94, -58, true,  '14:32:10', 'high', '14:32:10'),
  ('SD-0415', 'NICU-B02-415', 88, -61, true,  '14:31:50', 'dry',  '11:45:00'),
  ('SD-0206', 'NICU-B07-206', 91, -55, true,  '14:32:04', 'dry',  '12:20:15');

INSERT INTO garment_devices (id, baby_id, battery_pct, connected, last_seen, temp_c, spo2, signal_quality) VALUES
  ('SG-0892', 'NICU-B04-892', 18, false, '14:30:42', 36.8, 96, 'Good Signal'),
  ('SG-0415', 'NICU-B02-415', 84, true,  '14:32:08', 36.7, 97, 'Good Signal'),
  ('SG-0206', 'NICU-B07-206', 79, true,  '14:32:05', 36.9, 96, 'Good Signal');

-- ---------------------------------------------------------------------------
-- Alerts
-- ---------------------------------------------------------------------------
INSERT INTO alerts (id, baby_id, family, title, detail, meta, raised_at, status) VALUES
  ('alert-care-1', 'NICU-B04-892', 'care',      'High moisture level',     'Check diaper and skin integrity.',  'Smart Diaper · NICU-B04-892', '14:32:10', 'active'),
  ('alert-tech-1', 'NICU-B04-892', 'technical', 'Garment connection lost', 'BLE disconnected · check sensor range.', 'Low battery: 18% at last connection', '14:30:42', 'active');

-- ---------------------------------------------------------------------------
-- Care records & moisture points
-- ---------------------------------------------------------------------------
INSERT INTO care_records (id, baby_id, diaper_changed, diaper_checked, skin_inspected, saved_at, saved_by) VALUES
  ('care-1', 'NICU-B04-892', true, true, true, '13:10:00', 'Dr. Claire Vance');

INSERT INTO moisture_points (id, baby_id, t, relative_moisture, marker, marker_label) VALUES
  ('mp-1',    'NICU-B04-892', '14:32', 18, NULL, NULL),
  ('mp-2',    'NICU-B04-892', '18:00', 21, NULL, NULL),
  ('mp-3',    'NICU-B04-892', '21:30', 24, NULL, NULL),
  ('mp-4',    'NICU-B04-892', '01:00', 19, NULL, NULL),
  ('mp-5',    'NICU-B04-892', '04:30', 22, NULL, NULL),
  ('mp-6',    'NICU-B04-892', '08:00', 28, NULL, NULL),
  ('mp-7',    'NICU-B04-892', '11:30', 34, NULL, NULL),
  ('mp-8',    'NICU-B04-892', '13:10', 16, 'changed',  '13:10 Changed'),
  ('mp-9',    'NICU-B04-892', '13:50', 25, NULL, NULL),
  ('mp-10',   'NICU-B04-892', '14:28', 66, 'humidity', '14:28 Humidity detected'),
  ('mp-11',   'NICU-B04-892', '14:32', 88, 'alert',    '14:32 Alert sent'),
  ('mp-b2-1', 'NICU-B02-415', '14:32', 16, NULL, NULL),
  ('mp-b2-2', 'NICU-B02-415', '22:00', 20, NULL, NULL),
  ('mp-b2-3', 'NICU-B02-415', '06:00', 18, NULL, NULL),
  ('mp-b2-4', 'NICU-B02-415', '11:45', 15, 'changed',  '11:45 Changed'),
  ('mp-b2-5', 'NICU-B02-415', '14:32', 19, NULL, NULL),
  ('mp-b3-1', 'NICU-B07-206', '14:32', 14, NULL, NULL),
  ('mp-b3-2', 'NICU-B07-206', '02:00', 22, NULL, NULL),
  ('mp-b3-3', 'NICU-B07-206', '12:20', 17, 'changed',  '12:20 Changed'),
  ('mp-b3-4', 'NICU-B07-206', '14:32', 20, NULL, NULL);

-- ---------------------------------------------------------------------------
-- Parent app
-- ---------------------------------------------------------------------------
INSERT INTO parent_accounts (id, name, email, phone, role, shared_caregivers) VALUES
  ('parent-maya', 'Maya Morgan', 'maya.morgan@email.com', '+1 415 555 0123', 'Parent', 'You and Alex');

INSERT INTO parent_babies (id, name, age_months, age_subtitle, birth_date_label, diaper_connected, diaper_battery_pct, moisture_detected, moisture_detected_at, last_changed_at, last_changed_ago, diaper_changes_today, feeds_today, sleep_today_label) VALUES
  ('baby-noah', 'Noah', 3, '3 months · Your little one',  'Born 1 February',    true, 86, true,  '9:38 AM', '7:30 AM', '2h 11m ago', 3, 2, '10h 20m'),
  ('baby-aria', 'Aria', 8, '8 months · Sibling profile', 'Born 12 September',  true, 92, false, '',        '8:15 AM', '1h 26m ago', 2, 3, '11h 05m');

INSERT INTO diaper_logs (id, baby_id, type, time_label, skin_checked, notes, logged_by) VALUES
  ('dl-1', 'baby-noah', 'Wet', '7:30 AM', true, NULL, 'Logged by you');

INSERT INTO feed_logs (id, baby_id, time_label, amount_ml, method) VALUES
  ('fl-1', 'baby-noah', '7:05 AM', 120, 'Bottle feed');

INSERT INTO sleep_logs (id, baby_id, title, time_label, duration_label) VALUES
  ('sl-1', 'baby-noah', 'Woke up from a nap', '6:45 AM', '2h 10m');

INSERT INTO parent_notifications (id, baby_id, family, title, body, time_label, grp, unread, icon) VALUES
  ('pn-1', 'baby-noah', 'care',   'A fresh start for Noah',     'Moisture was detected. A little diaper check may be needed.', '9:38 AM',              'TODAY',   true,  'diaper'),
  ('pn-2', 'baby-noah', 'care',   'Your weekly recap is ready', 'See the little moments you logged together this week.',       '8:00 AM',              'TODAY',   true,  'book'),
  ('pn-3', 'baby-noah', 'device', 'You’re connected',           'Noah’s diaper sensor is paired and ready for everyday care.', 'Yesterday · 6:25 PM',  'EARLIER', false, 'bluetooth');

COMMIT;
