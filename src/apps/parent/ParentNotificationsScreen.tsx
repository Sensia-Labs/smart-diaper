import { useState } from 'react';
import { Card, PillButton } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import { ParentShell } from './ParentShell';
import { t } from '../../i18n';

export function ParentNotificationsScreen() {
  const {
    parentNotifications,
    parentBabies,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useAppState();
  const [filter, setFilter] = useState<'all' | 'care' | 'device'>('all');
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [quietHours, setQuietHours] = useState(true);

  const visible = parentNotifications.filter((n) =>
    filter === 'all' ? true : n.family === filter,
  );
  const todayItems = visible.filter((n) => n.group === 'TODAY');
  const earlierItems = visible.filter((n) => n.group === 'EARLIER');

  const nameOf = (babyId: string) => parentBabies.find((b) => b.id === babyId)?.name;

  const renderCard = (
    id: string,
    babyId: string,
    title: string,
    body: string,
    timeLabel: string,
    unread: boolean,
    icon: 'diaper' | 'book' | 'bluetooth',
    mutedCard: boolean,
  ) => {
    const chipBg =
      icon === 'diaper'
        ? 'parent-chip-44--peach'
        : icon === 'book'
        ? 'parent-chip-44--sage'
        : 'parent-chip-44--mint';
    const iconSrc =
      icon === 'diaper'
        ? '/assets/parent/diaper-small.svg'
        : icon === 'book'
        ? '/assets/parent/book-sage.svg'
        : '/assets/parent/bluetooth-mint.svg';

    return (
      <Card key={id} variant={mutedCard ? 'parent-muted' : 'parent'}>
        <button
          type="button"
          className="parent-list-row"
          style={{ padding: 16, alignItems: 'flex-start' }}
          onClick={() => markNotificationRead(id)}
        >
          <span className={`parent-chip-40 ${chipBg}`}>
            <img src={iconSrc} alt="" width={20} height={20} />
          </span>
          <span style={{ flex: 1 }}>
            {nameOf(babyId) && <span className="journal-entry__baby">{nameOf(babyId)}</span>}
            <span className="parent-list-row__title" style={{ display: 'block' }}>
              {t(title)}
            </span>
            <span
              style={{
                display: 'block',
                marginTop: 4,
                fontSize: 14,
                lineHeight: '20px',
                color: '#70727a',
              }}
            >
              {t(body)}
            </span>
            <span
              style={{
                display: 'block',
                marginTop: 8,
                fontSize: 12,
                color: '#70727a',
              }}
            >
              {t(timeLabel)}
            </span>
          </span>
          {unread && (
            <img
              src="/assets/parent/unread-dot.svg"
              alt={t('Unread')}
              width={6}
              height={6}
              style={{ marginTop: 6 }}
            />
          )}
        </button>
      </Card>
    );
  };

  return (
    <ParentShell activeTab="updates">
      <div className="parent-top">
        <div>
          <h1 className="parent-greeting">{t('Your updates')}</h1>
          <p className="parent-subtitle">
            {t('{0} unread · Just the things that matter', unreadNotificationCount)}
          </p>
        </div>
        <button
          type="button"
          className="parent-icon-circle"
          aria-label={t('Mark all updates read')}
          onClick={markAllNotificationsRead}
        >
          <img src="/assets/parent/check-all.svg" alt="" width={22} height={22} />
        </button>
      </div>

      <div className="parent-segmented" role="tablist" aria-label={t('Update filters')}>
        <button
          type="button"
          role="tab"
          aria-selected={filter === 'all'}
          className={`parent-segmented__btn ${
            filter === 'all' ? 'parent-segmented__btn--active' : ''
          }`}
          onClick={() => setFilter('all')}
        >
          {t('All ({0})', unreadNotificationCount)}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={filter === 'care'}
          className={`parent-segmented__btn ${
            filter === 'care' ? 'parent-segmented__btn--active' : ''
          }`}
          onClick={() => setFilter('care')}
        >
          {t('Care')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={filter === 'device'}
          className={`parent-segmented__btn ${
            filter === 'device' ? 'parent-segmented__btn--active' : ''
          }`}
          onClick={() => setFilter('device')}
        >
          {t('Device')}
        </button>
      </div>

      {todayItems.length > 0 && (
        <>
          <p className="parent-caps parent-caps--muted" style={{ marginBottom: -8 }}>
            {t('TODAY')}
          </p>
          {todayItems.map((n) =>
            renderCard(n.id, n.babyId, n.title, n.body, n.timeLabel, n.unread, n.icon, false),
          )}
        </>
      )}

      {earlierItems.length > 0 && (
        <>
          <p className="parent-caps parent-caps--muted" style={{ marginBottom: -8 }}>
            {t('EARLIER')}
          </p>
          {earlierItems.map((n) =>
            renderCard(n.id, n.babyId, n.title, n.body, n.timeLabel, n.unread, n.icon, true),
          )}
        </>
      )}

      <Card variant="parent-sage">
        <button
          type="button"
          className="parent-list-row"
          style={{ padding: 18, alignItems: 'flex-start' }}
          onClick={() => setPrefsOpen(true)}
        >
          <img src="/assets/parent/bell-prefs.svg" alt="" width={24} height={24} />
          <span style={{ flex: 1 }}>
            <span className="parent-list-row__title" style={{ display: 'block' }}>
              {t('Make updates work for you')}
            </span>
            <span className="parent-list-row__sub" style={{ display: 'block', marginTop: 4 }}>
              {t('Choose your reminders and quiet hours.')}
            </span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                marginTop: 10,
                fontSize: 13,
                fontWeight: 700,
                color: '#101117',
              }}
            >
              <span>{t('Manage preferences')}</span>
              <img src="/assets/parent/chev-ink.svg" alt="" width={16} height={16} />
            </span>
          </span>
        </button>
      </Card>

      {prefsOpen && (
        <div
          className="sheet-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setPrefsOpen(false)}
        >
          <div className="care-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="care-sheet__handle" />
            <h2 className="care-sheet__title" style={{ fontSize: 22 }}>
              {t('Notification preferences')}
            </h2>
            <label className="care-check-row">
              <input
                type="checkbox"
                checked={quietHours}
                onChange={(e) => setQuietHours(e.target.checked)}
                style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
              />
              <span
                className={`care-check-box ${quietHours ? 'care-check-box--checked' : ''}`}
                aria-hidden="true"
              >
                {quietHours && (
                  <img src="/assets/staff/checkmark.svg" alt="" width={20} height={20} />
                )}
              </span>
              <span className="care-check-row__label">{t('Quiet hours (10:00 PM – 7:00 AM)')}</span>
            </label>
            <PillButton variant="parent-lime" onClick={() => setPrefsOpen(false)}>
              {t('Done')}
            </PillButton>
          </div>
        </div>
      )}
    </ParentShell>
  );
}

