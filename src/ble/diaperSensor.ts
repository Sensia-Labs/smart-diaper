// Connects to a smart diaper module over Bluetooth LE and streams moisture readings.
// Works in the native apps (Capacitor) and in Chrome/Edge on desktop & Android (Web Bluetooth).
import { BleClient } from '@capacitor-community/bluetooth-le';
import { BLE_CONFIG, bleConfigured } from './config';

export interface SensorReading { moisturePct: number; batteryPct?: number }

let initialized = false;
async function init() {
  if (!initialized) {
    await BleClient.initialize({ androidNeverForLocation: true });
    initialized = true;
  }
}

/** Rejects malformed packets instead of turning them into a reading. */
function parseMoisture(view: DataView): number {
  if (!view || view.byteLength < 1 || view.byteLength > 20) throw new Error('Malformed reading');
  if (BLE_CONFIG.format === 'raw16' && view.byteLength >= 2) {
    return Math.round(Math.min(100, (view.getUint16(0, true) / BLE_CONFIG.rawMax) * 100));
  }
  return Math.max(0, Math.min(100, view.getUint8(0)));
}

/** Opens the system picker filtered to smart diaper modules. Returns the chosen module. */
export async function scanForModule(): Promise<{ deviceId: string; name: string }> {
  if (!bleConfigured()) {
    throw new Error('Bluetooth IDs for the module are not set yet (VITE_BLE_SERVICE_UUID / VITE_BLE_MOISTURE_UUID).');
  }
  await init();
  const device = await BleClient.requestDevice({
    namePrefix: BLE_CONFIG.namePrefix,
    optionalServices: [BLE_CONFIG.serviceUuid, BLE_CONFIG.batteryService],
  });
  return { deviceId: device.deviceId, name: device.name || device.deviceId };
}

/** Connects and calls onReading for every moisture notification. Returns a disconnect function. */
export async function connectModule(
  deviceId: string,
  onReading: (r: SensorReading) => void,
  onDisconnect: () => void,
): Promise<() => Promise<void>> {
  await init();
  await BleClient.connect(deviceId, () => onDisconnect());
  let batteryPct: number | undefined;
  try {
    batteryPct = (await BleClient.read(deviceId, BLE_CONFIG.batteryService, BLE_CONFIG.batteryLevel)).getUint8(0);
  } catch {
    /* module without a battery service */
  }
  // First value right away, then every notification.
  try {
    onReading({ moisturePct: parseMoisture(await BleClient.read(deviceId, BLE_CONFIG.serviceUuid, BLE_CONFIG.moistureUuid)), batteryPct });
  } catch {
    /* characteristic may be notify-only */
  }
  await BleClient.startNotifications(deviceId, BLE_CONFIG.serviceUuid, BLE_CONFIG.moistureUuid, (view) => {
    try { onReading({ moisturePct: parseMoisture(view), batteryPct }); } catch { /* ignore malformed packet */ }
  });
  return async () => {
    try { await BleClient.stopNotifications(deviceId, BLE_CONFIG.serviceUuid, BLE_CONFIG.moistureUuid); } catch { /* already gone */ }
    try { await BleClient.disconnect(deviceId); } catch { /* already gone */ }
  };
}
