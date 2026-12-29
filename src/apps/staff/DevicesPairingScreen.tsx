// "Capteurs": every sensor of my babies at a glance, then the selected baby's devices.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, PillButton, StatusChip } from '../../components/primitives';
import { bleConfigured } from '../../ble/config';
import { canSimulate, useAppState } from '../../state/AppStateContext';
import { StaffShell } from './StaffShell';
import { Sheet } from './Sheet';
import { AddBabySheet } from './AddBabySheet';
import { agoLabel, isTestBaby, LOW_BATTERY, SENSOR_LABEL, sensorState, type SensorState } from './helpers';
import { t } from '../../i18n';

type DeviceType = 'diaper' | 'garment';
const TONE = { online: 'normal', offline: 'attention', waiting: 'neutral', none: 'neutral' } as const;
const ICON = {
  online: '/assets/staff/connected-check.svg', offline: '/assets/staff/bluetooth-warning.svg',
  waiting: '/assets/staff/disconnected-symbol.svg', none: '/assets/staff/disconnected-symbol.svg',
} as const;

function SensorChip({ state }: { state: SensorState }) {
  return <StatusChip tone={TONE[state]} iconSrc={ICON[state]} label={t(SENSOR_LABEL[state])} />;
}

export function DevicesPairingScreen() {
  const navigate = useNavigate();
  const {
    authorizedBabies, selectedBabyId, selectBaby, diapers, garments, staffSensors,
    connectStaffSensor, simulateStaffSensor, stopStaffSensor,
  } = useAppState();
  const [adding, setAdding] = useState(false);
  const [pairing, setPairing] = useState<DeviceType | null>(null);
  const [removing, setRemoving] = useState<DeviceType | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const baby = authorizedBabies.find((b) => b.id === selectedBabyId) ?? authorizedBabies[0];

  if (!baby) {
    return (
      <StaffShell title={t('Devices')} activeTab="devices" showBabyPill={false}>
        <Card variant="staff">
          <div className="empty">
            <img src="/assets/staff/smart-diaper-module.svg" alt="" width={40} height={40} />
            <h2>{t('No sensor to show')}</h2>
            <p>{t('A sensor always belongs to a baby. Add a baby first, then pair the sensor fixed to their diaper.')}</p>
            <PillButton variant="lime" onClick={() => setAdding(true)}>{t('Add a baby')}</PillButton>
          </div>
        </Card>
        {adding && <AddBabySheet onClose={() => setAdding(false)} />}
      </StaffShell>
    );
  }

  const rows = authorizedBabies.map((b) => {
    const device = diapers.find((d) => d.babyId === b.id);
    return { id: b.id, device, state: sensorState(device), low: device?.batteryPct != null && device.batteryPct <= LOW_BATTERY };
  });
  const count = (s: SensorState) => rows.filter((r) => r.state === s).length;
  const diaper = diapers.find((d) => d.babyId === baby.id);
  const garment = garments.find((g) => g.babyId === baby.id);
  const state = sensorState(diaper);
  const live = staffSensors[baby.id];

  const run = async (fn: () => Promise<{ ok: boolean; error?: string }>) => {
    setBusy(true);
    setError(null);
    const out = await fn();
    setBusy(false);
    if (!out.ok) setError(out.error ?? 'Something went wrong.');
  };
  const pick = (id: string) => { setError(null); selectBaby(id); };

  return (
    <StaffShell title={t('Devices')} subtitle={t('The sensors of your babies: connection, battery and pairing.')} activeTab="devices" showBabyPill={false}>
      <div className="mon-stats">
        <div><b>{count('online')}</b><span>{t('Connected')}</span></div>
        <div className={count('offline') ? 'is-warn' : ''}><b>{count('offline')}</b><span>{t('Disconnected')}</span></div>
        <div><b>{count('waiting') + count('none')}</b><span>{t('To connect or pair')}</span></div>
        <div className={rows.some((r) => r.low) ? 'is-warn' : ''}><b>{rows.filter((r) => r.low).length}</b><span>{t('Low battery')}</span></div>
      </div>

      <div className="dev-grid">
        <Card variant="staff" className="dev-list">
          <h2>{t('All sensors')}</h2>
          <ul>
            {rows.map((r) => (
              <li key={r.id}>
                <button type="button" className={r.id === baby.id ? 'is-active' : ''} aria-current={r.id === baby.id ? 'true' : undefined} onClick={() => pick(r.id)}>
                  <span><b className="staff-mono">{r.id}</b><small>{r.device ? `${r.device.id}${r.device.batteryPct != null ? ` · ${t('Battery {0}%', r.device.batteryPct)}` : ''}` : t('No sensor paired.')}</small></span>
                  <SensorChip state={r.state} />
                </button>
              </li>
            ))}
          </ul>
        </Card>

        <div className="dev-detail">
          <Card variant="staff">
            <div className="device-card">
              <div className="device-card__top">
                <div className={`device-symbol ${state === 'online' ? 'device-symbol--ok' : 'device-symbol--off'}`}>
                  <img src="/assets/staff/smart-diaper-module.svg" alt="" width={30} height={30} />
                </div>
                <div>
                  <h2 className="device-card__name">{t('Smart Diaper Module')}</h2>
                  <p className="dev-for">{t('Baby {0}', baby.id)} {isTestBaby(baby.id) && <span className="test-tag">{t('Test')}</span>}</p>
                  <SensorChip state={state} />
                </div>
              </div>

              {live && (
                <div className={`dev-live ${live.moisturePct >= 60 ? 'is-warn' : ''}`} role="status">
                  {live.mode === 'connecting' ? <b>{t('Connecting…')}</b> : (
                    <>
                      <p><span className="mon-dot" aria-hidden="true" />{live.mode === 'simulated' ? t('Simulated reading') : t('Live reading')}</p>
                      <div className="mon-pct"><b>{live.moisturePct}%</b><span>{live.moisturePct >= 60 ? t('Wet') : t('Dry')}</span></div>
                      <div className="mon-meter" aria-hidden="true"><i style={{ width: `${live.moisturePct}%` }} /></div>
                      <small>{t('Keep this app open near the baby: it passes the readings on to the whole team.')}</small>
                    </>
                  )}
                  {live.error && <p className="sf-error" role="alert">{t('Readings are not being saved: {0}', t(live.error))}</p>}
                </div>
              )}

              {diaper ? (
                <dl className="dev-facts">
                  <div><dt>{t('Sensor label')}</dt><dd className="staff-mono">{diaper.id}</dd></div>
                  <div><dt>{t('Battery')}</dt><dd className={diaper.batteryPct != null && diaper.batteryPct <= LOW_BATTERY ? 'is-warn' : ''}>{diaper.batteryPct != null ? `${diaper.batteryPct}%` : t('Unknown')}</dd></div>
                  <div><dt>{t('Last reading')}</dt><dd>{diaper.lastReadingAt ? agoLabel(diaper.lastReadingAt) : t('None yet')}</dd></div>
                  <div><dt>{t('Signal')}</dt><dd>{diaper.bleRssiDbm != null && diaper.connected ? `−${Math.abs(diaper.bleRssiDbm)} dBm` : t('Unavailable')}</dd></div>
                </dl>
              ) : <p className="dev-help">{t('No sensor for this baby yet. Connect by Bluetooth, or type the label printed on the module.')}</p>}

              {error && <p className="sf-error" role="alert">{t(error)}</p>}

              <div className="dev-actions">
                {live && live.mode !== 'connecting' ? (
                  <PillButton variant="outline" size="compact" onClick={() => void stopStaffSensor(baby.id)}>{live.mode === 'simulated' ? t('Stop the simulation') : t('Disconnect')}</PillButton>
                ) : (
                  <PillButton variant="lime" size="compact" disabled={busy || !bleConfigured()} leadingIcon={<img src="/assets/staff/pair-sensor-bluetooth.svg" alt="" width={22} height={22} />}
                    onClick={() => void run(() => connectStaffSensor(baby.id))}>{t('Connect by Bluetooth')}</PillButton>
                )}
                <PillButton variant="outline" size="compact" onClick={() => { setError(null); setPairing('diaper'); }}>{diaper ? t('Replace the sensor') : t('Enter the label')}</PillButton>
                {diaper && canSimulate(baby.id) && !live && <PillButton variant="outline" size="compact" disabled={busy} onClick={() => void run(() => simulateStaffSensor(baby.id))}>{t('Simulate readings')}</PillButton>}
                {diaper && <button type="button" className="staff-text-link is-danger" onClick={() => setRemoving('diaper')}>{t('Remove the sensor')}</button>}
              </div>
              {!bleConfigured() && <p className="dev-help">{t('Bluetooth is not available in this version yet: the module’s technical IDs still have to be set. You can already pair labels.')}{!canSimulate(baby.id) && ` ${t('To try readings, add a baby whose ID starts with TEST-.')}`}</p>}
            </div>
          </Card>

          <Card variant="staff">
            <div className="device-card">
              <div className="device-card__top">
                <div className={`device-symbol ${garment?.connected ? 'device-symbol--ok' : 'device-symbol--off'}`}>
                  <img src="/assets/staff/smart-garment.svg" alt="" width={30} height={30} />
                </div>
                <div>
                  <h2 className="device-card__name">{t('Smart Garment')}</h2>
                  {garment?.connected
                    ? <StatusChip tone="normal" iconSrc={ICON.online} label={t('Connected')} />
                    : <StatusChip tone="neutral" iconSrc={ICON.none} label={garment ? (garment.lastSeen ? t('Disconnected') : t('Paired')) : t('Not paired')} />}
                </div>
              </div>
              {garment ? (
                <dl className="dev-facts">
                  <div><dt>{t('Sensor label')}</dt><dd className="staff-mono">{garment.id}</dd></div>
                  <div><dt>{t('Battery')}</dt><dd>{garment.batteryPct != null ? `${garment.batteryPct}%` : t('Unknown')}</dd></div>
                  {garment.lastSeen && <div><dt>{t('Last seen')}</dt><dd className="staff-mono">{garment.lastSeen.slice(0, 5)}</dd></div>}
                </dl>
              ) : null}
              {!garment?.lastSeen && <p className="dev-help">{t('The garment’s temperature and SpO2 are not received by the app yet. You can record which garment the baby wears.')}</p>}
              <div className="dev-actions">
                <PillButton variant="outline" size="compact" onClick={() => { setError(null); setPairing('garment'); }}>{garment ? t('Replace the garment') : t('Enter the label')}</PillButton>
                {garment && <button type="button" className="staff-text-link is-danger" onClick={() => setRemoving('garment')}>{t('Remove the garment')}</button>}
              </div>
            </div>
          </Card>

          <button type="button" className="staff-text-link" onClick={() => navigate('/staff/dashboard')}>{t('See the monitoring of {0}', baby.id)} →</button>
        </div>
      </div>

      {pairing && <PairSheet babyId={baby.id} type={pairing} current={pairing === 'diaper' ? diaper?.id : garment?.id} onClose={() => setPairing(null)} />}
      {removing && <RemoveSheet babyId={baby.id} type={removing} onClose={() => setRemoving(null)} />}
    </StaffShell>
  );
}

function PairSheet({ babyId, type, current, onClose }: { babyId: string; type: DeviceType; current?: string; onClose: () => void }) {
  const { pairOrSwapSensor } = useAppState();
  const [label, setLabel] = useState('');
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const out = await pairOrSwapSensor({ babyId, deviceType: type, newSensorId: label.trim() });
    setBusy(false);
    if (out.ok) onClose();
    else setError(out.error ?? 'Could not pair the sensor.');
  };
  return (
    <Sheet title={t('Pair at the bedside')} onClose={onClose}>
      <form className="staff-sheet-form" onSubmit={submit}>
        <div className="care-check-row dev-pair-row"><span>{t('Baby ID')}</span><strong className="staff-mono">{babyId}</strong></div>
        {current && <div className="care-check-row dev-pair-row"><span>{t('Current sensor')}</span><strong className="staff-mono">{current}</strong></div>}
        <label className="sf-field">
          <span>{t('Label printed on the device')}</span>
          <input className="staff-mono" value={label} onChange={(e) => setLabel(e.target.value.toUpperCase())} placeholder={type === 'diaper' ? 'SD-0892' : 'SG-0892'} required minLength={3} maxLength={40} autoCapitalize="characters" />
        </label>
        <label className="sf-check"><input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} /><span>{t('I checked the baby’s wristband and the label on the device.')}</span></label>
        {error && <p className="sf-error" role="alert">{t(error)}</p>}
        <PillButton type="submit" variant="lime" disabled={busy || !checked || label.trim().length < 3}>{busy ? t('Saving…') : t('Confirm pairing')}</PillButton>
      </form>
    </Sheet>
  );
}

function RemoveSheet({ babyId, type, onClose }: { babyId: string; type: DeviceType; onClose: () => void }) {
  const { unpairSensor } = useAppState();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const remove = async () => {
    setBusy(true);
    const out = await unpairSensor(babyId, type);
    setBusy(false);
    if (out.ok) onClose();
    else setError(out.error ?? 'Could not remove the sensor.');
  };
  return (
    <Sheet title={type === 'diaper' ? t('Remove the sensor') : t('Remove the garment')} onClose={onClose}>
      <p className="care-sheet__helper">{t('{0} will no longer be linked to it. Past readings, alerts and care stay in the record.', babyId)}</p>
      {error && <p className="sf-error" role="alert">{t(error)}</p>}
      <PillButton variant="lime" disabled={busy} onClick={() => void remove()}>{t('Remove')}</PillButton>
      <PillButton variant="outline" onClick={onClose}>{t('Cancel')}</PillButton>
    </Sheet>
  );
}
