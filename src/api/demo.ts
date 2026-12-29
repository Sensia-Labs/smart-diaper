// ---------------------------------------------------------------------------
// CINI demo data layer
// ---------------------------------------------------------------------------
// A complete, browser-only version of the CINI API used when no backend is
// configured. Everything is stored in localStorage so the parent app and the
// NICU workspace are fully usable without PostgreSQL or the Express server.
//
// IMPORTANT: this is sample data for demos only. Credentials are stored in
// plain text inside the browser, so demo mode must never hold real patient or
// clinical information.
// ---------------------------------------------------------------------------
import type {
  AlertItem,
  Baby,
  CareRecord,
  DiaperDevice,
  DiaperLog,
  FeedLog,
  GarmentDevice,
  MoisturePoint,
  ParentAccount,
  ParentBaby,
  ParentNotification,
  SleepLog,
  StaffUser,
  AdminOverview,
  AdminProfile,
  AdminStats,
  AdminUser,
  Colleague,
  NewStaffInput,
  StaffVerification,
  StatsPeriod,
  VerificationRequestInput,
} from '../types/cini';

export const DEMO_ACCOUNTS = {
  staff: {
    identifier: 'claire.vance@hospital.org',
    phone: '+1 555 010 1000',
    password: 'Staff@123',
    name: 'Dr. Claire Vance',
    role: 'NICU Charge Nurse',
  },
  admin: {
    email: 'admin@cini.health',
    password: 'Admin@123',
    name: 'Hospital Admin',
  },
  parent: {
    email: 'parent@cini.health',
    password: 'Parent@123',
    name: 'Maya Thompson',
    role: 'Parent',
  },
} as const;

// Who did it, by account: names are not unique.
interface DemoAlert extends AlertItem { acknowledgedById?: string }
interface DemoCare extends CareRecord { savedById?: string }

interface DemoStaff extends StaffUser {
  password: string;
  babyIds: string[];
  createdAt?: string;
  lastSignInAt?: string;
}

interface DemoParent extends ParentAccount {
  password: string;
  lastSignInAt?: string;
  verifiedAt?: string;
}

interface DemoParentBaby extends ParentBaby {
  accountId: string;
}

interface DemoAdmin extends AdminUser {
  password: string;
  location?: string;
  createdAt?: string;
  lastSignInAt?: string;
}

interface DemoDatabase {
  version: number;
  admins?: DemoAdmin[];
  staff: DemoStaff[];
  babies: Baby[];
  diapers: DiaperDevice[];
  garments: GarmentDevice[];
  alerts: DemoAlert[];
  careRecords: DemoCare[];
  moisturePoints: MoisturePoint[];
  parentAccounts: DemoParent[];
  parentBabies: DemoParentBaby[];
  diaperLogs: DiaperLog[];
  feedLogs: FeedLog[];
  sleepLogs: SleepLog[];
  notifications: ParentNotification[];
}

const STORAGE_KEY = 'cini-smart-diaper:demo:v1';
const DB_VERSION = 2;

let cachedDb: DemoDatabase | null = null;

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function now24(): string {
  return new Date().toTimeString().slice(0, 8);
}

function now12(): string {
  return new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function addDurationLabels(current: string, extra: string): string {
  const toMinutes = (label: string): number => {
    const hours = /(\d+)\s*h/i.exec(label);
    const minutes = /(\d+)\s*m/i.exec(label);
    return (hours ? Number(hours[1]) * 60 : 0) + (minutes ? Number(minutes[1]) : 0);
  };
  const total = toMinutes(current) + toMinutes(extra);
  if (!total) return current || extra;
  return `${Math.floor(total / 60)}h ${total % 60}m`;
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

const MIN = 60_000;
const ago = (minutes: number): string => new Date(Date.now() - minutes * MIN).toISOString();
const label = (iso: string): string => new Date(iso).toTimeString().slice(0, 8);

const noVerification = (): StaffVerification => ({
  status: 'none', verifiedAt: null, requestedAt: null, professionalId: '', department: '', message: '', rejectReason: '',
});

/** One point every ten minutes along a few [minutes ago, moisture] marks, like a real sensor. */
function curve(babyId: string, marks: [number, number, MoisturePoint['marker']?][]): MoisturePoint[] {
  const names = { humidity: 'Humidity noted', alert: 'Alert raised', changed: 'Changed' };
  const out: MoisturePoint[] = [];
  const add = (minutes: number, value: number, marker?: MoisturePoint['marker']) => {
    const createdAt = ago(minutes);
    const t = label(createdAt).slice(0, 5);
    out.push({ id: `mp-${babyId}-${out.length}`, babyId, t, createdAt, relativeMoisture: Math.round(value), marker, markerLabel: marker && `${t} ${names[marker]}` });
  };
  marks.forEach(([m, v, marker], i) => {
    add(m, v, marker);
    const next = marks[i + 1];
    if (!next || next[2] === 'changed') return;
    for (let k = m - 10; k > next[0] + 2; k -= 10) add(k, v + ((next[1] - v) * (m - k)) / (m - next[0]) + Math.sin(k) * 1.2);
  });
  return out;
}

/** Past weeks of alerts and care, so the history and the statistics have something to show. */
function pastActivity(babies: string[], staffId: string, by: string): { alerts: AlertItem[]; careRecords: CareRecord[] } {
  const alerts: AlertItem[] = [];
  const careRecords: CareRecord[] = [];
  babies.forEach((babyId, b) => {
    for (let day = 1; day < 60; day++) {
      const wet = 1 + ((day * 7 + b * 3) % 4);
      for (let i = 0; i < wet; i++) {
        const raised = day * 1440 + i * 310 + b * 45;
        const id = `${babyId}-${day}-${i}`;
        alerts.push({
          id: `alert-${id}`, babyId, family: 'care', kind: 'humidity', title: 'High moisture detected',
          detail: 'The smart diaper reports high moisture. Check and change the diaper if needed.', meta: `Smart Diaper · ${babyId}`,
          status: 'resolved', createdAt: ago(raised), raisedAt: label(ago(raised)), acknowledgedBy: by, acknowledgedById: staffId,
          acknowledgedTs: ago(raised - 2 - (day % 6)), acknowledgedAt: label(ago(raised - 4)), resolvedTs: ago(raised - 14), resolvedAt: label(ago(raised - 14)),
        } as DemoAlert);
        careRecords.push({ id: `care-${id}`, babyId, diaperChanged: true, diaperChecked: true, skinInspected: i % 2 === 0, savedBy: by, savedById: staffId, createdAt: ago(raised - 14), savedAt: label(ago(raised - 14)) } as DemoCare);
      }
      if ((day + b) % 9 === 0) {
        const raised = day * 1440 + 700;
        alerts.push({
          id: `alert-off-${babyId}-${day}`, babyId, family: 'technical', kind: 'offline', title: 'Smart diaper sensor offline',
          detail: 'The smart diaper sensor stopped sending readings. Check that it is in place and in range.', meta: `Smart Diaper · ${babyId}`,
          status: 'resolved', createdAt: ago(raised), raisedAt: label(ago(raised)), resolvedTs: ago(raised - 40), resolvedAt: label(ago(raised - 40)),
        });
      }
    }
  });
  return { alerts, careRecords };
}

function createDatabase(): DemoDatabase {
  const staffId = 'staff-demo';
  const parentId = 'parent-demo';
  const parentBabyId = 'baby-demo';

  const babyA = 'NICU-B04-892';
  const babyB = 'NICU-B07-318';
  const babyC = 'NICU-B11-704';

  const pointsA = curve(babyA, [[1440, 22], [1000, 30], [700, 26], [400, 38], [270, 52], [195, 70, 'alert'], [170, 0, 'changed'], [168, 12], [60, 31], [30, 41], [6, 84, 'alert'], [1, 80]]);
  const pointsB = curve(babyB, [[1440, 18], [900, 24], [420, 40], [215, 62, 'alert'], [200, 0, 'changed'], [198, 10], [90, 19], [1, 22]]);
  const pointsC = curve(babyC, [[1440, 19], [900, 22], [600, 18], [320, 21]]);
  const past = pastActivity([babyA, babyB, babyC], staffId, DEMO_ACCOUNTS.staff.name);

  return {
    version: DB_VERSION,
    staff: [
      {
        id: staffId,
        name: DEMO_ACCOUNTS.staff.name,
        email: DEMO_ACCOUNTS.staff.identifier,
        phone: DEMO_ACCOUNTS.staff.phone,
        role: DEMO_ACCOUNTS.staff.role,
        password: DEMO_ACCOUNTS.staff.password,
        babyIds: [babyA, babyB, babyC],
        createdAt: ago(80 * 1440),
        verification: { ...noVerification(), status: 'approved', verifiedAt: ago(79 * 1440), requestedAt: ago(80 * 1440), professionalId: 'RN-448120', department: 'NICU, ward B' },
      },
      {
        id: 'staff-demo-2',
        name: 'Noah Petit',
        email: 'noah.petit@hospital.org',
        phone: '',
        role: 'NICU Nurse',
        password: uid('locked'),
        babyIds: [],
        createdAt: ago(1500),
        verification: { ...noVerification(), status: 'pending', requestedAt: ago(1440), professionalId: 'RN-559031', department: 'NICU, ward A', message: 'I started on the night team this week.' },
      },
    ],
    babies: [
      { id: babyA, gestationalAge: { weeks: 29, days: 4 }, authorizedStaffIds: [staffId] },
      { id: babyB, gestationalAge: { weeks: 32, days: 2 }, authorizedStaffIds: [staffId] },
      { id: babyC, gestationalAge: { weeks: 35, days: 0 }, authorizedStaffIds: [staffId] },
    ],
    diapers: [
      {
        id: 'SD-0892',
        babyId: babyA,
        batteryPct: 94,
        bleRssiDbm: -58,
        connected: true,
        lastReadingAt: ago(1),
        lastSync: label(ago(1)),
        moistureLevel: 'high',
        moisturePct: 80,
        lastDetectedAt: label(ago(6)),
      },
      {
        id: 'SD-0318',
        babyId: babyB,
        batteryPct: 76,
        bleRssiDbm: -64,
        connected: true,
        lastReadingAt: ago(1),
        lastSync: label(ago(1)),
        moistureLevel: 'dry',
        moisturePct: 22,
        lastDetectedAt: label(ago(215)),
      },
      {
        id: 'SD-0704',
        babyId: babyC,
        batteryPct: 8,
        bleRssiDbm: null,
        connected: false,
        lastReadingAt: ago(320),
        lastSync: label(ago(320)),
        moistureLevel: 'dry',
        moisturePct: 21,
        lastDetectedAt: '',
      },
    ],
    garments: [
      {
        id: 'SG-0892',
        babyId: babyA,
        batteryPct: 84,
        connected: true,
        lastSeen: label(ago(1)),
        tempC: 36.8,
        spo2: 97,
        signalQuality: 'Good Signal',
      },
      {
        id: 'SG-0318',
        babyId: babyB,
        batteryPct: 91,
        connected: true,
        lastSeen: label(ago(1)),
        tempC: 37.0,
        spo2: 98,
        signalQuality: 'Good Signal',
      },
      {
        id: 'SG-0704',
        babyId: babyC,
        batteryPct: 12,
        connected: false,
        lastSeen: label(ago(322)),
        tempC: 36.6,
        spo2: 96,
        signalQuality: 'No Signal',
      },
    ],
    alerts: [
      {
        id: 'alert-care-892-2',
        babyId: babyA,
        family: 'care',
        title: 'High moisture detected',
        detail:
          'The smart diaper reported high moisture for this baby. Perform a bedside check and confirm care.',
        meta: `Smart Diaper · ${babyA}`,
        raisedAt: label(ago(6)),
        createdAt: ago(6),
        kind: 'humidity',
        status: 'active',
      },
      {
        id: 'alert-tech-704-1',
        babyId: babyC,
        family: 'technical',
        title: 'Sensor connection lost',
        detail:
          `The smart garment has not synced since ${label(ago(322)).slice(0, 5)}. Check the sensor and re-pair at the bedside.`,
        meta: `Smart Garment · ${babyC}`,
        raisedAt: label(ago(315)),
        createdAt: ago(315),
        status: 'active',
      },
      {
        id: 'alert-care-892-1',
        babyId: babyA,
        family: 'care',
        title: 'Moisture detected',
        detail: 'Moisture reached the set care threshold. A diaper change was recorded.',
        meta: `Smart Diaper · ${babyA}`,
        raisedAt: label(ago(195)),
        createdAt: ago(195),
        kind: 'humidity',
        status: 'resolved',
        acknowledgedBy: DEMO_ACCOUNTS.staff.name,
        acknowledgedAt: label(ago(191)),
        acknowledgedTs: ago(191),
        acknowledgedById: staffId,
        resolvedAt: label(ago(170)),
        resolvedTs: ago(170),
      },
      {
        id: 'alert-care-318-1',
        babyId: babyB,
        family: 'care',
        title: 'Moisture detected',
        detail: 'Moisture reached the set care threshold. A diaper change was recorded.',
        meta: `Smart Diaper · ${babyB}`,
        raisedAt: label(ago(215)),
        createdAt: ago(215),
        kind: 'humidity',
        status: 'resolved',
        acknowledgedBy: DEMO_ACCOUNTS.staff.name,
        acknowledgedAt: label(ago(211)),
        acknowledgedTs: ago(211),
        acknowledgedById: staffId,
        resolvedAt: label(ago(200)),
        resolvedTs: ago(200),
      },
      ...past.alerts,
    ],
    careRecords: [
      {
        id: 'care-demo-2',
        babyId: babyB,
        diaperChanged: true,
        diaperChecked: true,
        skinInspected: true,
        savedAt: label(ago(200)),
        createdAt: ago(200),
        savedById: staffId,
        savedBy: DEMO_ACCOUNTS.staff.name,
      },
      {
        id: 'care-demo-1',
        babyId: babyA,
        diaperChanged: true,
        diaperChecked: true,
        skinInspected: true,
        savedAt: label(ago(170)),
        createdAt: ago(170),
        savedById: staffId,
        savedBy: DEMO_ACCOUNTS.staff.name,
      },
      ...past.careRecords,
    ],
    moisturePoints: [...pointsA, ...pointsB, ...pointsC],
    parentAccounts: [
      {
        id: parentId,
        name: DEMO_ACCOUNTS.parent.name,
        email: DEMO_ACCOUNTS.parent.email,
        phone: '+1 555 010 2000',
        role: DEMO_ACCOUNTS.parent.role,
        sharedCaregivers: 'Daniel Thompson',
        createdAt: new Date().toISOString(),
        password: DEMO_ACCOUNTS.parent.password,
      },
    ],
    parentBabies: [
      {
        id: parentBabyId,
        accountId: parentId,
        name: 'Noah',
        ageMonths: 3,
        ageSubtitle: '3 months · Your little one',
        birthDateLabel: 'Born 1 February',
        diaperConnected: true,
        diaperBatteryPct: 82,
        moistureDetected: true,
        moistureDetectedAt: '9:41 AM',
        lastChangedAt: '9:40 AM',
        lastChangedAgo: 'Just now',
        diaperChangesToday: 4,
        feedsToday: 4,
        sleepTodayLabel: '4h 25m',
      },
    ],
    diaperLogs: [
      {
        id: 'dl-demo-1',
        babyId: parentBabyId,
        type: 'Wet',
        timeLabel: '9:40 AM',
        skinChecked: true,
        notes: 'Skin looked comfortable.',
        loggedBy: 'Logged by you',
      },
      {
        id: 'dl-demo-2',
        babyId: parentBabyId,
        type: 'Dirty',
        timeLabel: '7:25 AM',
        skinChecked: true,
        loggedBy: 'Logged by you',
      },
      {
        id: 'dl-demo-3',
        babyId: parentBabyId,
        type: 'Wet',
        timeLabel: '2:15 AM',
        skinChecked: true,
        loggedBy: 'Logged by you',
      },
      {
        id: 'dl-demo-4',
        babyId: parentBabyId,
        type: 'Wet',
        timeLabel: 'Yesterday, 11:50 PM',
        skinChecked: false,
        loggedBy: 'Logged by you',
      },
    ],
    feedLogs: [
      {
        id: 'fl-demo-1',
        babyId: parentBabyId,
        timeLabel: '9:55 AM',
        amountMl: 120,
        method: 'Bottle feed',
      },
      {
        id: 'fl-demo-2',
        babyId: parentBabyId,
        timeLabel: '8:15 AM',
        amountMl: 110,
        method: 'Bottle feed',
      },
      {
        id: 'fl-demo-3',
        babyId: parentBabyId,
        timeLabel: '6:30 AM',
        amountMl: 100,
        method: 'Bottle feed',
      },
      {
        id: 'fl-demo-4',
        babyId: parentBabyId,
        timeLabel: '3:10 AM',
        amountMl: 90,
        method: 'Bottle feed',
      },
    ],
    sleepLogs: [
      {
        id: 'sl-demo-1',
        babyId: parentBabyId,
        title: 'Woke up from a nap',
        timeLabel: '9:20 AM',
        durationLabel: '45 minutes',
      },
      {
        id: 'sl-demo-2',
        babyId: parentBabyId,
        title: 'Woke up from a nap',
        timeLabel: '7:00 AM',
        durationLabel: '1h 30m',
      },
      {
        id: 'sl-demo-3',
        babyId: parentBabyId,
        title: 'Woke up from a nap',
        timeLabel: '1:45 AM',
        durationLabel: '2h 10m',
      },
    ],
    notifications: [
      {
        id: 'pn-demo-1',
        babyId: parentBabyId,
        family: 'care',
        title: 'Moisture detected',
        body: 'Noah’s diaper sensor detected wetness at 9:41 AM. Check and change when you can.',
        timeLabel: 'Just now',
        group: 'TODAY',
        unread: true,
        icon: 'diaper',
      },
      {
        id: 'pn-demo-2',
        babyId: parentBabyId,
        family: 'device',
        title: 'Sensor connected',
        body: 'The diaper sensor is paired and connected. Battery is at 82%.',
        timeLabel: '8:02 AM',
        group: 'TODAY',
        unread: true,
        icon: 'bluetooth',
      },
      {
        id: 'pn-demo-3',
        babyId: parentBabyId,
        family: 'care',
        title: 'A calm night',
        body: 'No moisture alerts between 11:00 PM and 6:00 AM.',
        timeLabel: '6:00 AM',
        group: 'TODAY',
        unread: false,
        icon: 'book',
      },
      {
        id: 'pn-demo-4',
        babyId: parentBabyId,
        family: 'care',
        title: 'Diaper change logged',
        body: 'A wet diaper change was recorded at 7:25 AM.',
        timeLabel: 'Yesterday',
        group: 'EARLIER',
        unread: false,
        icon: 'book',
      },
    ],
  };
}

function defaultAdmins(): DemoAdmin[] {
  return [{ id: 'admin-demo', name: DEMO_ACCOUNTS.admin.name, email: DEMO_ACCOUNTS.admin.email, password: DEMO_ACCOUNTS.admin.password, location: '', createdAt: new Date().toISOString() }];
}

function adminDb(adminId: string): DemoDatabase {
  const db = loadDb();
  if (!db.admins) db.admins = defaultAdmins();
  if (!db.admins.some((a) => a.id === adminId)) throw new Error('Admin session expired. Sign in again.');
  return db;
}

function loadDb(): DemoDatabase {
  if (cachedDb) return cachedDb;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoDatabase;
      if (parsed && parsed.version === DB_VERSION) {
        cachedDb = parsed;
        // Accounts saved before sign-up dates were tracked: start counting from now.
        if (parsed.parentAccounts.some((acc) => !acc.createdAt)) {
          const now = new Date().toISOString();
          parsed.parentAccounts.forEach((acc) => { acc.createdAt ??= now; });
          persistDb();
        }
        if (parsed.staff.some((m) => !m.createdAt) || parsed.admins?.some((a) => !a.createdAt)) {
          const now = new Date().toISOString();
          parsed.staff.forEach((m) => { m.createdAt ??= now; });
          parsed.admins?.forEach((a) => { a.createdAt ??= now; });
          persistDb();
        }
        return parsed;
      }
    }
  } catch {
    /* Storage can be blocked in private windows; fall back to in-memory data. */
  }
  cachedDb = createDatabase();
  persistDb();
  return cachedDb;
}

function persistDb(): void {
  if (!cachedDb) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cachedDb));
  } catch {
    /* Keep the in-memory copy if storage is unavailable or full. */
  }
}

// ---- Password hashing for the browser demo ------------------------------------
// Passwords typed by users are stored as PBKDF2-SHA256 hashes, never in plain text.
// (The built-in sample accounts start with their public demo password and are
// upgraded to a hash the first time they sign in.)
const PBKDF2_ROUNDS = 120_000;
const toHex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
async function derive(password: string, saltHex: string): Promise<string> {
  const salt = new Uint8Array(saltHex.match(/../g)!.map((h) => parseInt(h, 16)));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  return toHex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PBKDF2_ROUNDS }, key, 256));
}
async function hashDemoPassword(password: string): Promise<string> {
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)).buffer);
  return ['pbkdf2', salt, await derive(password, salt)].join('$');
}
/** Checks a password; upgrades a legacy plain-text value to a hash on success. */
async function checkDemoPassword(holder: { password: string }, password: string): Promise<boolean> {
  const stored = holder.password ?? '';
  if (stored.startsWith('pbkdf2$')) {
    const [, salt, hash] = stored.split('$');
    const candidate = await derive(String(password ?? ''), salt);
    let diff = candidate.length ^ hash.length;
    for (let i = 0; i < Math.min(candidate.length, hash.length); i++) diff |= candidate.charCodeAt(i) ^ hash.charCodeAt(i);
    return diff === 0;
  }
  if (stored !== password) return false;
  holder.password = await hashDemoPassword(password);
  return true;
}

function commit(db: DemoDatabase): void {
  cachedDb = db;
  persistDb();
}

function publicParent(account: DemoParent): ParentAccount {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    phone: account.phone,
    role: account.role,
    sharedCaregivers: account.sharedCaregivers,
    createdAt: account.createdAt,
  };
}

const clean = (v: string, max: number): string => String(v ?? '').replace(/[<>]/g, '').trim().slice(0, max);

function publicStaff(s: DemoStaff): StaffUser {
  return clone({ id: s.id, name: s.name, email: s.email, phone: s.phone, role: s.role, verification: s.verification });
}

/** Same rule as the server: patient data only for a verified account, and only its own babies. */
function staffDb(staffId: string | undefined, babyId?: string): { db: DemoDatabase; me: DemoStaff } {
  const db = loadDb();
  const me = db.staff.find((m) => m.id === staffId);
  if (!me) throw new Error('Staff account not found.');
  if (me.verification.status !== 'approved') throw new Error('Your account must be verified by an administrator first.');
  if (babyId !== undefined && !me.babyIds.includes(babyId)) throw new Error('You are not authorized for this baby.');
  return { db, me };
}

function closeAlerts(db: DemoDatabase, babyId: string, which: (a: DemoAlert) => boolean): void {
  const now = new Date().toISOString();
  db.alerts.forEach((a) => {
    if (a.babyId === babyId && a.status === 'active' && which(a)) Object.assign(a, { status: 'resolved', resolvedTs: now, resolvedAt: label(now) });
  });
}

function openAlert(db: DemoDatabase, babyId: string, kind: 'humidity' | 'offline' | 'battery'): void {
  if (db.alerts.some((a) => a.babyId === babyId && a.kind === kind && a.status === 'active')) return;
  const [family, title, detail] = ({
    humidity: ['care', 'High moisture detected', 'The smart diaper reports high moisture. Check and change the diaper if needed.'],
    offline: ['technical', 'Smart diaper sensor offline', 'The smart diaper sensor stopped sending readings. Check that it is in place and in range.'],
    battery: ['technical', 'Smart diaper battery low', 'The battery of the smart diaper sensor is low. Replace or recharge it soon.'],
  } as const)[kind];
  const createdAt = new Date().toISOString();
  db.alerts.unshift({ id: uid('alert'), babyId, family, kind, title, detail, meta: `Smart Diaper · ${babyId}`, status: 'active', createdAt, raisedAt: label(createdAt) });
}

function publicBaby(baby: DemoParentBaby): ParentBaby {
  const copy: Partial<DemoParentBaby> = { ...baby };
  delete copy.accountId;
  return clone(copy as ParentBaby);
}

function ownedBabyIds(db: DemoDatabase, accountId: string): Set<string> {
  return new Set(db.parentBabies.filter((baby) => baby.accountId === accountId).map((baby) => baby.id));
}

/** Clear demo actions and return to the seeded family and NICU workspace. */
export function resetDemoData(): void {
  cachedDb = null;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
  loadDb();
}

export const demoApi = {
  // ---- Admin ---------------------------------------------------------------
  async signInAdmin(email: string, password: string): Promise<{ admin: AdminUser }> {
    const db = loadDb();
    if (!db.admins) { db.admins = defaultAdmins(); commit(db); }
    const value = String(email ?? '').trim().toLowerCase();
    const admin = db.admins.find((a) => a.email.toLowerCase() === value);
    if (!admin || !(await checkDemoPassword(admin, password))) throw new Error('Invalid email or password.');
    admin.lastSignInAt = new Date().toISOString();
    commit(db);
    return { admin: { id: admin.id, name: admin.name, email: admin.email } };
  },

  async fetchAdminOverview(adminId: string): Promise<AdminOverview> {
    const db = adminDb(adminId);
    return clone({
      staff: db.staff.map(({ password: _p, ...rest }) => rest),
      babies: db.babies.map((b) => {
        const diaper = db.diapers.find((d) => d.babyId === b.id) ?? null;
        return {
          id: b.id,
          gestationalAge: b.gestationalAge,
          authorizedStaffIds: b.authorizedStaffIds,
          diaperId: diaper?.id ?? null,
          diaperConnected: diaper ? diaper.connected : null,
          activeAlerts: db.alerts.filter((a) => a.babyId === b.id && a.status === 'active').length,
        };
      }),
      parents: db.parentAccounts.map((p) => {
        const babies = db.parentBabies.filter((b) => b.accountId === p.id);
        return {
          id: p.id,
          name: p.name,
          email: p.email,
          phone: p.phone,
          sharedCaregivers: p.sharedCaregivers,
          createdAt: p.createdAt ?? null,
          lastSignInAt: p.lastSignInAt ?? null,
          verifiedAt: p.verifiedAt ?? null,
          babyCount: babies.length,
          babies: babies.map((b) => ({ id: b.id, name: b.name, birthDateLabel: b.birthDateLabel, ageSubtitle: b.ageSubtitle, diaperConnected: b.diaperConnected, sensorId: b.sensorId })),
        };
      }),
    });
  },

  async adminSetParentVerified(adminId: string, accountId: string, verified: boolean): Promise<{ ok: boolean }> {
    const db = adminDb(adminId);
    const p = db.parentAccounts.find((x) => x.id === accountId);
    if (!p) throw new Error('Parent account not found.');
    if (verified) p.verifiedAt = new Date().toISOString(); else delete p.verifiedAt;
    commit(db);
    return { ok: true };
  },

  async fetchAdminProfile(adminId: string): Promise<AdminProfile> {
    const db = adminDb(adminId);
    const a = db.admins!.find((x) => x.id === adminId)!;
    return { id: a.id, name: a.name, email: a.email, location: a.location ?? '', createdAt: a.createdAt ?? new Date().toISOString(), lastSignInAt: a.lastSignInAt ?? null };
  },

  async updateAdminProfile(adminId: string, input: { name: string; location: string }): Promise<AdminProfile> {
    const db = adminDb(adminId);
    const a = db.admins!.find((x) => x.id === adminId)!;
    const name = input.name.replace(/[<>]/g, '').trim().slice(0, 80);
    if (!name) throw new Error('Name is required.');
    a.name = name;
    a.location = input.location.replace(/[<>]/g, '').trim().slice(0, 120);
    commit(db);
    return this.fetchAdminProfile(adminId);
  },

  async adminSetStaffVerification(adminId: string, staffId: string, action: 'approve' | 'reject' | 'revoke', reason = ''): Promise<{ ok: boolean }> {
    const db = adminDb(adminId);
    const member = db.staff.find((m) => m.id === staffId);
    if (!member || member.verification.status !== (action === 'revoke' ? 'approved' : 'pending')) throw new Error('This request has already been handled.');
    const approved = action === 'approve';
    member.verification = {
      ...member.verification,
      status: approved ? 'approved' : 'rejected',
      verifiedAt: approved ? new Date().toISOString() : null,
      rejectReason: approved ? '' : clean(reason, 300),
    };
    commit(db);
    return { ok: true };
  },

  async fetchAdminStats(adminId: string, days: StatsPeriod): Promise<AdminStats> {
    const db = adminDb(adminId);
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (days - 1));
    const inPeriod = (iso?: string | null) => Boolean(iso && new Date(iso) >= start);
    const real = <T extends { babyId: string }>(list: T[]) => list.filter((x) => !x.babyId.startsWith('TEST-'));
    const n = (list: unknown[]) => list.length;
    const babies = db.babies.filter((b) => !b.id.startsWith('TEST-'));
    const verified = db.staff.filter((s) => s.verification.status === 'approved');
    const pending = n(db.staff.filter((s) => s.verification.status === 'pending'));
    const alerts = real(db.alerts).filter((a) => inPeriod(a.createdAt));
    const care = real(db.careRecords).filter((c) => inPeriod(c.createdAt));
    const sensor = (id: string) => db.diapers.find((d) => d.babyId === id);
    const sensors = babies.map((b) => sensor(b.id));
    const weeks = babies.map((b) => b.gestationalAge.weeks);
    const waits = alerts.filter((a) => a.acknowledgedTs).map((a) => (Date.parse(a.acknowledgedTs!) - Date.parse(a.createdAt!)) / MIN).sort((x, y) => x - y);
    const mid = Math.floor(waits.length / 2);
    const median = waits.length ? (waits.length % 2 ? waits[mid] : (waits[mid - 1] + waits[mid]) / 2) : null;
    const dayKey = (v: Date) => `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, '0')}-${String(v.getDate()).padStart(2, '0')}`;
    const onDay = (day: string) => (x: { createdAt?: string | null }) => Boolean(x.createdAt) && dayKey(new Date(x.createdAt!)) === day;
    return {
      days,
      staff: { total: n(db.staff), verified: n(verified), pending, unverified: n(db.staff) - n(verified) - pending, active: n(db.staff.filter((s) => inPeriod(s.lastSignInAt))), new: n(db.staff.filter((s) => inPeriod(s.createdAt))) },
      parents: { total: n(db.parentAccounts), verified: n(db.parentAccounts.filter((p) => p.verifiedAt)), active: n(db.parentAccounts.filter((p) => inPeriod(p.lastSignInAt))), new: n(db.parentAccounts.filter((p) => inPeriod(p.createdAt))), babies: n(db.parentBabies), sensors: n(db.parentBabies.filter((b) => b.diaperConnected)) },
      babies: {
        total: n(babies), test: n(db.babies) - n(babies), new: 0,
        withoutStaff: n(babies.filter((b) => !b.authorizedStaffIds.some((id) => verified.some((s) => s.id === id)))),
        byTerm: { extremely: n(weeks.filter((w) => w < 28)), very: n(weeks.filter((w) => w >= 28 && w < 32)), moderate: n(weeks.filter((w) => w >= 32 && w < 37)), term: n(weeks.filter((w) => w >= 37)) },
      },
      sensors: {
        online: n(sensors.filter((d) => d?.connected)), offline: n(sensors.filter((d) => d && !d.connected && d.lastReadingAt)),
        waiting: n(sensors.filter((d) => d && !d.lastReadingAt)), none: n(sensors.filter((d) => !d)),
        lowBattery: n(sensors.filter((d) => d?.batteryPct != null && d.batteryPct <= 20)),
      },
      alerts: {
        total: n(alerts), care: n(alerts.filter((a) => a.family === 'care')), technical: n(alerts.filter((a) => a.family === 'technical')),
        resolved: n(alerts.filter((a) => a.status === 'resolved')),
        acknowledged: n(alerts.filter((a) => a.status === 'active' && a.acknowledgedBy)), unanswered: n(alerts.filter((a) => a.status === 'active' && !a.acknowledgedBy)),
        activeNow: n(real(db.alerts).filter((a) => a.status === 'active')), medianAckMinutes: median == null ? null : Math.round(median * 10) / 10,
      },
      care: { total: n(care), changed: n(care.filter((c) => c.diaperChanged)), checked: n(care.filter((c) => c.diaperChecked)), skin: n(care.filter((c) => c.skinInspected)) },
      family: { diapers: n(db.diaperLogs), feeds: n(db.feedLogs), sleeps: n(db.sleepLogs) },
      series: Array.from({ length: days }, (_, i) => {
        const date = new Date(start);
        date.setDate(date.getDate() + i);
        const day = dayKey(date);
        const on = onDay(day);
        const last = i === days - 1;
        return {
          day,
          careAlerts: n(alerts.filter((a) => a.family === 'care' && on(a))), technicalAlerts: n(alerts.filter((a) => a.family === 'technical' && on(a))),
          careRecords: n(care.filter(on)), familyLogs: last ? n(db.diaperLogs) + n(db.feedLogs) + n(db.sleepLogs) : 0,
          newStaff: n(db.staff.filter(on)), newParents: n(db.parentAccounts.filter(on)),
        };
      }),
      staffActivity: verified.map((s) => ({
        id: s.id, name: s.name, role: s.role, lastSignInAt: s.lastSignInAt ?? null, babies: n(s.babyIds.filter((id) => !id.startsWith('TEST-'))),
        careRecords: n(care.filter((c) => c.savedById === s.id)),
        acknowledged: n(real(db.alerts).filter((a) => a.acknowledgedById === s.id && inPeriod(a.acknowledgedTs))),
      })).sort((x, y) => y.careRecords - x.careRecords),
    };
  },

  async adminSetStaffBabies(adminId: string, staffId: string, babyIds: string[]): Promise<{ ok: boolean }> {
    const db = adminDb(adminId);
    const member = db.staff.find((m) => m.id === staffId);
    if (!member) throw new Error('Staff member not found.');
    if (member.verification.status !== 'approved') throw new Error('Verify this account before giving access to a baby.');
    const valid = babyIds.filter((id) => db.babies.some((b) => b.id === id));
    member.babyIds = valid;
    for (const baby of db.babies) {
      const has = baby.authorizedStaffIds.includes(staffId);
      const want = valid.includes(baby.id);
      if (want && !has) baby.authorizedStaffIds.push(staffId);
      if (!want && has) baby.authorizedStaffIds = baby.authorizedStaffIds.filter((id) => id !== staffId);
    }
    commit(db);
    return { ok: true };
  },

  async adminDeleteStaff(adminId: string, staffId: string): Promise<{ ok: boolean }> {
    const db = adminDb(adminId);
    if (!db.staff.some((m) => m.id === staffId)) throw new Error('Staff member not found.');
    db.staff = db.staff.filter((m) => m.id !== staffId);
    for (const baby of db.babies) baby.authorizedStaffIds = baby.authorizedStaffIds.filter((id) => id !== staffId);
    commit(db);
    return { ok: true };
  },

  // ---- Auth ----------------------------------------------------------------
  async signInStaff(identifier: string, password: string): Promise<{ user: StaffUser }> {
    const db = loadDb();
    const value = String(identifier ?? '').trim().toLowerCase();
    const staff = db.staff.find(
      (member) => member.email.toLowerCase() === value || member.phone.toLowerCase() === value,
    );
    if (!staff || !(await checkDemoPassword(staff, password))) {
      throw new Error('Invalid email/phone or password.');
    }
    staff.lastSignInAt = new Date().toISOString();
    commit(db);
    return { user: publicStaff(staff) };
  },

  async signUpStaff(input: NewStaffInput): Promise<{ user: StaffUser }> {
    const db = loadDb();
    const email = input.email.trim().toLowerCase();
    const name = clean(input.name, 80);
    const phone = clean(input.phone, 30);
    if (!name) throw new Error('Please enter your name.');
    if (!email.includes('@')) throw new Error('Please enter a valid email address.');
    if (input.password.length < 10 || !/[A-Za-z]/.test(input.password) || !/[0-9]/.test(input.password)) throw new Error('Password must be at least 10 characters and contain letters and numbers.');
    if (db.staff.some((m) => m.email.toLowerCase() === email || (phone && m.phone === phone))) {
      throw new Error('We could not create an account with these details. If you already have one, sign in instead.');
    }
    const now = new Date().toISOString();
    const staff: DemoStaff = {
      id: uid('staff'), name, email, phone, role: clean(input.role, 60) || 'NICU Nurse', password: await hashDemoPassword(input.password),
      babyIds: [], createdAt: now, lastSignInAt: now, verification: noVerification(),
    };
    db.staff.push(staff);
    commit(db);
    return { user: publicStaff(staff) };
  },

  async signUpParent(
    name: string,
    email: string,
    password: string,
  ): Promise<{ account: ParentAccount }> {
    const db = loadDb();
    const normalizedEmail = String(email ?? '').trim().toLowerCase();
    const safeName = String(name ?? '').trim();
    if (!safeName) throw new Error('Please enter your name.');
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      throw new Error('Please enter a valid email address.');
    }
    const pw = String(password ?? '');
    if (pw.length < 10 || !/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) {
      throw new Error('Password must be at least 10 characters and contain letters and numbers.');
    }
    if (db.parentAccounts.some((account) => account.email.toLowerCase() === normalizedEmail)) {
      throw new Error('An account with that email already exists.');
    }
    const account: DemoParent = {
      id: uid('parent'),
      name: safeName,
      email: normalizedEmail,
      phone: '',
      role: 'Parent',
      sharedCaregivers: '',
      createdAt: new Date().toISOString(),
      password: await hashDemoPassword(password),
    };
    db.parentAccounts.push(account);
    commit(db);
    return { account: publicParent(account) };
  },

  async signInParent(email: string, password: string): Promise<{ account: ParentAccount }> {
    const db = loadDb();
    const normalizedEmail = String(email ?? '').trim().toLowerCase();
    const account = db.parentAccounts.find(
      (candidate) => candidate.email.toLowerCase() === normalizedEmail,
    );
    if (!account || !(await checkDemoPassword(account, password))) {
      throw new Error('Invalid email or password.');
    }
    account.lastSignInAt = new Date().toISOString();
    commit(db);
    return { account: publicParent(account) };
  },

  // ---- Bootstraps ----------------------------------------------------------
  async fetchStaffBootstrap(staffId: string) {
    const db = loadDb();
    const staff = db.staff.find((member) => member.id === staffId);
    if (!staff) throw new Error('Staff account not found.');
    const verified = staff.verification.status === 'approved';
    const allowed = new Set(verified ? staff.babyIds : []);
    const mine = <T extends { babyId: string }>(list: T[]) => list.filter((x) => allowed.has(x.babyId));
    const newest = (a: { createdAt?: string | null }, b: { createdAt?: string | null }) => ((a.createdAt ?? '') < (b.createdAt ?? '') ? 1 : -1);
    const colleagues: Colleague[] = verified ? db.staff.filter((m) => m.verification.status === 'approved').map(({ id, name, role }) => ({ id, name, role })) : [];
    return clone({
      user: publicStaff(staff),
      colleagues,
      babies: db.babies.filter((baby) => allowed.has(baby.id)),
      diapers: mine(db.diapers),
      garments: mine(db.garments),
      alerts: mine(db.alerts).sort(newest) as AlertItem[],
      careRecords: mine(db.careRecords).sort(newest) as CareRecord[],
      moisturePoints: mine(db.moisturePoints).sort((a, b) => newest(b, a)),
    });
  },

  async fetchParentBootstrap(accountId: string) {
    const db = loadDb();
    const account = db.parentAccounts.find((candidate) => candidate.id === accountId);
    if (!account) {
      return { account: null, babies: [], diaperLogs: [], feedLogs: [], sleepLogs: [], notifications: [] };
    }
    const owned = ownedBabyIds(db, accountId);
    const babies = db.parentBabies.filter((baby) => owned.has(baby.id));
    return {
      account: publicParent(account),
      babies: babies.map(publicBaby),
      diaperLogs: clone(db.diaperLogs.filter((entry) => owned.has(entry.babyId))),
      feedLogs: clone(db.feedLogs.filter((entry) => owned.has(entry.babyId))),
      sleepLogs: clone(db.sleepLogs.filter((entry) => owned.has(entry.babyId))),
      notifications: clone(db.notifications.filter((entry) => owned.has(entry.babyId))),
    };
  },

  // ---- Staff actions -------------------------------------------------------
  async requestStaffVerification(staffId: string, input: VerificationRequestInput): Promise<{ user: StaffUser }> {
    const db = loadDb();
    const me = db.staff.find((m) => m.id === staffId);
    if (!me) throw new Error('Staff account not found.');
    if (me.verification.status !== 'none' && me.verification.status !== 'rejected') throw new Error('Your request has already been sent.');
    const professionalId = clean(input.professionalId, 60);
    const department = clean(input.department, 120);
    if (!professionalId) throw new Error('Your professional ID is required.');
    if (!department) throw new Error('Your unit is required.');
    me.role = clean(input.role, 60) || me.role;
    me.verification = { status: 'pending', verifiedAt: null, requestedAt: new Date().toISOString(), professionalId, department, message: clean(input.message, 500), rejectReason: '' };
    commit(db);
    return { user: publicStaff(me) };
  },

  async createNicuBaby(staffId: string, input: { id: string; weeks: number; days: number }): Promise<{ id: string }> {
    const { db, me } = staffDb(staffId);
    const id = input.id.trim().toUpperCase();
    if (!id) throw new Error('Enter a baby ID, for example NICU-B12-450.');
    if (!/^[A-Z0-9-]{3,40}$/.test(id)) throw new Error('Baby IDs use letters, numbers and dashes only.');
    if (!(input.weeks >= 20 && input.weeks <= 45) || !(input.days >= 0 && input.days <= 6)) throw new Error('Gestational age must be 20–45 weeks and 0–6 days.');
    if (db.babies.some((b) => b.id === id)) throw new Error('A baby with that ID already exists. Ask its care team to add you.');
    db.babies.push({ id, gestationalAge: { weeks: input.weeks, days: input.days }, authorizedStaffIds: [me.id] });
    me.babyIds.push(id);
    commit(db);
    return { id };
  },

  async setCareTeamMember(staffId: string, babyId: string, colleagueId: string, member: boolean): Promise<{ ok: boolean }> {
    const { db } = staffDb(staffId, babyId);
    const colleague = db.staff.find((m) => m.id === colleagueId && m.verification.status === 'approved');
    const baby = db.babies.find((b) => b.id === babyId);
    if (!baby || !colleague) throw new Error('Staff member not found.');
    const others = baby.authorizedStaffIds.filter((id) => id !== colleagueId);
    if (!member && !others.length) throw new Error('A baby must keep at least one person in its care team.');
    baby.authorizedStaffIds = member ? [...others, colleagueId] : others;
    colleague.babyIds = [...colleague.babyIds.filter((id) => id !== babyId), ...(member ? [babyId] : [])];
    commit(db);
    return { ok: true };
  },

  async saveReading(staffId: string, input: { babyId: string; sensorId: string; moisturePct: number; batteryPct?: number; simulated?: boolean }): Promise<{ device: DiaperDevice }> {
    const { db } = staffDb(staffId, input.babyId);
    const device = db.diapers.find((d) => d.babyId === input.babyId);
    if (!device) throw new Error('Pair a sensor with this baby first.');
    const level = input.moisturePct >= 60 ? 'high' : 'dry';
    const rising = level === 'high' && device.moistureLevel !== 'high';
    const now = new Date().toISOString();
    const t = label(now).slice(0, 5);
    const last = db.moisturePoints.filter((p) => p.babyId === input.babyId && p.marker !== 'changed').pop();
    if (!last?.createdAt || Date.now() - Date.parse(last.createdAt) > 55_000 || level !== device.moistureLevel) {
      db.moisturePoints.push({ id: uid('mp'), babyId: input.babyId, t, createdAt: now, relativeMoisture: Math.round(input.moisturePct), marker: rising ? 'alert' : undefined, markerLabel: rising ? `${t} Alert raised` : undefined });
    }
    Object.assign(device, { connected: true, lastReadingAt: now, lastSync: label(now), moistureLevel: level, moisturePct: Math.round(input.moisturePct), batteryPct: input.batteryPct ?? device.batteryPct });
    if (rising) { device.lastDetectedAt = label(now); openAlert(db, input.babyId, 'humidity'); }
    closeAlerts(db, input.babyId, (a) => a.kind === 'offline' || (a.kind === 'battery' && (input.batteryPct ?? 0) > 25));
    if (input.batteryPct != null && input.batteryPct <= 20) openAlert(db, input.babyId, 'battery');
    commit(db);
    return { device: clone(device) };
  },

  async sensorDisconnected(staffId: string, babyId: string, lost: boolean): Promise<{ ok: boolean }> {
    const { db } = staffDb(staffId, babyId);
    const device = db.diapers.find((d) => d.babyId === babyId);
    if (device?.connected) {
      device.connected = false;
      if (lost) openAlert(db, babyId, 'offline');
      commit(db);
    }
    return { ok: true };
  },

  async unpairSensor(staffId: string, babyId: string, deviceType: 'diaper' | 'garment'): Promise<{ ok: boolean }> {
    const { db } = staffDb(staffId, babyId);
    if (deviceType === 'diaper') db.diapers = db.diapers.filter((d) => d.babyId !== babyId);
    else db.garments = db.garments.filter((d) => d.babyId !== babyId);
    closeAlerts(db, babyId, (a) => a.family === 'technical' && Boolean(a.kind) === (deviceType === 'diaper'));
    commit(db);
    return { ok: true };
  },

  async acknowledgeAlert(id: string, by: string, staffId?: string): Promise<{ alert: AlertItem }> {
    const found = loadDb().alerts.find((candidate) => candidate.id === id);
    if (!found) throw new Error('Alert not found.');
    const { db } = staffDb(staffId, found.babyId);
    if (!found.acknowledgedBy) {
      const now = new Date().toISOString();
      Object.assign(found, { acknowledgedBy: by, acknowledgedById: staffId, acknowledgedTs: now, acknowledgedAt: label(now) });
      commit(db);
    }
    return { alert: clone(found) };
  },

  async saveCareRecord(input: {
    babyId: string;
    diaperChanged: boolean;
    diaperChecked: boolean;
    skinInspected: boolean;
    savedBy: string;
    staffId?: string;
  }): Promise<{ record: CareRecord }> {
    const { db } = staffDb(input.staffId, input.babyId);
    const savedAt = now24();
    const createdAt = new Date().toISOString();
    const record: DemoCare = {
      id: uid('care'),
      babyId: input.babyId,
      diaperChanged: input.diaperChanged,
      diaperChecked: input.diaperChecked,
      skinInspected: input.skinInspected,
      savedAt,
      savedBy: input.savedBy,
      savedById: input.staffId,
      createdAt,
    };
    db.careRecords.unshift(record);

    if (input.diaperChanged) {
      db.diapers.forEach((device) => {
        if (device.babyId !== input.babyId) return;
        device.moistureLevel = 'dry';
        device.moisturePct = null;
      });
      db.moisturePoints.push({
        id: uid('mp'),
        babyId: input.babyId,
        t: savedAt.slice(0, 5),
        createdAt,
        relativeMoisture: 0,
        marker: 'changed',
        markerLabel: `${savedAt.slice(0, 5)} Changed`,
      });
      closeAlerts(db, input.babyId, (a) => a.family === 'care');
    }
    commit(db);
    return { record: clone(record) };
  },

  async pairOrSwapSensor(input: {
    babyId: string;
    deviceType: 'diaper' | 'garment';
    newSensorId: string;
    staffId?: string;
  }): Promise<{ ok: boolean }> {
    const { db } = staffDb(input.staffId, input.babyId);
    const id = input.newSensorId.trim().toUpperCase();
    const { babyId } = input;
    if (!/^[A-Z0-9-]{3,40}$/.test(id)) throw new Error('Sensor labels use letters, numbers and dashes only.');
    const list: { id: string; babyId: string }[] = input.deviceType === 'diaper' ? db.diapers : db.garments;
    const owner = list.find((d) => d.id === id);
    if (owner && owner.babyId !== babyId) throw new Error(`Sensor ${id} is already paired to another baby.`);
    if (owner) return { ok: true };
    if (input.deviceType === 'diaper') {
      db.diapers = db.diapers.filter((d) => d.babyId !== babyId);
      db.diapers.push({ id, babyId, batteryPct: null, bleRssiDbm: null, connected: false, lastSync: '', lastReadingAt: null, moistureLevel: 'dry', lastDetectedAt: '' });
    } else {
      db.garments = db.garments.filter((d) => d.babyId !== babyId);
      db.garments.push({ id, babyId, batteryPct: null, connected: false, lastSeen: '', tempC: null, spo2: null, signalQuality: '' });
    }
    closeAlerts(db, babyId, (a) => a.family === 'technical' && Boolean(a.kind) === (input.deviceType === 'diaper'));
    commit(db);
    return { ok: true };
  },

  // ---- Parent actions ------------------------------------------------------
  async setParentSensor(accountId: string, babyId: string, connected: boolean, sensorId?: string): Promise<{ baby: ParentBaby }> {
    const db = loadDb();
    const baby = db.parentBabies.find((b) => b.id === babyId && b.accountId === accountId);
    if (!baby) throw new Error('Baby not found.');
    const id = connected ? String(sensorId ?? '').trim().toUpperCase().slice(0, 40) : '';
    const owner = id && db.parentBabies.find((b) => b.accountId === accountId && b.id !== babyId && b.sensorId === id);
    if (owner) throw new Error(`That module already belongs to ${owner.name}. Each child needs their own.`);
    baby.diaperConnected = connected;
    baby.diaperBatteryPct = connected ? 92 : 0;
    baby.sensorId = id;
    commit(db);
    return { baby: publicBaby(baby) };
  },

  async createParentBaby(accountId: string, name: string, birthDateLabel?: string) {
    const db = loadDb();
    const account = db.parentAccounts.find((candidate) => candidate.id === accountId);
    if (!account) throw new Error('Parent account not found.');
    const safeName = String(name ?? '').trim() || 'Baby';
    const label = String(birthDateLabel ?? '').trim();
    const baby: DemoParentBaby = {
      id: uid('baby'),
      accountId,
      name: safeName,
      ageMonths: 0,
      ageSubtitle: `${safeName} · Your little one`,
      birthDateLabel: label,
      diaperConnected: false,
      diaperBatteryPct: 0,
      moistureDetected: false,
      moistureDetectedAt: '',
      lastChangedAt: '',
      lastChangedAgo: '',
      diaperChangesToday: 0,
      feedsToday: 0,
      sleepTodayLabel: '',
    };
    db.parentBabies.push(baby);
    db.notifications.unshift({
      id: uid('pn'),
      babyId: baby.id,
      family: 'device',
      title: `Welcome, ${safeName}`,
      body: 'Your family profile is ready. Add a diaper sensor whenever you receive your Smart Diaper kit.',
      timeLabel: 'Just now',
      group: 'TODAY',
      unread: true,
      icon: 'bluetooth',
    });
    commit(db);
    return { baby: publicBaby(baby) };
  },

  async logDiaperChange(input: {
    babyId: string;
    type: 'Wet' | 'Dirty' | 'Both';
    timeLabel: string;
    skinChecked: boolean;
    notes?: string;
    accountId?: string;
  }): Promise<{ entry: DiaperLog }> {
    const db = loadDb();
    const entry: DiaperLog = {
      id: uid('dl'),
      babyId: input.babyId,
      type: input.type,
      timeLabel: input.timeLabel,
      skinChecked: input.skinChecked,
      notes: input.notes?.trim() || undefined,
      loggedBy: 'Logged by you',
    };
    db.diaperLogs.unshift(entry);
    const baby = db.parentBabies.find((candidate) => candidate.id === input.babyId);
    const earlier = input.timeLabel.startsWith('Yesterday');
    if (baby && !earlier) {
      baby.moistureDetected = false;
      baby.lastChangedAt = input.timeLabel;
      baby.lastChangedAgo = 'Just now';
      baby.diaperChangesToday += 1;
    }
    db.notifications.forEach((notification) => {
      if (notification.babyId === input.babyId && notification.title === 'Moisture detected') {
        notification.unread = false;
      }
    });
    db.notifications.unshift({
      id: uid('pn'),
      babyId: input.babyId,
      family: 'care',
      title: 'Diaper change logged',
      body: `A ${input.type.toLowerCase()} diaper change was recorded ${earlier ? `yesterday at ${input.timeLabel.slice(11)}` : `at ${input.timeLabel}`}.`,
      timeLabel: 'Just now',
      group: 'TODAY',
      unread: true,
      icon: 'book',
    });
    commit(db);
    return { entry: clone(entry) };
  },

  async logFeedOrSleep(input: {
    babyId: string;
    kind: 'feed' | 'sleep';
    detail?: string;
    amountMl?: number;
    timeLabel?: string;
    accountId?: string;
  }): Promise<{ entry: FeedLog | SleepLog }> {
    const db = loadDb();
    const timeLabel = input.timeLabel?.trim() || now12();
    if (input.kind === 'feed') {
      const ml = input.amountMl || 120;
      const entry: FeedLog = {
        id: uid('fl'),
        babyId: input.babyId,
        timeLabel,
        amountMl: ml,
        method: input.detail || 'Bottle feed',
      };
      db.feedLogs.unshift(entry);
      const baby = db.parentBabies.find((candidate) => candidate.id === input.babyId);
      if (baby && !timeLabel.startsWith('Yesterday')) baby.feedsToday += 1;
      commit(db);
      return { entry: clone(entry) };
    }
    const entry: SleepLog = {
      id: uid('sl'),
      babyId: input.babyId,
      title: 'Woke up from a nap',
      timeLabel,
      durationLabel: input.detail || '1h 30m',
    };
    db.sleepLogs.unshift(entry);
    const baby = db.parentBabies.find((candidate) => candidate.id === input.babyId);
    if (baby && !timeLabel.startsWith('Yesterday')) {
      baby.sleepTodayLabel = addDurationLabels(baby.sleepTodayLabel, input.detail || '1h 30m');
    }
    commit(db);
    return { entry: clone(entry) };
  },

  async markNotificationsRead(id: string | undefined, accountId: string): Promise<{ ok: boolean }> {
    const db = loadDb();
    const owned = ownedBabyIds(db, accountId);
    db.notifications.forEach((notification) => {
      if (!owned.has(notification.babyId)) return;
      if (id === undefined || notification.id === id) notification.unread = false;
    });
    commit(db);
    return { ok: true };
  },

  async updateParentAccount(
    accountId: string,
    updates: Partial<ParentAccount>,
  ): Promise<{ account: ParentAccount }> {
    const db = loadDb();
    const account = db.parentAccounts.find((candidate) => candidate.id === accountId);
    if (!account) throw new Error('Account not found.');
    if (updates.email !== undefined) {
      const nextEmail = String(updates.email).trim().toLowerCase();
      if (!nextEmail || !nextEmail.includes('@')) {
        throw new Error('Please enter a valid email address.');
      }
      const duplicate = db.parentAccounts.some(
        (candidate) =>
          candidate.id !== accountId && candidate.email.toLowerCase() === nextEmail,
      );
      if (duplicate) throw new Error('An account with that email already exists.');
      account.email = nextEmail;
    }
    if (updates.name !== undefined) account.name = String(updates.name).trim() || account.name;
    if (updates.phone !== undefined) account.phone = updates.phone;
    if (updates.role !== undefined) account.role = updates.role;
    if (updates.sharedCaregivers !== undefined) {
      account.sharedCaregivers = updates.sharedCaregivers;
    }
    commit(db);
    return { account: publicParent(account) };
  },
};
