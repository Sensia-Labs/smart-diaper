import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';
import {
  INITIAL_ALERTS,
  INITIAL_BABIES,
  INITIAL_CARE_RECORDS,
  INITIAL_DIAPER_LOGS,
  INITIAL_DIAPERS,
  INITIAL_FEED_LOGS,
  INITIAL_GARMENTS,
  INITIAL_MOISTURE_POINTS,
  INITIAL_PARENT_ACCOUNT,
  INITIAL_PARENT_BABIES,
  INITIAL_PARENT_NOTIFICATIONS,
  INITIAL_SLEEP_LOGS,
  STAFF_USERS,
} from '../data/mockData';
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
  const now = new Date();
  return now.toTimeString().slice(0, 8);
}

function formatTime12(): string {
  const now = new Date();
  return now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

interface AppStateContextValue {
  // Staff Auth & Scoping
  staffUser: StaffUser | null;
  signInStaff: (email: string) => void;
  signOutStaff: () => void;

  // Staff Data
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

  // Staff Actions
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

  // Parent Auth & Data
  parentSignedIn: boolean;
  signInParent: (name?: string, email?: string) => void;
  signOutParent: () => void;
  parentAccount: ParentAccount;
  updateParentAccount: (updates: Partial<ParentAccount>) => void;
  parentBabies: ParentBaby[];
  selectedParentBabyId: string;
  selectParentBaby: (babyId: string) => void;
  diaperLogs: DiaperLog[];
  feedLogs: FeedLog[];
  sleepLogs: SleepLog[];
  parentNotifications: ParentNotification[];
  unreadNotificationCount: number;

  // Parent Actions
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
  // Staff state (start authenticated as Dr. Claire Vance so 01 Authorized babies is immediately usable; 00 Sign in is reachable via Sign out or /staff/sign-in)
  const [staffUser, setStaffUser] = useState<StaffUser | null>(STAFF_USERS[0]);
  const [babies, setBabies] = useState<Baby[]>(INITIAL_BABIES);
  const [selectedBabyId, setSelectedBabyId] = useState<string>('NICU-B04-892');
  const [diapers, setDiapers] = useState<DiaperDevice[]>(INITIAL_DIAPERS);
  const [garments, setGarments] = useState<GarmentDevice[]>(INITIAL_GARMENTS);
  const [alerts, setAlerts] = useState<AlertItem[]>(INITIAL_ALERTS);
  const [careRecords, setCareRecords] = useState<CareRecord[]>(INITIAL_CARE_RECORDS);
  const [moisturePoints, setMoisturePoints] = useState<MoisturePoint[]>(INITIAL_MOISTURE_POINTS);

  // Parent state
  const [parentSignedIn, setParentSignedIn] = useState<boolean>(true);
  const [parentAccount, setParentAccount] = useState<ParentAccount>(INITIAL_PARENT_ACCOUNT);
  const [parentBabies, setParentBabies] = useState<ParentBaby[]>(INITIAL_PARENT_BABIES);
  const [selectedParentBabyId, setSelectedParentBabyId] = useState<string>('baby-noah');
  const [diaperLogs, setDiaperLogs] = useState<DiaperLog[]>(INITIAL_DIAPER_LOGS);
  const [feedLogs, setFeedLogs] = useState<FeedLog[]>(INITIAL_FEED_LOGS);
  const [sleepLogs, setSleepLogs] = useState<SleepLog[]>(INITIAL_SLEEP_LOGS);
  const [parentNotifications, setParentNotifications] = useState<ParentNotification[]>(
    INITIAL_PARENT_NOTIFICATIONS,
  );

  // Hydrate from the fullstack API when reachable; otherwise keep bundled mock data.
  useEffect(() => {
    let cancelled = false;
    api
      .fetchBootstrap()
      .then((data) => {
        if (cancelled) return;
        setBabies(data.babies);
        setDiapers(data.diapers);
        setGarments(data.garments);
        setAlerts(data.alerts);
        setCareRecords(data.careRecords);
        setMoisturePoints(data.moisturePoints);
        setParentAccount(data.parentAccount);
        setParentBabies(data.parentBabies);
        setDiaperLogs(data.diaperLogs);
        setFeedLogs(data.feedLogs);
        setSleepLogs(data.sleepLogs);
        setParentNotifications(data.parentNotifications);
      })
      .catch(() => {
        // API unreachable — keep the bundled demo data.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const authorizedBabies = useMemo(() => {
    if (!staffUser) return [];
    return babies.filter((b) => b.authorizedStaffIds.includes(staffUser.id));
  }, [babies, staffUser]);

  const activeAlertCount = useMemo(() => {
    const authIds = new Set(authorizedBabies.map((b) => b.id));
    return alerts.filter((a) => a.status === 'active' && authIds.has(a.babyId)).length;
  }, [alerts, authorizedBabies]);

  const isBabyPinned = (babyId: string) => {
    return alerts.some((a) => a.babyId === babyId && a.status === 'active');
  };

  const signInStaff = (email: string) => {
    const normalized = email.trim().toLowerCase();
    const match = STAFF_USERS.find((u) => u.email.toLowerCase() === normalized);
    if (match) {
      setStaffUser(match);
    } else {
      setStaffUser({
        id: 'staff-claire',
        name: normalized ? normalized.split('@')[0] : 'Dr. Claire Vance',
        email: normalized || 'claire.vance@hospital.org',
        role: 'NICU Clinical Staff',
      });
    }
  };

  const signOutStaff = () => {
    setStaffUser(null);
  };

  const selectBaby = (babyId: string) => {
    if (authorizedBabies.some((b) => b.id === babyId)) {
      setSelectedBabyId(babyId);
    }
  };

  // Acknowledge stamps who and when, but leaves the alert Active (Section 5 rule)
  const acknowledgeAlert = (alertId: string) => {
    const now = formatTime24();
    const who = staffUser?.name ?? 'Clinical Staff';
    setAlerts((prev) =>
      prev.map((a) =>
        a.id === alertId
          ? {
              ...a,
              acknowledgedBy: who,
              acknowledgedAt: now,
            }
          : a,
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
        prev.map((d) =>
          d.babyId === babyId
            ? { ...d, moistureLevel: 'dry', lastSync: savedAt }
            : d,
        ),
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
      // Care recorded resolves active care alerts for that baby
      setAlerts((prev) =>
        prev.map((a) =>
          a.babyId === babyId && a.family === 'care' && a.status === 'active'
            ? { ...a, status: 'resolved', resolvedAt: savedAt }
            : a,
        ),
      );
    }

    api
      .saveCareRecord({ babyId, diaperChanged, diaperChecked, skinInspected, savedBy })
      .catch(() => {});

    return record;
  };

  const pairOrSwapSensor: AppStateContextValue['pairOrSwapSensor'] = ({
    babyId,
    deviceType,
    newSensorId,
  }) => {
    const now = formatTime24();
    if (deviceType === 'diaper') {
      setDiapers((prev) =>
        prev.map((d) =>
          d.babyId === babyId
            ? { ...d, id: newSensorId, connected: true, bleRssiDbm: -56, lastSync: now }
            : d,
        ),
      );
    } else {
      setGarments((prev) =>
        prev.map((g) =>
          g.babyId === babyId
            ? {
                ...g,
                id: newSensorId,
                connected: true,
                batteryPct: 92,
                lastSeen: now,
                signalQuality: 'Good Signal',
              }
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

  const signInParent = (name?: string, email?: string) => {
    setParentSignedIn(true);
    if (name || email) {
      setParentAccount((prev) => ({
        ...prev,
        name: name?.trim() || prev.name,
        email: email?.trim() || prev.email,
      }));
    }
  };

  const signOutParent = () => {
    setParentSignedIn(false);
  };

  const updateParentAccount = (updates: Partial<ParentAccount>) => {
    setParentAccount((prev) => ({ ...prev, ...updates }));
    api.updateParentAccount(updates).catch(() => {});
  };

  const selectParentBaby = (babyId: string) => {
    if (parentBabies.some((b) => b.id === babyId)) {
      setSelectedParentBabyId(babyId);
    }
  };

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
    setParentBabies((prev) =>
      prev.map((b) =>
        b.id === babyId
          ? {
              ...b,
              moistureDetected: false,
              lastChangedAt: displayTime,
              lastChangedAgo: 'Just now',
              diaperChangesToday: b.diaperChangesToday + 1,
            }
          : b,
      ),
    );
    api
      .logDiaperChange({ babyId, type, timeLabel: displayTime, skinChecked, notes })
      .catch(() => {});
  };

  const logFeedOrSleep: AppStateContextValue['logFeedOrSleep'] = ({
    babyId,
    kind,
    detail,
    amountMl,
  }) => {
    const now = formatTime12();
    if (kind === 'feed') {
      const ml = amountMl || 120;
      setFeedLogs((prev) => [
        {
          id: `fl-${Date.now()}`,
          babyId,
          timeLabel: now,
          amountMl: ml,
          method: detail || 'Bottle feed',
        },
        ...prev,
      ]);
      setParentBabies((prev) =>
        prev.map((b) => (b.id === babyId ? { ...b, feedsToday: b.feedsToday + 1 } : b)),
      );
    } else {
      setSleepLogs((prev) => [
        {
          id: `sl-${Date.now()}`,
          babyId,
          title: 'Woke up from a nap',
          timeLabel: now,
          durationLabel: detail || '1h 30m',
        },
        ...prev,
      ]);
    }
    api.logFeedOrSleep({ babyId, kind, detail, amountMl }).catch(() => {});
  };

  const markNotificationRead = (id: string) => {
    setParentNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, unread: false } : n)),
    );
    api.markNotificationsRead(id).catch(() => {});
  };

  const markAllNotificationsRead = () => {
    setParentNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    api.markNotificationsRead().catch(() => {});
  };

  const unreadNotificationCount = useMemo(
    () => parentNotifications.filter((n) => n.unread).length,
    [parentNotifications],
  );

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
        parentSignedIn,
        signInParent,
        signOutParent,
        parentAccount,
        updateParentAccount,
        parentBabies,
        selectedParentBabyId,
        selectParentBaby,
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

