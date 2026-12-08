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

export const STAFF_USERS: StaffUser[] = [
  {
    id: 'staff-claire',
    name: 'Dr. Claire Vance',
    email: 'claire.vance@hospital.org',
    role: 'NICU Charge Nurse',
  },
];

export const INITIAL_BABIES: Baby[] = [
  {
    id: 'NICU-B04-892',
    gestationalAge: { weeks: 29, days: 4 },
    authorizedStaffIds: ['staff-claire'],
  },
  {
    id: 'NICU-B02-415',
    gestationalAge: { weeks: 31, days: 2 },
    authorizedStaffIds: ['staff-claire'],
  },
  {
    id: 'NICU-B07-206',
    gestationalAge: { weeks: 28, days: 6 },
    authorizedStaffIds: ['staff-claire'],
  },
  // Unauthorized baby to prove staff scoping rule
  {
    id: 'NICU-B09-511',
    gestationalAge: { weeks: 32, days: 1 },
    authorizedStaffIds: ['staff-other'],
  },
];

export const INITIAL_DIAPERS: DiaperDevice[] = [
  {
    id: 'SD-0892',
    babyId: 'NICU-B04-892',
    batteryPct: 94,
    bleRssiDbm: -58,
    connected: true,
    lastSync: '14:32:10',
    moistureLevel: 'high',
    lastDetectedAt: '14:32:10',
  },
  {
    id: 'SD-0415',
    babyId: 'NICU-B02-415',
    batteryPct: 88,
    bleRssiDbm: -61,
    connected: true,
    lastSync: '14:31:50',
    moistureLevel: 'dry',
    lastDetectedAt: '11:45:00',
  },
  {
    id: 'SD-0206',
    babyId: 'NICU-B07-206',
    batteryPct: 91,
    bleRssiDbm: -55,
    connected: true,
    lastSync: '14:32:04',
    moistureLevel: 'dry',
    lastDetectedAt: '12:20:15',
  },
];

export const INITIAL_GARMENTS: GarmentDevice[] = [
  {
    id: 'SG-0892',
    babyId: 'NICU-B04-892',
    batteryPct: 18,
    connected: false,
    lastSeen: '14:30:42',
    tempC: 36.8,
    spo2: 96,
    signalQuality: 'Good Signal',
  },
  {
    id: 'SG-0415',
    babyId: 'NICU-B02-415',
    batteryPct: 84,
    connected: true,
    lastSeen: '14:32:08',
    tempC: 36.7,
    spo2: 97,
    signalQuality: 'Good Signal',
  },
  {
    id: 'SG-0206',
    babyId: 'NICU-B07-206',
    batteryPct: 79,
    connected: true,
    lastSeen: '14:32:05',
    tempC: 36.9,
    spo2: 96,
    signalQuality: 'Good Signal',
  },
];

export const INITIAL_ALERTS: AlertItem[] = [
  {
    id: 'alert-care-1',
    babyId: 'NICU-B04-892',
    family: 'care',
    title: 'High moisture level',
    detail: 'Check diaper and skin integrity.',
    meta: 'Smart Diaper · NICU-B04-892',
    raisedAt: '14:32:10',
    status: 'active',
  },
  {
    id: 'alert-tech-1',
    babyId: 'NICU-B04-892',
    family: 'technical',
    title: 'Garment connection lost',
    detail: 'BLE disconnected · check sensor range.',
    meta: 'Low battery: 18% at last connection',
    raisedAt: '14:30:42',
    status: 'active',
  },
];

export const INITIAL_CARE_RECORDS: CareRecord[] = [
  {
    id: 'care-1',
    babyId: 'NICU-B04-892',
    diaperChanged: true,
    diaperChecked: true,
    skinInspected: true,
    savedAt: '13:10:00',
    savedBy: 'Dr. Claire Vance',
  },
];

export const INITIAL_MOISTURE_POINTS: MoisturePoint[] = [
  { id: 'mp-1', babyId: 'NICU-B04-892', t: '14:32', relativeMoisture: 18 },
  { id: 'mp-2', babyId: 'NICU-B04-892', t: '18:00', relativeMoisture: 21 },
  { id: 'mp-3', babyId: 'NICU-B04-892', t: '21:30', relativeMoisture: 24 },
  { id: 'mp-4', babyId: 'NICU-B04-892', t: '01:00', relativeMoisture: 19 },
  { id: 'mp-5', babyId: 'NICU-B04-892', t: '04:30', relativeMoisture: 22 },
  { id: 'mp-6', babyId: 'NICU-B04-892', t: '08:00', relativeMoisture: 28 },
  { id: 'mp-7', babyId: 'NICU-B04-892', t: '11:30', relativeMoisture: 34 },
  {
    id: 'mp-8',
    babyId: 'NICU-B04-892',
    t: '13:10',
    relativeMoisture: 16,
    marker: 'changed',
    markerLabel: '13:10 Changed',
  },
  { id: 'mp-9', babyId: 'NICU-B04-892', t: '13:50', relativeMoisture: 25 },
  {
    id: 'mp-10',
    babyId: 'NICU-B04-892',
    t: '14:28',
    relativeMoisture: 66,
    marker: 'humidity',
    markerLabel: '14:28 Humidity detected',
  },
  {
    id: 'mp-11',
    babyId: 'NICU-B04-892',
    t: '14:32',
    relativeMoisture: 88,
    marker: 'alert',
    markerLabel: '14:32 Alert sent',
  },
  // Other babies
  { id: 'mp-b2-1', babyId: 'NICU-B02-415', t: '14:32', relativeMoisture: 16 },
  { id: 'mp-b2-2', babyId: 'NICU-B02-415', t: '22:00', relativeMoisture: 20 },
  { id: 'mp-b2-3', babyId: 'NICU-B02-415', t: '06:00', relativeMoisture: 18 },
  {
    id: 'mp-b2-4',
    babyId: 'NICU-B02-415',
    t: '11:45',
    relativeMoisture: 15,
    marker: 'changed',
    markerLabel: '11:45 Changed',
  },
  { id: 'mp-b2-5', babyId: 'NICU-B02-415', t: '14:32', relativeMoisture: 19 },
  { id: 'mp-b3-1', babyId: 'NICU-B07-206', t: '14:32', relativeMoisture: 14 },
  { id: 'mp-b3-2', babyId: 'NICU-B07-206', t: '02:00', relativeMoisture: 22 },
  {
    id: 'mp-b3-3',
    babyId: 'NICU-B07-206',
    t: '12:20',
    relativeMoisture: 17,
    marker: 'changed',
    markerLabel: '12:20 Changed',
  },
  { id: 'mp-b3-4', babyId: 'NICU-B07-206', t: '14:32', relativeMoisture: 20 },
];

export const INITIAL_PARENT_ACCOUNT: ParentAccount = {
  id: 'parent-maya',
  name: 'Maya Morgan',
  email: 'maya.morgan@email.com',
  phone: '+1 415 555 0123',
  role: 'Parent',
  sharedCaregivers: 'You and Alex',
};

export const INITIAL_PARENT_BABIES: ParentBaby[] = [
  {
    id: 'baby-noah',
    name: 'Noah',
    ageMonths: 3,
    ageSubtitle: '3 months · Your little one',
    birthDateLabel: 'Born 1 February',
    diaperConnected: true,
    diaperBatteryPct: 86,
    moistureDetected: true,
    moistureDetectedAt: '9:38 AM',
    lastChangedAt: '7:30 AM',
    lastChangedAgo: '2h 11m ago',
    diaperChangesToday: 3,
    feedsToday: 2,
    sleepTodayLabel: '10h 20m',
  },
  {
    id: 'baby-aria',
    name: 'Aria',
    ageMonths: 8,
    ageSubtitle: '8 months · Sibling profile',
    birthDateLabel: 'Born 12 September',
    diaperConnected: true,
    diaperBatteryPct: 92,
    moistureDetected: false,
    moistureDetectedAt: '',
    lastChangedAt: '8:15 AM',
    lastChangedAgo: '1h 26m ago',
    diaperChangesToday: 2,
    feedsToday: 3,
    sleepTodayLabel: '11h 05m',
  },
];

export const INITIAL_DIAPER_LOGS: DiaperLog[] = [
  {
    id: 'dl-1',
    babyId: 'baby-noah',
    type: 'Wet',
    timeLabel: '7:30 AM',
    skinChecked: true,
    loggedBy: 'Logged by you',
  },
];

export const INITIAL_FEED_LOGS: FeedLog[] = [
  {
    id: 'fl-1',
    babyId: 'baby-noah',
    timeLabel: '7:05 AM',
    amountMl: 120,
    method: 'Bottle feed',
  },
];

export const INITIAL_SLEEP_LOGS: SleepLog[] = [
  {
    id: 'sl-1',
    babyId: 'baby-noah',
    title: 'Woke up from a nap',
    timeLabel: '6:45 AM',
    durationLabel: '2h 10m',
  },
];

export const INITIAL_PARENT_NOTIFICATIONS: ParentNotification[] = [
  {
    id: 'pn-1',
    babyId: 'baby-noah',
    family: 'care',
    title: 'A fresh start for Noah',
    body: 'Moisture was detected. A little diaper check may be needed.',
    timeLabel: '9:38 AM',
    group: 'TODAY',
    unread: true,
    icon: 'diaper',
  },
  {
    id: 'pn-2',
    babyId: 'baby-noah',
    family: 'care',
    title: 'Your weekly recap is ready',
    body: 'See the little moments you logged together this week.',
    timeLabel: '8:00 AM',
    group: 'TODAY',
    unread: true,
    icon: 'book',
  },
  {
    id: 'pn-3',
    babyId: 'baby-noah',
    family: 'device',
    title: 'You’re connected',
    body: 'Noah’s diaper sensor is paired and ready for everyday care.',
    timeLabel: 'Yesterday · 6:25 PM',
    group: 'EARLIER',
    unread: false,
    icon: 'bluetooth',
  },
];

