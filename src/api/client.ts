// ---------------------------------------------------------------------------
// Typed REST client for the CINI Smart Diaper API.
// The database is the source of truth; there is no bundled mock data.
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
  StatsPeriod,
  VerificationRequestInput,
} from '../types/cini';
import { demoApi } from './demo';

const BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:4000/api';

// `demo` is the default so the whole app works as a static site with no
// backend. Set VITE_DATA_MODE=api (and VITE_API_URL) to use the Express API.
export const DATA_MODE = ((import.meta.env.VITE_DATA_MODE as string | undefined) ?? 'demo').toLowerCase();
export const isDemoMode = DATA_MODE !== 'api';

// ---- Session tokens --------------------------------------------------------
// The API gives a random session token at sign-in. It is kept per role and sent
// as `Authorization: Bearer …`; the server takes the user's identity from it.
type Role = 'staff' | 'parent' | 'admin';
const TOKEN_KEY = (role: Role) => `cini:token:${role}`;
function getToken(role: Role): string | null {
  try { return localStorage.getItem(TOKEN_KEY(role)); } catch { return null; }
}
function setToken(role: Role, token: string | null | undefined): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY(role), token);
    else localStorage.removeItem(TOKEN_KEY(role));
  } catch { /* storage unavailable */ }
}
function roleFor(path: string): Role | null {
  if (path.startsWith('/admin')) return 'admin';
  if (path.startsWith('/parent')) return 'parent';
  if (/^\/(staff|alerts|care-records|devices)/.test(path)) return 'staff';
  return null;
}

/** Ends the session on the server (live mode) and forgets the token. */
export async function signOutSession(role: Role): Promise<void> {
  const token = getToken(role);
  setToken(role, null);
  if (!isDemoMode && token) {
    try {
      await fetch(`${BASE}/auth/sign-out`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
    } catch { /* offline: the token expires on its own */ }
  }
}

/** The server refused the session, as opposed to being unreachable. */
export class SessionExpiredError extends Error {}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const role = roleFor(path);
  const token = role ? getToken(role) : null;
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  }).catch(() => {
    throw new Error('Could not reach the server. Check your connection and try again.');
  });
  if (!res.ok) {
    let message = `${res.status} ${res.statusText}`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body?.error) message = body.error;
    } catch {
      /* keep default message */
    }
    // 401 or 403 on a signed-in route: the session itself was refused.
    const expired = role && (res.status === 401 || message === 'This account cannot do that.');
    throw Object.assign(expired ? new SessionExpiredError(message) : new Error(message), { status: res.status });
  }
  return (await res.json()) as T;
}

export interface StaffBootstrapData {
  user: StaffUser | null;
  colleagues: Colleague[];
  babies: Baby[];
  diapers: DiaperDevice[];
  garments: GarmentDevice[];
  alerts: AlertItem[];
  careRecords: CareRecord[];
  moisturePoints: MoisturePoint[];
}

export interface ParentBootstrapData {
  account: ParentAccount | null;
  babies: ParentBaby[];
  diaperLogs: DiaperLog[];
  feedLogs: FeedLog[];
  sleepLogs: SleepLog[];
  notifications: ParentNotification[];
}

// The server's own time labels are on its clock (UTC online). Rebuild them from the
// real timestamps, on the clock of the person reading.
const hms = (iso: string) => new Date(iso).toTimeString().slice(0, 8);
const MARKERS = { humidity: 'Humidity noted', alert: 'Alert raised', changed: 'Changed' } as const;
function onLocalClock(data: StaffBootstrapData): StaffBootstrapData {
  return {
    ...data,
    diapers: data.diapers.map((d) => (d.lastReadingAt ? { ...d, lastSync: hms(d.lastReadingAt) } : d)),
    alerts: data.alerts.map((a) => ({
      ...a,
      raisedAt: a.createdAt ? hms(a.createdAt) : a.raisedAt,
      acknowledgedAt: a.acknowledgedTs ? hms(a.acknowledgedTs) : a.acknowledgedAt,
      resolvedAt: a.resolvedTs ? hms(a.resolvedTs) : a.resolvedAt,
    })),
    careRecords: data.careRecords.map((r) => (r.createdAt ? { ...r, savedAt: hms(r.createdAt) } : r)),
    moisturePoints: data.moisturePoints.map((p) => {
      if (!p.createdAt) return p;
      const at = hms(p.createdAt).slice(0, 5);
      return { ...p, t: at, markerLabel: p.marker ? `${at} ${MARKERS[p.marker]}` : undefined };
    }),
  };
}

const liveApi = {
  // Admin
  signInAdmin: async (email: string, password: string) => {
    const out = await request<{ admin: AdminUser; token: string }>('/auth/admin/sign-in', { method: 'POST', body: JSON.stringify({ email, password }) });
    setToken('admin', out.token);
    return { admin: out.admin };
  },
  fetchAdminOverview: (adminId: string) =>
    request<AdminOverview>(`/admin/overview?adminId=${encodeURIComponent(adminId)}`),
  fetchAdminStats: (_adminId: string, days: StatsPeriod) =>
    request<AdminStats>(`/admin/stats?days=${days}&tz=${encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC')}`),
  fetchAdminProfile: (_adminId: string) => request<AdminProfile>('/admin/me'),
  updateAdminProfile: (_adminId: string, input: { name: string; location: string }) =>
    request<AdminProfile>('/admin/me', { method: 'PUT', body: JSON.stringify(input) }),
  adminSetParentVerified: (_adminId: string, accountId: string, verified: boolean) =>
    request<{ ok: boolean }>(`/admin/parents/${encodeURIComponent(accountId)}/verified`, { method: 'PUT', body: JSON.stringify({ verified }) }),
  adminSetStaffVerification: (_adminId: string, staffId: string, action: 'approve' | 'reject' | 'revoke', reason = '') =>
    request<{ ok: boolean }>(`/admin/staff/${encodeURIComponent(staffId)}/verification`, { method: 'PUT', body: JSON.stringify({ action, reason }) }),
  adminSetStaffBabies: (adminId: string, staffId: string, babyIds: string[]) =>
    request<{ ok: boolean }>(`/admin/staff/${encodeURIComponent(staffId)}/babies`, { method: 'PUT', body: JSON.stringify({ adminId, babyIds }) }),
  adminDeleteStaff: (adminId: string, staffId: string) =>
    request<{ ok: boolean }>(`/admin/staff/${encodeURIComponent(staffId)}?adminId=${encodeURIComponent(adminId)}`, { method: 'DELETE' }),

  // Auth
  signInStaff: async (identifier: string, password: string) => {
    const out = await request<{ user: StaffUser; token: string }>('/auth/staff/sign-in', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });
    setToken('staff', out.token);
    return { user: out.user };
  },
  signUpStaff: async (input: NewStaffInput) => {
    const out = await request<{ user: StaffUser; token: string }>('/auth/staff/sign-up', { method: 'POST', body: JSON.stringify(input) });
    setToken('staff', out.token);
    return { user: out.user };
  },
  signUpParent: async (name: string, email: string, password: string) => {
    const out = await request<{ account: ParentAccount; token: string }>('/auth/parent/sign-up', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    setToken('parent', out.token);
    return { account: out.account };
  },
  signInParent: async (email: string, password: string) => {
    const out = await request<{ account: ParentAccount; token: string }>('/auth/parent/sign-in', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setToken('parent', out.token);
    return { account: out.account };
  },

  // Scoped bootstraps
  fetchStaffBootstrap: (staffId: string) =>
    request<StaffBootstrapData>(`/staff/bootstrap?staffId=${encodeURIComponent(staffId)}`).then(onLocalClock),
  fetchParentBootstrap: (accountId: string) =>
    request<ParentBootstrapData>(`/parent/bootstrap?accountId=${encodeURIComponent(accountId)}`),

  // Staff mutations
  requestStaffVerification: (_staffId: string, input: VerificationRequestInput) =>
    request<{ user: StaffUser }>('/staff/verification', { method: 'POST', body: JSON.stringify(input) }),
  createNicuBaby: (_staffId: string, input: { id: string; weeks: number; days: number }) =>
    request<{ id: string }>('/staff/babies', { method: 'POST', body: JSON.stringify(input) }),
  setCareTeamMember: (_staffId: string, babyId: string, colleagueId: string, member: boolean) =>
    request<{ ok: boolean }>(`/staff/babies/${encodeURIComponent(babyId)}/team/${encodeURIComponent(colleagueId)}`, { method: member ? 'PUT' : 'DELETE' }),
  saveReading: (_staffId: string, input: { babyId: string; sensorId: string; moisturePct: number; batteryPct?: number; simulated?: boolean }) =>
    request<{ device: DiaperDevice }>('/devices/readings', { method: 'POST', body: JSON.stringify(input) }),
  sensorDisconnected: (_staffId: string, babyId: string, lost: boolean) =>
    request<{ ok: boolean }>('/devices/disconnected', { method: 'POST', body: JSON.stringify({ babyId, lost }) }),
  unpairSensor: (_staffId: string, babyId: string, deviceType: 'diaper' | 'garment') =>
    request<{ ok: boolean }>('/devices/unpair', { method: 'POST', body: JSON.stringify({ babyId, deviceType }) }),
  acknowledgeAlert: (id: string, by: string, staffId?: string) =>
    request<{ alert: AlertItem }>(`/alerts/${encodeURIComponent(id)}/acknowledge`, {
      method: 'POST',
      body: JSON.stringify({ by, staffId }),
    }),
  saveCareRecord: (input: {
    babyId: string;
    diaperChanged: boolean;
    diaperChecked: boolean;
    skinInspected: boolean;
    savedBy: string;
    staffId?: string;
  }) =>
    request<{ record: CareRecord }>('/care-records', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  pairOrSwapSensor: (input: {
    babyId: string;
    deviceType: 'diaper' | 'garment';
    newSensorId: string;
    staffId?: string;
  }) =>
    request<{ ok: boolean }>('/devices/pair', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  // Parent mutations
  createParentBaby: (accountId: string, name: string, birthDateLabel?: string) =>
    request<{ baby: ParentBaby }>('/parent/babies', {
      method: 'POST',
      body: JSON.stringify({ accountId, name, birthDateLabel }),
    }),
  setParentSensor: (accountId: string, babyId: string, connected: boolean, sensorId?: string) =>
    request<{ baby: ParentBaby }>(`/parent/babies/${encodeURIComponent(babyId)}/sensor`, {
      method: 'PUT',
      body: JSON.stringify({ accountId, connected, sensorId }),
    }),
  logDiaperChange: (input: {
    babyId: string;
    type: 'Wet' | 'Dirty' | 'Both';
    timeLabel: string;
    skinChecked: boolean;
    notes?: string;
    accountId?: string;
  }) =>
    request<{ entry: DiaperLog }>('/parent/diaper-logs', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  logFeedOrSleep: (input: {
    babyId: string;
    kind: 'feed' | 'sleep';
    detail?: string;
    amountMl?: number;
    timeLabel?: string;
    accountId?: string;
  }) =>
    request<{ entry: FeedLog | SleepLog }>('/parent/feed-sleep', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  markNotificationsRead: (id: string | undefined, accountId: string) =>
    request<{ ok: boolean }>('/parent/notifications/read', {
      method: 'POST',
      body: JSON.stringify({ id, accountId }),
    }),
  updateParentAccount: (accountId: string, updates: Partial<ParentAccount>) =>
    request<{ account: ParentAccount }>('/parent/account', {
      method: 'PUT',
      body: JSON.stringify({ accountId, ...updates }),
    }),
};

export const api = isDemoMode ? demoApi : liveApi;
