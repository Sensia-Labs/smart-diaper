// ---------------------------------------------------------------------------
// Typed REST client for the CINI Smart Diaper API.
// Base URL is configurable via VITE_API_URL (defaults to local dev server).
// The app is offline-first: every call is optional and failures are ignored,
// so the UI keeps working on the bundled mock data when the server is absent.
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
} from '../types/cini';

const BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:4000/api';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  if (!res.ok) {
    throw new Error(`API ${res.status} ${res.statusText} on ${path}`);
  }
  return (await res.json()) as T;
}

export interface BootstrapData {
  staffUsers: StaffUser[];
  babies: Baby[];
  diapers: DiaperDevice[];
  garments: GarmentDevice[];
  alerts: AlertItem[];
  careRecords: CareRecord[];
  moisturePoints: MoisturePoint[];
  parentAccount: ParentAccount;
  parentBabies: ParentBaby[];
  diaperLogs: DiaperLog[];
  feedLogs: FeedLog[];
  sleepLogs: SleepLog[];
  parentNotifications: ParentNotification[];
}

export const api = {
  fetchBootstrap: () => request<BootstrapData>('/bootstrap'),

  // Staff
  signInStaff: (email: string) =>
    request<{ user: StaffUser }>('/staff/sign-in', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  acknowledgeAlert: (id: string, by: string) =>
    request<{ alert: AlertItem }>(`/alerts/${id}/acknowledge`, {
      method: 'POST',
      body: JSON.stringify({ by }),
    }),
  saveCareRecord: (input: {
    babyId: string;
    diaperChanged: boolean;
    diaperChecked: boolean;
    skinInspected: boolean;
    savedBy: string;
  }) =>
    request<{ record: CareRecord; state: BootstrapData }>('/care-records', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  pairOrSwapSensor: (input: {
    babyId: string;
    deviceType: 'diaper' | 'garment';
    newSensorId: string;
  }) =>
    request<{ state: BootstrapData }>('/devices/pair', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  // Parent
  logDiaperChange: (input: {
    babyId: string;
    type: 'Wet' | 'Dirty' | 'Both';
    timeLabel: string;
    skinChecked: boolean;
    notes?: string;
  }) =>
    request<{ entry: DiaperLog; state: BootstrapData }>('/parent/diaper-logs', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  logFeedOrSleep: (input: {
    babyId: string;
    kind: 'feed' | 'sleep';
    detail?: string;
    amountMl?: number;
  }) =>
    request<{ entry: FeedLog | SleepLog; state: BootstrapData }>('/parent/feed-sleep', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  markNotificationsRead: (id?: string) =>
    request<{ notifications: ParentNotification[] }>('/parent/notifications/read', {
      method: 'POST',
      body: JSON.stringify({ id }),
    }),
  updateParentAccount: (updates: Partial<ParentAccount>) =>
    request<{ account: ParentAccount }>('/parent/account', {
      method: 'PUT',
      body: JSON.stringify(updates),
    }),
};

/** Resolves true if the API is reachable (used to show sync status if desired). */
export async function isApiReachable(): Promise<boolean> {
  try {
    await request<{ ok: boolean }>('/health');
    return true;
  } catch {
    return false;
  }
}
