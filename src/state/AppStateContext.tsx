import React, { createContext, useContext, useMemo, useState } from 'react';
import { api } from '../api/client';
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
  updateParentAccount: (updates: Partial<ParentAccount>) => void;
  parentBabies: ParentBaby[];
  selectedParentBabyId: string;
  selectParentBaby: (babyId: string) => void;
  createParentBaby: (name: string, birthDateLabel?: string) => Promise<boolean>;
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
  }) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  // Staff
  const [staffUser, setStaffUser] = useState<StaffUser | null>(null);
  const [babies, setBabies] = useState<Baby[]>([]);
  const [selectedBabyId, setSelectedBabyId] = useState<string>('');
  const [diapers, setDiapers] = useState<DiaperDevice[]>([]);
  const [garments, setGarments] = useState<GarmentDevice[]>([]);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [careRecords, setCareRecords] = useState<CareRecord[]>([]);
  const [moisturePoints, setMoisturePoints] = useState<MoisturePoint[]>([]);

  // Parent
  const [parentAccount, setParentAccount] = useState<ParentAccount | null>(null);
  const [parentBabies, setParentBabies] = useState<ParentBaby[]>([]);
  const [selectedParentBabyId, setSelectedParentBabyId] = useState<string>('');
  const [diaperLogs, setDiaperLogs] = useState<DiaperLog[]>([]);
  const [feedLogs, setFeedLogs] = useState<FeedLog[]>([]);
  const [sleepLogs, setSleepLogs] = useState<SleepLog[]>([]);
  const [parentNotifications, setParentNotifications] = useState<ParentNotification[]>([]);

  const loadStaffBootstrap = async (staffId: string) => {
    const data = await api.fetchStaffBootstrap(staffId);
    setBabies(data.babies);
    setDiapers(data.diapers);
    setGarments(data.garments);
    setAlerts(data.alerts);
    setCareRecords(data.careRecords);
    setMoisturePoints(data.moisturePoints);
    setSelectedBabyId(data.babies[0]?.id ?? '');
  };

  const loadParentBootstrap = async (accountId: string) => {
    const data = await api.fetchParentBootstrap(accountId);
    setParentAccount(data.account);
    setParentBabies(data.babies);
    setDiaperLogs(data.diaperLogs);
    setFeedLogs(data.feedLogs);
    setSleepLogs(data.sleepLogs);
    setParentNotifications(data.notifications);
    setSelectedParentBabyId(data.babies[0]?.id ?? '');
  };

  // ---- Staff auth -----------------------------------------------------------
  const signInStaff = async (identifier: string, password: string) => {
    try {
      const { user } = await api.signInStaff(identifier, password);
      setStaffUser(user);
      await loadStaffBootstrap(user.id);
      return true;
    } catch {
      return false;
    }
  };

  const signOutStaff = () => {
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
      setSelectedParentBabyId('');
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'Could not create account.' };
    }
  };

  const signInParent = async (email: string, password: string) => {
    try {
      const { account } = await api.signInParent(email, password);
      setParentAccount(account);
      await loadParentBootstrap(account.id);
      return true;
    } catch {
      return false;
    }
  };

  const signOutParent = () => {
    setParentAccount(null);
    setParentBabies([]);
    setDiaperLogs([]);
    setFeedLogs([]);
    setSleepLogs([]);
    setParentNotifications([]);
    setSelectedParentBabyId('');
  };

  const updateParentAccount = (updates: Partial<ParentAccount>) => {
    if (!parentAccount) return;
    const next = { ...parentAccount, ...updates };
    setParentAccount(next);
    api.updateParentAccount(parentAccount.id, updates).catch(() => {});
  };

  const selectParentBaby = (babyId: string) => {
    if (parentBabies.some((b) => b.id === babyId)) {
      setSelectedParentBabyId(babyId);
    }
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
    api.acknowledgeAlert(alertId, who).catch(() => {});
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

    api.saveCareRecord({ babyId, diaperChanged, diaperChecked, skinInspected, savedBy }).catch(() => {});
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
    api.pairOrSwapSensor({ babyId, deviceType, newSensorId }).catch(() => {});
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
        body: `A ${type.toLowerCase()} diaper change was recorded at ${displayTime}.`,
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
        b.id === babyId
          ? { ...b, moistureDetected: false, lastChangedAt: displayTime, lastChangedAgo: 'Just now', diaperChangesToday: b.diaperChangesToday + 1 }
          : b,
      ),
    );
    api.logDiaperChange({ babyId, type, timeLabel: displayTime, skinChecked, notes }).catch(() => {});
  };

  const logFeedOrSleep: AppStateContextValue['logFeedOrSleep'] = ({ babyId, kind, detail, amountMl }) => {
    const now = formatTime12();
    if (kind === 'feed') {
      const ml = amountMl || 120;
      setFeedLogs((prev) => [
        { id: `fl-${Date.now()}`, babyId, timeLabel: now, amountMl: ml, method: detail || 'Bottle feed' },
        ...prev,
      ]);
      setParentBabies((prev) => prev.map((b) => (b.id === babyId ? { ...b, feedsToday: b.feedsToday + 1 } : b)));
    } else {
      setSleepLogs((prev) => [
        { id: `sl-${Date.now()}`, babyId, title: 'Woke up from a nap', timeLabel: now, durationLabel: detail || '1h 30m' },
        ...prev,
      ]);
      setParentBabies((prev) =>
        prev.map((b) =>
          b.id === babyId
            ? { ...b, sleepTodayLabel: addDurationLabels(b.sleepTodayLabel, detail || '1h 30m') }
            : b,
        ),
      );
    }
    api.logFeedOrSleep({ babyId, kind, detail, amountMl }).catch(() => {});
  };

  const markNotificationRead = (id: string) => {
    setParentNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, unread: false } : n)));
    if (parentAccount) api.markNotificationsRead(id, parentAccount.id).catch(() => {});
  };

  const markAllNotificationsRead = () => {
    setParentNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    if (parentAccount) api.markNotificationsRead(undefined, parentAccount.id).catch(() => {});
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
        selectedParentBabyId,
        selectParentBaby,
        createParentBaby,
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
