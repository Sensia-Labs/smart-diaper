import { useState } from 'react';
import { Card, PillButton, StatusChip } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import { StaffShell } from './StaffShell';

interface PairingModalState {
  deviceType: 'diaper' | 'garment';
  currentId: string;
  candidateId: string;
}

export function DevicesPairingScreen() {
  const { authorizedBabies, selectedBabyId, diapers, garments, pairOrSwapSensor } = useAppState();
  const authorizedBaby =
    authorizedBabies.find((b) => b.id === selectedBabyId) ?? authorizedBabies[0];

  const diaper = diapers.find((d) => d.babyId === authorizedBaby?.id);
  const garment = garments.find((g) => g.babyId === authorizedBaby?.id);

  const [pairingModal, setPairingModal] = useState<PairingModalState | null>(null);

  if (!authorizedBaby) return null;

  const openPairConfirm = (deviceType: 'diaper' | 'garment', currentId: string) => {
    const suffix = authorizedBaby.id.slice(-4);
    const candidateId =
      deviceType === 'diaper'
        ? currentId === `SD-${suffix}`
          ? `SD-${suffix}-B`
          : `SD-${suffix}`
        : `SG-${suffix}`;
    setPairingModal({ deviceType, currentId, candidateId });
  };

  return (
    <StaffShell title="Devices &amp; pairing" activeTab="devices" showBabyPill>
      {/* Smart Diaper Module card */}
      <Card variant="staff">
        <div className="device-card">
          <div className="device-card__top">
            <div className="device-symbol device-symbol--ok">
              <img src="/assets/staff/smart-diaper-module.svg" alt="" width={30} height={30} />
            </div>
            <div>
              <h2 className="device-card__name">Smart Diaper Module</h2>
              <StatusChip
                tone={diaper?.connected ? 'normal' : 'neutral'}
                iconSrc={
                  diaper?.connected
                    ? '/assets/staff/connected-check.svg'
                    : '/assets/staff/disconnected-symbol.svg'
                }
                iconWidth={17}
                iconHeight={17}
                label={diaper?.connected ? 'Connected' : 'Disconnected'}
              />
            </div>
          </div>

          <div className="device-divider" />

          <div className="device-metrics">
            <div>
              <p className="device-metric__label">BLE signal</p>
              <div className="device-metric__value">
                <img src="/assets/staff/ble-signal-ok.svg" alt="" width={23} height={23} />
                <span className="staff-mono">
                  {diaper?.bleRssiDbm != null ? `−${Math.abs(diaper.bleRssiDbm)} dBm` : 'Unavailable'}
                </span>
              </div>
            </div>
            <div>
              <p className="device-metric__label">Battery</p>
              <div className="device-metric__value">
                <span className="staff-mono" style={{ fontSize: 18 }}>
                  {diaper ? `${diaper.batteryPct}%` : '—'}
                </span>
              </div>
            </div>
          </div>

          <p style={{ margin: 0, fontSize: 13, lineHeight: '18px', color: '#6b6c76' }}>
            {diaper ? `${diaper.id} · Synced ${diaper.lastSync || '—'}` : 'No diaper sensor paired yet'}
          </p>

          <PillButton
            variant="outline"
            size="compact"
            leadingIcon={
              <img src="/assets/staff/pair-sensor-bluetooth.svg" alt="" width={22} height={22} />
            }
            onClick={() => openPairConfirm('diaper', diaper?.id ?? '')}
          >
            Pair / Swap Sensor
          </PillButton>
        </div>
      </Card>

      {/* Smart Garment card */}
      <Card variant="staff">
        <div className="device-card">
          <div className="device-card__top">
            <div
              className={`device-symbol ${
                garment?.connected ? 'device-symbol--ok' : 'device-symbol--off'
              }`}
            >
              <img src="/assets/staff/smart-garment.svg" alt="" width={30} height={30} />
            </div>
            <div>
              <h2 className="device-card__name">Smart Garment</h2>
              <StatusChip
                tone={garment?.connected ? 'normal' : 'neutral'}
                iconSrc={
                  garment?.connected
                    ? '/assets/staff/connected-check.svg'
                    : '/assets/staff/disconnected-symbol.svg'
                }
                iconWidth={17}
                iconHeight={17}
                label={garment?.connected ? 'Connected' : 'Disconnected'}
              />
            </div>
          </div>

          <div className="device-divider" />

          <div className="device-metrics">
            <div>
              <p className="device-metric__label">BLE signal</p>
              <div className="device-metric__value">
                <img
                  src={
                    garment?.connected
                      ? '/assets/staff/ble-signal-ok.svg'
                      : '/assets/staff/ble-signal-off.svg'
                  }
                  alt=""
                  width={23}
                  height={23}
                />
                <span style={{ fontSize: 15, fontWeight: 500 }}>
                  {garment?.connected ? '−60 dBm' : 'Unavailable'}
                </span>
              </div>
            </div>
            <div>
              <p className="device-metric__label">Battery</p>
              <div className="device-metric__value">
                <span style={{ fontSize: 14, fontWeight: 500, color: '#6b6c76' }}>
                  {!garment
                    ? '—'
                    : garment.connected
                    ? `${garment.batteryPct}%`
                    : `${garment.batteryPct}% · last known`}
                </span>
              </div>
            </div>
          </div>

          <p style={{ margin: 0, fontSize: 13, lineHeight: '18px', color: '#6b6c76' }}>
            {!garment
              ? 'No smart garment paired yet'
              : `${garment.id} · ${garment.connected ? 'Synced' : 'Last seen'} ${garment.lastSeen || '—'}`}
          </p>

          <PillButton
            variant={garment?.connected ? 'outline' : 'lime'}
            size="compact"
            leadingIcon={
              <img src="/assets/staff/pair-sensor-bluetooth.svg" alt="" width={22} height={22} />
            }
            onClick={() => openPairConfirm('garment', garment?.id ?? '')}
          >
            Pair / Swap Sensor
          </PillButton>
        </div>
      </Card>

      {/* Safety note */}
      <Card variant="staff-notice">
        <div style={{ padding: '14px 16px', display: 'flex', alignItems: 'flex-start', gap: 14 }}>
          <img
            src="/assets/staff/pairing-info.svg"
            alt=""
            width={21}
            height={21}
            style={{ marginTop: 2 }}
          />
          <div>
            <p className="notice-card__title" style={{ color: '#6b6c76' }}>
              Pair at the bedside
            </p>
            <p className="notice-card__body">
              Verify baby ID and sensor label before assigning or swapping a sensor.
            </p>
          </div>
        </div>
      </Card>

      {pairingModal && (
        <div
          className="sheet-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pairing-confirm-title"
          onClick={() => setPairingModal(null)}
        >
          <div className="care-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="care-sheet__handle" />
            <div className="care-sheet__top">
              <h2 id="pairing-confirm-title" className="care-sheet__title">
                Confirm bedside pairing
              </h2>
              <button
                type="button"
                className="staff-icon-btn"
                aria-label="Close pairing dialog"
                onClick={() => setPairingModal(null)}
              >
                <img src="/assets/staff/close.svg" alt="" width={24} height={24} />
              </button>
            </div>
            <p className="care-sheet__helper">
              Verify the baby ID and physical sensor label before confirming.
            </p>

            <div className="care-check-row" style={{ justifyContent: 'space-between' }}>
              <span style={{ color: '#6b6c76', fontSize: 14 }}>Baby ID</span>
              <strong className="staff-mono" style={{ fontSize: 15 }}>
                {authorizedBaby.id}
              </strong>
            </div>
            <div className="care-check-row" style={{ justifyContent: 'space-between' }}>
              <span style={{ color: '#6b6c76', fontSize: 14 }}>Sensor label</span>
              <strong className="staff-mono" style={{ fontSize: 15 }}>
                {pairingModal.candidateId}
              </strong>
            </div>

            <PillButton
              variant="lime"
              onClick={() => {
                pairOrSwapSensor({
                  babyId: authorizedBaby.id,
                  deviceType: pairingModal.deviceType,
                  newSensorId: pairingModal.candidateId,
                });
                setPairingModal(null);
              }}
            >
              Confirm Pair / Swap
            </PillButton>
          </div>
        </div>
      )}
    </StaffShell>
  );
}

