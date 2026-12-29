import { useNavigate } from 'react-router-dom';
import { Card, PillButton } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import { ParentShell } from './ParentShell';
import { BabyStatus } from './BabyParts';
import { t } from '../../i18n';

export function ParentDiaperCareScreen() {
  const navigate = useNavigate();
  const { parentBabies, diaperLogs } = useAppState();

  return (
    <ParentShell activeTab="diaper">
      <div>
        <h1 className="parent-greeting">{t('Diaper care')}</h1>
        <p className="parent-subtitle">
          {parentBabies.length ? t('Little check-ins. More comfortable moments.') : t('Add a baby to start logging diaper care.')}
        </p>
      </div>

      {parentBabies.length === 0 && (
        <Card variant="parent-sage">
          <div className="diaper-update-card">
            <h2 className="diaper-update-card__headline">{t('No baby yet')}</h2>
            <p className="diaper-update-card__body" style={{ color: '#70727a' }}>{t('Add your first baby from Home to begin.')}</p>
            <PillButton variant="parent-lime" size="lg" onClick={() => navigate('/parent/home')}>{t('Go to Home')}</PillButton>
          </div>
        </Card>
      )}

      {parentBabies.map((baby) => {
        const lastChange = diaperLogs.find((l) => l.babyId === baby.id);
        const lastAt = lastChange?.timeLabel || baby.lastChangedAt;
        return (
          <Card key={baby.id} variant={baby.moistureDetected ? 'parent-peach' : 'parent'} className="baby-card" role="group" aria-label={baby.name}>
            <div className="baby-card__head">
              <div className="baby-card__name">
                <p className="parent-baby-btn__name">{baby.name}</p>
              </div>
              <BabyStatus baby={baby} />
            </div>
            <dl className="baby-card__facts">
              {baby.moistureDetected && (
                <div><dt>{t('Moisture detected')}</dt><dd>{t(baby.moistureDetectedAt)}</dd></div>
              )}
              <div><dt>{t('Last changed')}</dt><dd>{t(lastAt || 'Not logged yet')}</dd></div>
              <div><dt>{t('Changes today')}</dt><dd>{baby.diaperChangesToday}</dd></div>
              <div>
                <dt>{t('Device')}</dt>
                <dd>
                  {baby.diaperConnected
                    ? t('Battery {0}%', baby.diaperBatteryPct)
                    : <button type="button" className="parent-section-link baby-card__link" onClick={() => navigate('/parent/profile')}>{t('Connect in Profile')}</button>}
                </dd>
              </div>
            </dl>
            <PillButton
              variant="parent-lime"
              aria-label={t('Log a diaper change for {0}', baby.name)}
              onClick={() => navigate(`/parent/log-change?baby=${encodeURIComponent(baby.id)}`)}
            >
              {t('Log a diaper change')}
            </PillButton>
          </Card>
        );
      })}

      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, color: '#70727a', fontSize: 13 }}>
        <img src="/assets/parent/info.svg" alt="" width={17} height={17} style={{ marginTop: 2 }} />
        <span>{t('Sensor updates support your care routine. Always check your baby directly.')}</span>
      </div>
    </ParentShell>
  );
}
