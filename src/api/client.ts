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
  AdminUser,
  NewStaffInput,
} from '../types/cini';
import { demoApi } from './demo';

const BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:4000/api';

// `demo` is the default so the whole app works as a static site with no
// backend. Set VITE_DATA_MODE=api (and VITE_API_URL) to use the Express API.
export const DATA_MODE = ((import.meta.env.VITE_DATA_MODE as string | undefined) ?? 'demo').toLowerCase();
export const isDemoMode = DATA_MODE !== 'api';

// Session tokens, one per space. The server reads who is calling from them.
type Space = 'staff' | 'parent' | 'admin';
const tokenKey = (space: Space) => `cini:token:${space}`;

function saveToken(space: Space, token: string | null): void {
  try {
    if (token) localStorage.setItem(tokenKey(space), token);
    else localStorage.removeItem(tokenKey(space));
  } catch { /* storage unavailable */ }
}

/** Forget this device's session for a space (sign-out). */
export const clearToken = (space: Space) => saveToken(space, null);

function authHeader(path: string): Record<string, string> {
  if (path.startsWith('/auth/')) return {};
  const space: Space = path.startsWith('/admin') ? 'admin' : path.startsWith('/parent') ? 'parent' : 'staff';
  try {
    const token = localStorage.getItem(tokenKey(space));
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

/** Sign in, keep the token for the next requests, and return the rest. */
async function authenticate<T>(space: Space, path: string, body: unknown): Promise<T> {
  const { token, ...rest } = await request<T & { token: string }>(path, { method: 'POST', body: JSON.stringify(body) });
  saveToken(space, token);
  return rest as T;
}

/** The server refused the session, as opposed to being unreachable. */
export class SessionExpiredError extends Error {}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...authHeader(path) },
    ...init,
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
    throw res.status === 401 ? new SessionExpiredError(message) : new Error(message);
  }
  return (await res.json()) as T;
}

export interface StaffBootstrapData {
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

const liveApi = {
  // Admin
  signInAdmin: (email: string, password: string) =>
    authenticate<{ admin: AdminUser }>('admin', '/auth/admin/sign-in', { email, password }),
  fetchAdminOverview: (adminId: string) =>
    request<AdminOverview>(`/admin/overview?adminId=${encodeURIComponent(adminId)}`),
  adminCreateStaff: (adminId: string, input: NewStaffInput) =>
    request<{ ok: boolean }>('/admin/staff', { method: 'POST', body: JSON.stringify({ adminId, ...input }) }),
  adminSetStaffBabies: (adminId: string, staffId: string, babyIds: string[]) =>
    request<{ ok: boolean }>(`/admin/staff/${encodeURIComponent(staffId)}/babies`, { method: 'PUT', body: JSON.stringify({ adminId, babyIds }) }),
  adminDeleteStaff: (adminId: string, staffId: string) =>
    request<{ ok: boolean }>(`/admin/staff/${encodeURIComponent(staffId)}?adminId=${encodeURIComponent(adminId)}`, { method: 'DELETE' }),
  adminCreateBaby: (adminId: string, input: { id: string; weeks: number; days: number }) =>
    request<{ ok: boolean }>('/admin/babies', { method: 'POST', body: JSON.stringify({ adminId, ...input }) }),

  // Auth
  signInStaff: (identifier: string, password: string) =>
    authenticate<{ user: StaffUser }>('staff', '/auth/staff/sign-in', { identifier, password }),
  signUpParent: (name: string, email: string, password: string) =>
    authenticate<{ account: ParentAccount }>('parent', '/auth/parent/sign-up', { name, email, password }),
  signInParent: (email: string, password: string) =>
    authenticate<{ account: ParentAccount }>('parent', '/auth/parent/sign-in', { email, password }),

  // Scoped bootstraps
  fetchStaffBootstrap: (staffId: string) =>
    request<StaffBootstrapData>(`/staff/bootstrap?staffId=${encodeURIComponent(staffId)}`),
  fetchParentBootstrap: (accountId: string) =>
    request<ParentBootstrapData>(`/parent/bootstrap?accountId=${encodeURIComponent(accountId)}`),

  // Staff mutations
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
