import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, StatusChip } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import { StaffShell } from './StaffShell';

export function AuthorizedBabiesScreen() {
  const navigate = useNavigate();
  const {
    authorizedBabies,
    diapers,
    garments,
    alerts,
    isBabyPinned,
    selectBaby,
  } = useAppState();
  const [query, setQuery] = useState('');

  const filteredBabies = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return authorizedBabies;
    return authorizedBabies.filter((b) => b.id.toLowerCase().includes(q));
  }, [authorizedBabies, query]);

  const pinnedBabies = filteredBabies.filter((b) => isBabyPinned(b.id));
  const otherBabies = filteredBabies.filter((b) => !isBabyPinned(b.id));

  const pinnedAlertCount = useMemo(() => {
    const pinnedIds = new Set(pinnedBabies.map((b) => b.id));
    return alerts.filter((a) => a.status === 'active' && pinnedIds.has(a.babyId)).length;
  }, [alerts, pinnedBabies]);

  const openBaby = (babyId: string) => {
    selectBaby(babyId);
    navigate('/staff/dashboard');
  };

  const renderBabyCard = (babyId: string, weeks: number, days: number, pinned: boolean) => {
    const diaper = diapers.find((d) => d.babyId === babyId);
    const garment = garments.find((g) => g.babyId === babyId);
    const babyAlerts = alerts.filter((a) => a.babyId === babyId && a.status === 'active');
    const hasCare = babyAlerts.some((a) => a.family === 'care');
    const hasTech = babyAlerts.some((a) => a.family === 'technical');
    const attentionSummary =
      hasCare && hasTech
        ? 'Care + technical attention'
        : hasCare
        ? 'Care attention needed'
        : 'Technical attention needed';

    const diaperAttention = diaper?.moistureLevel === 'high';

    return (
      <Card key={babyId} variant={pinned ? 'staff-pinned' : 'staff'}>
        <button
          type="button"
          className="baby-card-btn"
          onClick={() => openBaby(babyId)}
          aria-label={`Open dashboard for ${babyId}`}
        >
          <div className="baby-card__top">
            <h2 className="baby-card__id">{babyId}</h2>
            <img
              src="/assets/staff/chevron-right.svg"
              alt=""
              width={22}
              height={22}
              aria-hidden="true"
            />
          </div>
          <p className="baby-card__meta">
            Gestational age &nbsp;{weeks}w + {days}d
          </p>
          {pinned && babyAlerts.length > 0 && (
            <p className="baby-card__attn-line">{attentionSummary}</p>
          )}

          <div className="baby-card__chips">
            <div className="baby-card__chip-col">
              <span className="baby-card__chip-label">Diaper</span>
              <StatusChip
                tone={diaperAttention ? 'attention' : 'normal'}
                iconSrc={
                  diaperAttention ? '/assets/staff/attention.svg' : '/assets/staff/normal.svg'
                }
                label={diaperAttention ? 'Check' : 'Dry'}
                fullGrid
              />
            </div>
            <div className="baby-card__chip-col">
              <span className="baby-card__chip-label">Temp</span>
              <StatusChip
                tone="normal"
                iconSrc="/assets/staff/normal.svg"
                label={`${garment?.tempC.toFixed(1) ?? '—'} °C`}
                mono
                fullGrid
              />
            </div>
            <div className="baby-card__chip-col">
              <span className="baby-card__chip-label">SpO2</span>
              <StatusChip
                tone="normal"
                iconSrc="/assets/staff/normal.svg"
                label={`${garment?.spo2 ?? '—'}%`}
                mono
                fullGrid
              />
            </div>
          </div>
        </button>
      </Card>
    );
  };

  return (
    <StaffShell
      title="Authorized babies"
      subtitle="Your authorized care list"
      activeTab="dashboard"
      showBabyPill={false}
    >
      <div className="staff-search">
        <img src="/assets/staff/search.svg" alt="" width={22} height={22} aria-hidden="true" />
        <input
          type="search"
          className="staff-search__input"
          placeholder="Search baby ID"
          aria-label="Search baby ID"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {pinnedBabies.length > 0 && (
        <>
          <div className="staff-section-row">
            <h2 className="staff-section-label staff-section-label--attn">
              PINNED • NEEDS ATTENTION
            </h2>
            <p className="staff-section-count">
              {pinnedBabies.length} {pinnedBabies.length === 1 ? 'baby' : 'babies'} ·{' '}
              {pinnedAlertCount} active {pinnedAlertCount === 1 ? 'alert' : 'alerts'}
            </p>
          </div>
          {pinnedBabies.map((b) =>
            renderBabyCard(b.id, b.gestationalAge.weeks, b.gestationalAge.days, true),
          )}
        </>
      )}

      <div className="staff-section-row">
        <h2 className="staff-section-label">OTHER AUTHORIZED BABIES</h2>
      </div>

      {otherBabies.length > 0 ? (
        otherBabies.map((b) =>
          renderBabyCard(b.id, b.gestationalAge.weeks, b.gestationalAge.days, false),
        )
      ) : (
        <Card variant="staff">
          <div style={{ padding: 20, color: '#6b6c76', fontSize: 14 }}>
            {query.trim()
              ? `No authorized babies match "${query}".`
              : 'No other authorized babies.'}
          </div>
        </Card>
      )}
    </StaffShell>
  );
}

