export interface Baby {
  id: string;
  gestationalAge: {
    weeks: number;
    days: number;
  };
  authorizedStaffIds: string[];
}

export interface DiaperDevice {
  id: string;
  babyId: string;
  batteryPct: number;
  bleRssiDbm: number | null;
  connected: boolean;
  lastSync: string;
  moistureLevel: 'dry' | 'high';
  lastDetectedAt: string;
}

export interface GarmentDevice {
  id: string;
  babyId: string;
  batteryPct: number;
  connected: boolean;
  lastSeen: string;
  tempC: number;
  spo2: number;
  signalQuality: string;
}

export type AlertFamily = 'care' | 'technical';
export type AlertStatus = 'active' | 'resolved';

export interface AlertItem {
  id: string;
  babyId: string;
  family: AlertFamily;
  title: string;
  detail: string;
  meta: string;
  raisedAt: string;
  status: AlertStatus;
  acknowledgedBy?: string;
  acknowledgedAt?: string;
  resolvedAt?: string;
}

export interface CareRecord {
  id: string;
  babyId: string;
  diaperChanged: boolean;
  diaperChecked: boolean;
  skinInspected: boolean;
  savedAt: string;
  savedBy: string;
}

export interface MoisturePoint {
  id: string;
  babyId: string;
  t: string;
  relativeMoisture: number; // unitless 0-100, not clinical
  marker?: 'humidity' | 'alert' | 'changed';
  markerLabel?: string;
}

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
}

export interface ParentBaby {
  id: string;
  name: string;
  ageMonths: number;
  ageSubtitle: string;
  birthDateLabel: string;
  diaperConnected: boolean;
  diaperBatteryPct: number;
  moistureDetected: boolean;
  moistureDetectedAt: string;
  lastChangedAt: string;
  lastChangedAgo: string;
  diaperChangesToday: number;
  feedsToday: number;
  sleepTodayLabel: string;
  /** ID printed on the paired diaper module, '' when none. */
  sensorId?: string;
}

export interface ParentAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  sharedCaregivers: string;
  /** ISO date the account was created. */
  createdAt?: string;
}

export interface DiaperLog {
  id: string;
  babyId: string;
  type: 'Wet' | 'Dirty' | 'Both';
  timeLabel: string;
  skinChecked: boolean;
  notes?: string;
  loggedBy: string;
}

export interface FeedLog {
  id: string;
  babyId: string;
  timeLabel: string;
  amountMl: number;
  method: string;
}

export interface SleepLog {
  id: string;
  babyId: string;
  title: string;
  timeLabel: string;
  durationLabel: string;
}

export interface ParentNotification {
  id: string;
  babyId: string;
  family: 'care' | 'device';
  title: string;
  body: string;
  timeLabel: string;
  group: 'TODAY' | 'EARLIER';
  unread: boolean;
  icon: 'diaper' | 'book' | 'bluetooth';
}


// ---- Admin ------------------------------------------------------------------
export interface AdminUser {
  id: string;
  name: string;
  email: string;
}

export interface AdminProfile extends AdminUser {
  location: string;
  createdAt: string;
  lastSignInAt: string | null;
}

export interface AdminStaffRow extends StaffUser {
  babyIds: string[];
  createdAt?: string | null;
  lastSignInAt?: string | null;
}

export interface AdminBabyRow {
  id: string;
  gestationalAge: { weeks: number; days: number };
  authorizedStaffIds: string[];
  diaperId: string | null;
  diaperConnected: boolean | null;
  activeAlerts: number;
}

export interface AdminParentRow {
  id: string;
  name: string;
  email: string;
  babyCount: number;
  phone?: string;
  sharedCaregivers?: string;
  createdAt?: string | null;
  lastSignInAt?: string | null;
  verifiedAt?: string | null;
  babies?: { id: string; name: string; birthDateLabel: string; ageSubtitle: string; diaperConnected: boolean; sensorId?: string }[];
}

export interface AdminOverview {
  staff: AdminStaffRow[];
  babies: AdminBabyRow[];
  parents: AdminParentRow[];
}

export interface BabyRecord {
  id: string;
  gestationalAge: { weeks: number; days: number };
  authorizedStaffIds: string[];
  diaper: DiaperDevice | null;
  garment: GarmentDevice | null;
  alerts: AlertItem[];
  careRecords: CareRecord[];
}

export interface NewStaffInput {
  name: string;
  email: string;
  phone: string;
  role: string;
  password: string;
}
