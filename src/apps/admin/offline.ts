// Offline support for the admin console: tracks connectivity and keeps the
// last data loaded from the server so the console still opens without a network.
import { useEffect, useState } from 'react';
import type { AdminOverview, AdminStats } from '../../types/cini';

const KEY = 'cini:admin:cache';
const MAX_AGE_MS = 3 * 24 * 3600 * 1000;

export interface AdminCache {
  adminId: string;
  savedAt: string;
  overview?: AdminOverview;
  stats?: AdminStats;
}

export function readCache(adminId: string): AdminCache | null {
  try {
    const c = JSON.parse(localStorage.getItem(KEY) ?? 'null') as AdminCache | null;
    if (!c || c.adminId !== adminId) return null;
    // Never keep personal data around for more than 3 days.
    if (Date.now() - new Date(c.savedAt).getTime() > MAX_AGE_MS) { localStorage.removeItem(KEY); return null; }
    return c;
  } catch {
    return null;
  }
}

export function writeCache(adminId: string, patch: Partial<Pick<AdminCache, 'overview' | 'stats'>>) {
  try {
    // Field by field, so patient records kept by older versions are dropped.
    const prev = readCache(adminId);
    const next: AdminCache = { adminId, savedAt: new Date().toISOString(), overview: patch.overview ?? prev?.overview, stats: patch.stats ?? prev?.stats };
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch { /* storage full or blocked: offline copy is best effort */ }
}

export function clearCache() {
  localStorage.removeItem(KEY);
}

export function useOnline() {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  return online;
}
