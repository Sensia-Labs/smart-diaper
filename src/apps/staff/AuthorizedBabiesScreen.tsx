import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, StatusChip } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import { StaffShell } from './StaffShell';
import { t } from '../../i18n';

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
        ? t('Care + technical attention')
        : hasCare
        ? t('Care attention needed')
        : t('Technical attention needed');

    const diaperAttention = diaper?.moistureLevel === 'high';

    return (
      <Card key={babyId} variant={pinned ? 'staff-pinned' : 'staff'}>
        <button
          type="button"
          className="baby-card-btn"
          onClick={() => openBaby(babyId)}
          aria-label={t('Open dashboard for {0}', babyId)}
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
            {t('Gestational age  {0}w + {1}d', weeks, days)}
          </p>
          {pinned && babyAlerts.length > 0 && (
            <p className="baby-card__attn-line">{attentionSummary}</p>
          )}

          <div className="baby-card__chips">
            <div className="baby-card__chip-col">
              <span className="baby-card__chip-label">{t('Diaper')}</span>
              <StatusChip
                tone={diaperAttention ? 'attention' : 'normal'}
                iconSrc={
                  diaperAttention ? '/assets/staff/attention.svg' : '/assets/staff/normal.svg'
                }
                label={diaperAttention ? t('Check') : t('Dry')}
                fullGrid
              />
            </div>
            <div className="baby-card__chip-col">
              <span className="baby-card__chip-label">{t('Temp')}</span>
              <StatusChip
                tone="normal"
                iconSrc="/assets/staff/normal.svg"
                label={`${garment?.tempC.toFixed(1) ?? '—'} °C`}
                mono
                fullGrid
              />
            </div>
            <div className="baby-card__chip-col">
              <span className="baby-card__chip-label">{t('SpO2')}</span>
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
      title={t('Authorized babies')}
      subtitle={t('Your authorized care list')}
      activeTab="dashboard"
      showBabyPill={false}
    >
      <div className="staff-search">
        <img src="/assets/staff/search.svg" alt="" width={22} height={22} aria-hidden="true" />
        <input
          type="search"
          className="staff-search__input"
          placeholder={t('Search baby ID')}
          aria-label={t('Search baby ID')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {pinnedBabies.length > 0 && (
        <>
          <div className="staff-section-row">
            <h2 className="staff-section-label staff-section-label--attn">
              {t('PINNED • NEEDS ATTENTION')}
            </h2>
            <p className="staff-section-count">
              {t('{0} {1} · {2} active {3}', pinnedBabies.length, pinnedBabies.length === 1 ? t('baby') : t('babies'), pinnedAlertCount, pinnedAlertCount === 1 ? t('alert') : t('alerts'))}
            </p>
          </div>
          {pinnedBabies.map((b) =>
            renderBabyCard(b.id, b.gestationalAge.weeks, b.gestationalAge.days, true),
          )}
        </>
      )}

      <div className="staff-section-row">
        <h2 className="staff-section-label">{t('OTHER AUTHORIZED BABIES')}</h2>
      </div>

      {otherBabies.length > 0 ? (
        otherBabies.map((b) =>
          renderBabyCard(b.id, b.gestationalAge.weeks, b.gestationalAge.days, false),
        )
      ) : (
        <Card variant="staff">
          <div style={{ padding: 20, color: '#6b6c76', fontSize: 14 }}>
            {query.trim()
              ? t('No authorized babies match "{0}".', query)
              : t('No other authorized babies.')}
          </div>
        </Card>
      )}
    </StaffShell>
  );
}

