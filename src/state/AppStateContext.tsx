import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { connectModule, scanForModule } from '../ble/diaperSensor';
import { BLE_CONFIG } from '../ble/config';
import { cancelPlannedWet, enableNotifications, notifySimulatedWet, notifyWet, planSimulatedWet } from '../notify';
import { api, SessionExpiredError, signOutSession, isDemoMode } from '../api/client';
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

export interface LiveSensor {
  mode: 'connecting' | 'bluetooth' | 'simulated';
  moisturePct: number;
  batteryPct?: number;
  updatedAt: number;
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

interface AppStateContextValue {
  // Staff
  staffUser: StaffUser | null;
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
  }) => void;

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

  // Parent
  const [parentAccount, setParentAccountState] = useState<ParentAccount | null>(() =>
    readSession<ParentAccount>(PARENT_SESSION_KEY),
  );

  const setStaffUser = (user: StaffUser | null) => {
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
    const data = await api.fetchStaffBootstrap(staffId);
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
      await loadStaffBootstrap(user.id);
      setStaffUser(user);
      return true;
    } catch {
      return false;
    }
  };

  const signOutStaff = () => {
    void signOutSession('staff');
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
    const who = staffUser?.name ?? 'Clinical Staff';
    setAlerts((prev) =>
      prev.map((a) =>
        a.id === alertId ? { ...a, acknowledgedBy: who, acknowledgedAt: now } : a,
      ),
    );
    api.acknowledgeAlert(alertId, who, staffUser?.id).catch(resyncStaff);
  };

  const saveCareRecord: AppStateContextValue['saveCareRecord'] = ({
    babyId,
    diaperChanged,
    diaperChecked,
    skinInspected,
  }) => {
    const savedAt = formatTime24();
    const savedBy = staffUser?.name ?? 'Clinical Staff';
    const record: CareRecord = {
      id: `care-${Date.now()}`,
      babyId,
      diaperChanged,
      diaperChecked,
      skinInspected,
      savedAt,
      savedBy,
    };
    setCareRecords((prev) => [record, ...prev]);

    if (diaperChanged) {
      setDiapers((prev) =>
        prev.map((d) => (d.babyId === babyId ? { ...d, moistureLevel: 'dry', lastSync: savedAt } : d)),
      );
      setMoisturePoints((prev) => [
        ...prev,
        {
          id: `mp-${Date.now()}`,
          babyId,
          t: savedAt.slice(0, 5),
          relativeMoisture: 15,
          marker: 'changed',
          markerLabel: `${savedAt.slice(0, 5)} Changed`,
        },
      ]);
      setAlerts((prev) =>
        prev.map((a) =>
          a.babyId === babyId && a.family === 'care' && a.status === 'active'
            ? { ...a, status: 'resolved', resolvedAt: savedAt }
            : a,
        ),
      );
    }

    api
      .saveCareRecord({ babyId, diaperChanged, diaperChecked, skinInspected, savedBy, staffId: staffUser?.id })
      .catch(resyncStaff);
    return record;
  };

  const pairOrSwapSensor: AppStateContextValue['pairOrSwapSensor'] = ({ babyId, deviceType, newSensorId }) => {
    const now = formatTime24();
    if (deviceType === 'diaper') {
      setDiapers((prev) =>
        prev.map((d) =>
          d.babyId === babyId ? { ...d, id: newSensorId, connected: true, bleRssiDbm: -56, lastSync: now } : d,
        ),
      );
    } else {
      setGarments((prev) =>
        prev.map((g) =>
          g.babyId === babyId
            ? { ...g, id: newSensorId, connected: true, batteryPct: 92, lastSeen: now, signalQuality: 'Good Signal' }
            : g,
        ),
      );
      setAlerts((prev) =>
        prev.map((a) =>
          a.babyId === babyId && a.family === 'technical' && a.status === 'active'
            ? { ...a, status: 'resolved', resolvedAt: now }
            : a,
        ),
      );
    }
    api.pairOrSwapSensor({ babyId, deviceType, newSensorId, staffId: staffUser?.id }).catch(resyncStaff);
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
