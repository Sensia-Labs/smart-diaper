import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { connectModule, scanForModule } from '../ble/diaperSensor';
import { BLE_CONFIG } from '../ble/config';
import { cancelPlannedWet, enableNotifications, notifySimulatedWet, notifyWet, planSimulatedWet } from '../notify';
import { api, SessionExpiredError, signOutSession, isDemoMode } from '../api/client';
import type {
  AlertItem,
  Baby,
  Colleague,
  CareRecord,
  DiaperDevice,
  DiaperLog,
  FeedLog,
  GarmentDevice,
  MoisturePoint,
  NewStaffInput,
  ParentAccount,
  ParentBaby,
  ParentNotification,
  SleepLog,
  StaffUser,
  VerificationRequestInput,
} from '../types/cini';

export interface LiveSensor {
  mode: 'connecting' | 'bluetooth' | 'simulated';
  moisturePct: number;
  batteryPct?: number;
  updatedAt: number;
  /** Why the last reading could not be saved. */
  error?: string;
}

// ---- Session persistence ---------------------------------------------------
// Only the signed-in identity (no password) is kept, so a page refresh or an
// app restart does not sign the user out. Data is always re-fetched.
const STAFF_SESSION_KEY = 'cini:session:staff';
const PARENT_SESSION_KEY = 'cini:session:parent';

function readSession<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeSession(key: string, value: unknown): void {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable (private mode) — session just won't persist */
  }
}

function formatTime24(): string {
  return new Date().toTimeString().slice(0, 8);
}

function formatTime12(): string {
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

type Result = { ok: boolean; error?: string };
const failed = (e: unknown, fallback: string): Result => ({ ok: false, error: e instanceof Error ? e.message : fallback });

// A sensor can send several readings a second; the server needs far fewer.
const SEND_EVERY_MS = 15_000;
const STAFF_POLL_MS = 10_000;

/** Only test babies may receive simulated readings: they must never land in a real record. */
export const canSimulate = (babyId: string) => isDemoMode || babyId.startsWith('TEST-');

interface AppStateContextValue {
  // Staff
  staffUser: StaffUser | null;
  /** An admin has approved this account; until then the server sends no patient data. */
  staffVerified: boolean;
  /** False until the first answer from the server. */
  staffLoaded: boolean;
  /** When the staff data was last refreshed. */
  staffSyncedAt: number | null;
  refreshStaff: () => Promise<void>;
  signUpStaff: (input: NewStaffInput) => Promise<Result>;
  requestStaffVerification: (input: VerificationRequestInput) => Promise<Result>;
  colleagues: Colleague[];
  createNicuBaby: (input: { id: string; weeks: number; days: number }) => Promise<Result>;
  setCareTeamMember: (babyId: string, colleagueId: string, member: boolean) => Promise<Result>;
  /** Live readings received by this device, per NICU baby. */
  staffSensors: Record<string, LiveSensor>;
  connectStaffSensor: (babyId: string) => Promise<Result>;
  simulateStaffSensor: (babyId: string) => Promise<Result>;
  stopStaffSensor: (babyId: string) => Promise<void>;
  unpairSensor: (babyId: string, deviceType: 'diaper' | 'garment') => Promise<Result>;
  signInStaff: (identifier: string, password: string) => Promise<boolean>;
  signOutStaff: () => void;
  authorizedBabies: Baby[];
  selectedBabyId: string;
  selectBaby: (babyId: string) => void;
  diapers: DiaperDevice[];
  garments: GarmentDevice[];
  alerts: AlertItem[];
  careRecords: CareRecord[];
  moisturePoints: MoisturePoint[];
  activeAlertCount: number;
  isBabyPinned: (babyId: string) => boolean;
  acknowledgeAlert: (alertId: string) => void;
  saveCareRecord: (input: {
    babyId: string;
    diaperChanged: boolean;
    diaperChecked: boolean;
    skinInspected: boolean;
  }) => CareRecord;
  pairOrSwapSensor: (input: {
    babyId: string;
    deviceType: 'diaper' | 'garment';
    newSensorId: string;
  }) => Promise<Result>;

  // Parent
  parentAccount: ParentAccount | null;
  signUpParent: (name: string, email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signInParent: (email: string, password: string) => Promise<boolean>;
  signOutParent: () => void;
  updateParentAccount: (updates: Partial<ParentAccount>) => Promise<{ ok: boolean; error?: string }>;
  parentBabies: ParentBaby[];
  createParentBaby: (name: string, birthDateLabel?: string) => Promise<boolean>;
  setParentSensor: (babyId: string, connected: boolean, sensorId?: string) => Promise<{ ok: boolean; error?: string }>;
  /** Live Bluetooth / simulated readings per baby. */
  liveSensors: Record<string, LiveSensor>;
  connectLiveSensor: (babyId: string) => Promise<{ ok: boolean; error?: string; notifications?: boolean }>;
  /** Resolves with whether phone notifications are allowed. */
  simulateLiveSensor: (babyId: string) => Promise<{ notifications: boolean }>;
  stopLiveSensor: (babyId: string) => Promise<void>;
  diaperLogs: DiaperLog[];
  feedLogs: FeedLog[];
  sleepLogs: SleepLog[];
  parentNotifications: ParentNotification[];
  unreadNotificationCount: number;
  logDiaperChange: (input: {
    babyId: string;
    type: 'Wet' | 'Dirty' | 'Both';
    timeLabel: string;
    isNow?: boolean;
    skinChecked: boolean;
    notes?: string;
  }) => void;
  logFeedOrSleep: (input: {
    babyId: string;
    kind: 'feed' | 'sleep';
    detail: string;
    amountMl?: number;
    /** Display time chosen by the parent; defaults to now. */
    timeLabel?: string;
  }) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  // Staff
  const [staffUser, setStaffUserState] = useState<StaffUser | null>(() => readSession<StaffUser>(STAFF_SESSION_KEY));
  const [babies, setBabies] = useState<Baby[]>([]);
  const [selectedBabyId, setSelectedBabyId] = useState<string>('');
  const [diapers, setDiapers] = useState<DiaperDevice[]>([]);
  const [garments, setGarments] = useState<GarmentDevice[]>([]);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [careRecords, setCareRecords] = useState<CareRecord[]>([]);
  const [moisturePoints, setMoisturePoints] = useState<MoisturePoint[]>([]);

  const [colleagues, setColleagues] = useState<Colleague[]>([]);
  const [staffLoaded, setStaffLoaded] = useState(false);
  const [staffSyncedAt, setStaffSyncedAt] = useState<number | null>(null);
  const [staffSensors, setStaffSensors] = useState<Record<string, LiveSensor>>({});
  const staffStop = useRef<Record<string, () => Promise<void> | void>>({});
  const staffSim = useRef<Record<string, number>>({});
  const staffSent = useRef<Record<string, { at: number; wet: boolean }>>({});
  // Counts staff changes, so a refresh that started before one cannot undo it on screen.
  const staffWrites = useRef(0);
  const staffIdRef = useRef<string | null>(staffUser?.id ?? null);

  // Parent
  const [parentAccount, setParentAccountState] = useState<ParentAccount | null>(() =>
    readSession<ParentAccount>(PARENT_SESSION_KEY),
  );

  const setStaffUser = (user: StaffUser | null) => {
    staffIdRef.current = user?.id ?? null;
    setStaffUserState(user);
    writeSession(STAFF_SESSION_KEY, user);
  };
  const setParentAccount = (account: ParentAccount | null) => {
    setParentAccountState(account);
    writeSession(PARENT_SESSION_KEY, account);
  };
  const [parentBabies, setParentBabies] = useState<ParentBaby[]>([]);
  const [diaperLogs, setDiaperLogs] = useState<DiaperLog[]>([]);
  const [feedLogs, setFeedLogs] = useState<FeedLog[]>([]);
  const [sleepLogs, setSleepLogs] = useState<SleepLog[]>([]);
  const [parentNotifications, setParentNotifications] = useState<ParentNotification[]>([]);

  const loadStaffBootstrap = async (staffId: string, keepSelection = false) => {
    const writes = staffWrites.current;
    const data = await api.fetchStaffBootstrap(staffId);
    // Something was saved, or someone signed out, while this was on its way: it is out of date.
    if (writes !== staffWrites.current || (staffIdRef.current && staffIdRef.current !== staffId)) return;
    if (data.user) setStaffUser(data.user);
    setColleagues(data.colleagues);
    setStaffLoaded(true);
    setStaffSyncedAt(Date.now());
    setBabies(data.babies);
    setDiapers(data.diapers);
    setGarments(data.garments);
    setAlerts(data.alerts);
    setCareRecords(data.careRecords);
    setMoisturePoints(data.moisturePoints);
    setSelectedBabyId((current) =>
      keepSelection && data.babies.some((b) => b.id === current) ? current : data.babies[0]?.id ?? '',
    );
  };

  const loadParentBootstrap = async (accountId: string) => {
    const data = await api.fetchParentBootstrap(accountId);
    if (!data.account) throw new Error('Account not found.');
    setParentAccount(data.account);
    setParentBabies(data.babies);
    setDiaperLogs(data.diaperLogs);
    setFeedLogs(data.feedLogs);
    setSleepLogs(data.sleepLogs);
    setParentNotifications(data.notifications);
  };

  // No network, or a server still waking up, must not sign anyone out: try again.
  const restore = (key: string, load: () => Promise<unknown>, signOut: () => void) => {
    load().catch((err: unknown) => {
      if (isDemoMode || err instanceof SessionExpiredError) signOut();
      else setTimeout(() => { if (readSession(key)) restore(key, load, signOut); }, 5000);
    });
  };

  // Restore saved sessions once on start-up. If the account no longer exists
  // (or the server rejects it) the session is cleared and the route guard
  // sends the user back to sign-in.
  useEffect(() => {
    const savedStaff = readSession<StaffUser>(STAFF_SESSION_KEY);
    if (savedStaff) {
      restore(STAFF_SESSION_KEY, () => loadStaffBootstrap(savedStaff.id), signOutStaff);
    }
    const savedParent = readSession<ParentAccount>(PARENT_SESSION_KEY);
    if (savedParent) {
      restore(PARENT_SESSION_KEY, () => loadParentBootstrap(savedParent.id), signOutParent);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keeps the workspace current: other colleagues, other phones and the sensors all
  // write to the same babies. Also how an approval shows up without signing in again.
  const refreshStaff = async () => {
    const id = staffIdRef.current;
    if (!id) return;
    try {
      await loadStaffBootstrap(id, true);
    } catch (err) {
      if (err instanceof SessionExpiredError) signOutStaff();
    }
  };
  const refreshStaffRef = useRef(refreshStaff);
  refreshStaffRef.current = refreshStaff;
  const staffId = staffUser?.id;
  useEffect(() => {
    if (!staffId) return;
    const tick = () => { if (!document.hidden) void refreshStaffRef.current(); };
    const timer = window.setInterval(tick, STAFF_POLL_MS);
    document.addEventListener('visibilitychange', tick);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, [staffId]);

  // Screens update immediately (optimistic UI). If the server then rejects the
  // write, re-fetch so the screen shows what was really saved instead of a
  // change that silently never happened.
  const resyncStaff = (err: unknown) => {
    console.error('[cini] staff update failed, reloading from server:', err);
    if (staffUser) loadStaffBootstrap(staffUser.id, true).catch(() => {});
  };
  const resyncParent = (err: unknown) => {
    console.error('[cini] parent update failed, reloading from server:', err);
    if (parentAccount) loadParentBootstrap(parentAccount.id).catch(() => {});
  };

  // ---- Staff auth -----------------------------------------------------------
  const signInStaff = async (identifier: string, password: string) => {
    try {
      const { user } = await api.signInStaff(identifier, password);
      staffIdRef.current = user.id;
      await loadStaffBootstrap(user.id);
      return true;
    } catch {
      if (!staffUser) staffIdRef.current = null;
      return false;
    }
  };

  const signUpStaff = async (input: NewStaffInput): Promise<Result> => {
    try {
      const { user } = await api.signUpStaff(input);
      setStaffUser(user);
      setStaffLoaded(true);
      return { ok: true };
    } catch (e) {
      return failed(e, 'Could not create account.');
    }
  };

  /** Runs a change on the server, then shows what was really saved. */
  const staffChange = async (run: (staffId: string) => Promise<unknown>, fallback: string): Promise<Result> => {
    if (!staffUser) return { ok: false, error: 'You are signed out.' };
    staffWrites.current += 1;
    try {
      await run(staffUser.id);
      staffWrites.current += 1;
      await loadStaffBootstrap(staffUser.id, true).catch(() => {});
      return { ok: true };
    } catch (e) {
      return failed(e, fallback);
    }
  };

  const requestStaffVerification = (input: VerificationRequestInput) =>
    staffChange((id) => api.requestStaffVerification(id, input), 'Could not send your request.');
  const createNicuBaby = async (input: { id: string; weeks: number; days: number }) => {
    let created = '';
    const out = await staffChange(async (id) => { created = (await api.createNicuBaby(id, input)).id; }, 'Could not add the baby.');
    if (out.ok) setSelectedBabyId(created);
    return out;
  };
  const setCareTeamMember = (babyId: string, colleagueId: string, member: boolean) =>
    staffChange((id) => api.setCareTeamMember(id, babyId, colleagueId, member), 'Could not update the care team.');

  const signOutStaff = () => {
    // Before the session ends: the sensors stop reporting to it.
    Object.keys(staffStop.current).forEach((id) => void stopStaffSensor(id));
    void signOutSession('staff');
    staffWrites.current += 1;
    setColleagues([]);
    setStaffLoaded(false);
    setStaffSyncedAt(null);
    setStaffUser(null);
    setBabies([]);
    setDiapers([]);
    setGarments([]);
    setAlerts([]);
    setCareRecords([]);
    setMoisturePoints([]);
    setSelectedBabyId('');
  };

  const selectBaby = (babyId: string) => {
    if (babies.some((b) => b.id === babyId)) {
      setSelectedBabyId(babyId);
    }
  };

  // ---- Parent auth ----------------------------------------------------------
  const signUpParent = async (name: string, email: string, password: string) => {
    try {
      const { account } = await api.signUpParent(name, email, password);
      setParentAccount(account);
      setParentBabies([]);
      setDiaperLogs([]);
      setFeedLogs([]);
      setSleepLogs([]);
      setParentNotifications([]);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'Could not create account.' };
    }
  };

  const signInParent = async (email: string, password: string) => {
    try {
      const { account } = await api.signInParent(email, password);
      await loadParentBootstrap(account.id);
      return true;
    } catch {
      return false;
    }
  };

  const signOutParent = () => {
    void signOutSession('parent');
    Object.keys(stopFns.current).forEach((id) => void stopLiveSensor(id));
    setParentAccount(null);
    setParentBabies([]);
    setDiaperLogs([]);
    setFeedLogs([]);
    setSleepLogs([]);
    setParentNotifications([]);
  };

  const updateParentAccount = async (updates: Partial<ParentAccount>) => {
    if (!parentAccount) return { ok: false, error: 'You are signed out.' };
    try {
      const { account } = await api.updateParentAccount(parentAccount.id, updates);
      setParentAccount(account);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'Could not save your profile.' };
    }
  };

  const setParentSensor = async (babyId: string, connected: boolean, sensorId?: string) => {
    if (!parentAccount) return { ok: false, error: 'You are signed out.' };
    try {
      const { baby } = await api.setParentSensor(parentAccount.id, babyId, connected, sensorId);
      if (!connected) { try { localStorage.removeItem(`cini:ble:device:${babyId}`); } catch { /* storage unavailable */ } }
      setParentBabies((list) => list.map((b) => (b.id === babyId ? { ...b, ...baby } : b)));
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'Could not save the device.' };
    }
  };

  // ---- Live sensor (Bluetooth or simulation) -------------------------------
  const [liveSensors, setLiveSensors] = useState<Record<string, LiveSensor>>({});
  const stopFns = useRef<Record<string, () => Promise<void> | void>>({});
  const wetRef = useRef<Record<string, boolean>>({});

  const raiseWetAlert = (babyId: string, pct: number, simulated: boolean) => {
    const baby = parentBabies.find((b) => b.id === babyId);
    const name = baby?.name ?? 'Your baby';
    const now = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    setParentBabies((prev) => prev.map((b) => (b.id === babyId ? { ...b, moistureDetected: true, moistureDetectedAt: now } : b)));
    setParentNotifications((prev) => [
      {
        id: `pn-${Date.now()}`,
        babyId,
        family: 'care',
        title: 'Moisture detected',
        body: `${name}’s diaper is wet (${pct}%). Time for a fresh one.`,
        timeLabel: 'Just now',
        group: 'TODAY',
        unread: true,
        icon: 'diaper',
      },
      ...prev,
    ]);
    try { navigator.vibrate?.([300, 120, 300]); } catch { /* not supported */ }
    void (simulated ? notifySimulatedWet(babyId, name) : notifyWet(babyId, name));
  };

  const handleReading = (babyId: string, mode: LiveSensor['mode'], moisturePct: number, batteryPct?: number) => {
    setLiveSensors((prev) => ({ ...prev, [babyId]: { mode, moisturePct, batteryPct, updatedAt: Date.now() } }));
    const wet = moisturePct >= BLE_CONFIG.threshold;
    // Alert once per wetting; re-arm when the reading drops well below the threshold (fresh diaper).
    if (wet && !wetRef.current[babyId]) raiseWetAlert(babyId, moisturePct, mode === 'simulated');
    if (wet) wetRef.current[babyId] = true;
    else if (moisturePct < BLE_CONFIG.threshold - 15) wetRef.current[babyId] = false;
  };

  const stopLiveSensor = async (babyId: string) => {
    const stop = stopFns.current[babyId];
    delete stopFns.current[babyId];
    await stop?.();
    await cancelPlannedWet(babyId);
    setLiveSensors((prev) => { const next = { ...prev }; delete next[babyId]; return next; });
  };

  const connectLiveSensor = async (babyId: string) => {
    const notifications = await enableNotifications();
    await stopLiveSensor(babyId);
    try {
      const { deviceId, name } = await scanForModule();
      const sensorId = name.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 40);
      const owner = parentBabies.find((b) => b.id !== babyId && b.sensorId === sensorId);
      if (owner) return { ok: false, error: `That module already belongs to ${owner.name}. Each child needs their own.` };
      // Only the module already paired with this baby is accepted: a look-alike
      // device advertising the same name prefix is refused.
      const baby = parentBabies.find((b) => b.id === babyId);
      const bondKey = `cini:ble:device:${babyId}`;
      const bonded = (() => { try { return localStorage.getItem(bondKey); } catch { return null; } })();
      if (baby?.sensorId && baby.sensorId !== sensorId) {
        throw new Error(`This is not the module paired with ${baby.name} (${baby.sensorId}). Remove that module first to use another one.`);
      }
      if (bonded && bonded !== deviceId && baby?.sensorId) {
        throw new Error(`This device is not the one paired with ${baby.name}. Remove the module and pair it again if it was replaced.`);
      }
      try { localStorage.setItem(bondKey, deviceId); } catch { /* storage unavailable */ }
      setLiveSensors((prev) => ({ ...prev, [babyId]: { mode: 'connecting', moisturePct: 0, updatedAt: Date.now() } }));
      const stop = await connectModule(
        deviceId,
        (r) => handleReading(babyId, 'bluetooth', r.moisturePct, r.batteryPct),
        () => setLiveSensors((prev) => { const next = { ...prev }; delete next[babyId]; return next; }),
      );
      stopFns.current[babyId] = stop;
      const saved = await setParentSensor(babyId, true, sensorId);
      if (!saved.ok) {
        await stopLiveSensor(babyId);
        return saved;
      }
      return { ok: true, notifications };
    } catch (e) {
      setLiveSensors((prev) => { const next = { ...prev }; delete next[babyId]; return next; });
      const msg = e instanceof Error ? e.message : String(e);
      return { ok: false, error: /cancel/i.test(msg) ? 'No module selected.' : msg };
    }
  };

  /** Demo without hardware: the reading climbs from dry to wet over ~20 s. */
  const simulateLiveSensor = async (babyId: string) => {
    const start = 5, step = 6, everyMs = 1500;
    const notifications = await enableNotifications();
    await stopLiveSensor(babyId);
    if (notifications) {
      const name = parentBabies.find((b) => b.id === babyId)?.name ?? 'Your baby';
      await planSimulatedWet(babyId, name, Math.ceil((BLE_CONFIG.threshold - start) / step) * everyMs);
    }
    let pct = start;
    wetRef.current[babyId] = false;
    handleReading(babyId, 'simulated', pct, 88);
    const timer = window.setInterval(() => {
      pct = Math.min(100, pct + step);
      handleReading(babyId, 'simulated', pct, 88);
    }, everyMs);
    stopFns.current[babyId] = () => window.clearInterval(timer);
    return { notifications };
  };

  const createParentBaby = async (name: string, birthDateLabel?: string) => {
    if (!parentAccount) return false;
    try {
      await api.createParentBaby(parentAccount.id, name, birthDateLabel);
      await loadParentBootstrap(parentAccount.id);
      return true;
    } catch {
      return false;
    }
  };

  // ---- Derived --------------------------------------------------------------
  const authorizedBabies = babies;

  const activeAlertCount = useMemo(
    () => alerts.filter((a) => a.status === 'active').length,
    [alerts],
  );

  const isBabyPinned = (babyId: string) =>
    alerts.some((a) => a.babyId === babyId && a.status === 'active');

  const unreadNotificationCount = useMemo(
    () => parentNotifications.filter((n) => n.unread).length,
    [parentNotifications],
  );

  // ---- Staff actions ---------------------------------------------------------
  const acknowledgeAlert = (alertId: string) => {
    const now = formatTime24();
    staffWrites.current += 1;
    const who = staffUser?.name ?? 'Clinical Staff';
    setAlerts((prev) =>
      prev.map((a) =>
        a.id === alertId ? { ...a, acknowledgedBy: who, acknowledgedAt: now, acknowledgedTs: new Date().toISOString() } : a,
      ),
    );
    api.acknowledgeAlert(alertId, who, staffUser?.id).then(() => { staffWrites.current += 1; }).catch(resyncStaff);
  };

  const saveCareRecord: AppStateContextValue['saveCareRecord'] = ({
    babyId,
    diaperChanged,
    diaperChecked,
    skinInspected,
  }) => {
    const savedAt = formatTime24();
    const createdAt = new Date().toISOString();
    staffWrites.current += 1;
    const savedBy = staffUser?.name ?? 'Clinical Staff';
    const record: CareRecord = {
      id: `care-${Date.now()}`,
      babyId,
      diaperChanged,
      diaperChecked,
      skinInspected,
      savedAt,
      savedBy,
      createdAt,
    };
    setCareRecords((prev) => [record, ...prev]);

    if (diaperChanged) {
      // A simulated diaper is dry again too.
      if (staffSim.current[babyId] !== undefined) staffSim.current[babyId] = 5;
      setDiapers((prev) =>
        prev.map((d) => (d.babyId === babyId ? { ...d, moistureLevel: 'dry' } : d)),
      );
      setMoisturePoints((prev) => [
        ...prev,
        {
          id: `mp-${Date.now()}`,
          babyId,
          t: savedAt.slice(0, 5),
          relativeMoisture: 0,
          createdAt,
          marker: 'changed',
          markerLabel: `${savedAt.slice(0, 5)} Changed`,
        },
      ]);
      setAlerts((prev) =>
        prev.map((a) =>
          a.babyId === babyId && a.family === 'care' && a.status === 'active'
            ? { ...a, status: 'resolved', resolvedAt: savedAt, resolvedTs: createdAt }
            : a,
        ),
      );
    }

    api
      .saveCareRecord({ babyId, diaperChanged, diaperChecked, skinInspected, savedBy, staffId: staffUser?.id })
      .then(() => { staffWrites.current += 1; })
      .catch(resyncStaff);
    return record;
  };

  const pairOrSwapSensor: AppStateContextValue['pairOrSwapSensor'] = async (input) => {
    if (input.deviceType === 'diaper') await stopStaffSensor(input.babyId);
    return staffChange((id) => api.pairOrSwapSensor({ ...input, staffId: id }), 'Could not pair the sensor.');
  };

  const unpairSensor: AppStateContextValue['unpairSensor'] = async (babyId, deviceType) => {
    if (deviceType === 'diaper') await stopStaffSensor(babyId);
    return staffChange((id) => api.unpairSensor(id, babyId, deviceType), 'Could not remove the sensor.');
  };

  // ---- NICU sensors: this phone or computer receives the readings and passes them on ----
  const dropStaffSensor = (babyId: string) => {
    delete staffStop.current[babyId];
    delete staffSim.current[babyId];
    delete staffSent.current[babyId];
    setStaffSensors((prev) => { const next = { ...prev }; delete next[babyId]; return next; });
  };

  const stopStaffSensor = async (babyId: string) => {
    const stop = staffStop.current[babyId];
    const id = staffIdRef.current;
    if (!stop) return;
    dropStaffSensor(babyId);
    if (id) api.sensorDisconnected(id, babyId, false).then(() => refreshStaffRef.current()).catch(() => {});
    await stop();
  };

  const handleStaffReading = (babyId: string, sensorId: string, mode: LiveSensor['mode'], moisturePct: number, batteryPct?: number) => {
    const id = staffIdRef.current;
    if (!id) return;
    setStaffSensors((prev) => ({ ...prev, [babyId]: { mode, moisturePct, batteryPct, updatedAt: Date.now(), error: prev[babyId]?.error } }));
    const wet = moisturePct >= BLE_CONFIG.threshold;
    const sent = staffSent.current[babyId];
    const crossed = !sent || sent.wet !== wet;
    if (!crossed && Date.now() - sent.at < SEND_EVERY_MS) return;
    staffSent.current[babyId] = { at: Date.now(), wet };
    if (wet && crossed) { try { navigator.vibrate?.([300, 120, 300]); } catch { /* not supported */ } }
    const setError = (error?: string) => setStaffSensors((prev) => (prev[babyId] ? { ...prev, [babyId]: { ...prev[babyId], error } } : prev));
    api.saveReading(id, { babyId, sensorId, moisturePct, batteryPct, simulated: mode === 'simulated' })
      .then(() => { setError(undefined); if (crossed) void refreshStaffRef.current(); })
      .catch((e: unknown) => {
        // Send again with the next reading, crossing included.
        if (staffSent.current[babyId]) staffSent.current[babyId] = { at: Date.now() - SEND_EVERY_MS + 3000, wet: !wet };
        setError(e instanceof Error ? e.message : 'Reading not saved.');
      });
  };

  const connectStaffSensor = async (babyId: string): Promise<Result> => {
    await stopStaffSensor(babyId);
    const paired = diapers.find((d) => d.babyId === babyId);
    try {
      const { deviceId, name } = await scanForModule();
      const sensorId = name.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 40);
      // Never attach readings to the wrong baby: the module must carry the paired label.
      if (paired && paired.id !== sensorId) {
        return { ok: false, error: `This is not the module paired with ${babyId} (${paired.id}). Remove that module first to use another one.` };
      }
      if (!paired) {
        const out = await pairOrSwapSensor({ babyId, deviceType: 'diaper', newSensorId: sensorId });
        if (!out.ok) return out;
      }
      setStaffSensors((prev) => ({ ...prev, [babyId]: { mode: 'connecting', moisturePct: 0, updatedAt: Date.now() } }));
      const stop = await connectModule(
        deviceId,
        (r) => handleStaffReading(babyId, sensorId, 'bluetooth', r.moisturePct, r.batteryPct),
        () => {
          // Fires for our own disconnection too, once the sensor is already dropped.
          if (!staffStop.current[babyId]) return;
          dropStaffSensor(babyId);
          if (staffIdRef.current) api.sensorDisconnected(staffIdRef.current, babyId, true).then(() => refreshStaffRef.current()).catch(() => {});
        },
      );
      staffStop.current[babyId] = stop;
      return { ok: true };
    } catch (e) {
      dropStaffSensor(babyId);
      const msg = e instanceof Error ? e.message : String(e);
      return { ok: false, error: /cancel/i.test(msg) ? 'No module selected.' : msg };
    }
  };

  /** Test babies only: the reading climbs from dry to wet in about 20 seconds. */
  const simulateStaffSensor = async (babyId: string): Promise<Result> => {
    if (!canSimulate(babyId)) return { ok: false, error: 'Simulated readings are only allowed for a test baby (ID starting with TEST-).' };
    const paired = diapers.find((d) => d.babyId === babyId);
    if (!paired) return { ok: false, error: 'Pair a sensor with this baby first.' };
    await stopStaffSensor(babyId);
    staffSim.current[babyId] = 5;
    const step = () => {
      const pct = staffSim.current[babyId];
      if (pct === undefined) return;
      handleStaffReading(babyId, paired.id, 'simulated', pct, 88);
      staffSim.current[babyId] = Math.min(92, pct + 6);
    };
    step();
    const timer = window.setInterval(step, 1500);
    staffStop.current[babyId] = () => window.clearInterval(timer);
    return { ok: true };
  };

  // ---- Parent actions --------------------------------------------------------
  const logDiaperChange: AppStateContextValue['logDiaperChange'] = ({
    babyId,
    type,
    timeLabel,
    isNow = false,
    skinChecked,
    notes,
  }) => {
    const displayTime = isNow ? formatTime12() : timeLabel;
    // Back-filled entries from yesterday go in the journal but not in today's totals.
    const earlier = displayTime.startsWith('Yesterday');
    const at = earlier ? `yesterday at ${displayTime.slice('Yesterday, '.length)}` : `at ${displayTime}`;
    const entry: DiaperLog = {
      id: `dl-${Date.now()}`,
      babyId,
      type,
      timeLabel: displayTime,
      skinChecked,
      notes: notes?.trim() || undefined,
      loggedBy: 'Logged by you',
    };
    setDiaperLogs((prev) => [entry, ...prev]);
    setParentNotifications((prev) => [
      {
        id: `pn-${Date.now()}`,
        babyId,
        family: 'care',
        title: 'Diaper change logged',
        body: `A ${type.toLowerCase()} diaper change was recorded ${at}.`,
        timeLabel: 'Just now',
        group: 'TODAY',
        unread: true,
        icon: 'book',
      },
      ...prev.map((n) =>
        n.babyId === babyId && n.title === 'Moisture detected' ? { ...n, unread: false } : n,
      ),
    ]);
    setParentBabies((prev) =>
      prev.map((b) =>
        b.id === babyId && !earlier
          ? { ...b, moistureDetected: false, lastChangedAt: displayTime, lastChangedAgo: 'Just now', diaperChangesToday: b.diaperChangesToday + 1 }
          : b,
      ),
    );
    api
      .logDiaperChange({ babyId, type, timeLabel: displayTime, skinChecked, notes, accountId: parentAccount?.id })
      .catch(resyncParent);
  };

  const logFeedOrSleep: AppStateContextValue['logFeedOrSleep'] = ({ babyId, kind, detail, amountMl, timeLabel }) => {
    const now = timeLabel?.trim() || formatTime12();
    const earlier = now.startsWith('Yesterday');
    if (kind === 'feed') {
      const ml = amountMl || 120;
      setFeedLogs((prev) => [
        { id: `fl-${Date.now()}`, babyId, timeLabel: now, amountMl: ml, method: detail || 'Bottle feed' },
        ...prev,
      ]);
      setParentBabies((prev) => prev.map((b) => (b.id === babyId && !earlier ? { ...b, feedsToday: b.feedsToday + 1 } : b)));
    } else {
      setSleepLogs((prev) => [
        { id: `sl-${Date.now()}`, babyId, title: 'Woke up from a nap', timeLabel: now, durationLabel: detail || '1h 30m' },
        ...prev,
      ]);
      setParentBabies((prev) =>
        prev.map((b) =>
          b.id === babyId && !earlier
            ? { ...b, sleepTodayLabel: addDurationLabels(b.sleepTodayLabel, detail || '1h 30m') }
            : b,
        ),
      );
    }
    api.logFeedOrSleep({ babyId, kind, detail, amountMl, timeLabel: now, accountId: parentAccount?.id }).catch(resyncParent);
  };

  const markNotificationRead = (id: string) => {
    setParentNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, unread: false } : n)));
    if (parentAccount) api.markNotificationsRead(id, parentAccount.id).catch(resyncParent);
  };

  const markAllNotificationsRead = () => {
    setParentNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    if (parentAccount) api.markNotificationsRead(undefined, parentAccount.id).catch(resyncParent);
  };

  return (
    <AppStateContext.Provider
      value={{
        staffUser,
        staffVerified: staffUser?.verification?.status === 'approved',
        staffLoaded,
        staffSyncedAt,
        refreshStaff,
        signUpStaff,
        requestStaffVerification,
        colleagues,
        createNicuBaby,
        setCareTeamMember,
        staffSensors,
        connectStaffSensor,
        simulateStaffSensor,
        stopStaffSensor,
        unpairSensor,
        signInStaff,
        signOutStaff,
        authorizedBabies,
        selectedBabyId,
        selectBaby,
        diapers,
        garments,
        alerts,
        careRecords,
        moisturePoints,
        activeAlertCount,
        isBabyPinned,
        acknowledgeAlert,
        saveCareRecord,
        pairOrSwapSensor,
        parentAccount,
        signUpParent,
        signInParent,
        signOutParent,
        updateParentAccount,
        parentBabies,
        createParentBaby,
        setParentSensor,
        liveSensors,
        connectLiveSensor,
        simulateLiveSensor,
        stopLiveSensor,
        diaperLogs,
        feedLogs,
        sleepLogs,
        parentNotifications,
        unreadNotificationCount,
        logDiaperChange,
        logFeedOrSleep,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used within AppStateProvider');
  return ctx;
}
