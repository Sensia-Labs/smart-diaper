import { useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, PillButton } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import { ParentShell } from './ParentShell';
import { BabyStatus } from './BabyParts';
import { t } from '../../i18n';

function getTimeOfDayGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return t('GOOD MORNING');
  if (h < 18) return t('GOOD AFTERNOON');
  return t('GOOD EVENING');
}

/** Greeting kept on one line: long names (or large phone text) make it smaller. */
function Greeting({ text }: { text: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const fit = () => {
      const el = ref.current;
      if (!el) return;
      el.style.fontSize = '';
      if (el.scrollWidth > el.clientWidth) {
        const size = parseFloat(getComputedStyle(el).fontSize);
        el.style.fontSize = `${Math.max(16, Math.floor((size * el.clientWidth) / el.scrollWidth) - 1)}px`;
      }
    };
    fit();
    void document.fonts?.ready.then(fit);
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [text]);
  return <h1 ref={ref} className="parent-greeting parent-greeting--line">{text}</h1>;
}

export function ParentHomeScreen() {
  const navigate = useNavigate();
  const { parentAccount, parentBabies, unreadNotificationCount, createParentBaby } = useAppState();
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newBirthDate, setNewBirthDate] = useState('');
  const [addError, setAddError] = useState<string | null>(null);

  const firstName = parentAccount?.name.split(' ')[0] || t('Parent');

  const handleAddBaby = async () => {
    setAddError(null);
    const ok = await createParentBaby(newName, newBirthDate.trim() || undefined);
    if (ok) {
      setAddOpen(false);
      setNewName('');
      setNewBirthDate('');
    } else {
      setAddError(t('Could not save the baby profile. Check your connection and try again.'));
    }
  };

  return (
    <ParentShell activeTab="home">
      <div className="parent-top">
        <div className="parent-top__text">
          <p className="parent-caps">{getTimeOfDayGreeting()}</p>
          <Greeting text={t('Hello, {0}.', firstName)} />
        </div>
        <button
          type="button"
          className="parent-icon-circle"
          aria-label={t('Notifications ({0} unread)', unreadNotificationCount)}
          onClick={() => navigate('/parent/updates')}
        >
          <img src="/assets/parent/notifications-button.svg" alt="" width={48} height={48} />
          {unreadNotificationCount > 0 && <span className="parent-unread-badge" aria-hidden="true" />}
        </button>
      </div>

      {parentBabies.length === 0 ? (
        <Card variant="parent-sage">
          <div className="diaper-update-card">
            <p className="diaper-update-card__label" style={{ color: '#101117' }}>{t('GETTING STARTED')}</p>
            <h2 className="diaper-update-card__headline">{t('Add your first baby')}</h2>
            <p className="diaper-update-card__body" style={{ color: '#70727a' }}>
              {t('Create a baby profile to start logging diaper care, feeds and sleep.')}
            </p>
            <PillButton variant="parent-lime" size="lg" onClick={() => setAddOpen(true)}>{t('Add baby')}</PillButton>
          </div>
        </Card>
      ) : (
        <>
          <div className="parent-section-head">
            <h2 className="parent-section-title">{t('Today, at a glance')}</h2>
            <button type="button" className="parent-section-link" onClick={() => navigate('/parent/journal')}>
              {t('View journal')}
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
                  <p className="parent-baby-btn__meta">{t(baby.ageSubtitle || baby.birthDateLabel)}</p>
                </div>
                <BabyStatus baby={baby} />
              </div>

              {baby.moistureDetected && (
                <p className="baby-card__alert">
                  {t('Moisture detected at {0}. Check {1}’s diaper when you can.', t(baby.moistureDetectedAt), baby.name)}
                </p>
              )}

              <div className="parent-stats-row baby-card__stats">
                <div className="parent-stat-tile parent-stat-tile--sage">
                  <p className="parent-stat-tile__num">{baby.diaperChangesToday}</p>
                  <p className="parent-stat-tile__label">{t('Changes')}</p>
                </div>
                <div className="parent-stat-tile parent-stat-tile--mint">
                  <p className="parent-stat-tile__num">{baby.feedsToday}</p>
                  <p className="parent-stat-tile__label">{t('Feeds')}</p>
                </div>
                <div className="parent-stat-tile parent-stat-tile--peach">
                  <p className="parent-stat-tile__num">{t(baby.sleepTodayLabel) || '—'}</p>
                  <p className="parent-stat-tile__label">{t('Sleep')}</p>
                </div>
              </div>

              <PillButton
                variant={baby.moistureDetected ? 'parent-lime' : 'parent-outline'}
                aria-label={t('Log a change for {0}', baby.name)}
                onClick={() => navigate(`/parent/log-change?baby=${encodeURIComponent(baby.id)}`)}
              >
                {t('Log a change')}
              </PillButton>
            </Card>
          ))}

          <PillButton variant="parent-outline" onClick={() => setAddOpen(true)}>{t('Add another baby')}</PillButton>
        </>
      )}

      {addOpen && (
        <div className="sheet-backdrop" role="dialog" aria-modal="true" aria-label={t('Add baby')} onClick={() => setAddOpen(false)}>
          <div className="care-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="care-sheet__handle" />
            <h2 className="care-sheet__title" style={{ fontSize: 22 }}>{t('Add baby')}</h2>
            <label className="parent-field-label" htmlFor="new-baby-name">{t('Baby\'s name')}</label>
            <div className="parent-input-wrap">
              <input id="new-baby-name" type="text" className="parent-input" placeholder={t('e.g. Noah')} value={newName}
                onChange={(e) => setNewName(e.target.value)} />
            </div>
            <label className="parent-field-label" htmlFor="new-baby-birth">{t('Birth date (optional)')}</label>
            <div className="parent-input-wrap">
              <input id="new-baby-birth" type="text" className="parent-input" placeholder={t('e.g. 1 February')} value={newBirthDate}
                onChange={(e) => setNewBirthDate(e.target.value)} />
            </div>
            {addError && (
              <p role="alert" style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#c2410c' }}>{addError}</p>
            )}
            <PillButton variant="parent-lime" disabled={!newName.trim()} onClick={handleAddBaby}>{t('Save baby')}</PillButton>
          </div>
        </div>
      )}
    </ParentShell>
  );
}
