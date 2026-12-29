// "Baby records": one complete record per NICU baby, with a list on the left,
// the selected record on the right, CSV export of every record and printing.
import { useMemo, useState } from 'react';
import type { BabyRecord } from '../../types/cini';
import { useAppState } from '../../state/AppStateContext';
import { t as tr } from '../../i18n';
import { SENSOR_LABEL, sensorState, whenLabel } from './helpers';
import './records.css';

const yes = (b: boolean) => (b ? tr('Yes') : tr('No'));

function toCsv(records: BabyRecord[], staffName: (id: string) => string) {
  const rows: (string | number)[][] = [[
    'Baby ID', 'Gestational age', 'Authorized staff', 'Diaper sensor', 'Sensor connected', 'Battery %', 'Moisture',
    'Last sync', 'Garment temp °C', 'Garment SpO2 %', 'Active alerts', 'Total alerts', 'Care records', 'Last care record',
  ].map((h) => tr(h))];
  for (const r of records) {
    rows.push([
      r.id, `${r.gestationalAge.weeks}w+${r.gestationalAge.days}d`, r.authorizedStaffIds.map(staffName).join('; '),
      r.diaper?.id ?? '', r.diaper ? yes(r.diaper.connected) : '', r.diaper?.batteryPct ?? '', r.diaper?.moistureLevel ?? '',
      r.diaper?.lastReadingAt ?? '', r.garment?.tempC ?? '', r.garment?.spo2 ?? '',
      r.alerts.filter((a) => a.status === 'active').length, r.alerts.length, r.careRecords.length, r.careRecords[0]?.createdAt ?? '',
    ]);
  }
  // Quote every cell and neutralise spreadsheet formulas.
  const cell = (v: string | number) => {
    let s = String(v);
    if (/^[=+\-@]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  return rows.map((r) => r.map(cell).join(',')).join('\r\n');
}

export function BabyRecords({ records, query, picked, onPick }: {
  records: BabyRecord[];
  query: string;
  picked: string;
  onPick: (id: string) => void;
}) {
  const { colleagues, staffUser, setCareTeamMember } = useAppState();
  const [teamError, setTeamError] = useState<string | null>(null);
  const staffName = useMemo(() => {
    const names = new Map(colleagues.map((c) => [c.id, c.name]));
    return (id: string) => names.get(id) ?? tr('Former colleague');
  }, [colleagues]);
  const setTeam = async (babyId: string, id: string, member: boolean) => {
    const out = await setCareTeamMember(babyId, id, member);
    setTeamError(out.ok ? null : out.error ?? 'Could not update the care team.');
  };
  const q = query.trim().toLowerCase();
  const list = useMemo(() => records.filter((r) => !q || r.id.toLowerCase().includes(q)
    || (r.diaper?.id ?? '').toLowerCase().includes(q)
    || r.authorizedStaffIds.some((id) => staffName(id).toLowerCase().includes(q))), [records, q, staffName]);
  const rec = list.find((r) => r.id === picked) ?? list[0];

  const exportCsv = () => {
    const blob = new Blob(['\ufeff' + toCsv(records, staffName)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `baby-records-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="rec">
      <div className="rec-tools">
        <span className="adm-muted">{records.length > 1 ? tr('{0} records', records.length) : tr('1 record')}</span>
        <span className="live-bar__sp" />
        <button type="button" className="adm-btn adm-btn--line" onClick={() => window.print()}>{tr('Print record')}</button>
        <button type="button" className="adm-btn adm-btn--line" onClick={exportCsv}>{tr('Export all (CSV)')}</button>
      </div>

      <div className="rec-grid">
        <ul className="rec-list adm-card" aria-label={tr('Babies')}>
          {list.length === 0 && <li className="adm-muted">{tr('No record matches your search.')}</li>}
          {list.map((r) => {
            const active = r.alerts.filter((a) => a.status === 'active').length;
            return (
              <li key={r.id}>
                <button type="button" className={rec?.id === r.id ? 'is-active' : ''} onClick={() => { setTeamError(null); onPick(r.id); }}>
                  <span className="adm-mono">{r.id}</span>
                  <small>{tr('{0}w + {1}d', r.gestationalAge.weeks, r.gestationalAge.days)} · {tr('Care records: {0}', r.careRecords.length)}</small>
                  {active > 0 && <span className="adm-pill adm-pill--warn">{active}</span>}
                </button>
              </li>
            );
          })}
        </ul>

        {rec && (
          <article className="rec-detail" aria-label={tr('Record for {0}', rec.id)}>
            <header className="adm-card rec-head">
              <div>
                <p className="adm-sec rec-eyebrow">{tr('NICU baby record')}</p>
                <h2 className="adm-mono">{rec.id}</h2>
                <p className="adm-muted">{tr('Gestational age {0} weeks + {1} days', rec.gestationalAge.weeks, rec.gestationalAge.days)}</p>
              </div>
              <div className="rec-team">
                <p className="adm-sec rec-eyebrow">{tr('Care team')}</p>
                {rec.authorizedStaffIds.length
                  ? rec.authorizedStaffIds.map((id) => (
                    <span key={id} className="adm-chip">{staffName(id)}
                      {rec.authorizedStaffIds.length > 1 && (
                        <button type="button" className="rec-x" aria-label={tr('Remove {0} from the team', staffName(id))} title={tr('Remove from the team')}
                          onClick={() => { if (window.confirm(id === staffUser?.id ? tr('Leave the care team of {0}? You will no longer see this baby.', rec.id) : tr('Remove {0} from the team of {1}?', staffName(id), rec.id))) void setTeam(rec.id, id, false); }}>×</button>
                      )}
                    </span>
                  ))
                  : <span className="adm-pill adm-pill--warn">{tr('No staff assigned')}</span>}
                {colleagues.some((c) => !rec.authorizedStaffIds.includes(c.id)) && (
                  <select className="rec-add" value="" aria-label={tr('Add a colleague')} onChange={(e) => void setTeam(rec.id, e.target.value, true)}>
                    <option value="">+ {tr('Add a colleague')}</option>
                    {colleagues.filter((c) => !rec.authorizedStaffIds.includes(c.id)).map((c) => <option key={c.id} value={c.id}>{c.name} ({tr(c.role)})</option>)}
                  </select>
                )}
                {teamError && <p className="sf-error" role="alert">{tr(teamError)}</p>}
              </div>
            </header>

            <div className="rec-devices">
              <section className="adm-card">
                <h3>{tr('Diaper sensor')}</h3>
                {rec.diaper ? (
                  <dl>
                    <dt>{tr('Module')}</dt><dd className="adm-mono">{rec.diaper.id}</dd>
                    <dt>{tr('Status')}</dt><dd><span className={`adm-pill adm-pill--${{ online: 'ok', offline: 'warn', waiting: 'mute', none: 'mute' }[sensorState(rec.diaper)]}`}>{tr(SENSOR_LABEL[sensorState(rec.diaper)])}</span></dd>
                    <dt>{tr('Battery')}</dt><dd>{rec.diaper.batteryPct != null ? `${rec.diaper.batteryPct}%` : '—'}</dd>
                    <dt>{tr('Moisture')}</dt><dd>{!rec.diaper.lastReadingAt ? '—' : rec.diaper.moistureLevel === 'high' ? <span className="adm-pill adm-pill--warn">{tr('High')}</span> : <span className="adm-pill adm-pill--ok">{tr('Dry')}</span>}</dd>
                    <dt>{tr('Last sync')}</dt><dd>{whenLabel(rec.diaper.lastReadingAt)}</dd>
                  </dl>
                ) : <p className="adm-muted">{tr('No sensor paired.')}</p>}
              </section>
              <section className="adm-card">
                <h3>{tr('Garment monitor')}</h3>
                {rec.garment ? (
                  <dl>
                    <dt>{tr('Device')}</dt><dd className="adm-mono">{rec.garment.id}</dd>
                    <dt>{tr('Status')}</dt><dd>{rec.garment.connected ? <span className="adm-pill adm-pill--ok">{tr('Connected')}</span> : <span className="adm-pill adm-pill--mute">{rec.garment.lastSeen ? tr('Disconnected') : tr('Paired')}</span>}</dd>
                    <dt>{tr('Temperature')}</dt><dd>{rec.garment.tempC != null ? `${rec.garment.tempC} °C` : '—'}</dd>
                    <dt>{tr('SpO₂')}</dt><dd>{rec.garment.spo2 != null ? `${rec.garment.spo2}%` : '—'}</dd>
                    <dt>{tr('Last seen')}</dt><dd>{rec.garment.lastSeen || '—'}</dd>
                  </dl>
                ) : <p className="adm-muted">{tr('No garment paired.')}</p>}
              </section>
            </div>

            {(rec.alerts.length > 20 || rec.careRecords.length > 20) && <p className="adm-muted">{tr('The 20 most recent entries are shown. The History tab has everything.')}</p>}
            <section className="adm-card">
              <h3>{tr('Alerts')} <span className="adm-muted">({rec.alerts.length})</span></h3>
              {rec.alerts.length === 0 ? <p className="adm-muted">{tr('No alerts recorded.')}</p> : (
                <ol className="rec-timeline">
                  {rec.alerts.slice(0, 20).map((a) => (
                    <li key={a.id} className={a.status === 'active' ? 'is-warn' : ''}>
                      <div><b>{tr(a.title)}</b> <span className={`adm-pill ${a.status === 'active' ? 'adm-pill--warn' : 'adm-pill--ok'}`}>{a.status === 'active' ? tr('Active') : tr('Closed')}</span></div>
                      <p>{tr(a.detail)}</p>
                      <small>{a.family === 'care' ? tr('Care') : tr('Technical')} · {tr('raised {0}', whenLabel(a.createdAt, a.raisedAt))}{a.acknowledgedBy ? ` · ${tr('acknowledged by {0}', a.acknowledgedBy)}` : ''}{a.resolvedAt ? ` · ${tr('resolved {0}', whenLabel(a.resolvedTs, a.resolvedAt))}` : ''}</small>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            <section className="adm-card">
              <h3>{tr('Care records')} <span className="adm-muted">({rec.careRecords.length})</span></h3>
              {rec.careRecords.length === 0 ? <p className="adm-muted">{tr('No care records yet.')}</p> : (
                <div className="adm-table-wrap rec-table">
                  <table className="adm-table">
                    <thead><tr><th>{tr('Saved')}</th><th>{tr('By')}</th><th>{tr('Diaper changed')}</th><th>{tr('Diaper checked')}</th><th>{tr('Skin inspected')}</th></tr></thead>
                    <tbody>
                      {rec.careRecords.slice(0, 20).map((c) => (
                        <tr key={c.id}>
                          <td>{whenLabel(c.createdAt, c.savedAt)}</td><td>{c.savedBy}</td>
                          <td>{yes(c.diaperChanged)}</td><td>{yes(c.diaperChecked)}</td><td>{yes(c.skinInspected)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </article>
        )}
      </div>
    </div>
  );
}
