import { NOW, TimeField, timeError, timeLabelOf, type TimeValue } from '../../components/TimeField';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, PillButton } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import { ParentShell } from './ParentShell';
import { BabyPicker } from './BabyParts';

/** Sort key for "3:39 PM" and "Yesterday, 11:20 PM" labels: minutes, yesterday below today. */
function minutesOf(label: string): number {
  const m = /(\d+):(\d+)\s*(AM|PM)?/i.exec(label);
  if (!m) return -Infinity;
  const pm = m[3]?.toUpperCase() === 'PM';
  const hours = m[3] ? (Number(m[1]) % 12) + (pm ? 12 : 0) : Number(m[1]);
  return hours * 60 + Number(m[2]) - (/^yesterday/i.test(label) ? 1440 : 0);
}

const WEEK_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function getCurrentWeek() {
  const now = new Date();
  const dow = (now.getDay() + 6) % 7; // Monday = 0
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dow);
  return WEEK_LETTERS.map((letter, i) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    return {
      letter,
      num: d.getDate(),
      label: d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' }),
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
        title: 'Moisture detected',
        sub: 'Sensor update · Check suggested',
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
        title: 'Diaper changed',
        sub: `${d.loggedBy}${d.skinChecked ? ' · Skin checked' : ''}`,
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
        title: 'Feeding',
        sub: `${f.amountMl} ml · ${f.method}`,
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
        title: s.title,
        sub: `${s.durationLabel} · Sleep logged by you`,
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
            <h1 className="parent-greeting">Care journal</h1>
            <p className="parent-subtitle">Add a baby to start your journal.</p>
          </div>
        </div>
        <Card variant="parent-sage">
          <div className="diaper-update-card">
            <h2 className="diaper-update-card__headline">No baby yet</h2>
            <p className="diaper-update-card__body" style={{ color: '#70727a' }}>
              Add your first baby from Home to begin logging moments.
            </p>
            <PillButton variant="parent-lime" size="lg" onClick={() => navigate('/parent/home')}>
              Go to Home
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
          <h1 className="parent-greeting">Care journal</h1>
          <p className="parent-subtitle">The little moments, all together.</p>
        </div>
        <button
          type="button"
          className="parent-icon-circle parent-icon-circle--lime"
          aria-label="Add care entry"
          onClick={() => { setPickedId(''); setAddOpen(true); }}
        >
          <img src="/assets/parent/plus-add.svg" alt="" width={22} height={22} />
        </button>
      </div>

      {/* Week selector */}
      <Card variant="parent">
        <div className="week-strip" role="listbox" aria-label="Select day of week">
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
            TODAY’S RHYTHM
          </p>
          <table className="rhythm">
            <thead>
              <tr><th scope="col">Baby</th><th scope="col">Changes</th><th scope="col">Feeds</th><th scope="col">Sleep</th></tr>
            </thead>
            <tbody>
              {parentBabies.map((b) => (
                <tr key={b.id}>
                  <th scope="row">{b.name}</th>
                  <td>{b.diaperChangesToday}</td>
                  <td>{b.feedsToday}</td>
                  <td>{b.sleepTodayLabel || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Category filters */}
      <div className="journal-chips" role="tablist" aria-label="Journal entry filters">
        {(['All', 'Diaper', 'Feeding', 'Sleep'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={category === tab}
            className={`journal-chip ${category === tab ? 'journal-chip--active' : ''}`}
            onClick={() => setCategory(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="parent-section-head">
        <h2 className="parent-section-title">Recent entries</h2>
        <span style={{ fontSize: 13, color: '#70727a' }}>{selectedLabel}</span>
      </div>

      <Card variant="parent">
        <div className="journal-entries">
          {entries.length === 0 ? (
            <p style={{ margin: 8, fontSize: 14, color: '#70727a' }}>
              No entries in this category yet.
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
                      {item.time}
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
              Add care entry
            </h2>
            <BabyPicker babies={parentBabies} value={entryBaby?.id ?? ''} onChange={setPickedId} />
            <PillButton
              variant="parent-lime"
              onClick={() => {
                setAddOpen(false);
                navigate(`/parent/log-change${entryBaby ? `?baby=${encodeURIComponent(entryBaby.id)}` : ''}`);
              }}
            >
              Log a diaper change
            </PillButton>
            <div className="journal-add__divider" role="separator">or log a feed or nap</div>
            <TimeField label="When?" value={entryWhen} onChange={setEntryWhen} />
            <div className="journal-add__row">
              <label className="journal-add__field">
                <span>Feed (ml)</span>
                <input type="number" inputMode="numeric" min={5} max={400} value={feedMl}
                  onChange={(e) => setFeedMl(e.target.value)} aria-label="Feed volume in milliliters" />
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
                Log feed
              </PillButton>
            </div>
            <div className="journal-add__row">
              <label className="journal-add__field">
                <span>Nap length</span>
                <select value={napLength} onChange={(e) => setNapLength(e.target.value)} aria-label="Nap length">
                  {['30m', '45m', '1h', '1h 30m', '2h', '2h 30m', '3h'].map((d) => <option key={d} value={d}>{d}</option>)}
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
                Log nap
              </PillButton>
            </div>
          </div>
        </div>
      )}
    </ParentShell>
  );
}

