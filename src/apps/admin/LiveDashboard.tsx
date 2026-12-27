// Real-time admin dashboard: polls the admin overview every few seconds,
// keeps a short history for the trend chart and builds an activity feed
// from what changed between two polls.
import { useEffect, useRef, useState } from 'react';
import type { AdminOverview } from '../../types/cini';

const POLL_MS = 5000;
const HISTORY = 36; // 3 minutes at 5 s

type Event = { id: string; at: Date; tone: 'warn' | 'ok' | 'info'; text: string };
type Point = { at: number; alerts: number; online: number };

function diff(prev: AdminOverview, next: AdminOverview): Omit<Event, 'id' | 'at'>[] {
  const out: Omit<Event, 'id' | 'at'>[] = [];
  const pb = new Map(prev.babies.map((b) => [b.id, b]));
  for (const b of next.babies) {
    const o = pb.get(b.id);
    if (!o) { out.push({ tone: 'info', text: `NICU baby ${b.id} added` }); continue; }
    if (b.activeAlerts > o.activeAlerts) out.push({ tone: 'warn', text: `New alert on ${b.id} (${b.activeAlerts} active)` });
    if (b.activeAlerts < o.activeAlerts) out.push({ tone: 'ok', text: `Alert cleared on ${b.id}` });
    if (o.diaperConnected !== false && b.diaperConnected === false) out.push({ tone: 'warn', text: `Sensor on ${b.id} disconnected` });
    if (o.diaperConnected === false && b.diaperConnected) out.push({ tone: 'ok', text: `Sensor on ${b.id} reconnected` });
  }
  const nb = new Set(next.babies.map((b) => b.id));
  prev.babies.forEach((b) => { if (!nb.has(b.id)) out.push({ tone: 'info', text: `NICU baby ${b.id} removed` }); });
  const ps = new Set(prev.staff.map((s) => s.id));
  next.staff.forEach((s) => { if (!ps.has(s.id)) out.push({ tone: 'info', text: `Staff member ${s.name} added` }); });
  const ns = new Set(next.staff.map((s) => s.id));
  prev.staff.forEach((s) => { if (!ns.has(s.id)) out.push({ tone: 'info', text: `Staff member ${s.name} removed` }); });
  if (next.parents.length > prev.parents.length) out.push({ tone: 'info', text: `${next.parents.length - prev.parents.length} new parent account(s)` });
  return out;
}

export function LiveDashboard({ data, refresh, onAssign }: {
  data: AdminOverview;
  refresh: () => Promise<void>;
  onAssign: () => void;
}) {
  const [live, setLive] = useState(true);
  const [updated, setUpdated] = useState(() => new Date());
  const [now, setNow] = useState(() => Date.now());
  const [events, setEvents] = useState<Event[]>([]);
  const [points, setPoints] = useState<Point[]>([]);
  const prev = useRef<AdminOverview | null>(null);
  const seq = useRef(0);

  // Record each new snapshot: history point + diff events.
  useEffect(() => {
    const at = new Date();
    setUpdated(at);
    const alerts = data.babies.reduce((n, b) => n + b.activeAlerts, 0);
    const online = data.babies.filter((b) => b.diaperConnected).length;
    setPoints((p) => [...p, { at: at.getTime(), alerts, online }].slice(-HISTORY));
    if (prev.current) {
      const fresh = diff(prev.current, data).map((e) => ({ ...e, id: `e${seq.current++}`, at }));
      if (fresh.length) setEvents((ev) => [...fresh.reverse(), ...ev].slice(0, 40));
    }
    prev.current = data;
  }, [data]);

  // Poll while live and the tab is visible.
  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => { if (!document.hidden) void refresh(); }, POLL_MS);
    return () => clearInterval(t);
  }, [live, refresh]);

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);

  const alerts = data.babies.reduce((n, b) => n + b.activeAlerts, 0);
  const withSensor = data.babies.filter((b) => b.diaperId);
  const online = withSensor.filter((b) => b.diaperConnected).length;
  const offline = withSensor.length - online;
  const noSensor = data.babies.length - withSensor.length;
  const unassigned = data.babies.filter((b) => b.authorizedStaffIds.length === 0);
  const alerting = [...data.babies].filter((b) => b.activeAlerts > 0).sort((a, b) => b.activeAlerts - a.activeAlerts);
  const ago = Math.max(0, Math.round((now - updated.getTime()) / 1000));
  const pct = (n: number) => (data.babies.length ? (n / data.babies.length) * 100 : 0);

  return (
    <div className="live">
      <div className="live-bar">
        <span className={`live-dot ${live ? 'is-on' : ''}`} aria-hidden />
        <b>{live ? 'Live' : 'Paused'}</b>
        <span className="adm-muted">Updated {ago < 2 ? 'just now' : `${ago}s ago`} · refreshes every {POLL_MS / 1000}s</span>
        <span className="live-bar__sp" />
        <button type="button" className="adm-btn adm-btn--line" onClick={() => void refresh()}>Refresh now</button>
        <button type="button" className="adm-btn adm-btn--line" onClick={() => setLive((v) => !v)}>{live ? 'Pause' : 'Resume'}</button>
      </div>

      <div className="live-kpis">
        <Kpi label="Active alerts" value={alerts} tone={alerts ? 'warn' : 'ok'} spark={points.map((p) => p.alerts)} />
        <Kpi label="Sensors online" value={`${online}/${withSensor.length}`} tone={offline ? 'warn' : 'ok'} spark={points.map((p) => p.online)} />
        <Kpi label="NICU babies" value={data.babies.length} />
        <Kpi label="Staff · Parents" value={`${data.staff.length} · ${data.parents.length}`} />
      </div>

      <div className="live-grid">
        <section className="adm-card live-chart">
          <div className="live-chart__head"><h2>Active alerts, last 3 minutes</h2><span className="adm-muted">peak {Math.max(0, ...points.map((p) => p.alerts))}</span></div>
          <Trend points={points} />
        </section>

        <section className="adm-card">
          <h2>Sensor status</h2>
          <div className="live-stack" role="img" aria-label={`${online} online, ${offline} offline, ${noSensor} without sensor`}>
            <i className="s-on" style={{ width: `${pct(online)}%` }} />
            <i className="s-off" style={{ width: `${pct(offline)}%` }} />
            <i className="s-none" style={{ width: `${pct(noSensor)}%` }} />
          </div>
          <ul className="live-legend">
            <li><i className="s-on" />Online <b>{online}</b></li>
            <li><i className="s-off" />Offline <b>{offline}</b></li>
            <li><i className="s-none" />No sensor <b>{noSensor}</b></li>
          </ul>
        </section>

        <section className="adm-card">
          <h2>Babies needing attention</h2>
          {alerting.length === 0 && unassigned.length === 0 ? (
            <p className="adm-muted">All clear. No active alerts and every baby has staff assigned.</p>
          ) : (
            <ul className="adm-list">
              {alerting.map((b) => (
                <li key={b.id}><span className="adm-mono">{b.id}</span><span className="live-pill live-pill--warn">{b.activeAlerts} alert{b.activeAlerts > 1 ? 's' : ''}</span></li>
              ))}
              {unassigned.map((b) => (
                <li key={`u${b.id}`}><span className="adm-mono">{b.id}</span><button type="button" className="adm-link" onClick={onAssign}>No staff · assign</button></li>
              ))}
            </ul>
          )}
        </section>

        <section className="adm-card live-feed">
          <h2>Live activity</h2>
          {events.length === 0 ? (
            <p className="adm-muted">Watching for changes. New alerts, sensor changes and account changes appear here.</p>
          ) : (
            <ul>
              {events.map((e) => (
                <li key={e.id} className={`is-${e.tone}`}>
                  <time>{e.at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</time>
                  <span>{e.text}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function Kpi({ label, value, tone, spark }: { label: string; value: number | string; tone?: 'warn' | 'ok'; spark?: number[] }) {
  return (
    <div className={`live-kpi ${tone === 'warn' ? 'is-warn' : ''}`}>
      <span>{label}</span>
      <b>{value}</b>
      {spark && spark.length > 1 && <Spark values={spark} />}
    </div>
  );
}

function Spark({ values }: { values: number[] }) {
  const max = Math.max(1, ...values);
  const d = values.map((v, i) => `${(i / (values.length - 1)) * 100},${28 - (v / max) * 24}`).join(' ');
  return <svg className="live-spark" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden><polyline points={d} /></svg>;
}

function Trend({ points }: { points: Point[] }) {
  if (points.length < 2) return <p className="adm-muted">Collecting data… the chart fills in as updates arrive.</p>;
  const W = 600, H = 160, max = Math.max(1, ...points.map((p) => p.alerts));
  const top = Math.ceil(max * 1.25);
  const x = (i: number) => 8 + (i / (points.length - 1)) * (W - 16);
  const y = (v: number) => H - 10 - (v / top) * (H - 30);
  const line = points.map((p, i) => `${x(i)},${y(p.alerts)}`).join(' ');
  const area = `${x(0)},${H} ${line} ${x(points.length - 1)},${H}`;
  return (
    <svg className="live-trend" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`Active alerts now: ${points[points.length - 1].alerts}`}>
      {[0.25, 0.5, 0.75].map((f) => <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} className="grid" />)}
      <polygon points={area} className="area" />
      <polyline points={line} className="line" />
      <circle cx={x(points.length - 1)} cy={y(points[points.length - 1].alerts)} r="5" className="dot" />
    </svg>
  );
}
