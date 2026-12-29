import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TabBar, type TabItem } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import { useIsDesktop } from '../../hooks/useIsDesktop';
import './staff.css';
import { t } from '../../i18n';
import { LangSwitch } from '../../components/LangSwitch';
import { Verified } from '../../components/Verified';
import { VerificationPanel } from './VerificationPanel';
import { SENSOR_LABEL, sensorState } from './helpers';

type StaffTab = 'dashboard' | 'records' | 'alerts' | 'history' | 'devices';

/** What each tab holds, told to someone who cannot open it yet. */
const PREVIEW: Record<StaffTab, string> = {
  dashboard: 'Here you will follow your babies’ diapers in real time.',
  records: 'Here you will find the full record of each of your babies.',
  alerts: 'Here you will receive and answer your babies’ alerts.',
  history: 'Here you will find every care action and past alert.',
  devices: 'Here you will pair sensors and see their battery and signal.',
};

interface StaffShellProps {
  title: string;
  subtitle?: string;
  activeTab: StaffTab;
  showBabyPill?: boolean;
  children: React.ReactNode;
}

export function StaffShell({
  title,
  subtitle,
  activeTab,
  showBabyPill = true,
  children: page,
}: StaffShellProps) {
  const navigate = useNavigate();
  const isDesktop = useIsDesktop();
  const {
    staffUser,
    staffVerified,
    staffLoaded,
    signOutStaff,
    selectedBabyId,
    selectBaby,
    authorizedBabies,
    diapers,
    alerts,
    activeAlertCount,
  } = useAppState();
  const [menuOpen, setMenuOpen] = useState(false);

  // The server refuses patient data to an unverified account anyway; this explains why.
  const children = staffVerified ? (staffLoaded ? page : <p className="staff-loading">{t('Loading…')}</p>)
    : staffLoaded || staffUser?.verification ? <VerificationPanel preview={PREVIEW[activeTab]} /> : <p className="staff-loading">{t('Loading…')}</p>;
  const badge = staffVerified ? <Verified kind="staff" size={15} /> : <span className="staff-unverified">{t('Not verified')}</span>;

  const selectedDiaper = diapers.find((d) => d.babyId === selectedBabyId);

  const tabs: TabItem[] = [
    {
      id: 'dashboard',
      label: t('Dashboard'),
      activeIconSrc: '/assets/staff/tab-dashboard-active.svg',
      idleIconSrc: '/assets/staff/tab-dashboard-idle.svg',
      onSelect: () => navigate('/staff/dashboard'),
    },
    {
      id: 'records',
      label: t('Records'),
      activeIconSrc: '/assets/staff/tab-records-active.svg',
      idleIconSrc: '/assets/staff/tab-records-idle.svg',
      onSelect: () => navigate('/staff/records'),
    },
    {
      id: 'alerts',
      label: t('Alerts'),
      activeIconSrc: '/assets/staff/tab-alerts-active.svg',
      idleIconSrc: '/assets/staff/tab-alerts-idle.svg',
      badgeCount: activeAlertCount,
      onSelect: () => navigate('/staff/alerts'),
    },
    {
      id: 'history',
      label: t('History'),
      activeIconSrc: '/assets/staff/tab-history-active.svg',
      idleIconSrc: '/assets/staff/tab-history-idle.svg',
      onSelect: () => navigate('/staff/history'),
    },
    {
      id: 'devices',
      label: t('Devices'),
      activeIconSrc: '/assets/staff/tab-devices-active.svg',
      idleIconSrc: '/assets/staff/tab-devices-idle.svg',
      onSelect: () => navigate('/staff/devices'),
    },
  ];

  const signOut = () => {
    setMenuOpen(false);
    signOutStaff();
    navigate('/staff/sign-in');
  };

  const babyPill = showBabyPill && selectedBabyId && (
    <button
      type="button"
      className="staff-baby-pill"
      onClick={() => navigate('/staff/babies')}
      title={t('Switch authorized baby')}
    >
      <span className="staff-baby-pill__id">{selectedBabyId}</span>
      <span className="staff-baby-pill__ble">
        <img src={selectedDiaper?.connected ? '/assets/staff/bluetooth-connected.svg' : '/assets/staff/disconnected-symbol.svg'} alt="" width={20} height={20} aria-hidden="true" />
        <span>{t(SENSOR_LABEL[sensorState(selectedDiaper)])}</span>
      </span>
    </button>
  );

  // ---------------------------------------------------------------- Desktop
  if (isDesktop) {
    // Babies with an active alert first, same rule as the phone list.
    const sortedBabies = [...authorizedBabies].sort((a, b) => {
      const pa = alerts.some((x) => x.babyId === a.id && x.status === 'active') ? 0 : 1;
      const pb = alerts.some((x) => x.babyId === b.id && x.status === 'active') ? 0 : 1;
      return pa - pb || a.id.localeCompare(b.id);
    });

    return (
      <div className="staff-theme desk">
        <aside className="desk-side" aria-label={t('NICU workspace')}>
          <div className="desk-side__brand">
            <span className="staff-header__wordmark">Smart Diaper</span>
            <span className="staff-header__workspace">{t('NICU workspace')}</span>
          </div>

          <nav className="desk-nav" aria-label={t('Staff workspace navigation')}>
            {tabs.map((t) => {
              const active = t.id === activeTab;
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
                  {!!t.badgeCount && <span className="desk-nav__badge">{t.badgeCount}</span>}
                </button>
              );
            })}
          </nav>

          {staffVerified && <div className="desk-side__section">
            <p className="desk-side__label">{t('Authorized babies · {0}', authorizedBabies.length)}</p>
            <ul className="desk-babies">
              {sortedBabies.map((b) => {
                const hasAlert = alerts.some((x) => x.babyId === b.id && x.status === 'active');
                const wet = diapers.find((d) => d.babyId === b.id)?.moistureLevel === 'high';
                const active = b.id === selectedBabyId;
                return (
                  <li key={b.id}>
                    <button
                      type="button"
                      className={`desk-baby ${active ? 'desk-baby--active' : ''}`}
                      aria-current={active ? 'true' : undefined}
                      onClick={() => {
                        selectBaby(b.id);
                        if (activeTab === 'alerts' || activeTab === 'dashboard') navigate('/staff/dashboard');
                      }}
                    >
                      <span className={`desk-baby__dot ${hasAlert ? 'desk-baby__dot--alert' : ''}`} aria-hidden="true" />
                      <span className="desk-baby__id">{b.id}</span>
                      <span className="desk-baby__meta">
                        {hasAlert ? (wet ? t('Check') : t('Attention')) : t('{0}w+{1}d', b.gestationalAge.weeks, b.gestationalAge.days)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <button type="button" className="desk-add" onClick={() => navigate('/staff/babies')}>{t('All my babies')} →</button>
          </div>}

          <LangSwitch />
          <div className="desk-side__account">
            <div>
              <p className="desk-side__name">{staffUser?.name ?? t('Clinical Staff')} {badge}</p>
              <p className="desk-side__role">{t(staffUser?.role ?? 'NICU Workspace')}</p>
            </div>
            <button type="button" className="desk-side__signout" onClick={signOut}>{t('Sign out')}</button>
          </div>
        </aside>

        <div className="desk-main">
          <header className="desk-main__head">
            <div>
              <h1 className="staff-header__title">{title}</h1>
              {subtitle && <p className="staff-header__subtitle">{subtitle}</p>}
            </div>
            {babyPill}
          </header>
          <main className="staff-content desk-main__content">{children}</main>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------- Phone
  return (
    <div className="staff-theme staff-screen">
      <header className="staff-header">
        <div className="staff-header__top">
          <div className="staff-header__brand">
            <span className="staff-header__wordmark">Smart Diaper</span>
            <span className="staff-header__workspace">{t('NICU workspace')}</span>
          </div>
          <div className="staff-account-wrap">
            <button
              type="button"
              className="staff-account-btn"
              aria-label={t('Staff account menu')}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              <img src="/assets/staff/staff-account.svg" alt="" width={24} height={24} />
            </button>
            {menuOpen && (
              <div className="staff-account-menu" role="menu">
                <p className="staff-account-menu__name">{staffUser?.name ?? t('Clinical Staff')} {badge}</p>
                <p className="staff-account-menu__role">{t(staffUser?.role ?? 'NICU Workspace')}</p>
                <LangSwitch />
                <button type="button" className="staff-account-menu__signout" onClick={signOut}>
                  {t('Sign out')}
                </button>
              </div>
            )}
          </div>
        </div>
        <h1 className="staff-header__title">{title}</h1>
        {subtitle && <p className="staff-header__subtitle">{subtitle}</p>}
        {babyPill}
      </header>

      <main className="staff-content">{children}</main>

      <TabBar items={tabs} activeId={activeTab} variant="staff" ariaLabel={t('Staff workspace navigation')} />
    </div>
  );
}
