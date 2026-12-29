// "Suivi": live monitoring of the selected baby, with every other assigned baby one tap away.
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Card, PillButton } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import { StaffShell } from './StaffShell';
import { AddBabySheet } from './AddBabySheet';
import { CareSheet } from './CareSheet';
import { MoistureChart } from './MoistureChart';
import { agoLabel, isTestBaby, isToday, SENSOR_LABEL, sensorState, whenLabel } from './helpers';
import { t } from '../../i18n';

const RANGES = [6, 24, 48];

export function BabyDashboardScreen() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const {
    authorizedBabies, selectedBabyId, selectBaby, diapers, garments, alerts, careRecords, moisturePoints,
    staffSensors, staffSyncedAt, refreshStaff, acknowledgeAlert,
  } = useAppState();
  const [adding, setAdding] = useState(false);
  const [range, setRange] = useState(24);
  const [notice, setNotice] = useState<string | null>(null);
  const [, tick] = useState(0);
  // "x min ago" and the chart's right edge move on even without new data.
  useEffect(() => { const id = window.setInterval(() => tick((n) => n + 1), 5000); return () => window.clearInterval(id); }, []);

  const baby = authorizedBabies.find((b) => b.id === selectedBabyId) ?? authorizedBabies[0];
  useEffect(() => { setNotice(null); }, [baby?.id]);

  if (!baby) {
    return (
      <StaffShell title={t('Monitoring')} activeTab="dashboard" showBabyPill={false}>
        <Card variant="staff">
          <div className="empty">
            <img src="/assets/staff/moisture-trend.svg" alt="" width={40} height={40} />
            <h2>{t('No baby to follow yet')}</h2>
            <p>{t('Add a baby you care for, or ask a colleague to add you to a care team. Their diaper, alerts and care will appear here in real time.')}</p>
            <PillButton variant="lime" onClick={() => setAdding(true)}>{t('Add a baby')}</PillButton>
          </div>
        </Card>
        {adding && <AddBabySheet onClose={() => setAdding(false)} />}
      </StaffShell>
    );
  }

  const careOpen = params.get('care') === '1';
  const openCare = (open: boolean) => setParams(open ? { care: '1' } : {}, { replace: true });

  const active = alerts.filter((a) => a.status === 'active');
  const diaper = diapers.find((d) => d.babyId === baby.id);
  const garment = garments.find((g) => g.babyId === baby.id);
  const live = staffSensors[baby.id];
  const sensor = sensorState(diaper);
  const wet = diaper?.moistureLevel === 'high';
  const points = moisturePoints.filter((p) => p.babyId === baby.id);
  const pct = live && live.mode !== 'connecting' ? live.moisturePct : sensor === 'online' ? diaper?.moisturePct ?? undefined : undefined;
  const care = careRecords.filter((r) => r.babyId === baby.id);
  const lastChange = care.find((r) => r.diaperChanged);
  const babyAlerts = alerts.filter((a) => a.babyId === baby.id);
  const openAlerts = babyAlerts.filter((a) => a.status === 'active');
  const changesToday = care.filter((r) => r.diaperChanged && isToday(r.createdAt)).length;
  const checksToday = care.filter((r) => (r.diaperChecked || r.skinInspected) && isToday(r.createdAt)).length;
  const alertsToday = babyAlerts.filter((a) => isToday(a.createdAt)).length;
  const synced = staffSyncedAt ? Math.round((Date.now() - staffSyncedAt) / 1000) : null;

  const overview = [...authorizedBabies].map((b) => {
    const d = diapers.find((x) => x.babyId === b.id);
    const n = active.filter((a) => a.babyId === b.id).length;
    const s = sensorState(d);
    const check = d?.moistureLevel === 'high';
    return { id: b.id, n, tone: check || n ? 'warn' : s === 'online' ? 'ok' : 'mute', text: check ? t('Check') : s === 'online' ? t('Dry') : t(SENSOR_LABEL[s]) };
  }).sort((a, b) => b.n - a.n || a.id.localeCompare(b.id));

  const activity = [
    ...babyAlerts.map((a) => ({ id: a.id, at: a.createdAt, label: a.raisedAt, tone: a.status === 'active' ? 'warn' : 'mute', title: t(a.title), sub: a.status === 'active' ? t('Active') : t('Closed') })),
    ...care.map((r) => ({
      id: r.id, at: r.createdAt, label: r.savedAt, tone: 'ok', sub: r.savedBy,
      title: [r.diaperChanged && t('Diaper changed'), r.diaperChecked && t('Diaper checked'), r.skinInspected && t('Skin integrity inspected')].filter(Boolean).join(' · '),
    })),
  ].sort((a, b) => ((a.at ?? '') < (b.at ?? '') ? 1 : -1)).slice(0, 6);

  return (
    <StaffShell title={t('Monitoring')} activeTab="dashboard" showBabyPill={false}>
      <div className="mon-bar">
        <span className="mon-dot" aria-hidden="true" />
        <b>{t('Live')}</b>
        <span>{synced === null ? '' : synced < 15 ? t('Updated just now') : t('Updated {0}s ago', synced)}</span>
        <button type="button" className="staff-text-link" onClick={() => void refreshStaff()}>{t('Refresh now')}</button>
      </div>

      {authorizedBabies.length > 1 && (
        <div className="mon-babies" role="tablist" aria-label={t('My babies')}>
          {overview.map((b) => (
            <button key={b.id} type="button" role="tab" aria-selected={b.id === baby.id} className={`mon-baby is-${b.tone}`} onClick={() => selectBaby(b.id)}>
              <span className="staff-mono">{b.id}</span>
              <small><i aria-hidden="true" />{b.text}{b.n > 0 && ` · ${b.n > 1 ? t('{0} alerts', b.n) : t('1 alert')}`}</small>
            </button>
          ))}
        </div>
      )}

      <div className="mon-head">
        <div>
          <h2 className="staff-mono">{baby.id} {isTestBaby(baby.id) && <span className="test-tag">{t('Test')}</span>}</h2>
          <p>{t('Gestational age {0} weeks + {1} days', baby.gestationalAge.weeks, baby.gestationalAge.days)}</p>
        </div>
        <button type="button" className="staff-text-link" onClick={() => navigate('/staff/records')}>{t('Open the record')} →</button>
      </div>

      {notice && <p className="mon-notice" role="status">✓ {notice}</p>}

      <div className="mon-grid">
        <Card variant="staff" className="mon-state">
          <div className={`mon-hero ${wet ? 'is-warn' : sensor === 'online' ? 'is-ok' : 'is-mute'}`}>
            <p>{t('Diaper status')}</p>
            <h3>{wet ? t('Wet: check diaper & skin') : sensor === 'online' ? t('Dry') : t(SENSOR_LABEL[sensor])}</h3>
            {pct !== undefined && (
              <>
                <div className="mon-pct"><b>{Math.round(pct)}%</b><span>{t('relative moisture')}{live?.mode === 'simulated' && ` · ${t('simulated')}`}</span></div>
                <div className="mon-meter" aria-hidden="true"><i style={{ width: `${pct}%` }} /></div>
              </>
            )}
            <p className="mon-hero__foot">
              {sensor === 'none' ? t('Pair a sensor to follow this baby’s diaper in real time.')
                : sensor === 'waiting' ? t('The sensor is paired. Connect it from the Sensors page to receive readings.')
                : `${t('Last reading {0}', agoLabel(diaper?.lastReadingAt))}${diaper?.batteryPct != null ? ` · ${t('Battery {0}%', diaper.batteryPct)}` : ''}`}
            </p>
            {live?.error && <p className="sf-error" role="alert">{t('Readings are not being saved: {0}', t(live.error))}</p>}
          </div>
          <div className="mon-actions">
            <PillButton variant="lime" leadingIcon={<img src="/assets/staff/care-check.svg" alt="" width={22} height={22} />} onClick={() => openCare(true)}>{t('Confirm Check / Change')}</PillButton>
            {sensor !== 'online' && <PillButton variant="outline" onClick={() => navigate('/staff/devices')}>{t('Go to sensors')}</PillButton>}
          </div>
        </Card>

        <Card variant="staff" className="mon-chart">
          <div className="mon-card__head">
            <div><h3>{t('Moisture timeline')}</h3><p>{t('Relative moisture · not a clinical measure')}</p></div>
            <div className="mon-range" role="group" aria-label={t('Period')}>
              {RANGES.map((h) => <button key={h} type="button" aria-pressed={range === h} onClick={() => setRange(h)}>{h} h</button>)}
            </div>
          </div>
          <MoistureChart points={points} hours={range} />
        </Card>
      </div>

      <div className="mon-stats">
        <div><b>{changesToday}</b><span>{t('Changes today')}</span></div>
        <div><b>{lastChange ? agoLabel(lastChange.createdAt) : '—'}</b><span>{t('Last change')}</span></div>
        <div><b>{checksToday}</b><span>{t('Checks today')}</span></div>
        <div><b>{alertsToday}</b><span>{t('Alerts today')}</span></div>
      </div>

      {garment && (garment.tempC != null || garment.spo2 != null) && (
        <div className="mon-stats mon-stats--2">
          <div><b>{garment.tempC != null ? `${garment.tempC.toFixed(1)} °C` : '—'}</b><span>{t('Temperature')} · {garment.connected ? t('Smart Garment') : t('Not live · last known')}</span></div>
          <div><b>{garment.spo2 != null ? `${garment.spo2}%` : '—'}</b><span>{t('SpO2')} · {garment.connected ? t('Smart Garment') : t('Not live · last known')}</span></div>
        </div>
      )}

      <div className="mon-grid mon-grid--even">
        <Card variant="staff" className="mon-list">
          <div className="mon-card__head"><h3>{t('Active alerts')}</h3><button type="button" className="staff-text-link" onClick={() => navigate('/staff/alerts')}>{t('See all')}</button></div>
          {openAlerts.length === 0 ? <p className="mon-empty">{t('No active alert for this baby.')}</p> : (
            <ul>
              {openAlerts.map((a) => (
                <li key={a.id} className="is-warn">
                  <div><b>{t(a.title)}</b><small>{whenLabel(a.createdAt, a.raisedAt)}{a.acknowledgedBy && ` · ${t('acknowledged by {0}', a.acknowledgedBy)}`}</small></div>
                  {!a.acknowledgedBy && <button type="button" className="mon-ack" onClick={() => acknowledgeAlert(a.id)}>{t('Acknowledge')}</button>}
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card variant="staff" className="mon-list">
          <div className="mon-card__head"><h3>{t('Recent activity')}</h3><button type="button" className="staff-text-link" onClick={() => navigate('/staff/history')}>{t('See all')}</button></div>
          {activity.length === 0 ? <p className="mon-empty">{t('Nothing recorded yet. Alerts and care will appear here.')}</p> : (
            <ul>{activity.map((x) => <li key={x.id} className={`is-${x.tone}`}><div><b>{x.title}</b><small>{whenLabel(x.at, x.label)} · {x.sub}</small></div></li>)}</ul>
          )}
        </Card>
      </div>

      <div className="vigilance-note">
        <img src="/assets/staff/vigilance-info.svg" alt="" width={18} height={18} style={{ marginTop: 2 }} />
        <span>{t('Vigilance aid only. Non-diagnostic; does not replace clinical assessment or NICU monitors.')}</span>
      </div>

      {careOpen && <CareSheet babyId={baby.id} onClose={() => openCare(false)} onSaved={setNotice} />}
    </StaffShell>
  );
}
