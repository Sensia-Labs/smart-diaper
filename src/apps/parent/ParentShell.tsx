import React from 'react';
import { useNavigate } from 'react-router-dom';
import { TabBar, type TabItem } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import { useIsDesktop } from '../../hooks/useIsDesktop';
import { BabyStatus } from './BabyParts';
import './parent.css';
import { t } from '../../i18n';

interface ParentShellProps {
  activeTab: 'home' | 'diaper' | 'updates' | 'journal' | 'profile';
  children: React.ReactNode;
}

export function ParentShell({ activeTab, children }: ParentShellProps) {
  const navigate = useNavigate();
  const isDesktop = useIsDesktop();
  const { parentAccount, parentBabies, unreadNotificationCount } = useAppState();

  const tabs: TabItem[] = [
    { id: 'home', label: t('Home'), activeIconSrc: '/assets/parent/tab-home-active.svg', idleIconSrc: '/assets/parent/tab-home-idle.svg', onSelect: () => navigate('/parent/home') },
    { id: 'diaper', label: t('Diaper'), activeIconSrc: '/assets/parent/tab-diaper-active.svg', idleIconSrc: '/assets/parent/tab-diaper-idle.svg', onSelect: () => navigate('/parent/diaper') },
    { id: 'updates', label: t('Updates'), activeIconSrc: '/assets/parent/tab-updates-active.svg', idleIconSrc: '/assets/parent/tab-updates-idle.svg', onSelect: () => navigate('/parent/updates') },
    { id: 'journal', label: t('Journal'), activeIconSrc: '/assets/parent/tab-journal-active.svg', idleIconSrc: '/assets/parent/tab-journal-idle.svg', onSelect: () => navigate('/parent/journal') },
    { id: 'profile', label: t('Profile'), activeIconSrc: '/assets/parent/tab-profile-active.svg', idleIconSrc: '/assets/parent/tab-profile-idle.svg', onSelect: () => navigate('/parent/profile') },
  ];

  if (isDesktop) {
    return (
      <div className="parent-theme desk desk--parent">
        <aside className="desk-side" aria-label={t('Parent app')}>
          <div className="desk-side__brand">
            <span className="desk-side__wordmark">Smart Diaper</span>
            <span className="desk-side__sub">{t('for parents')}</span>
          </div>

          <nav className="desk-nav" aria-label={t('Parent app navigation')}>
            {tabs.map((t) => {
              const active = t.id === activeTab;
              const badge = t.id === 'updates' ? unreadNotificationCount : 0;
              return (
                <button
                  key={t.id}
                  type="button"
                  className={`desk-nav__item ${active ? 'desk-nav__item--active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                  onClick={t.onSelect}
                >
                  <img src={active ? t.activeIconSrc : t.idleIconSrc} alt="" width={22} height={22} />
                  <span>{t.label}</span>
                  {badge > 0 && <span className="desk-nav__badge">{badge}</span>}
                </button>
              );
            })}
          </nav>

          {parentBabies.length > 0 && (
            <div className="desk-side__section">
              <p className="desk-side__label">{t('Your babies')}</p>
              <ul className="desk-babies">
                {parentBabies.map((b) => (
                  <li key={b.id} className="desk-baby desk-baby--static">
                    <span className="desk-baby__id desk-baby__id--name">{b.name}</span>
                    <span className="desk-baby__meta"><BabyStatus baby={b} /></span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="desk-side__account">
            <div>
              <p className="desk-side__name">{parentAccount?.name ?? t('Parent')}</p>
              <p className="desk-side__role">{parentAccount?.email}</p>
            </div>
          </div>
        </aside>

        <div className="desk-main">
          <main className="parent-body desk-main__content">{children}</main>
        </div>
      </div>
    );
  }

  return (
    <div className="parent-theme parent-screen">
      <main className="parent-body">{children}</main>
      <TabBar items={tabs} activeId={activeTab} variant="parent" ariaLabel={t('Parent app navigation')} />
    </div>
  );
}
