import type { DiaperDevice } from '../../types/cini';
import { locale, t } from '../../i18n';

export const isTestBaby = (id: string) => id.startsWith('TEST-');

export type SensorState = 'online' | 'offline' | 'waiting' | 'none';
/** `waiting`: a label was paired, but the module has not sent anything yet. */
export function sensorState(d: DiaperDevice | undefined | null): SensorState {
  if (!d) return 'none';
  if (d.connected) return 'online';
  return d.lastReadingAt ? 'offline' : 'waiting';
}
export const SENSOR_LABEL: Record<SensorState, string> = {
  online: 'Connected', offline: 'Disconnected', waiting: 'Waiting for first reading', none: 'No sensor',
};
export const LOW_BATTERY = 20;

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
export const isToday = (iso?: string | null) => Boolean(iso) && sameDay(new Date(iso!), new Date());

/** "14:32" today, "28 Dec, 14:32" before. */
export function whenLabel(iso?: string | null, fallback?: string): string {
  if (!iso) return fallback || '—';
  const d = new Date(iso);
  const time: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' };
  return isToday(iso) ? d.toLocaleTimeString(locale(), time) : d.toLocaleString(locale(), { day: 'numeric', month: 'short', ...time });
}

export function dayLabel(iso: string): string {
  const d = new Date(iso);
  if (isToday(iso)) return t('Today');
  if (sameDay(d, new Date(Date.now() - 86_400_000))) return t('Yesterday');
  return d.toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' });
}

export function agoLabel(iso?: string | null): string {
  if (!iso) return '—';
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (min < 1) return t('just now');
  if (min < 60) return t('{0} min ago', min);
  if (min < 1440) return t('{0} h {1} min ago', Math.floor(min / 60), min % 60);
  return t('{0} days ago', Math.floor(min / 1440));
}

export const ROLES = ['NICU Nurse', 'Midwife', 'Neonatologist', 'Nursing assistant', 'Other'];
