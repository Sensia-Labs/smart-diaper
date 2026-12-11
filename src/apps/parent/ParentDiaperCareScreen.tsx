import { useNavigate } from 'react-router-dom';
import { Card, PillButton } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import { ParentShell } from './ParentShell';

export function ParentDiaperCareScreen() {
  const navigate = useNavigate();
  const { parentBabies, selectedParentBabyId, diaperLogs } = useAppState();
  const baby =
    parentBabies.find((b) => b.id === selectedParentBabyId) ?? parentBabies[0];
  const latestChange = diaperLogs.find((l) => l.babyId === baby?.id);

  if (!baby) {
    return (
      <ParentShell activeTab="diaper">
        <div>
          <p className="parent-caps">DIAPER CARE</p>
          <h1 className="parent-greeting">Diaper care</h1>
          <p className="parent-subtitle">Add a baby to start logging diaper care.</p>
        </div>
        <Card variant="parent-sage">
          <div className="diaper-update-card">
            <h2 className="diaper-update-card__headline">No baby yet</h2>
            <p className="diaper-update-card__body" style={{ color: '#70727a' }}>
              Add your first baby from Home to begin.
            </p>
            <PillButton variant="parent-lime" size="lg" onClick={() => navigate('/parent/home')}>
              Go to Home
            </PillButton>
          </div>
        </Card>
      </ParentShell>
    );
  }

  return (
    <ParentShell activeTab="diaper">
      <div>
        <p className="parent-caps">{baby.name.toUpperCase()}’S CARE</p>
        <h1 className="parent-greeting">Diaper care</h1>
        <p className="parent-subtitle">Little check-ins. More comfortable moments.</p>
      </div>

      {/* Sensor connection strip */}
      <Card variant="parent" style={{ borderRadius: 18 }}>
        <div
          style={{
            height: 52,
            padding: '0 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img src="/assets/parent/bluetooth-lime.svg" alt="" width={22} height={22} />
            <span style={{ fontSize: 15, fontWeight: 700 }}>
              {baby.diaperConnected ? 'Connected' : 'Disconnected'}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#70727a', fontSize: 14 }}>
            <img src="/assets/parent/battery.svg" alt="" width={21} height={21} />
            <span>{baby.diaperBatteryPct}%</span>
          </div>
        </div>
      </Card>

      {/* Current diaper status card */}
      {baby.moistureDetected ? (
        <Card variant="parent-peach">
          <div className="diaper-update-card">
            <div className="diaper-update-card__top">
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  height: 28,
                  padding: '0 12px',
                  borderRadius: 14,
                  background: '#fcede5',
                  color: '#8b4f35',
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Check suggested
              </span>
              <img src="/assets/parent/drop-large.svg" alt="" width={36} height={36} />
            </div>
            <h2 className="diaper-update-card__headline" style={{ fontSize: 26, lineHeight: '32px' }}>
              Moisture detected
            </h2>
            <p className="diaper-update-card__body">
              Detected at {baby.moistureDetectedAt}. Check the diaper and change it if needed.
            </p>
            <PillButton
              variant="parent-lime"
              size="lg"
              leadingIcon={<img src="/assets/parent/plus-dark.svg" alt="" width={20} height={20} />}
              onClick={() => navigate('/parent/log-change')}
            >
              Log a diaper change
            </PillButton>
          </div>
        </Card>
      ) : (
        <Card variant="parent-sage">
          <div className="diaper-update-card">
            <div className="diaper-update-card__top">
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  height: 28,
                  padding: '0 12px',
                  borderRadius: 14,
                  background: '#ffffff',
                  color: '#101117',
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                All clear
              </span>
              <img src="/assets/parent/diaper-sage.svg" alt="" width={28} height={28} />
            </div>
            <h2 className="diaper-update-card__headline" style={{ fontSize: 26, lineHeight: '32px' }}>
              Comfortable &amp; dry
            </h2>
            <p className="diaper-update-card__body" style={{ color: '#70727a' }}>
              No moisture detected right now.
            </p>
            <PillButton
              variant="parent-lime"
              size="lg"
              leadingIcon={<img src="/assets/parent/plus-dark.svg" alt="" width={20} height={20} />}
              onClick={() => navigate('/parent/log-change')}
            >
              Log a diaper change
            </PillButton>
          </div>
        </Card>
      )}

      {/* Last diaper change */}
      <Card variant="parent">
        <div
          style={{
            minHeight: 78,
            padding: '14px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <span className="parent-chip-44 parent-chip-44--sage">
            <img src="/assets/parent/clock-sage.svg" alt="" width={22} height={22} />
          </span>
          <div style={{ flex: 1 }}>
            <p style={{ margin: 0, fontSize: 14, color: '#70727a' }}>Last changed</p>
            <p style={{ margin: 0, fontSize: 18, lineHeight: '25px', fontWeight: 700 }}>
              {latestChange?.timeLabel ?? baby.lastChangedAt}
            </p>
          </div>
          <span style={{ fontSize: 14, color: '#70727a' }}>{baby.lastChangedAgo}</span>
        </div>
      </Card>

      {/* Today's diaper care */}
      <div className="parent-section-head">
        <h2 className="parent-section-title">Today’s diaper care</h2>
      </div>

      <Card variant="parent">
        <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {baby.moistureDetected && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <span className="parent-chip-40 parent-chip-44--peach">
                <img src="/assets/parent/drop-small.svg" alt="" width={20} height={20} />
              </span>
              <div>
                <p className="parent-list-row__title">Moisture detected</p>
                <p className="parent-list-row__sub">{baby.moistureDetectedAt} · Sensor update</p>
              </div>
            </div>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span className="parent-chip-40 parent-chip-44--sage">
              <img src="/assets/parent/diaper-small.svg" alt="" width={20} height={20} />
            </span>
            <div>
              <p className="parent-list-row__title">Diaper changed</p>
              <p className="parent-list-row__sub">
                {latestChange?.timeLabel ?? baby.lastChangedAt} ·{' '}
                {latestChange?.loggedBy ?? 'Logged by you'}
              </p>
            </div>
          </div>
        </div>
      </Card>

      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, color: '#70727a', fontSize: 13 }}>
        <img src="/assets/parent/info.svg" alt="" width={17} height={17} style={{ marginTop: 2 }} />
        <span>
          Sensor updates support your care routine. Always check your baby directly.
        </span>
      </div>
    </ParentShell>
  );
}

