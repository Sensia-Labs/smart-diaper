import { useRef, useState } from 'react';
import type { MoisturePoint } from '../../types/cini';
import { BLE_CONFIG } from '../../ble/config';
import { useElementWidth } from '../../hooks/useElementWidth';
import { locale, t } from '../../i18n';

const H = 200, TOP = 14, BOTTOM = 26, LEFT = 38, RIGHT = 10;
/** Longer than this without a point means the sensor was silent: show the gap. */
const GAP_MS = 25 * 60_000;
const EVENT = { humidity: 'Humidity noted', alert: 'Alert raised', changed: 'Changed' } as const;

export function MoistureChart({ points, hours }: { points: MoisturePoint[]; hours: number }) {
  const [box, width] = useElementWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const end = Date.now();
  const start = end - hours * 3_600_000;
  const shown = points
    .filter((p) => p.createdAt)
    .map((p) => ({ ...p, at: Date.parse(p.createdAt!) }))
    .filter((p) => p.at >= start)
    .sort((a, b) => a.at - b.at);
  // "Changed" is an event, not a measurement: it cuts the line and has its own mark.
  const readings = shown.filter((p) => p.marker !== 'changed');
  const changes = shown.filter((p) => p.marker === 'changed');
  const W = Math.max(280, width);
  const x = (at: number) => LEFT + ((at - start) / (end - start)) * (W - LEFT - RIGHT);
  const y = (v: number) => H - BOTTOM - (Math.min(100, Math.max(0, v)) / 100) * (H - TOP - BOTTOM);
  const clock = (at: number) => new Date(at).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });

  const runs: (typeof readings)[] = [];
  readings.forEach((p, i) => {
    const prev = readings[i - 1];
    if (!prev || p.at - prev.at > GAP_MS || changes.some((c) => c.at > prev.at && c.at <= p.at)) runs.push([p]);
    else runs[runs.length - 1].push(p);
  });
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => start + f * (end - start));
  const near = hover === null ? null : readings[hover];

  const move = (clientX: number) => {
    const r = svg.current?.getBoundingClientRect();
    if (!r || !readings.length) return;
    const at = start + ((((clientX - r.left) / r.width) * W - LEFT) / (W - LEFT - RIGHT)) * (end - start);
    let best = 0;
    readings.forEach((p, i) => { if (Math.abs(p.at - at) < Math.abs(readings[best].at - at)) best = i; });
    setHover(best);
  };

  return (
    <div ref={box} className="mchart">
      {shown.length === 0 ? (
        <p className="mchart__empty">{t('No moisture reading in this period.')}</p>
      ) : (
        <>
          <div className="mchart__plot">
            <svg
              ref={svg} width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" tabIndex={0}
              aria-label={t('Relative moisture over the last {0} hours', hours)}
              onPointerMove={(e) => move(e.clientX)} onPointerDown={(e) => move(e.clientX)} onPointerLeave={() => setHover(null)} onBlur={() => setHover(null)}
              onKeyDown={(e) => {
                if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
                e.preventDefault();
                setHover((h) => Math.min(readings.length - 1, Math.max(0, (h ?? readings.length) + (e.key === 'ArrowLeft' ? -1 : 1))));
              }}
            >
              {[0, 50, 100].map((v) => (
                <g key={v}><line x1={LEFT} x2={W - RIGHT} y1={y(v)} y2={y(v)} className="mchart__grid" /><text x={LEFT - 6} y={y(v) + 4} textAnchor="end">{v}%</text></g>
              ))}
              {ticks.map((at, i) => <text key={at} x={x(at)} y={H - 6} textAnchor={i === 0 ? 'start' : i === 4 ? 'end' : 'middle'}>{i === 4 ? t('Now') : clock(at)}</text>)}
              {changes.map((c) => (
                <g key={c.id}><line x1={x(c.at)} x2={x(c.at)} y1={TOP} y2={y(0)} className="mchart__change" /><circle cx={x(c.at)} cy={y(0)} r="5" className="mchart__dot--changed" /></g>
              ))}
              {runs.map((run) => {
                const line = run.map((p, i) => `${i ? 'L' : 'M'}${x(p.at).toFixed(1)} ${y(p.relativeMoisture).toFixed(1)}`).join('');
                return run.length === 1
                  ? <circle key={run[0].id} cx={x(run[0].at)} cy={y(run[0].relativeMoisture)} r="3" className="mchart__single" />
                  : <g key={run[0].id}><path d={`${line}L${x(run[run.length - 1].at)} ${y(0)}L${x(run[0].at)} ${y(0)}Z`} className="mchart__area" /><path d={line} className="mchart__line" /></g>;
              })}
              <line x1={LEFT} x2={W - RIGHT} y1={y(BLE_CONFIG.threshold)} y2={y(BLE_CONFIG.threshold)} className="mchart__limit" />
              <text x={LEFT + 4} y={y(BLE_CONFIG.threshold) - 5}>{t('Alert threshold {0}%', BLE_CONFIG.threshold)}</text>
              {readings.filter((p) => p.marker === 'alert').map((p) => <circle key={p.id} cx={x(p.at)} cy={y(p.relativeMoisture)} r="5" className="mchart__dot--alert" />)}
              {near && <g><line x1={x(near.at)} x2={x(near.at)} y1={TOP} y2={y(0)} className="mchart__cross" /><circle cx={x(near.at)} cy={y(near.relativeMoisture)} r="5" className="mchart__dot" /></g>}
            </svg>
            {near && (
              <div className="mchart__tip" role="status" style={{ left: Math.min(W - 80, Math.max(80, x(near.at))) }}>
                <b>{near.relativeMoisture}%</b> {clock(near.at)}{near.marker && <span>{t(EVENT[near.marker])}</span>}
              </div>
            )}
          </div>
          <ul className="mchart__legend">
            <li><i className="is-alert" />{t('Alert raised')}</li>
            <li><i className="is-changed" />{t('Diaper changed')}</li>
          </ul>
          <details className="mchart__table">
            <summary>{t('Show as a table')}</summary>
            <div><table>
              <thead><tr><th>{t('Time')}</th><th>{t('Relative moisture')}</th><th>{t('Event')}</th></tr></thead>
              <tbody>{[...shown].reverse().map((p) => <tr key={p.id}><td>{clock(p.at)}</td><td>{p.marker === 'changed' ? '—' : `${p.relativeMoisture}%`}</td><td>{p.marker ? t(EVENT[p.marker]) : '—'}</td></tr>)}</tbody>
            </table></div>
          </details>
        </>
      )}
    </div>
  );
}
