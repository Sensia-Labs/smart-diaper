import { useMemo, useState } from 'react';
import { Card, PillButton } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import { StaffShell } from './StaffShell';

export function AlertCenterScreen() {
  const { authorizedBabies, alerts, activeAlertCount, acknowledgeAlert } = useAppState();
  const [segment, setSegment] = useState<'active' | 'resolved'>('active');

  const scopedAlerts = useMemo(() => {
    const authIds = new Set(authorizedBabies.map((b) => b.id));
    return alerts.filter((a) => authIds.has(a.babyId));
  }, [alerts, authorizedBabies]);

  const careActive = scopedAlerts.filter((a) => a.status === 'active' && a.family === 'care');
  const techActive = scopedAlerts.filter((a) => a.status === 'active' && a.family === 'technical');
  const resolvedAlerts = scopedAlerts.filter((a) => a.status === 'resolved');

  return (
    <StaffShell title="Alert center" activeTab="alerts" showBabyPill>
      <div className="segmented-control" role="tablist" aria-label="Alert filter">
        <button
          type="button"
          role="tab"
          aria-selected={segment === 'active'}
          className={`segmented-control__btn ${
            segment === 'active' ? 'segmented-control__btn--active' : ''
          }`}
          onClick={() => setSegment('active')}
        >
          Active ({activeAlertCount})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={segment === 'resolved'}
          className={`segmented-control__btn ${
            segment === 'resolved' ? 'segmented-control__btn--active' : ''
          }`}
          onClick={() => setSegment('resolved')}
        >
          Resolved
        </button>
      </div>

      {segment === 'active' ? (
        <>
          <div className="staff-section-row">
            <h2 className="staff-section-label staff-section-label--attn">CARE / HUMIDITY</h2>
            <p className="staff-section-count">{careActive.length} active</p>
          </div>
          {careActive.length === 0 ? (
            <Card variant="staff">
              <div style={{ padding: 18, color: '#6b6c76', fontSize: 14 }}>
                No active care alerts.
              </div>
            </Card>
          ) : (
            careActive.map((a) => (
              <Card key={a.id} variant="staff">
                <div className="alert-card">
                  <div className="alert-card__top">
                    <span className="alert-badge alert-badge--care">
                      <img src="/assets/staff/attention.svg" alt="" width={16} height={16} />
                      <span>CARE</span>
                    </span>
                    <span className="alert-card__time staff-mono">{a.raisedAt}</span>
                  </div>
                  <h3 className="alert-card__title">{a.title}</h3>
                  <p className="alert-card__detail">{a.detail}</p>
                  <p className="alert-card__meta">{a.meta}</p>
                  {a.acknowledgedBy && (
                    <p className="alert-card__ack-receipt">
                      Acknowledged by {a.acknowledgedBy} at {a.acknowledgedAt} · Still active until
                      care is recorded
                    </p>
                  )}
                  <PillButton
                    variant="lime"
                    size="compact"
                    onClick={() => acknowledgeAlert(a.id)}
                  >
                    {a.acknowledgedBy ? 'Acknowledge again' : 'Acknowledge'}
                  </PillButton>
                </div>
              </Card>
            ))
          )}

          <div className="staff-section-row" style={{ marginTop: 6 }}>
            <h2 className="staff-section-label">TECHNICAL / CONNECTIVITY</h2>
            <p className="staff-section-count">{techActive.length} active</p>
          </div>
          {techActive.length === 0 ? (
            <Card variant="staff">
              <div style={{ padding: 18, color: '#6b6c76', fontSize: 14 }}>
                No active technical alerts.
              </div>
            </Card>
          ) : (
            techActive.map((a) => (
              <Card key={a.id} variant="staff">
                <div className="alert-card">
                  <div className="alert-card__top">
                    <span className="alert-badge alert-badge--tech">
                      <img src="/assets/staff/bluetooth-warning.svg" alt="" width={16} height={16} />
                      <span>TECHNICAL</span>
                    </span>
                    <span className="alert-card__time staff-mono">{a.raisedAt}</span>
                  </div>
                  <h3 className="alert-card__title">{a.title}</h3>
                  <p className="alert-card__detail">{a.detail}</p>
                  <p className="alert-card__meta">{a.meta}</p>
                  {a.acknowledgedBy && (
                    <p className="alert-card__ack-receipt">
                      Acknowledged by {a.acknowledgedBy} at {a.acknowledgedAt} · Still active until
                      connection clears
                    </p>
                  )}
                  <PillButton
                    variant="outline"
                    size="compact"
                    onClick={() => acknowledgeAlert(a.id)}
                  >
                    {a.acknowledgedBy ? 'Acknowledge again' : 'Acknowledge'}
                  </PillButton>
                </div>
              </Card>
            ))
          )}

          <p style={{ margin: '4px 0 0', fontSize: 13, lineHeight: '19px', color: '#6b6c76' }}>
            Acknowledging records receipt; it does not resolve an alert or replace a bedside check.
          </p>
        </>
      ) : resolvedAlerts.length === 0 ? (
        <Card variant="staff">
          <div style={{ padding: 20, color: '#6b6c76', fontSize: 14 }}>
            No resolved alerts yet. Recording completed care or restoring sensor connectivity resolves
            active alerts.
          </div>
        </Card>
      ) : (
        resolvedAlerts.map((a) => (
          <Card key={a.id} variant="staff">
            <div className="alert-card">
              <div className="alert-card__top">
                <span
                  className={`alert-badge ${
                    a.family === 'care' ? 'alert-badge--care' : 'alert-badge--tech'
                  }`}
                >
                  <img src="/assets/staff/normal.svg" alt="" width={16} height={16} />
                  <span>{a.family === 'care' ? 'CARE' : 'TECHNICAL'} · RESOLVED</span>
                </span>
                <span className="alert-card__time staff-mono">{a.resolvedAt ?? a.raisedAt}</span>
              </div>
              <h3 className="alert-card__title">{a.title}</h3>
              <p className="alert-card__detail">{a.detail}</p>
              <p className="alert-card__meta">{a.meta}</p>
            </div>
          </Card>
        ))
      )}
    </StaffShell>
  );
}

