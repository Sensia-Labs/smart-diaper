// "Diaper is wet" notifications. The iOS / Android apps need the native plugin:
// the browser Notification API does not exist inside a mobile WebView.
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { t } from './i18n';

const CHANNEL = 'wet-alerts';
const isNative = Capacitor.isNativePlatform();

/** One stable notification id per baby, so each child has their own alert. */
function idFor(babyId: string): number {
  let h = 0;
  for (const c of babyId) h = (h * 31 + c.charCodeAt(0)) | 0;
  return (h & 0x7fffffff) || 1;
}

/** Asks for permission if needed. Returns whether notifications can be shown. */
export async function enableNotifications(): Promise<boolean> {
  try {
    if (isNative) {
      if ((await LocalNotifications.requestPermissions()).display !== 'granted') return false;
      if (Capacitor.getPlatform() === 'android') {
        await LocalNotifications.createChannel({
          id: CHANNEL, name: t('Wet diaper alerts'), description: t('When a diaper module detects moisture'),
          importance: 5, visibility: 1, vibration: true,
        });
      }
      return true;
    }
    if (typeof Notification === 'undefined') return false;
    if (Notification.permission === 'default') await Notification.requestPermission();
    return Notification.permission === 'granted';
  } catch (err) {
    console.error('[cini] notifications unavailable:', err);
    return false;
  }
}

async function send(babyId: string, name: string, at?: Date): Promise<void> {
  const title = t('Moisture detected');
  const body = t('{0}’s diaper is wet. Time for a fresh one.', name);
  try {
    if (isNative) {
      await LocalNotifications.schedule({
        notifications: [{
          id: idFor(babyId), title, body, channelId: CHANNEL, foreground: true,
          // Without this, Android opens the "Alarms & reminders" settings page.
          isExactNotification: false,
          ...(at ? { schedule: { at, allowWhileIdle: true } } : {}),
        }],
      });
    } else if (!at && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification(title, { body, icon: '/favicon.svg' });
    }
  } catch (err) {
    console.error('[cini] could not send the notification:', err);
  }
}

export const notifyWet = (babyId: string, name: string) => send(babyId, name);

/** When each planned simulation alert is due. The plugin's own "pending" list also contains fired ones. */
const plannedAt = new Map<string, number>();
/** The phone's copy is due slightly after the app's own, so an open app always gets there first. */
const MARGIN_MS = 2000;

/**
 * Simulation: hand the alert to the phone in advance, because the system can
 * pause the app (and its timers) as soon as it goes to the background.
 */
export async function planSimulatedWet(babyId: string, name: string, inMs: number): Promise<void> {
  if (!isNative) return;
  const at = Date.now() + inMs + MARGIN_MS;
  plannedAt.set(babyId, at);
  await send(babyId, name, new Date(at));
}

/** Drops the alert planned for this baby, if any. */
export async function cancelPlannedWet(babyId: string): Promise<void> {
  if (!plannedAt.delete(babyId)) return;
  try {
    await LocalNotifications.cancel({ notifications: [{ id: idFor(babyId) }] });
  } catch (err) {
    console.error('[cini] could not cancel the planned notification:', err);
  }
}

/** The simulation just turned wet: alert now, unless the phone already did while the app was paused. */
export async function notifySimulatedWet(babyId: string, name: string): Promise<void> {
  if (Date.now() >= (plannedAt.get(babyId) ?? Infinity)) return;
  await cancelPlannedWet(babyId);
  await send(babyId, name);
}
