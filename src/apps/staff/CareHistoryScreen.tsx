import { useNavigate } from 'react-router-dom';
import { Card, PillButton, StatusChip } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import { StaffShell } from './StaffShell';

export function CareHistoryScreen() {
  const navigate = useNavigate();
  const { authorizedBabies, selectedBabyId, careRecords } = useAppState();
  const authorizedBaby =
    authorizedBabies.find((b) => b.id === selectedBabyId) ?? authorizedBabies[0];

  const babyRecords = careRecords.filter((r) => r.babyId === authorizedBaby?.id);

  return (
    <StaffShell title="Care history" activeTab="history" showBabyPill>
      <div className="staff-section-row">
        <h2 className="staff-section-label">COMPLETED CARE RECORDS</h2>
        <p className="staff-section-count">{babyRecords.length} logged</p>
      </div>

      {babyRecords.length === 0 ? (
        <Card variant="staff">
          <div style={{ padding: 20, color: '#6b6c76', fontSize: 14 }}>
            No care records saved yet for {authorizedBaby?.id}.
          </div>
        </Card>
      ) : (
        babyRecords.map((rec) => {
          const actions: string[] = [];
          if (rec.diaperChanged) actions.push('Diaper changed');
          if (rec.diaperChecked) actions.push('Diaper checked');
          if (rec.skinInspected) actions.push('Skin integrity inspected');

          return (
            <Card key={rec.id} variant="staff">
              <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <StatusChip
                    tone="normal"
                    iconSrc="/assets/staff/normal.svg"
                    label="Completed"
                  />
                  <span className="staff-mono" style={{ fontSize: 13, color: '#6b6c76' }}>
                    {rec.savedAt}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
                  {actions.join(' · ')}
                </p>
                <p style={{ margin: 0, fontSize: 13, color: '#6b6c76' }}>
                  Recorded by {rec.savedBy} · {rec.babyId}
                </p>
              </div>
            </Card>
          );
        })
      )}

      <PillButton variant="lime" onClick={() => navigate('/staff/timeline?care=1')}>
        Open Moisture Timeline &amp; Confirm Care
      </PillButton>
    </StaffShell>
  );
}

