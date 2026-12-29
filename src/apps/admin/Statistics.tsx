// "Statistics": whole-hospital figures for a period. Counts only, never a patient record.
import { useEffect, useState } from 'react';
import { api } from '../../api/client';
import type { AdminStats, StatsPeriod } from '../../types/cini';
import { useElementWidth } from '../../hooks/useElementWidth';
import { locale, t as tr } from '../../i18n';
import { Verified } from '../../components/Verified';
import { readCache, writeCache } from './offline';

const PERIODS: StatsPeriod[] = [7, 30, 90];
const REFRESH_MS = 60_000;
type Day = AdminStats['series'][number];
type Key = Exclude<keyof Day, 'day'>;
interface Series { key: Key; label: string; tone: 'a' | 'b' | 'one' }
interface Bucket { from: string; to: string; values: Record<Key, number> }

const KEYS: Key[] = ['careAlerts', 'technicalAlerts', 'careRecords', 'familyLogs', 'newStaff', 'newParents'];
const date = (day: string) => new Date(`${day}T12:00:00`);
const short = (day: string) => date(day).toLocaleDateString(locale(), { day: 'numeric', month: 'short' });
const span = (b: Bucket) => (b.from === b.to ? date(b.from).toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'short' }) : `${short(b.from)} – ${short(b.to)}`);
const num = (n: number) => n.toLocaleString(locale());

/** Ninety daily bars are unreadable: group them by week, ending today. */
function buckets(days: Day[]): Bucket[] {
  const size = days.length > 31 ? 7 : 1;
  const out: Bucket[] = [];
  for (let end = days.length; end > 0; end -= size) {
    const part = days.slice(Math.max(0, end - size), end);
    const values = Object.fromEntries(KEYS.map((k) => [k, part.reduce((n, d) => n + d[k], 0)])) as Record<Key, number>;
    out.unshift({ from: part[0].day, to: part[part.length - 1].day, values });
  }
  return out;
}

function csv(s: AdminStats) {
  const rows: (string | number)[][] = [
    [tr('Statistics'), tr('Last {0} days', s.days)], [],
    [tr('Staff accounts'), s.staff.total], [tr('Verified staff'), s.staff.verified], [tr('Requests waiting'), s.staff.pending],
    [tr('Parent accounts'), s.parents.total], [tr('Babies at home'), s.parents.babies], [tr('NICU babies'), s.babies.total],
    [tr('Sensors online'), s.sensors.online], [tr('Sensors offline'), s.sensors.offline], [tr('Low battery'), s.sensors.lowBattery],
    [tr('Alerts'), s.alerts.total], [tr('Alerts resolved'), s.alerts.resolved], [tr('Median time to answer (min)'), s.alerts.medianAckMinutes ?? ''],
    [tr('Care records'), s.care.total], [tr('Diaper changes'), s.care.changed], [],
    [tr('Day'), tr('Care alerts'), tr('Technical alerts'), tr('Care records'), tr('Entries in family journals'), tr('New staff accounts'), tr('New parent accounts')],
    ...s.series.map((d) => [d.day, ...KEYS.map((k) => d[k])]), [],
    [tr('Staff'), tr('Role'), tr('Babies'), tr('Care records'), tr('Alerts answered')],
    ...s.staffActivity.map((a) => [a.name, tr(a.role), a.babies, a.careRecords, a.acknowledged]),
  ];
  // Quote every cell and neutralise spreadsheet formulas.
  const cell = (v: string | number) => { const x = String(v); return `"${(/^[=+\-@\t\r]/.test(x) ? `'${x}` : x).replace(/"/g, '""')}"`; };
  return rows.map((r) => r.map(cell).join(',')).join('\r\n');
}

export function Statistics({ adminId, online, onRequests }: { adminId: string; online: boolean; onRequests: () => void }) {
  const [days, setDays] = useState<StatsPeriod>(30);
  const [stats, setStats] = useState<AdminStats | null>(() => readCache(adminId)?.stats ?? null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    const load = () => api.fetchAdminStats(adminId, days)
      .then((s) => { if (current) { setStats(s); setError(null); writeCache(adminId, { stats: s }); } })
      .catch((e: unknown) => { if (current) setError(e instanceof Error ? e.message : 'Could not load data.'); });
    if (online) void load();
    const timer = window.setInterval(() => { if (online && !document.hidden) void load(); }, REFRESH_MS);
    return () => { current = false; window.clearInterval(timer); };
  }, [adminId, days, online]);

  if (!stats) return error ? <p className="adm-error" role="alert">{tr(error)}</p> : <p className="adm-muted">{tr('Loading…')}</p>;
  const s = stats;
  const stale = s.days !== days;
  const b = buckets(s.series);
  const per = s.days > 31 ? tr('per week') : tr('per day');

  const download = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv(s)], { type: 'text/csv;charset=utf-8' }));
    a.download = `smart-diaper-stats-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="st" aria-busy={stale}>
      <div className="st-bar">
        <div className="st-period" role="group" aria-label={tr('Period')}>
          {PERIODS.map((p) => <button key={p} type="button" aria-pressed={days === p} onClick={() => setDays(p)}>{tr('{0} days', p)}</button>)}
        </div>
        {error && <span className="adm-warn">{tr(error)}</span>}
        <span className="live-bar__sp" />
        <button type="button" className="adm-btn adm-btn--line" onClick={download} disabled={stale}>{tr('Export (CSV)')}</button>
      </div>

      <div className={`st-body${stale ? ' is-stale' : ''}`}>
        <div className="st-tiles">
          <Tile label={tr('Alerts')} value={num(s.alerts.total)} sub={tr('{0} active now', s.alerts.activeNow)} />
          <Tile label={tr('Median time to answer')} value={s.alerts.medianAckMinutes == null ? '—' : tr('{0} min', num(s.alerts.medianAckMinutes))} sub={tr('from the alert to the first answer')} />
          <Tile label={tr('Care records')} value={num(s.care.total)} sub={tr('{0} diaper changes', num(s.care.changed))} />
          <Tile label={tr('Sensors online')} value={`${s.sensors.online}/${s.babies.total - s.sensors.none}`} sub={tr('{0} with low battery', s.sensors.lowBattery)} />
          <Tile label={tr('NICU babies')} value={num(s.babies.total)} sub={s.babies.withoutStaff ? tr('{0} without care team', s.babies.withoutStaff) : tr('all have a care team')} />
          <Tile label={tr('Verified staff')} value={`${s.staff.verified}/${s.staff.total}`} sub={s.staff.pending ? <button type="button" className="adm-link" onClick={onRequests}>{tr('{0} waiting for an answer', s.staff.pending)}</button> : tr('no request waiting')} />
          <Tile label={tr('Parent accounts')} value={num(s.parents.total)} sub={tr('{0} new, {1} active', s.parents.new, s.parents.active)} />
          <Tile label={tr('Babies at home')} value={num(s.parents.babies)} sub={tr('{0} with a sensor on', s.parents.sensors)} />
        </div>

        <div className="st-grid">
          <Columns title={`${tr('Alerts')} ${per}`} buckets={b} series={[{ key: 'careAlerts', label: tr('Care'), tone: 'a' }, { key: 'technicalAlerts', label: tr('Technical'), tone: 'b' }]} />
          <Columns title={`${tr('Care records')} ${per}`} buckets={b} series={[{ key: 'careRecords', label: tr('Care records'), tone: 'one' }]} />
          <Columns title={`${tr('New accounts')} ${per}`} buckets={b} series={[{ key: 'newStaff', label: tr('Staff'), tone: 'a' }, { key: 'newParents', label: tr('Parents'), tone: 'b' }]} />
          <Columns title={`${tr('Entries in family journals')} ${per}`} buckets={b} series={[{ key: 'familyLogs', label: tr('Entries'), tone: 'one' }]} note={tr('Counted only. What families write stays private.')} />
        </div>

        <div className="st-grid st-grid--3">
          <Bars title={tr('What happened to the alerts')} rows={[[tr('Resolved'), s.alerts.resolved], [tr('Answered, still active'), s.alerts.acknowledged], [tr('Not answered'), s.alerts.unanswered]]} />
          <Bars title={tr('Care by type')} rows={[[tr('Diaper changed'), s.care.changed], [tr('Diaper checked'), s.care.checked], [tr('Skin inspected'), s.care.skin]]} note={tr('One record can hold several types of care.')} />
          <Bars title={tr('Family journals')} rows={[[tr('Diaper changes'), s.family.diapers], [tr('Feeds'), s.family.feeds], [tr('Naps'), s.family.sleeps]]} />
          <Bars title={tr('Sensors now')} rows={[[tr('Online'), s.sensors.online], [tr('Offline'), s.sensors.offline], [tr('Waiting for first reading'), s.sensors.waiting], [tr('No sensor'), s.sensors.none]]} />
          <Bars title={tr('Babies by gestational age')} rows={[[tr('Under 28 weeks'), s.babies.byTerm.extremely], [tr('28 to 31 weeks'), s.babies.byTerm.very], [tr('32 to 36 weeks'), s.babies.byTerm.moderate], [tr('37 weeks and over'), s.babies.byTerm.term]]} />
          <Bars title={tr('Staff accounts')} rows={[[tr('Verified'), s.staff.verified], [tr('Request waiting'), s.staff.pending], [tr('Not verified'), s.staff.unverified]]} />
        </div>

        <section className="adm-table-wrap">
          <table className="adm-table">
            <caption>{tr('Activity of verified staff')}</caption>
            <thead><tr><th>{tr('Name')}</th><th>{tr('Role')}</th><th className="is-num">{tr('Babies')}</th><th className="is-num">{tr('Care records')}</th><th className="is-num">{tr('Alerts answered')}</th><th>{tr('Last sign-in')}</th></tr></thead>
            <tbody>
              {s.staffActivity.length === 0 && <tr><td colSpan={6} className="adm-muted">{tr('No verified staff yet.')}</td></tr>}
              {s.staffActivity.map((a) => (
                <tr key={a.id}><td><b>{a.name}</b> <Verified kind="staff" size={14} /></td><td>{tr(a.role)}</td><td className="is-num">{a.babies}</td><td className="is-num">{num(a.careRecords)}</td><td className="is-num">{num(a.acknowledged)}</td><td>{a.lastSignInAt ? new Date(a.lastSignInAt).toLocaleDateString(locale()) : '—'}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
        {s.babies.test > 0 && <p className="adm-muted">{tr('Test babies (ID starting with TEST-) are left out of these figures: {0}.', s.babies.test)}</p>}
      </div>
    </div>
  );
}

function Tile({ label, value, sub }: { label: string; value: string; sub: React.ReactNode }) {
  return <div className="st-tile"><span>{label}</span><b>{value}</b><small>{sub}</small></div>;
}

function Bars({ title, rows, note }: { title: string; rows: [string, number][]; note?: string }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <section className="adm-card st-bars">
      <h2>{title}</h2>
      <dl>{rows.map(([label, n]) => <div key={label}><dt>{label}</dt><dd><i style={{ width: `${(n / max) * 100}%` }} className={n ? '' : 'is-zero'} /><b>{num(n)}</b></dd></div>)}</dl>
      {note && <p className="adm-muted">{note}</p>}
    </section>
  );
}

const H = 190, TOP = 12, BOTTOM = 24, LEFT = 34;
function niceTop(max: number) {
  if (max <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(max));
  const top = [1, 2, 4, 5, 8, 10].map((k) => k * p).find((v) => v >= max)!;
  return top % 2 ? top + 1 : top;
}

function Columns({ title, buckets: data, series, note }: { title: string; buckets: Bucket[]; series: Series[]; note?: string }) {
  const [box, width] = useElementWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const W = Math.max(260, width);
  const sum = (x: Bucket) => series.reduce((n, k) => n + x.values[k.key], 0);
  const total = data.reduce((n, x) => n + sum(x), 0);
  const top = niceTop(Math.max(...data.map(sum)));
  const slot = (W - LEFT) / data.length;
  const bar = Math.min(24, Math.max(3, slot - Math.max(2, slot * 0.3)));
  const h = (v: number) => (v / top) * (H - TOP - BOTTOM);
  const base = H - BOTTOM;
  const every = Math.ceil(data.length / Math.max(2, Math.floor((W - LEFT) / 70)));
  const near = hover === null ? null : data[hover];
  // Rounded top, square where it stands on the axis or on another segment.
  const column = (x: number, y: number, height: number, round: boolean) => {
    const r = round ? Math.min(4, bar / 2, height) : 0;
    return `M${x} ${y + height}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + bar - r}Q${x + bar} ${y} ${x + bar} ${y + r}V${y + height}Z`;
  };

  return (
    <section className="adm-card st-chart">
      <div className="st-chart__head">
        <h2>{title}</h2>
        {series.length > 1 && <ul>{series.map((k) => <li key={k.key}><i className={`t-${k.tone}`} />{k.label}</li>)}</ul>}
      </div>
      <div ref={box} className="st-plot">
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" tabIndex={0} aria-label={`${title} : ${num(total)}`}
          onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setHover(Math.min(data.length - 1, Math.max(0, Math.floor((e.clientX - r.left - LEFT) / slot)))); }}
          onPointerLeave={() => setHover(null)} onBlur={() => setHover(null)}
          onKeyDown={(e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); setHover((v) => Math.min(data.length - 1, Math.max(0, (v ?? data.length) + (e.key === 'ArrowLeft' ? -1 : 1)))); } }}>
          {[0, top / 2, top].map((v) => <g key={v}><line x1={LEFT} x2={W} y1={base - h(v)} y2={base - h(v)} className="grid" /><text x={LEFT - 8} y={base - h(v) + 4} textAnchor="end">{num(v)}</text></g>)}
          {hover !== null && <rect x={LEFT + hover * slot} y={TOP} width={slot} height={base - TOP} className="band" />}
          {data.map((d, i) => {
            const x = LEFT + i * slot + (slot - bar) / 2;
            const parts = series.filter((k) => d.values[k.key] > 0);
            let y = base;
            return (
              <g key={d.from}>
                {parts.map((k, j) => {
                  const gap = j ? 2 : 0;
                  const height = Math.max(1, h(d.values[k.key]) - gap);
                  y -= height + gap;
                  return <path key={k.key} d={column(x, y, height, j === parts.length - 1)} className={`t-${k.tone}`} />;
                })}
                {(data.length - 1 - i) % every === 0 && <text x={i === data.length - 1 ? W : x + bar / 2} y={H - 6} textAnchor={i === data.length - 1 ? 'end' : 'middle'}>{short(d.to)}</text>}
              </g>
            );
          })}
        </svg>
        {total === 0 && <p className="st-none">{tr('Nothing in this period.')}</p>}
        {near && (
          <div className="st-tip" role="status" style={{ left: Math.min(W - 80, Math.max(80, LEFT + (hover! + 0.5) * slot)) }}>
            <b>{span(near)}</b>
            {series.map((k) => <span key={k.key}>{series.length > 1 && <i className={`t-${k.tone}`} />}{k.label} <strong>{num(near.values[k.key])}</strong></span>)}
          </div>
        )}
      </div>
      {note && <p className="adm-muted">{note}</p>}
      <details className="st-table"><summary>{tr('Show as a table')}</summary>
        <div><table><thead><tr><th>{tr('Period')}</th>{series.map((k) => <th key={k.key}>{k.label}</th>)}</tr></thead>
          <tbody>{[...data].reverse().map((d) => <tr key={d.from}><td>{span(d)}</td>{series.map((k) => <td key={k.key}>{num(d.values[k.key])}</td>)}</tr>)}</tbody></table></div>
      </details>
    </section>
  );
}
