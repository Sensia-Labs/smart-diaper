import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, PillButton } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import { ParentShell } from './ParentShell';

function getTimeOfDayGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'GOOD MORNING';
  if (h < 18) return 'GOOD AFTERNOON';
  return 'GOOD EVENING';
}

export function ParentHomeScreen() {
  const navigate = useNavigate();
  const {
    parentAccount,
    parentBabies,
    selectedParentBabyId,
    selectParentBaby,
    diaperLogs,
    feedLogs,
    unreadNotificationCount,
    createParentBaby,
  } = useAppState();
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newBirthDate, setNewBirthDate] = useState('');

  const baby = parentBabies.find((b) => b.id === selectedParentBabyId) ?? parentBabies[0];
  const firstName = parentAccount?.name.split(' ')[0] || 'Parent';

  const [addError, setAddError] = useState<string | null>(null);

  const handleAddBaby = async () => {
    setAddError(null);
    const ok = await createParentBaby(newName, newBirthDate.trim() || undefined);
    if (ok) {
      setAddOpen(false);
      setNewName('');
      setNewBirthDate('');
    } else {
      setAddError('Could not save the baby profile. Check your connection and try again.');
    }
  };

  if (!baby) {
    return (
      <ParentShell activeTab="home">
        <div className="parent-top">
          <div>
            <p className="parent-caps">{getTimeOfDayGreeting()}</p>
            <h1 className="parent-greeting">Hello, {firstName}.</h1>
          </div>
        </div>
        <Card variant="parent-sage">
          <div className="diaper-update-card">
            <div className="diaper-update-card__top">
              <p className="diaper-update-card__label" style={{ color: '#101117' }}>
                GETTING STARTED
              </p>
              <img src="/assets/parent/heart-sage.svg" alt="" width={22} height={22} />
            </div>
            <h2 className="diaper-update-card__headline">Add your first baby</h2>
            <p className="diaper-update-card__body" style={{ color: '#70727a' }}>
              Create a baby profile to start logging diaper care, feeds and sleep.
            </p>
            <PillButton variant="parent-lime" size="lg" onClick={() => setAddOpen(true)}>
              Add baby
            </PillButton>
          </div>
        </Card>
        {renderAddBabySheet()}
      </ParentShell>
    );
  }

  const latestDiaper = diaperLogs.find((d) => d.babyId === baby.id);
  const latestFeed = feedLogs.find((f) => f.babyId === baby.id);

  function renderAddBabySheet() {
    return (
      addOpen && (
        <div className="sheet-backdrop" role="dialog" aria-modal="true" onClick={() => setAddOpen(false)}>
          <div className="care-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="care-sheet__handle" />
            <h2 className="care-sheet__title" style={{ fontSize: 22 }}>
              Add baby
            </h2>
            <label className="parent-field-label" htmlFor="new-baby-name">
              Baby's name
            </label>
            <div className="parent-input-wrap">
              <input
                id="new-baby-name"
                type="text"
                className="parent-input"
                placeholder="e.g. Noah"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
            </div>
            <label className="parent-field-label" htmlFor="new-baby-birth">
              Birth date (optional)
            </label>
            <div className="parent-input-wrap">
              <input
                id="new-baby-birth"
                type="text"
                className="parent-input"
                placeholder="e.g. 1 February"
                value={newBirthDate}
                onChange={(e) => setNewBirthDate(e.target.value)}
              />
            </div>
            {addError && (
              <p role="alert" style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#c2410c' }}>{addError}</p>
            )}
            <PillButton
              variant="parent-lime"
              disabled={!newName.trim()}
              onClick={handleAddBaby}
            >
              Save baby
            </PillButton>
          </div>
        </div>
      )
    );
  }

  return (
    <ParentShell activeTab="home">
      {/* Top greeting + notifications button */}
      <div className="parent-top">
        <div>
          <p className="parent-caps">{getTimeOfDayGreeting()}</p>
          <h1 className="parent-greeting">Hello, {firstName}.</h1>
        </div>
        <button
          type="button"
          className="parent-icon-circle"
          aria-label={`Notifications (${unreadNotificationCount} unread)`}
          onClick={() => navigate('/parent/updates')}
        >
          <img src="/assets/parent/notifications-button.svg" alt="" width={48} height={48} />
          {unreadNotificationCount > 0 && <span className="parent-unread-badge" aria-hidden="true" />}
        </button>
      </div>

      {/* Selected baby card */}
      <Card variant="parent">
        <button
          type="button"
          className="parent-baby-btn"
          onClick={() => setSwitcherOpen(true)}
          aria-label={`Switch baby, currently ${baby.name}`}
        >
          <span className="parent-chip-44 parent-chip-44--sage">
            <img src="/assets/parent/heart-sage.svg" alt="" width={22} height={22} />
          </span>
          <span style={{ flex: 1 }}>
            <span className="parent-baby-btn__name" style={{ display: 'block' }}>
              {baby.name}
            </span>
            <span className="parent-baby-btn__meta" style={{ display: 'block' }}>
              {baby.ageSubtitle || baby.birthDateLabel}
            </span>
          </span>
          <img src="/assets/parent/down-chevron.svg" alt="" width={20} height={20} />
        </button>
      </Card>

      {/* Diaper update card */}
      {baby.moistureDetected ? (
        <Card variant="parent-peach">
          <div className="diaper-update-card">
            <div className="diaper-update-card__top">
              <p className="diaper-update-card__label">DIAPER UPDATE</p>
              <img src="/assets/parent/drop-peach.svg" alt="" width={24} height={24} />
            </div>
            <h2 className="diaper-update-card__headline">Time for a fresh start.</h2>
            <p className="diaper-update-card__body">
              Moisture detected at {baby.moistureDetectedAt}. Check {baby.name}’s diaper when you can.
            </p>
            <PillButton
              variant="parent-lime"
              size="lg"
              trailingIcon={<img src="/assets/parent/arrow-ink.svg" alt="" width={20} height={20} />}
              onClick={() => navigate('/parent/diaper')}
            >
              Check diaper
            </PillButton>
          </div>
        </Card>
      ) : (
        <Card variant="parent-sage">
          <div className="diaper-update-card">
            <div className="diaper-update-card__top">
              <p className="diaper-update-card__label" style={{ color: '#101117' }}>
                DIAPER UPDATE
              </p>
              <img src="/assets/parent/diaper-sage.svg" alt="" width={22} height={22} />
            </div>
            <h2 className="diaper-update-card__headline">All clear for now.</h2>
            <p className="diaper-update-card__body" style={{ color: '#70727a' }}>
              {baby.lastChangedAt
                ? `Last changed at ${baby.lastChangedAt}. Everything looks comfortable.`
                : 'No diaper changes logged yet.'}
            </p>
            <PillButton
              variant="parent-lime"
              size="lg"
              trailingIcon={<img src="/assets/parent/arrow-ink.svg" alt="" width={20} height={20} />}
              onClick={() => navigate('/parent/diaper')}
            >
              View diaper care
            </PillButton>
          </div>
        </Card>
      )}

      {/* Today, at a glance */}
      <div className="parent-section-head">
        <h2 className="parent-section-title">Today, at a glance</h2>
        <button type="button" className="parent-section-link" onClick={() => navigate('/parent/journal')}>
          View journal
        </button>
      </div>

      <div className="parent-stats-row">
        <div className="parent-stat-tile parent-stat-tile--sage">
          <p className="parent-stat-tile__num">{baby.diaperChangesToday}</p>
          <p className="parent-stat-tile__label">Diaper changes</p>
        </div>
        <div className="parent-stat-tile parent-stat-tile--mint">
          <p className="parent-stat-tile__num">{baby.feedsToday}</p>
          <p className="parent-stat-tile__label">Feeds</p>
        </div>
        <div className="parent-stat-tile parent-stat-tile--peach">
          <p className="parent-stat-tile__num">{baby.sleepTodayLabel || '—'}</p>
          <p className="parent-stat-tile__label">Sleep</p>
        </div>
      </div>

      {/* Recent care */}
      <div className="parent-section-head">
        <h2 className="parent-section-title">Recent care</h2>
      </div>

      <Card variant="parent">
        <div>
          <button type="button" className="parent-list-row" onClick={() => navigate('/parent/journal')}>
            <span className="parent-chip-44 parent-chip-44--sage">
              <img src="/assets/parent/diaper-sage.svg" alt="" width={22} height={22} />
            </span>
            <span style={{ flex: 1 }}>
              <span className="parent-list-row__title" style={{ display: 'block' }}>
                Diaper changed
              </span>
              <span className="parent-list-row__sub" style={{ display: 'block' }}>
                {latestDiaper
                  ? `${latestDiaper.timeLabel} · ${latestDiaper.loggedBy}`
                  : baby.lastChangedAt || 'No change logged yet'}
              </span>
            </span>
            <img src="/assets/parent/chev-muted.svg" alt="" width={16} height={16} />
          </button>

          <div style={{ height: 1, background: '#ecedef', margin: '0 16px' }} />

          <button type="button" className="parent-list-row" onClick={() => navigate('/parent/journal')}>
            <span className="parent-chip-44 parent-chip-44--mint">
              <img src="/assets/parent/feed-mint.svg" alt="" width={22} height={22} />
            </span>
            <span style={{ flex: 1 }}>
              <span className="parent-list-row__title" style={{ display: 'block' }}>
                Feeding logged
              </span>
              <span className="parent-list-row__sub" style={{ display: 'block' }}>
                {latestFeed ? `${latestFeed.timeLabel} · ${latestFeed.amountMl} ml` : 'No feeding logged yet'}
              </span>
            </span>
            <img src="/assets/parent/chev-muted.svg" alt="" width={16} height={16} />
          </button>
        </div>
      </Card>

      {/* Baby switcher sheet */}
      {switcherOpen && (
        <div
          className="sheet-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Switch baby profile"
          onClick={() => setSwitcherOpen(false)}
        >
          <div className="care-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="care-sheet__handle" />
            <h2 className="care-sheet__title" style={{ fontSize: 22 }}>
              Choose baby
            </h2>
            {parentBabies.map((b) => (
              <button
                key={b.id}
                type="button"
                className="care-check-row"
                style={{
                  border: b.id === baby.id ? '2px solid #cdee3d' : '1px solid #ecedef',
                  background: b.id === baby.id ? '#f0f4de' : '#ffffff',
                }}
                onClick={() => {
                  selectParentBaby(b.id);
                  setSwitcherOpen(false);
                }}
              >
                <span className="parent-chip-40 parent-chip-44--sage">
                  <img src="/assets/parent/heart-sage.svg" alt="" width={20} height={20} />
                </span>
                <span style={{ flex: 1, textAlign: 'left' }}>
                  <strong style={{ display: 'block', fontSize: 16 }}>{b.name}</strong>
                  <span style={{ fontSize: 13, color: '#70727a' }}>{b.ageSubtitle || b.birthDateLabel}</span>
                </span>
              </button>
            ))}
            <PillButton
              variant="parent-outline"
              onClick={() => {
                setSwitcherOpen(false);
                setAddOpen(true);
              }}
            >
              Add another baby
            </PillButton>
          </div>
        </div>
      )}

      {renderAddBabySheet()}
    </ParentShell>
  );
}
