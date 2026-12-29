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
  BabyRecord,
  AdminUser,
  NewStaffInput,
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
  alerts: AlertItem[];
  careRecords: CareRecord[];
  moisturePoints: MoisturePoint[];
  parentAccounts: DemoParent[];
  parentBabies: DemoParentBaby[];
  diaperLogs: DiaperLog[];
  feedLogs: FeedLog[];
  sleepLogs: SleepLog[];
  notifications: ParentNotification[];
}

const STORAGE_KEY = 'cini-smart-diaper:demo:v1';
const DB_VERSION = 1;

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

function createDatabase(): DemoDatabase {
  const staffId = 'staff-demo';
  const parentId = 'parent-demo';
  const parentBabyId = 'baby-demo';

  const babyA = 'NICU-B04-892';
  const babyB = 'NICU-B07-318';
  const babyC = 'NICU-B11-704';

  const pointsA: MoisturePoint[] = [
    ['14:32', 22],
    ['17:00', 25],
    ['20:15', 29],
    ['23:00', 24],
    ['01:30', 21],
    ['04:00', 26],
    ['06:30', 31],
    ['08:15', 38],
    ['09:30', 43],
    ['10:20', 52],
    ['11:20', 70],
    ['11:45', 16],
    ['12:30', 24],
    ['13:25', 31],
    ['14:02', 41],
    ['14:28', 84],
    ['14:32', 80],
  ].map(([t, relativeMoisture], index) => {
    const point: MoisturePoint = {
      id: `mp-892-${index}`,
      babyId: babyA,
      t: String(t),
      relativeMoisture: Number(relativeMoisture),
    };
    if (index === 7) {
      point.marker = 'humidity';
      point.markerLabel = '08:15 Humidity noted';
    }
    if (index === 10) {
      point.marker = 'alert';
      point.markerLabel = '11:20 Alert raised';
    }
    if (index === 11) {
      point.marker = 'changed';
      point.markerLabel = '11:45 Changed';
    }
    if (index === 15) {
      point.marker = 'alert';
      point.markerLabel = '14:28 Alert raised';
    }
    return point;
  });

  const pointsB: MoisturePoint[] = [
    ['14:32', 18],
    ['17:30', 21],
    ['21:00', 19],
    ['00:30', 16],
    ['04:15', 20],
    ['07:45', 24],
    ['09:20', 22],
    ['11:10', 17],
    ['12:45', 23],
    ['14:30', 20],
  ].map(([t, relativeMoisture], index) => {
    const point: MoisturePoint = {
      id: `mp-318-${index}`,
      babyId: babyB,
      t: String(t),
      relativeMoisture: Number(relativeMoisture),
    };
    if (index === 7) {
      point.marker = 'changed';
      point.markerLabel = '11:10 Changed';
    }
    return point;
  });

  const pointsC: MoisturePoint[] = [
    ['14:32', 19],
    ['18:00', 22],
    ['22:00', 18],
    ['02:00', 16],
    ['05:30', 21],
    ['08:50', 17],
    ['09:12', 18],
  ].map(([t, relativeMoisture], index) => ({
    id: `mp-704-${index}`,
    babyId: babyC,
    t: String(t),
    relativeMoisture: Number(relativeMoisture),
  }));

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
        lastSync: '14:32:10',
        moistureLevel: 'high',
        lastDetectedAt: '14:28:10',
      },
      {
        id: 'SD-0318',
        babyId: babyB,
        batteryPct: 76,
        bleRssiDbm: -64,
        connected: true,
        lastSync: '14:30:40',
        moistureLevel: 'dry',
        lastDetectedAt: '11:10:00',
      },
      {
        id: 'SD-0704',
        babyId: babyC,
        batteryPct: 8,
        bleRssiDbm: null,
        connected: false,
        lastSync: '09:12:00',
        moistureLevel: 'dry',
        lastDetectedAt: '08:50:00',
      },
    ],
    garments: [
      {
        id: 'SG-0892',
        babyId: babyA,
        batteryPct: 84,
        connected: true,
        lastSeen: '14:32:08',
        tempC: 36.8,
        spo2: 97,
        signalQuality: 'Good Signal',
      },
      {
        id: 'SG-0318',
        babyId: babyB,
        batteryPct: 91,
        connected: true,
        lastSeen: '14:31:50',
        tempC: 37.0,
        spo2: 98,
        signalQuality: 'Good Signal',
      },
      {
        id: 'SG-0704',
        babyId: babyC,
        batteryPct: 12,
        connected: false,
        lastSeen: '09:10:00',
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
        raisedAt: '14:28:10',
        status: 'active',
      },
      {
        id: 'alert-tech-704-1',
        babyId: babyC,
        family: 'technical',
        title: 'Sensor connection lost',
        detail:
          'The smart garment has not synced since 09:10. Check the sensor and re-pair at the bedside.',
        meta: `Smart Garment · ${babyC}`,
        raisedAt: '09:15:00',
        status: 'active',
      },
      {
        id: 'alert-care-892-1',
        babyId: babyA,
        family: 'care',
        title: 'Moisture detected',
        detail: 'Moisture reached the set care threshold. A diaper change was recorded.',
        meta: `Smart Diaper · ${babyA}`,
        raisedAt: '11:20:00',
        status: 'resolved',
        acknowledgedBy: DEMO_ACCOUNTS.staff.name,
        acknowledgedAt: '11:24:00',
        resolvedAt: '11:45:00',
      },
      {
        id: 'alert-care-318-1',
        babyId: babyB,
        family: 'care',
        title: 'Moisture detected',
        detail: 'Moisture reached the set care threshold. A diaper change was recorded.',
        meta: `Smart Diaper · ${babyB}`,
        raisedAt: '11:10:00',
        status: 'resolved',
        acknowledgedBy: DEMO_ACCOUNTS.staff.name,
        acknowledgedAt: '11:14:00',
        resolvedAt: '11:18:00',
      },
    ],
    careRecords: [
      {
        id: 'care-demo-2',
        babyId: babyB,
        diaperChanged: true,
        diaperChecked: true,
        skinInspected: true,
        savedAt: '11:18:00',
        savedBy: DEMO_ACCOUNTS.staff.name,
      },
      {
        id: 'care-demo-1',
        babyId: babyA,
        diaperChanged: true,
        diaperChecked: true,
        skinInspected: true,
        savedAt: '11:45:00',
        savedBy: DEMO_ACCOUNTS.staff.name,
      },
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

  async fetchBabyRecords(adminId: string): Promise<BabyRecord[]> {
    const db = adminDb(adminId);
    const desc = <T,>(arr: T[], k: (x: T) => string) => arr.slice().sort((a, b) => (k(a) < k(b) ? 1 : -1));
    return clone(db.babies.map((b) => ({
      id: b.id,
      gestationalAge: b.gestationalAge,
      authorizedStaffIds: b.authorizedStaffIds,
      diaper: db.diapers.find((d) => d.babyId === b.id) ?? null,
      garment: db.garments.find((g) => g.babyId === b.id) ?? null,
      alerts: desc(db.alerts.filter((a) => a.babyId === b.id), (a) => a.raisedAt),
      careRecords: desc(db.careRecords.filter((r) => r.babyId === b.id), (r) => r.savedAt),
    })));
  },

  async adminCreateStaff(adminId: string, input: NewStaffInput): Promise<{ ok: boolean }> {
    const db = adminDb(adminId);
    const email = input.email.trim().toLowerCase();
    if (!input.name.trim()) throw new Error('Enter the staff member’s name.');
    if (!email.includes('@')) throw new Error('Enter a valid email address.');
    if (input.password.length < 10 || !/[A-Za-z]/.test(input.password) || !/[0-9]/.test(input.password)) throw new Error('Password must be at least 10 characters and contain letters and numbers.');
    if (db.staff.some((m) => m.email.toLowerCase() === email)) throw new Error('A staff account with that email already exists.');
    db.staff.push({ id: uid('staff'), name: input.name.trim(), email, phone: input.phone.trim(), role: input.role.trim() || 'NICU Nurse', password: await hashDemoPassword(input.password), babyIds: [] });
    commit(db);
    return { ok: true };
  },

  async adminSetStaffBabies(adminId: string, staffId: string, babyIds: string[]): Promise<{ ok: boolean }> {
    const db = adminDb(adminId);
    const member = db.staff.find((m) => m.id === staffId);
    if (!member) throw new Error('Staff member not found.');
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

  async adminCreateBaby(adminId: string, input: { id: string; weeks: number; days: number }): Promise<{ ok: boolean }> {
    const db = adminDb(adminId);
    const id = input.id.trim().toUpperCase();
    if (!id) throw new Error('Enter a baby ID, for example NICU-B12-450.');
    if (db.babies.some((b) => b.id === id)) throw new Error('A baby with that ID already exists.');
    if (!(input.weeks >= 20 && input.weeks <= 45) || !(input.days >= 0 && input.days <= 6)) throw new Error('Gestational age must be 20–45 weeks and 0–6 days.');
    db.babies.push({ id, gestationalAge: { weeks: input.weeks, days: input.days }, authorizedStaffIds: [] });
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
    const user: Partial<DemoStaff> = { ...staff };
    delete user.password;
    delete user.babyIds;
    delete user.createdAt;
    delete user.lastSignInAt;
    return { user: clone(user as StaffUser) };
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
    const allowed = new Set(
      db.babies.filter((baby) => staff.babyIds.includes(baby.id)).map((baby) => baby.id),
    );
    const babies = db.babies.filter((baby) => allowed.has(baby.id));
    return clone({
      babies,
      diapers: db.diapers.filter((device) => allowed.has(device.babyId)),
      garments: db.garments.filter((device) => allowed.has(device.babyId)),
      alerts: db.alerts
        .filter((alert) => allowed.has(alert.babyId))
        .slice()
        .sort((a, b) => (a.raisedAt < b.raisedAt ? 1 : -1)),
      careRecords: db.careRecords
        .filter((record) => allowed.has(record.babyId))
        .slice()
        .sort((a, b) => (a.savedAt < b.savedAt ? 1 : -1)),
      moisturePoints: db.moisturePoints
        .filter((point) => allowed.has(point.babyId))
        .slice()
        .sort((a, b) => (a.t < b.t ? -1 : 1)),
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
  async acknowledgeAlert(id: string, by: string, _staffId?: string): Promise<{ alert: AlertItem }> {
    const db = loadDb();
    const alert = db.alerts.find((candidate) => candidate.id === id);
    if (!alert) throw new Error('Alert not found.');
    alert.acknowledgedBy = by;
    alert.acknowledgedAt = now24();
    commit(db);
    return { alert: clone(alert) };
  },

  async saveCareRecord(input: {
    babyId: string;
    diaperChanged: boolean;
    diaperChecked: boolean;
    skinInspected: boolean;
    savedBy: string;
    staffId?: string;
  }): Promise<{ record: CareRecord }> {
    const db = loadDb();
    const savedAt = now24();
    const record: CareRecord = {
      id: uid('care'),
      babyId: input.babyId,
      diaperChanged: input.diaperChanged,
      diaperChecked: input.diaperChecked,
      skinInspected: input.skinInspected,
      savedAt,
      savedBy: input.savedBy,
    };
    db.careRecords.unshift(record);

    if (input.diaperChanged) {
      db.diapers.forEach((device) => {
        if (device.babyId !== input.babyId) return;
        device.moistureLevel = 'dry';
        device.lastSync = savedAt;
      });
      db.moisturePoints.push({
        id: uid('mp'),
        babyId: input.babyId,
        t: savedAt.slice(0, 5),
        relativeMoisture: 15,
        marker: 'changed',
        markerLabel: `${savedAt.slice(0, 5)} Changed`,
      });
      db.alerts.forEach((alert) => {
        if (alert.babyId === input.babyId && alert.family === 'care' && alert.status === 'active') {
          alert.status = 'resolved';
          alert.resolvedAt = savedAt;
        }
      });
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
    const db = loadDb();
    const now = now24();
    if (input.deviceType === 'diaper') {
      const device = db.diapers.find((candidate) => candidate.babyId === input.babyId);
      if (device) {
        device.id = input.newSensorId;
        device.connected = true;
        device.bleRssiDbm = -56;
        device.lastSync = now;
      }
    } else {
      const device = db.garments.find((candidate) => candidate.babyId === input.babyId);
      if (device) {
        device.id = input.newSensorId;
        device.connected = true;
        device.batteryPct = 92;
        device.lastSeen = now;
        device.signalQuality = 'Good Signal';
      }
      db.alerts.forEach((alert) => {
        if (alert.babyId === input.babyId && alert.family === 'technical' && alert.status === 'active') {
          alert.status = 'resolved';
          alert.resolvedAt = now;
        }
      });
    }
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
