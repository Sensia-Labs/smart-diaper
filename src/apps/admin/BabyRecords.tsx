// "Baby records": one complete record per NICU baby, with a list on the left,
// the selected record on the right, CSV export of every record and printing.
import { useMemo, useState } from 'react';
import type { BabyRecord } from '../../types/cini';

const fmt = (v?: string) => {
  if (!v) return '—';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? v : d.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};
const yes = (b: boolean) => (b ? 'Yes' : 'No');

function toCsv(records: BabyRecord[], staffName: (id: string) => string) {
  const rows: (string | number)[][] = [[
    'Baby ID', 'Gestational age', 'Authorized staff', 'Diaper sensor', 'Sensor connected', 'Battery %', 'Moisture',
    'Last sync', 'Garment temp °C', 'Garment SpO2 %', 'Active alerts', 'Total alerts', 'Care records', 'Last care record',
  ]];
  for (const r of records) {
    rows.push([
      r.id, `${r.gestationalAge.weeks}w+${r.gestationalAge.days}d`, r.authorizedStaffIds.map(staffName).join('; '),
      r.diaper?.id ?? '', r.diaper ? yes(r.diaper.connected) : '', r.diaper?.batteryPct ?? '', r.diaper?.moistureLevel ?? '',
      r.diaper?.lastSync ?? '', r.garment?.tempC ?? '', r.garment?.spo2 ?? '',
      r.alerts.filter((a) => a.status === 'active').length, r.alerts.length, r.careRecords.length, r.careRecords[0]?.savedAt ?? '',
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

export function BabyRecords({ records, staffName, query }: {
  records: BabyRecord[];
  staffName: (id: string) => string;
  query: string;
}) {
  const q = query.trim().toLowerCase();
  const list = useMemo(() => records.filter((r) => !q || r.id.toLowerCase().includes(q)
    || (r.diaper?.id ?? '').toLowerCase().includes(q)
    || r.authorizedStaffIds.some((id) => staffName(id).toLowerCase().includes(q))), [records, q, staffName]);
  const [picked, setPicked] = useState<string | null>(null);
  const rec = list.find((r) => r.id === picked) ?? list[0];

  const exportCsv = () => {
    const blob = new Blob(['\ufeff' + toCsv(records, staffName)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `baby-records-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  if (records.length === 0) return <section className="adm-card"><p className="adm-muted">No NICU babies yet. Add one from the NICU babies tab.</p></section>;

  return (
    <div className="rec">
      <div className="rec-tools">
        <span className="adm-muted">{records.length} record{records.length > 1 ? 's' : ''}</span>
        <span className="live-bar__sp" />
        <button type="button" className="adm-btn adm-btn--line" onClick={() => window.print()}>Print record</button>
        <button type="button" className="adm-btn adm-btn--line" onClick={exportCsv}>Export all (CSV)</button>
      </div>

      <div className="rec-grid">
        <ul className="rec-list adm-card" aria-label="Babies">
          {list.length === 0 && <li className="adm-muted">No record matches your search.</li>}
          {list.map((r) => {
            const active = r.alerts.filter((a) => a.status === 'active').length;
            return (
              <li key={r.id}>
                <button type="button" className={rec?.id === r.id ? 'is-active' : ''} onClick={() => setPicked(r.id)}>
                  <span className="adm-mono">{r.id}</span>
                  <small>{r.gestationalAge.weeks}w + {r.gestationalAge.days}d · {r.careRecords.length} care records</small>
                  {active > 0 && <span className="adm-pill adm-pill--warn">{active}</span>}
                </button>
              </li>
            );
          })}
        </ul>

        {rec && (
          <article className="rec-detail" aria-label={`Record for ${rec.id}`}>
            <header className="adm-card rec-head">
              <div>
                <p className="adm-sec rec-eyebrow">NICU baby record</p>
                <h2 className="adm-mono">{rec.id}</h2>
                <p className="adm-muted">Gestational age {rec.gestationalAge.weeks} weeks + {rec.gestationalAge.days} days</p>
              </div>
              <div className="rec-team">
                <p className="adm-sec rec-eyebrow">Care team</p>
                {rec.authorizedStaffIds.length
                  ? rec.authorizedStaffIds.map((id) => <span key={id} className="adm-chip">{staffName(id)}</span>)
                  : <span className="adm-pill adm-pill--warn">No staff assigned</span>}
              </div>
            </header>

            <div className="rec-devices">
              <section className="adm-card">
                <h3>Diaper sensor</h3>
                {rec.diaper ? (
                  <dl>
                    <dt>Module</dt><dd className="adm-mono">{rec.diaper.id}</dd>
                    <dt>Status</dt><dd>{rec.diaper.connected ? <span className="adm-pill adm-pill--ok">Online</span> : <span className="adm-pill adm-pill--warn">Offline</span>}</dd>
                    <dt>Battery</dt><dd>{rec.diaper.batteryPct}%</dd>
                    <dt>Moisture</dt><dd>{rec.diaper.moistureLevel === 'high' ? <span className="adm-pill adm-pill--warn">High</span> : <span className="adm-pill adm-pill--ok">Dry</span>}</dd>
                    <dt>Last sync</dt><dd>{fmt(rec.diaper.lastSync)}</dd>
                  </dl>
                ) : <p className="adm-muted">No sensor paired.</p>}
              </section>
              <section className="adm-card">
                <h3>Garment monitor</h3>
                {rec.garment ? (
                  <dl>
                    <dt>Device</dt><dd className="adm-mono">{rec.garment.id}</dd>
                    <dt>Status</dt><dd>{rec.garment.connected ? <span className="adm-pill adm-pill--ok">Online</span> : <span className="adm-pill adm-pill--warn">Offline</span>}</dd>
                    <dt>Temperature</dt><dd>{rec.garment.tempC} °C</dd>
                    <dt>SpO₂</dt><dd>{rec.garment.spo2}%</dd>
                    <dt>Last seen</dt><dd>{fmt(rec.garment.lastSeen)}</dd>
                  </dl>
                ) : <p className="adm-muted">No garment paired.</p>}
              </section>
            </div>

            <section className="adm-card">
              <h3>Alerts <span className="adm-muted">({rec.alerts.length})</span></h3>
              {rec.alerts.length === 0 ? <p className="adm-muted">No alerts recorded.</p> : (
                <ol className="rec-timeline">
                  {rec.alerts.map((a) => (
                    <li key={a.id} className={a.status === 'active' ? 'is-warn' : ''}>
                      <div><b>{a.title}</b> <span className={`adm-pill ${a.status === 'active' ? 'adm-pill--warn' : 'adm-pill--ok'}`}>{a.status === 'active' ? 'Active' : 'Resolved'}</span></div>
                      <p>{a.detail}</p>
                      <small>{a.family === 'care' ? 'Care' : 'Technical'} · raised {fmt(a.raisedAt)}{a.acknowledgedBy ? ` · acknowledged by ${a.acknowledgedBy}` : ''}{a.resolvedAt ? ` · resolved ${fmt(a.resolvedAt)}` : ''}</small>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            <section className="adm-card">
              <h3>Care records <span className="adm-muted">({rec.careRecords.length})</span></h3>
              {rec.careRecords.length === 0 ? <p className="adm-muted">No care records yet.</p> : (
                <div className="adm-table-wrap rec-table">
                  <table className="adm-table">
                    <thead><tr><th>Saved</th><th>By</th><th>Diaper changed</th><th>Diaper checked</th><th>Skin inspected</th></tr></thead>
                    <tbody>
                      {rec.careRecords.map((c) => (
                        <tr key={c.id}>
                          <td>{fmt(c.savedAt)}</td><td>{c.savedBy}</td>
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
