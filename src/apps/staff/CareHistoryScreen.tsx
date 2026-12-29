import { useState } from 'react';
import { Card, PillButton } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import { StaffShell } from './StaffShell';
import { dayLabel, isToday, whenLabel } from './helpers';
import { t } from '../../i18n';

const PAGE = 40;

export function CareHistoryScreen() {
  const { authorizedBabies, careRecords, alerts } = useAppState();
  const [baby, setBaby] = useState('');
  const [kind, setKind] = useState<'' | 'care' | 'alert'>('');
  const [days, setDays] = useState(7);
  const [limit, setLimit] = useState(PAGE);
  const reset = <T,>(set: (v: T) => void) => (v: T) => { setLimit(PAGE); set(v); };

  const since = Date.now() - days * 86_400_000;
  const inPeriod = (iso?: string | null) => !days || (days === 1 ? isToday(iso) : Boolean(iso) && Date.parse(iso!) >= since);
  const items = [
    ...(kind === 'alert' ? [] : careRecords.map((r) => ({
      id: r.id, babyId: r.babyId, at: r.createdAt, label: r.savedAt, tone: 'ok', tag: t('Care'),
      title: [r.diaperChanged && t('Diaper changed'), r.diaperChecked && t('Diaper checked'), r.skinInspected && t('Skin integrity inspected')].filter(Boolean).join(' · '),
      sub: t('Recorded by {0}', r.savedBy),
    }))),
    ...(kind === 'care' ? [] : alerts.map((a) => ({
      id: a.id, babyId: a.babyId, at: a.createdAt, label: a.raisedAt, tone: a.status === 'active' ? 'warn' : 'mute', tag: t('Alert'),
      title: t(a.title),
      sub: [a.status === 'active' ? t('Active') : t('resolved {0}', whenLabel(a.resolvedTs, a.resolvedAt)), a.acknowledgedBy && t('acknowledged by {0}', a.acknowledgedBy)].filter(Boolean).join(' · '),
    }))),
  ].filter((x) => (!baby || x.babyId === baby) && inPeriod(x.at)).sort((a, b) => ((a.at ?? '') < (b.at ?? '') ? 1 : -1));

  const groups: { day: string; items: typeof items }[] = [];
  items.slice(0, limit).forEach((x) => {
    const day = x.at ? dayLabel(x.at) : '—';
    if (groups[groups.length - 1]?.day !== day) groups.push({ day, items: [] });
    groups[groups.length - 1].items.push(x);
  });

  return (
    <StaffShell title={t('History')} subtitle={t('Every care action and alert of your babies.')} activeTab="history" showBabyPill={false}>
      <div className="hist-filters">
        <label><span>{t('Baby')}</span><select value={baby} onChange={(e) => reset(setBaby)(e.target.value)}><option value="">{t('All my babies')}</option>{authorizedBabies.map((b) => <option key={b.id}>{b.id}</option>)}</select></label>
        <label><span>{t('Show')}</span><select value={kind} onChange={(e) => reset(setKind)(e.target.value as typeof kind)}><option value="">{t('Care and alerts')}</option><option value="care">{t('Care only')}</option><option value="alert">{t('Alerts only')}</option></select></label>
        <label><span>{t('Period')}</span><select value={days} onChange={(e) => reset(setDays)(Number(e.target.value))}><option value={1}>{t('Today')}</option><option value={7}>{t('Last 7 days')}</option><option value={30}>{t('Last 30 days')}</option><option value={0}>{t('Everything')}</option></select></label>
        <p className="staff-section-count" role="status">{t('{0} entries', items.length)}</p>
      </div>

      {items.length === 0 && <Card variant="staff"><div className="empty"><h2>{t('Nothing here')}</h2><p>{t('No care or alert matches these filters.')}</p></div></Card>}
      {groups.map((g) => (
        <section key={g.day} className="hist-day">
          <h2 className="staff-section-label">{g.day}</h2>
          <Card variant="staff" className="mon-list">
            <ul>{g.items.map((x) => (
              <li key={x.id} className={`is-${x.tone}`}>
                <div><b>{x.title}</b><small>{x.tag} · <span className="staff-mono">{x.babyId}</span> · {x.sub}</small></div>
                <time className="staff-mono">{(x.at ? new Date(x.at).toTimeString() : x.label).slice(0, 5)}</time>
              </li>
            ))}</ul>
          </Card>
        </section>
      ))}
      {items.length > limit && <PillButton variant="outline" onClick={() => setLimit((n) => n + PAGE)}>{t('Show more')}</PillButton>}
    </StaffShell>
  );
}
