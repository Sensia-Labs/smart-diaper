import React from 'react';
import { useNavigate } from 'react-router-dom';
import { TabBar, type TabItem } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import { useIsDesktop } from '../../hooks/useIsDesktop';
import './parent.css';

interface ParentShellProps {
  activeTab: 'home' | 'diaper' | 'updates' | 'journal' | 'profile';
  children: React.ReactNode;
}

export function ParentShell({ activeTab, children }: ParentShellProps) {
  const navigate = useNavigate();
  const isDesktop = useIsDesktop();
  const { parentAccount, parentBabies, selectedParentBabyId, selectParentBaby, unreadNotificationCount } =
    useAppState();

  const tabs: TabItem[] = [
    { id: 'home', label: 'Home', activeIconSrc: '/assets/parent/tab-home-active.svg', idleIconSrc: '/assets/parent/tab-home-idle.svg', onSelect: () => navigate('/parent/home') },
    { id: 'diaper', label: 'Diaper', activeIconSrc: '/assets/parent/tab-diaper-active.svg', idleIconSrc: '/assets/parent/tab-diaper-idle.svg', onSelect: () => navigate('/parent/diaper') },
    { id: 'updates', label: 'Updates', activeIconSrc: '/assets/parent/tab-updates-active.svg', idleIconSrc: '/assets/parent/tab-updates-idle.svg', onSelect: () => navigate('/parent/updates') },
    { id: 'journal', label: 'Journal', activeIconSrc: '/assets/parent/tab-journal-active.svg', idleIconSrc: '/assets/parent/tab-journal-idle.svg', onSelect: () => navigate('/parent/journal') },
    { id: 'profile', label: 'Profile', activeIconSrc: '/assets/parent/tab-profile-active.svg', idleIconSrc: '/assets/parent/tab-profile-idle.svg', onSelect: () => navigate('/parent/profile') },
  ];

  if (isDesktop) {
    return (
      <div className="parent-theme desk desk--parent">
        <aside className="desk-side" aria-label="Parent app">
          <div className="desk-side__brand">
            <span className="desk-side__wordmark">cini</span>
            <span className="desk-side__sub">for parents</span>
          </div>

          <nav className="desk-nav" aria-label="Parent app navigation">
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
              <p className="desk-side__label">Your babies</p>
              <ul className="desk-babies">
                {parentBabies.map((b) => {
                  const active = b.id === selectedParentBabyId;
                  return (
                    <li key={b.id}>
                      <button
                        type="button"
                        className={`desk-baby ${active ? 'desk-baby--active' : ''}`}
                        aria-current={active ? 'true' : undefined}
                        onClick={() => selectParentBaby(b.id)}
                      >
                        <span className={`desk-baby__dot ${b.moistureDetected ? 'desk-baby__dot--alert' : ''}`} aria-hidden="true" />
                        <span className="desk-baby__id desk-baby__id--name">{b.name}</span>
                        <span className="desk-baby__meta">{b.moistureDetected ? 'Wet' : 'Dry'}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <div className="desk-side__account">
            <div>
              <p className="desk-side__name">{parentAccount?.name ?? 'Parent'}</p>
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
      <TabBar items={tabs} activeId={activeTab} variant="parent" ariaLabel="Parent app navigation" />
    </div>
  );
}
