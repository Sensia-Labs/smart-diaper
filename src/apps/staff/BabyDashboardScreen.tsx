import { useNavigate } from 'react-router-dom';
import { Card, PillButton } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import { StaffShell } from './StaffShell';
import { t } from '../../i18n';

export function BabyDashboardScreen() {
  const navigate = useNavigate();
  const { authorizedBabies, selectedBabyId, diapers, garments } = useAppState();

  // Scope check: only authorized babies may be opened
  const authorizedBaby =
    authorizedBabies.find((b) => b.id === selectedBabyId) ?? authorizedBabies[0];

  if (!authorizedBaby) {
    return null;
  }

  const diaper = diapers.find((d) => d.babyId === authorizedBaby.id);
  const garment = garments.find((g) => g.babyId === authorizedBaby.id);
  const isHighMoisture = diaper?.moistureLevel === 'high';
  const garmentConnected = garment?.connected ?? false;

  return (
    <StaffShell title={t('Baby dashboard')} activeTab="dashboard" showBabyPill>
      <Card variant="staff">
        <div className="diaper-hero">
          <div className="diaper-hero__head">
            <h2 className="diaper-hero__title">{t('Smart Diaper')}</h2>
            <div className="diaper-hero__battery">
              <img src="/assets/staff/battery.svg" alt="" width={18} height={18} />
              <span className="staff-mono">{diaper ? `${diaper.batteryPct}%` : '—'}</span>
            </div>
          </div>

          {isHighMoisture ? (
            <div className="alert-block alert-block--attn">
              <img
                src="/assets/staff/double-droplet-alert.svg"
                alt=""
                width={36}
                height={36}
                aria-hidden="true"
              />
              <div>
                <p className="alert-block__headline">{t('High Level —')}</p>
                <p className="alert-block__sub">{t('Check Diaper & Skin')}</p>
              </div>
            </div>
          ) : (
            <div className="alert-block alert-block--ok">
              <img
                src="/assets/staff/normal.svg"
                alt=""
                width={28}
                height={28}
                aria-hidden="true"
              />
              <div>
                <p className="alert-block__headline" style={{ fontSize: 20, lineHeight: '28px' }}>
                  {t('Dry — Normal')}
                </p>
                <p className="alert-block__sub" style={{ fontSize: 15, color: '#6b6c76' }}>
                  {t('No moisture alert active')}
                </p>
              </div>
            </div>
          )}

          <div className="diaper-hero__meta">
            <span className="diaper-hero__meta-label">
              {isHighMoisture ? t('Last detected') : t('Last synced')}
            </span>
            <span className="diaper-hero__meta-time staff-mono">
              {(isHighMoisture ? diaper?.lastDetectedAt : diaper?.lastSync) || '—'}
            </span>
          </div>

          <PillButton
            variant="lime"
            leadingIcon={<img src="/assets/staff/care-check.svg" alt="" width={22} height={22} />}
            onClick={() => navigate('/staff/timeline?care=1')}
          >
            {t('Confirm Check / Change')}
          </PillButton>
        </div>
      </Card>

      <div className="readings-grid">
        <Card variant="staff">
          <div className="reading-card">
            <div className="reading-card__head">
              <img src="/assets/staff/temperature.svg" alt="" width={24} height={24} />
              <span>{t('Temperature')}</span>
            </div>
            <div className="reading-card__val-row">
              <span className="reading-card__val staff-mono">
                {garment ? garment.tempC.toFixed(1) : '—'}
              </span>
              <span className="reading-card__unit">°C</span>
            </div>
            <div>
              <div
                className={`reading-card__status ${
                  !garmentConnected ? 'reading-card__status--stale' : ''
                }`}
              >
                <img
                  src={
                    garmentConnected
                      ? '/assets/staff/within-set-range.svg'
                      : '/assets/staff/attention.svg'
                  }
                  alt=""
                  width={18}
                  height={18}
                />
                <span>{garmentConnected ? t('Within set range') : t('Not live · last known')}</span>
              </div>
              <div className="reading-card__time staff-mono">
                {t('Last · {0}', garment?.lastSeen ?? '—')}
              </div>
            </div>
          </div>
        </Card>

        <Card variant="staff">
          <div className="reading-card">
            <div className="reading-card__head">
              <img src="/assets/staff/pulse-oximetry.svg" alt="" width={24} height={24} />
              <span>{t('SpO2')}</span>
            </div>
            <div className="reading-card__val-row">
              <span className="reading-card__val staff-mono">
                {garment ? `${garment.spo2}%` : '—'}
              </span>
            </div>
            <div>
              <div
                className={`reading-card__status ${
                  !garmentConnected ? 'reading-card__status--stale' : ''
                }`}
              >
                <img
                  src={
                    garmentConnected
                      ? '/assets/staff/within-set-range.svg'
                      : '/assets/staff/attention.svg'
                  }
                  alt=""
                  width={18}
                  height={18}
                />
                <span>{garmentConnected ? t(garment?.signalQuality ?? '') : t('Not live · last known')}</span>
              </div>
              <div className="reading-card__time staff-mono">
                {t('Last · {0}', garment?.lastSeen ?? '—')}
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Show grey notice card ONLY when the garment is disconnected */}
      {!garmentConnected && (
        <Card variant="staff-notice">
          <button
            type="button"
            className="notice-card-btn"
            onClick={() => navigate('/staff/devices')}
          >
            <div>
              <p className="notice-card__title">{garment ? t('Garment offline') : t('No garment paired')}</p>
              <p className="notice-card__body">
                {garment ? t('Readings are not live. Check the garment sensor.') : t('Pair a smart garment to see live readings.')}
              </p>
            </div>
            <img src="/assets/staff/chevron-right.svg" alt="" width={22} height={22} />
          </button>
        </Card>
      )}

      <div className="vigilance-note">
        <img src="/assets/staff/vigilance-info.svg" alt="" width={18} height={18} style={{ marginTop: 2 }} />
        <span>
          {t('Vigilance aid only. Non-diagnostic; does not replace clinical assessment or NICU monitors.')}
        </span>
      </div>
    </StaffShell>
  );
}

