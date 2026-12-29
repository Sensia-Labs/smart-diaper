import { NOW, TimeField, timeError, timeLabelOf, type TimeValue } from '../../components/TimeField';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, PillButton } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import { ParentShell } from './ParentShell';
import { BabyPicker } from './BabyParts';
import { getLang, locale, t } from '../../i18n';

/** Sort key for "3:39 PM" and "Yesterday, 11:20 PM" labels: minutes, yesterday below today. */
function minutesOf(label: string): number {
  const m = /(\d+):(\d+)\s*(AM|PM)?/i.exec(label);
  if (!m) return -Infinity;
  const pm = m[3]?.toUpperCase() === 'PM';
  const hours = m[3] ? (Number(m[1]) % 12) + (pm ? 12 : 0) : Number(m[1]);
  return hours * 60 + Number(m[2]) - (/^yesterday/i.test(label) ? 1440 : 0);
}

const WEEK_LETTERS = { en: ['M', 'T', 'W', 'T', 'F', 'S', 'S'], fr: ['L', 'M', 'M', 'J', 'V', 'S', 'D'] };

function getCurrentWeek() {
  const now = new Date();
  const dow = (now.getDay() + 6) % 7; // Monday = 0
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dow);
  return WEEK_LETTERS[getLang()].map((letter, i) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    return {
      letter,
      num: d.getDate(),
      label: d.toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'short' }),
    };
  });
}

export function CareJournalScreen() {
  const navigate = useNavigate();
  const {
    parentBabies,
    diaperLogs,
    feedLogs,
    sleepLogs,
    logFeedOrSleep,
  } = useAppState();
  const [pickedId, setPickedId] = useState('');
  const entryBaby = parentBabies.length === 1 ? parentBabies[0] : parentBabies.find((b) => b.id === pickedId);

  const [selectedDay, setSelectedDay] = useState(() => new Date().getDate());
  const [category, setCategory] = useState<'All' | 'Diaper' | 'Feeding' | 'Sleep'>('All');
  const [addOpen, setAddOpen] = useState(false);
  const [feedMl, setFeedMl] = useState('120');
  const [napLength, setNapLength] = useState('1h 30m');
  const [entryWhen, setEntryWhen] = useState<TimeValue>(NOW);

  const weekDays = useMemo(() => getCurrentWeek(), []);
  const selectedLabel = weekDays.find((d) => d.num === selectedDay)?.label ?? '';

  const entries = useMemo(() => {
    const list: Array<{
      id: string;
      baby: string;
      kind: 'Diaper' | 'Feeding' | 'Sleep' | 'Moisture';
      title: string;
      sub: string;
      time: string;
      chipClass: string;
      iconSrc: string;
    }> = [];

    const nameOf = new Map(parentBabies.map((b) => [b.id, b.name]));

    for (const baby of parentBabies.filter((b) => b.moistureDetected)) {
      list.push({
        id: `ev-moisture-${baby.id}`,
        baby: baby.name,
        kind: 'Moisture',
        title: t('Moisture detected'),
        sub: t('Sensor update · Check suggested'),
        time: baby.moistureDetectedAt,
        chipClass: 'parent-chip-44--peach',
        iconSrc: '/assets/parent/drop-journal.svg',
      });
    }

    for (const d of diaperLogs.filter((x) => nameOf.has(x.babyId))) {
      list.push({
        id: d.id,
        baby: nameOf.get(d.babyId)!,
        kind: 'Diaper',
        title: t('Diaper changed'),
        sub: d.skinChecked ? t('{0} · Skin checked', t(d.loggedBy)) : t(d.loggedBy),
        time: d.timeLabel,
        chipClass: 'parent-chip-44--sage',
        iconSrc: '/assets/parent/diaper-sage.svg',
      });
    }

    for (const f of feedLogs.filter((x) => nameOf.has(x.babyId))) {
      list.push({
        id: f.id,
        baby: nameOf.get(f.babyId)!,
        kind: 'Feeding',
        title: t('Feeding'),
        sub: t('{0} ml · {1}', f.amountMl, t(f.method)),
        time: f.timeLabel,
        chipClass: 'parent-chip-44--mint',
        iconSrc: '/assets/parent/feed-mint.svg',
      });
    }

    for (const s of sleepLogs.filter((x) => nameOf.has(x.babyId))) {
      list.push({
        id: s.id,
        baby: nameOf.get(s.babyId)!,
        kind: 'Sleep',
        title: t(s.title),
        sub: t('{0} · Sleep logged by you', t(s.durationLabel)),
        time: s.timeLabel,
        chipClass: 'parent-chip-44--sage',
        iconSrc: '/assets/parent/moon-sage.svg',
      });
    }

    list.sort((a, b) => minutesOf(b.time) - minutesOf(a.time));

    if (category === 'All') return list;
    if (category === 'Diaper') return list.filter((e) => e.kind === 'Diaper' || e.kind === 'Moisture');
    return list.filter((e) => e.kind === category);
  }, [parentBabies, diaperLogs, feedLogs, sleepLogs, category]);

  if (parentBabies.length === 0) {
    return (
      <ParentShell activeTab="journal">
        <div className="parent-top">
          <div>
            <h1 className="parent-greeting">{t('Care journal')}</h1>
            <p className="parent-subtitle">{t('Add a baby to start your journal.')}</p>
          </div>
        </div>
        <Card variant="parent-sage">
          <div className="diaper-update-card">
            <h2 className="diaper-update-card__headline">{t('No baby yet')}</h2>
            <p className="diaper-update-card__body" style={{ color: '#70727a' }}>
              {t('Add your first baby from Home to begin logging moments.')}
            </p>
            <PillButton variant="parent-lime" size="lg" onClick={() => navigate('/parent/home')}>
              {t('Go to Home')}
            </PillButton>
          </div>
        </Card>
      </ParentShell>
    );
  }

  return (
    <ParentShell activeTab="journal">
      <div className="parent-top">
        <div>
          <h1 className="parent-greeting">{t('Care journal')}</h1>
          <p className="parent-subtitle">{t('The little moments, all together.')}</p>
        </div>
        <button
          type="button"
          className="parent-icon-circle parent-icon-circle--lime"
          aria-label={t('Add care entry')}
          onClick={() => { setPickedId(''); setAddOpen(true); }}
        >
          <img src="/assets/parent/plus-add.svg" alt="" width={22} height={22} />
        </button>
      </div>

      {/* Week selector */}
      <Card variant="parent">
        <div className="week-strip" role="listbox" aria-label={t('Select day of week')}>
          {weekDays.map((d) => {
            const active = d.num === selectedDay;
            return (
              <button
                key={d.num}
                type="button"
                role="option"
                aria-selected={active}
                className={`week-day ${active ? 'week-day--selected' : ''}`}
                onClick={() => setSelectedDay(d.num)}
              >
                <span className="week-day__letter">{d.letter}</span>
                <span className="week-day__num">{d.num}</span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Today's rhythm lime summary card */}
      <Card variant="parent-lime">
        <div style={{ padding: '16px 18px' }}>
          <p className="parent-caps" style={{ fontSize: 11, marginBottom: 8 }}>
            {t('TODAY’S RHYTHM')}
          </p>
          <table className="rhythm">
            <thead>
              <tr><th scope="col">{t('Baby')}</th><th scope="col">{t('Changes')}</th><th scope="col">{t('Feeds')}</th><th scope="col">{t('Sleep')}</th></tr>
            </thead>
            <tbody>
              {parentBabies.map((b) => (
                <tr key={b.id}>
                  <th scope="row">{b.name}</th>
                  <td>{b.diaperChangesToday}</td>
                  <td>{b.feedsToday}</td>
                  <td>{t(b.sleepTodayLabel) || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Category filters */}
      <div className="journal-chips" role="tablist" aria-label={t('Journal entry filters')}>
        {(['All', 'Diaper', 'Feeding', 'Sleep'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={category === tab}
            className={`journal-chip ${category === tab ? 'journal-chip--active' : ''}`}
            onClick={() => setCategory(tab)}
          >
            {t(tab)}
          </button>
        ))}
      </div>

      <div className="parent-section-head">
        <h2 className="parent-section-title">{t('Recent entries')}</h2>
        <span style={{ fontSize: 13, color: '#70727a' }}>{selectedLabel}</span>
      </div>

      <Card variant="parent">
        <div className="journal-entries">
          {entries.length === 0 ? (
            <p style={{ margin: 8, fontSize: 14, color: '#70727a' }}>
              {t('No entries in this category yet.')}
            </p>
          ) : (
            entries.map((item, idx) => (
              <div key={item.id} className="journal-entry">
                <div className="journal-entry__rail">
                  <span className={`parent-chip-44 ${item.chipClass}`}>
                    <img src={item.iconSrc} alt="" width={22} height={22} />
                  </span>
                  {idx < entries.length - 1 && (
                    <div className="journal-entry__connector" aria-hidden="true" />
                  )}
                </div>
                <div style={{ flex: 1, paddingTop: 2 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <span>
                      <span className="journal-entry__baby">{item.baby}</span>
                      <strong style={{ display: 'block', fontSize: 16, lineHeight: '22px' }}>{item.title}</strong>
                    </span>
                    <span style={{ fontSize: 12, color: '#70727a', whiteSpace: 'nowrap' }}>
                      {t(item.time)}
                    </span>
                  </div>
                  <p style={{ margin: '2px 0 0', fontSize: 13, color: '#70727a' }}>{item.sub}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      {addOpen && (
        <div
          className="sheet-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setAddOpen(false)}
        >
          <div className="care-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="care-sheet__handle" />
            <h2 className="care-sheet__title" style={{ fontSize: 22 }}>
              {t('Add care entry')}
            </h2>
            <BabyPicker babies={parentBabies} value={entryBaby?.id ?? ''} onChange={setPickedId} />
            <PillButton
              variant="parent-lime"
              onClick={() => {
                setAddOpen(false);
                navigate(`/parent/log-change${entryBaby ? `?baby=${encodeURIComponent(entryBaby.id)}` : ''}`);
              }}
            >
              {t('Log a diaper change')}
            </PillButton>
            <div className="journal-add__divider" role="separator">{t('or log a feed or nap')}</div>
            <TimeField label={t('When?')} value={entryWhen} onChange={setEntryWhen} />
            <div className="journal-add__row">
              <label className="journal-add__field">
                <span>{t('Feed (ml)')}</span>
                <input type="number" inputMode="numeric" min={5} max={400} value={feedMl}
                  onChange={(e) => setFeedMl(e.target.value)} aria-label={t('Feed volume in milliliters')} />
              </label>
              <PillButton
                variant="parent-outline"
                disabled={!entryBaby || Boolean(timeError(entryWhen))}
                onClick={() => {
                  if (!entryBaby) return;
                  logFeedOrSleep({ babyId: entryBaby.id, kind: 'feed', detail: 'Bottle feed', amountMl: Number(feedMl) || 120, timeLabel: timeLabelOf(entryWhen) });
                  setEntryWhen(NOW);
                  setAddOpen(false);
                }}
              >
                {t('Log feed')}
              </PillButton>
            </div>
            <div className="journal-add__row">
              <label className="journal-add__field">
                <span>{t('Nap length')}</span>
                <select value={napLength} onChange={(e) => setNapLength(e.target.value)} aria-label={t('Nap length')}>
                  {['30m', '45m', '1h', '1h 30m', '2h', '2h 30m', '3h'].map((d) => <option key={d} value={d}>{t(d)}</option>)}
                </select>
              </label>
              <PillButton
                variant="parent-outline"
                disabled={!entryBaby || Boolean(timeError(entryWhen))}
                onClick={() => {
                  if (!entryBaby) return;
                  logFeedOrSleep({ babyId: entryBaby.id, kind: 'sleep', detail: napLength, timeLabel: timeLabelOf(entryWhen) });
                  setEntryWhen(NOW);
                  setAddOpen(false);
                }}
              >
                {t('Log nap')}
              </PillButton>
            </div>
          </div>
        </div>
      )}
    </ParentShell>
  );
}

