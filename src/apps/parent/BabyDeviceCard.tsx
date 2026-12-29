import React, { useState } from 'react';
import { Card, PillButton } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import { BLE_CONFIG, bleConfigured } from '../../ble/config';
import type { ParentBaby } from '../../types/cini';
import { t } from '../../i18n';

const MODULE_ID = /^[A-Z0-9][A-Z0-9-]{3,39}$/;
const BLOCKED = 'Notifications are blocked. Allow them for this app in your phone settings to be alerted.';

/** One child's own diaper module: connect it, watch it live, simulate a wet diaper, or remove it. */
export function BabyDeviceCard({ baby }: { baby: ParentBaby }) {
  const { setParentSensor, liveSensors, connectLiveSensor, simulateLiveSensor, stopLiveSensor } = useAppState();
  const live = liveSensors[baby.id];
  const wet = !!live && live.moisturePct >= BLE_CONFIG.threshold;

  const [adding, setAdding] = useState(false);
  const [moduleId, setModuleId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const inputId = `module-id-${baby.id}`;

  const run = async (action: () => Promise<void>) => {
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  };

  const pairById = (e: React.FormEvent) => {
    e.preventDefault();
    const id = moduleId.trim().toUpperCase();
    if (!MODULE_ID.test(id)) {
      setError(t('Enter the module ID printed on the back of the module (letters, numbers and dashes, e.g. SD-4F21-A9).'));
      return;
    }
    void run(async () => {
      const res = await setParentSensor(baby.id, true, id);
      if (!res.ok) { setError(res.error ?? t('Could not pair the module. Please try again.')); return; }
      setAdding(false);
      setModuleId('');
      setMessage(t('Module {0} is now paired with {1}.', id, baby.name));
    });
  };

  const connect = () => run(async () => {
    const res = await connectLiveSensor(baby.id);
    if (!res.ok) { setError(res.error ?? t('Could not connect to the module.')); return; }
    setAdding(false);
    setMessage(res.notifications ? t('Connected. You’ll get an alert as soon as {0}’s diaper is wet.', baby.name) : BLOCKED);
  });

  const simulate = () => run(async () => {
    const { notifications } = await simulateLiveSensor(baby.id);
    setMessage(notifications ? t('Simulation started. The alert arrives in about 15 seconds.') : BLOCKED);
  });

  const stop = () => run(() => stopLiveSensor(baby.id));

  const remove = () => run(async () => {
    await stopLiveSensor(baby.id);
    const res = await setParentSensor(baby.id, false);
    if (res.ok) setMessage(t('{0}’s module was removed.', baby.name));
    else setError(res.error ?? t('Something went wrong. Please try again.'));
  });

  return (
    <Card variant="parent" className="device-tile" role="group" aria-label={t('{0}’s device', baby.name)}>
      <div className="device-tile__head">
        <span className="parent-chip-44" style={{ background: baby.diaperConnected ? '#cdee3d' : '#f0f1f4' }}>
          <img src="/assets/parent/device.svg" alt="" width={22} height={22} />
        </span>
        <div className="device-tile__name">
          <p className="parent-list-row__title">{baby.name}</p>
          <p className="parent-list-row__sub">
            {baby.diaperConnected
              ? t('{0} · Battery {1}%', baby.sensorId ? t('Module {0}', baby.sensorId) : t('Module paired'), live?.batteryPct ?? baby.diaperBatteryPct)
              : t('No device yet')}
          </p>
        </div>
        {baby.diaperConnected && !live && (
          <button type="button" className="parent-section-link device-tile__remove" disabled={busy} onClick={remove}>{t('Remove')}</button>
        )}
      </div>

      {live && (
        <>
          <div className="device-tile__live">
            <span>{live.mode === 'connecting' ? t('Connecting…') : live.mode === 'simulated' ? t('Live · simulation') : t('Live · Bluetooth')}</span>
            <span style={{ color: wet ? '#b4441c' : '#101117' }}>{wet ? t('Wet') : t('Dry')} · {live.moisturePct}%</span>
          </div>
          <div className="device-tile__meter" role="meter" aria-label={t('Moisture')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={live.moisturePct}>
            <div style={{ width: `${live.moisturePct}%`, background: wet ? '#f08a5d' : '#cdee3d' }} />
            <span aria-hidden="true" style={{ left: `${BLE_CONFIG.threshold}%` }} />
          </div>
          <PillButton variant="parent-outline" disabled={busy} onClick={stop}>
            {live.mode === 'simulated' ? t('Stop simulation') : t('Stop live alerts')}
          </PillButton>
        </>
      )}

      {baby.diaperConnected && !live && (
        <>
          <PillButton variant="parent-lime" disabled={busy} onClick={connect}>{busy ? t('Please wait…') : t('Connect via Bluetooth')}</PillButton>
          <PillButton variant="parent-outline" disabled={busy} onClick={simulate}>{t('Simulate a wet diaper')}</PillButton>
        </>
      )}

      {!baby.diaperConnected && !live && !adding && (
        <PillButton variant="parent-lime" onClick={() => { setError(null); setMessage(null); setAdding(true); }}>{t('Connect a device')}</PillButton>
      )}

      {!baby.diaperConnected && !live && adding && (
        <form className="device-tile__form" onSubmit={pairById}>
          <div>
            <label className="parent-field-label" htmlFor={inputId}>{t('Module ID')}</label>
            <div className="parent-input-wrap">
              <input id={inputId} className="parent-input" placeholder={t('e.g. SD-4F21-A9')} value={moduleId}
                onChange={(e) => setModuleId(e.target.value.toUpperCase())} autoComplete="off" />
            </div>
            <p className="device-tile__hint">{t('Printed on the back of the module and on its box.')}</p>
          </div>
          <PillButton type="submit" variant="parent-lime" disabled={busy}>{busy ? t('Pairing…') : t('Pair by module ID')}</PillButton>
          {bleConfigured() && (
            <PillButton variant="parent-outline" disabled={busy} onClick={connect}>{t('Scan with Bluetooth')}</PillButton>
          )}
          <PillButton variant="parent-outline" disabled={busy} onClick={() => { setAdding(false); setError(null); }}>{t('Cancel')}</PillButton>
        </form>
      )}

      {error && <p role="alert" className="device-tile__error">{t(error)}</p>}
      {message && <p role="status" className="device-tile__message">{t(message)}</p>}
    </Card>
  );
}
