import { useMemo, useState } from 'react';
import { Card, PillButton } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import { StaffShell } from './StaffShell';
import { AddBabySheet } from './AddBabySheet';
import { BabyRecords } from './BabyRecords';
import { t } from '../../i18n';

export function RecordsScreen() {
  const { authorizedBabies, selectedBabyId, selectBaby, diapers, garments, alerts, careRecords } = useAppState();
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState('');
  const records = useMemo(() => authorizedBabies.map((b) => ({
    ...b,
    diaper: diapers.find((d) => d.babyId === b.id) ?? null,
    garment: garments.find((g) => g.babyId === b.id) ?? null,
    alerts: alerts.filter((a) => a.babyId === b.id),
    careRecords: careRecords.filter((r) => r.babyId === b.id),
  })), [authorizedBabies, diapers, garments, alerts, careRecords]);

  return (
    <StaffShell title={t('Baby records')} subtitle={t('Devices, alerts, care and team of each of your babies.')} activeTab="records" showBabyPill={false}>
      {records.length === 0 ? (
        <Card variant="staff">
          <div className="empty">
            <h2>{t('No record yet')}</h2>
            <p>{t('Add a baby to open their record, or ask a colleague to add you to a care team.')}</p>
            <PillButton variant="lime" onClick={() => setAdding(true)}>{t('Add a baby')}</PillButton>
          </div>
        </Card>
      ) : (
        <>
          <div className="rec-top">
            <div className="staff-search">
              <img src="/assets/staff/search.svg" alt="" width={22} height={22} aria-hidden="true" />
              <input type="search" className="staff-search__input" placeholder={t('Search baby ID')} aria-label={t('Search baby ID')} value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <button type="button" className="staff-add" onClick={() => setAdding(true)}>+ {t('Add a baby')}</button>
          </div>
          <BabyRecords records={records} query={query} picked={selectedBabyId} onPick={selectBaby} />
        </>
      )}
      {adding && <AddBabySheet onClose={() => setAdding(false)} />}
    </StaffShell>
  );
}
