import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TabBar, type TabItem } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import './staff.css';

interface StaffShellProps {
  title: string;
  subtitle?: string;
  activeTab: 'dashboard' | 'alerts' | 'history' | 'devices';
  showBabyPill?: boolean;
  children: React.ReactNode;
}

export function StaffShell({
  title,
  subtitle,
  activeTab,
  showBabyPill = true,
  children,
}: StaffShellProps) {
  const navigate = useNavigate();
  const {
    staffUser,
    signOutStaff,
    selectedBabyId,
    diapers,
    activeAlertCount,
  } = useAppState();
  const [menuOpen, setMenuOpen] = useState(false);

  const selectedDiaper = diapers.find((d) => d.babyId === selectedBabyId);

  const tabs: TabItem[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      activeIconSrc: '/assets/staff/tab-dashboard-active.svg',
      idleIconSrc: '/assets/staff/tab-dashboard-idle.svg',
      onSelect: () => navigate('/staff/babies'),
    },
    {
      id: 'alerts',
      label: 'Alerts',
      activeIconSrc: '/assets/staff/tab-alerts-active.svg',
      idleIconSrc: '/assets/staff/tab-alerts-idle.svg',
      badgeCount: activeAlertCount,
      onSelect: () => navigate('/staff/alerts'),
    },
    {
      id: 'history',
      label: 'History',
      activeIconSrc: '/assets/staff/tab-history-idle.svg',
      idleIconSrc: '/assets/staff/tab-history-idle.svg',
      onSelect: () => navigate('/staff/history'),
    },
    {
      id: 'devices',
      label: 'Devices',
      activeIconSrc: '/assets/staff/tab-devices-active.svg',
      idleIconSrc: '/assets/staff/tab-devices-idle.svg',
      onSelect: () => navigate('/staff/devices'),
    },
  ];

  return (
    <div className="staff-theme staff-screen">
      <header className="staff-header">
        <div className="staff-header__top">
          <div className="staff-header__brand">
            <span className="staff-header__wordmark">CINI</span>
            <span className="staff-header__workspace">NICU workspace</span>
          </div>
          <div className="staff-account-wrap">
            <button
              type="button"
              className="staff-account-btn"
              aria-label="Staff account menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              <img src="/assets/staff/staff-account.svg" alt="" width={24} height={24} />
            </button>
            {menuOpen && (
              <div className="staff-account-menu" role="menu">
                <p className="staff-account-menu__name">{staffUser?.name ?? 'Clinical Staff'}</p>
                <p className="staff-account-menu__role">{staffUser?.role ?? 'NICU Workspace'}</p>
                <button
                  type="button"
                  className="staff-account-menu__signout"
                  onClick={() => {
                    setMenuOpen(false);
                    signOutStaff();
                    navigate('/staff/sign-in');
                  }}
                >
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>

        <h1 className="staff-header__title">{title}</h1>
        {subtitle && <p className="staff-header__subtitle">{subtitle}</p>}

        {showBabyPill && (
          <button
            type="button"
            className="staff-baby-pill"
            onClick={() => navigate('/staff/babies')}
            title="Switch authorized baby"
          >
            <span className="staff-baby-pill__id">{selectedBabyId}</span>
            <span className="staff-baby-pill__ble">
              <img
                src="/assets/staff/bluetooth-connected.svg"
                alt=""
                width={20}
                height={20}
                aria-hidden="true"
              />
              <span>
                {selectedDiaper?.connected ? 'Diaper connected' : 'Diaper disconnected'}
              </span>
            </span>
          </button>
        )}
      </header>

      <main className="staff-content">{children}</main>

      <TabBar
        items={tabs}
        activeId={activeTab}
        variant="staff"
        ariaLabel="Staff workspace navigation"
      />
    </div>
  );
}

