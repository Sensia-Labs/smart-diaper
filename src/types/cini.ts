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
  /** null until the sensor has reported it. */
  batteryPct: number | null;
  bleRssiDbm: number | null;
  connected: boolean;
  lastSync: string;
  moistureLevel: 'dry' | 'high';
  lastDetectedAt: string;
  /** ISO date of the last reading; null = paired, but nothing received yet. */
  lastReadingAt?: string | null;
  /** Last measured value; empty after a change, until the next reading. */
  moisturePct?: number | null;
}

export interface GarmentDevice {
  id: string;
  babyId: string;
  batteryPct: number | null;
  connected: boolean;
  lastSeen: string;
  tempC: number | null;
  spo2: number | null;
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
  /** 'humidity', 'offline' or 'battery'; '' for older alerts. */
  kind?: string;
  /** ISO dates. The *At labels above are times without a day. */
  createdAt?: string | null;
  acknowledgedTs?: string | null;
  resolvedTs?: string | null;
}

export interface CareRecord {
  id: string;
  babyId: string;
  diaperChanged: boolean;
  diaperChecked: boolean;
  skinInspected: boolean;
  savedAt: string;
  savedBy: string;
  createdAt?: string | null;
}

export interface MoisturePoint {
  id: string;
  babyId: string;
  t: string;
  relativeMoisture: number; // unitless 0-100, not clinical
  marker?: 'humidity' | 'alert' | 'changed';
  markerLabel?: string;
  createdAt?: string | null;
}

export type VerificationStatus = 'none' | 'pending' | 'approved' | 'rejected';

export interface StaffVerification {
  status: VerificationStatus;
  verifiedAt: string | null;
  requestedAt: string | null;
  professionalId: string;
  department: string;
  message: string;
  rejectReason: string;
}

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  verification: StaffVerification;
}

export interface NewStaffInput {
  name: string;
  email: string;
  phone: string;
  role: string;
  password: string;
}

export interface VerificationRequestInput {
  role: string;
  professionalId: string;
  department: string;
  message: string;
}

/** Another verified member of staff, for care teams. */
export interface Colleague {
  id: string;
  name: string;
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

export type StatsPeriod = 7 | 30 | 90;

export interface AdminStats {
  days: number;
  staff: { total: number; verified: number; pending: number; unverified: number; active: number; new: number };
  parents: { total: number; verified: number; active: number; new: number; babies: number; sensors: number };
  babies: {
    total: number; test: number; new: number; withoutStaff: number;
    byTerm: { extremely: number; very: number; moderate: number; term: number };
  };
  sensors: { online: number; offline: number; waiting: number; none: number; lowBattery: number };
  alerts: {
    total: number; care: number; technical: number; resolved: number; acknowledged: number; unanswered: number;
    activeNow: number; medianAckMinutes: number | null;
  };
  care: { total: number; changed: number; checked: number; skin: number };
  family: { diapers: number; feeds: number; sleeps: number };
  series: {
    /** YYYY-MM-DD on the admin's clock. */
    day: string;
    careAlerts: number; technicalAlerts: number; careRecords: number; familyLogs: number; newStaff: number; newParents: number;
  }[];
  staffActivity: { id: string; name: string; role: string; lastSignInAt: string | null; babies: number; careRecords: number; acknowledged: number }[];
}
