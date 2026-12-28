import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, PillButton } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import { ParentShell } from './ParentShell';
import { BabyStatus } from './BabyParts';

function getTimeOfDayGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'GOOD MORNING';
  if (h < 18) return 'GOOD AFTERNOON';
  return 'GOOD EVENING';
}

export function ParentHomeScreen() {
  const navigate = useNavigate();
  const { parentAccount, parentBabies, unreadNotificationCount, createParentBaby } = useAppState();
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newBirthDate, setNewBirthDate] = useState('');
  const [addError, setAddError] = useState<string | null>(null);

  const firstName = parentAccount?.name.split(' ')[0] || 'Parent';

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

  return (
    <ParentShell activeTab="home">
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

      {parentBabies.length === 0 ? (
        <Card variant="parent-sage">
          <div className="diaper-update-card">
            <p className="diaper-update-card__label" style={{ color: '#101117' }}>GETTING STARTED</p>
            <h2 className="diaper-update-card__headline">Add your first baby</h2>
            <p className="diaper-update-card__body" style={{ color: '#70727a' }}>
              Create a baby profile to start logging diaper care, feeds and sleep.
            </p>
            <PillButton variant="parent-lime" size="lg" onClick={() => setAddOpen(true)}>Add baby</PillButton>
          </div>
        </Card>
      ) : (
        <>
          <div className="parent-section-head">
            <h2 className="parent-section-title">Today, at a glance</h2>
            <button type="button" className="parent-section-link" onClick={() => navigate('/parent/journal')}>
              View journal
            </button>
          </div>

          {parentBabies.map((baby) => (
            <Card key={baby.id} variant="parent" className="baby-card" role="group" aria-label={baby.name}>
              <div className="baby-card__head">
                <span className="parent-chip-44 parent-chip-44--sage">
                  <img src="/assets/parent/heart-sage.svg" alt="" width={22} height={22} />
                </span>
                <div className="baby-card__name">
                  <p className="parent-baby-btn__name">{baby.name}</p>
                  <p className="parent-baby-btn__meta">{baby.ageSubtitle || baby.birthDateLabel}</p>
                </div>
                <BabyStatus baby={baby} />
              </div>

              {baby.moistureDetected && (
                <p className="baby-card__alert">
                  Moisture detected at {baby.moistureDetectedAt}. Check {baby.name}’s diaper when you can.
                </p>
              )}

              <div className="parent-stats-row baby-card__stats">
                <div className="parent-stat-tile parent-stat-tile--sage">
                  <p className="parent-stat-tile__num">{baby.diaperChangesToday}</p>
                  <p className="parent-stat-tile__label">Changes</p>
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

              <PillButton
                variant={baby.moistureDetected ? 'parent-lime' : 'parent-outline'}
                aria-label={`Log a change for ${baby.name}`}
                onClick={() => navigate(`/parent/log-change?baby=${encodeURIComponent(baby.id)}`)}
              >
                Log a change
              </PillButton>
            </Card>
          ))}

          <PillButton variant="parent-outline" onClick={() => setAddOpen(true)}>Add another baby</PillButton>
        </>
      )}

      {addOpen && (
        <div className="sheet-backdrop" role="dialog" aria-modal="true" aria-label="Add baby" onClick={() => setAddOpen(false)}>
          <div className="care-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="care-sheet__handle" />
            <h2 className="care-sheet__title" style={{ fontSize: 22 }}>Add baby</h2>
            <label className="parent-field-label" htmlFor="new-baby-name">Baby's name</label>
            <div className="parent-input-wrap">
              <input id="new-baby-name" type="text" className="parent-input" placeholder="e.g. Noah" value={newName}
                onChange={(e) => setNewName(e.target.value)} />
            </div>
            <label className="parent-field-label" htmlFor="new-baby-birth">Birth date (optional)</label>
            <div className="parent-input-wrap">
              <input id="new-baby-birth" type="text" className="parent-input" placeholder="e.g. 1 February" value={newBirthDate}
                onChange={(e) => setNewBirthDate(e.target.value)} />
            </div>
            {addError && (
              <p role="alert" style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#c2410c' }}>{addError}</p>
            )}
            <PillButton variant="parent-lime" disabled={!newName.trim()} onClick={handleAddBaby}>Save baby</PillButton>
          </div>
        </div>
      )}
    </ParentShell>
  );
}
