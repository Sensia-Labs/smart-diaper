// Smart diaper module settings (see .env.example). Values come from the firmware.
const env = import.meta.env;

export const BLE_CONFIG = {
  namePrefix: (env.VITE_BLE_NAME_PREFIX as string | undefined) || 'SD-',
  serviceUuid: ((env.VITE_BLE_SERVICE_UUID as string | undefined) || '').toLowerCase(),
  moistureUuid: ((env.VITE_BLE_MOISTURE_UUID as string | undefined) || '').toLowerCase(),
  format: ((env.VITE_BLE_MOISTURE_FORMAT as string | undefined) || 'percent') as 'percent' | 'raw16',
  rawMax: Number(env.VITE_BLE_RAW_MAX) || 4095,
  threshold: Number(env.VITE_MOISTURE_THRESHOLD) || 60,
  batteryService: '0000180f-0000-1000-8000-00805f9b34fb',
  batteryLevel: '00002a19-0000-1000-8000-00805f9b34fb',
};

/** True once the firmware's service and characteristic IDs are set. */
export const bleConfigured = () => Boolean(BLE_CONFIG.serviceUuid && BLE_CONFIG.moistureUuid);
