import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { isDemoMode } from './api/client';
import { AppStateProvider, useAppState } from './state/AppStateContext';
import { StaffSignIn } from './apps/staff/StaffSignIn';
import { AuthorizedBabiesScreen } from './apps/staff/AuthorizedBabiesScreen';
import { BabyDashboardScreen } from './apps/staff/BabyDashboardScreen';
import { SmartDiaperTimelineScreen } from './apps/staff/SmartDiaperTimelineScreen';
import { AlertCenterScreen } from './apps/staff/AlertCenterScreen';
import { DevicesPairingScreen } from './apps/staff/DevicesPairingScreen';
import { CareHistoryScreen } from './apps/staff/CareHistoryScreen';
import { ParentSplashScreen } from './apps/parent/ParentSplashScreen';
import {
  ParentOnboardingOneScreen,
  ParentOnboardingTwoScreen,
} from './apps/parent/ParentOnboardingScreens';
import {
  ParentCreateAccountScreen,
  ParentSignInScreen,
} from './apps/parent/ParentAuthScreens';
import { ParentHomeScreen } from './apps/parent/ParentHomeScreen';
import { ParentDiaperCareScreen } from './apps/parent/ParentDiaperCareScreen';
import { LogDiaperChangeScreen } from './apps/parent/LogDiaperChangeScreen';
import { ParentNotificationsScreen } from './apps/parent/ParentNotificationsScreen';
import { CareJournalScreen } from './apps/parent/CareJournalScreen';
import {
  EditParentProfileScreen,
  ParentProfileScreen,
} from './apps/parent/ParentProfileScreens';
import LandingPage from './landing/LandingPage';
import { useIsDesktop } from './hooks/useIsDesktop';

// Screens that have a desktop layout (sidebar + wide content). Sign-in, onboarding
// and single-form screens stay as a centered phone-width card on desktop.
const WIDE_ROUTES = /^\/(staff\/(babies|dashboard|timeline|alerts|history|devices)|parent\/(home|diaper|updates|journal|profile))$/;

function RequireStaff({ children }: { children: React.ReactNode }) {
  const { staffUser } = useAppState();
  if (!staffUser) {
    return <Navigate to="/staff/sign-in" replace />;
  }
  return <>{children}</>;
}

function RequireParent({ children }: { children: React.ReactNode }) {
  const { parentAccount } = useAppState();
  if (!parentAccount) {
    return <Navigate to="/parent/sign-in" replace />;
  }
  return <>{children}</>;
}

function WorkspaceRoleBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const isParent = location.pathname.startsWith('/parent');

  // Auth / onboarding / splash screens feel like standalone apps — no shared switcher.
  const hiddenRoutes = [
    '/staff/sign-in',
    '/parent/splash',
    '/parent/onboarding-1',
    '/parent/onboarding-2',
    '/parent/sign-in',
    '/parent/create-account',
  ];
  if (hiddenRoutes.includes(location.pathname)) {
    return null;
  }

  return (
    <div className="workspace-switcher" role="region" aria-label="App role switcher">
      <span>{isDemoMode ? 'CINI V1.1 · DEMO' : 'CINI V1.1'}</span>
      <div className="workspace-switcher__pills">
        <button
          type="button"
          className={`workspace-switcher__btn ${!isParent ? 'workspace-switcher__btn--active' : ''}`}
          onClick={() => navigate('/staff/babies')}
        >
          Staff (NICU)
        </button>
        <button
          type="button"
          className={`workspace-switcher__btn ${isParent ? 'workspace-switcher__btn--active' : ''}`}
          onClick={() => navigate('/parent/home')}
        >
          Parent
        </button>
      </div>
    </div>
  );
}

function AppShell() {
  const location = useLocation();
  const isDesktop = useIsDesktop();
  const wide = isDesktop && WIDE_ROUTES.test(location.pathname);
  return (
    <div className={`app-stage${wide ? ' app-stage--wide' : ''}`}>
      <WorkspaceRoleBar />
      <div className="mobile-viewport">
        <Routes>
          {/* Staff App (00-05 + History) */}
          <Route path="/staff/sign-in" element={<StaffSignIn />} />
          <Route
            path="/staff/babies"
            element={
              <RequireStaff>
                <AuthorizedBabiesScreen />
              </RequireStaff>
            }
          />
          <Route
            path="/staff/dashboard"
            element={
              <RequireStaff>
                <BabyDashboardScreen />
              </RequireStaff>
            }
          />
          <Route
            path="/staff/timeline"
            element={
              <RequireStaff>
                <SmartDiaperTimelineScreen />
              </RequireStaff>
            }
          />
          <Route
            path="/staff/alerts"
            element={
              <RequireStaff>
                <AlertCenterScreen />
              </RequireStaff>
            }
          />
          <Route
            path="/staff/history"
            element={
              <RequireStaff>
                <CareHistoryScreen />
              </RequireStaff>
            }
          />
          <Route
            path="/staff/devices"
            element={
              <RequireStaff>
                <DevicesPairingScreen />
              </RequireStaff>
            }
          />

          {/* Parent App (P01-P12) */}
          <Route path="/parent/splash" element={<ParentSplashScreen />} />
          <Route path="/parent/onboarding-1" element={<ParentOnboardingOneScreen />} />
          <Route path="/parent/onboarding-2" element={<ParentOnboardingTwoScreen />} />
          <Route path="/parent/sign-in" element={<ParentSignInScreen />} />
          <Route path="/parent/create-account" element={<ParentCreateAccountScreen />} />
          <Route
            path="/parent/home"
            element={
              <RequireParent>
                <ParentHomeScreen />
              </RequireParent>
            }
          />
          <Route
            path="/parent/diaper"
            element={
              <RequireParent>
                <ParentDiaperCareScreen />
              </RequireParent>
            }
          />
          <Route
            path="/parent/log-change"
            element={
              <RequireParent>
                <LogDiaperChangeScreen />
              </RequireParent>
            }
          />
          <Route
            path="/parent/updates"
            element={
              <RequireParent>
                <ParentNotificationsScreen />
              </RequireParent>
            }
          />
          <Route
            path="/parent/journal"
            element={
              <RequireParent>
                <CareJournalScreen />
              </RequireParent>
            }
          />
          <Route
            path="/parent/profile"
            element={
              <RequireParent>
                <ParentProfileScreen />
              </RequireParent>
            }
          />
          <Route
            path="/parent/edit-profile"
            element={
              <RequireParent>
                <EditParentProfileScreen />
              </RequireParent>
            }
          />

          <Route path="*" element={<Navigate to="/staff/babies" replace />} />
        </Routes>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppStateProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="*" element={<AppShell />} />
        </Routes>
      </BrowserRouter>
    </AppStateProvider>
  );
}
