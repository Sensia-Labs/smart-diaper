import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppStateProvider, useAppState } from './state/AppStateContext';
import { StaffSignIn } from './apps/staff/StaffSignIn';
import { AuthorizedBabiesScreen } from './apps/staff/AuthorizedBabiesScreen';
import { BabyDashboardScreen } from './apps/staff/BabyDashboardScreen';
import { RecordsScreen } from './apps/staff/RecordsScreen';
import { StaffSignUp } from './apps/staff/StaffSignUp';
import { AlertCenterScreen } from './apps/staff/AlertCenterScreen';
import { DevicesPairingScreen } from './apps/staff/DevicesPairingScreen';
import { CareHistoryScreen } from './apps/staff/CareHistoryScreen';
import { ParentSplashScreen } from './apps/parent/ParentSplashScreen';
import {
  ParentCreateAccountScreen,
  ParentSignInScreen,
} from './apps/parent/ParentAuthScreens';
import { ParentHomeScreen } from './apps/parent/ParentHomeScreen';
import { ParentDiaperCareScreen } from './apps/parent/ParentDiaperCareScreen';
import { LogDiaperChangeScreen } from './apps/parent/LogDiaperChangeScreen';
import { ParentNotificationsScreen } from './apps/parent/ParentNotificationsScreen';
import { ParentCaregiversScreen } from './apps/parent/ParentCaregiversScreen';
import { CareJournalScreen } from './apps/parent/CareJournalScreen';
import {
  EditParentProfileScreen,
  ParentProfileScreen,
} from './apps/parent/ParentProfileScreens';
import LandingPage from './landing/LandingPage';
import { Capacitor } from '@capacitor/core';
import { AppStart } from './apps/AppStart';
import { AuthFrame } from './components/AuthFrame';
import { AdminConsole } from './apps/admin/AdminConsole';
import { AdminSignIn } from './apps/admin/AdminSignIn';
import { useIsDesktop } from './hooks/useIsDesktop';
import { useLang } from './i18n';

// Screens that have a desktop layout (sidebar + wide content). Sign-in, onboarding
// and single-form screens stay as a centered phone-width card on desktop.
const WIDE_ROUTES = /^\/(staff\/(sign-in|create-account|babies|dashboard|records|alerts|history|devices)|parent\/(sign-in|create-account|home|diaper|updates|journal|profile|caregivers)|admin|admin\/sign-in)$/;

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

function AppShell() {
  const location = useLocation();
  const isDesktop = useIsDesktop();
  const wide = isDesktop && WIDE_ROUTES.test(location.pathname);
  return (
    <div className={`app-stage${wide ? ' app-stage--wide' : ''}`}>
      <div className="mobile-viewport">
        <Routes>
          {/* Staff App (00-05 + History) */}
          <Route path="/admin/sign-in" element={<AuthFrame role="admin"><AdminSignIn /></AuthFrame>} />
          <Route path="/admin" element={<AdminConsole />} />
          <Route path="/staff/sign-in" element={<AuthFrame role="staff"><StaffSignIn /></AuthFrame>} />
          <Route path="/staff/create-account" element={<AuthFrame role="staff"><StaffSignUp /></AuthFrame>} />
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
            path="/staff/records"
            element={
              <RequireStaff>
                <RecordsScreen />
              </RequireStaff>
            }
          />
          {/* The moisture timeline is now part of the monitoring page */}
          <Route path="/staff/timeline" element={<Navigate to="/staff/dashboard" replace />} />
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
          <Route path="/parent/onboarding-1" element={<Navigate to="/parent/sign-in" replace />} />
          <Route path="/parent/onboarding-2" element={<Navigate to="/parent/sign-in" replace />} />
          <Route path="/parent/sign-in" element={<AuthFrame role="parent"><ParentSignInScreen /></AuthFrame>} />
          <Route path="/parent/create-account" element={<AuthFrame role="parent"><ParentCreateAccountScreen /></AuthFrame>} />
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
            path="/parent/caregivers"
            element={
              <RequireParent>
                <ParentCaregiversScreen />
              </RequireParent>
            }
          />
          {/* Devices now live in the profile, one card per child */}
          <Route path="/parent/devices" element={<Navigate to="/parent/profile" replace />} />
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

// In the installed iOS / Android app, "/" opens the role chooser, not the marketing page.
const isNativeApp = Capacitor.isNativePlatform();

/** Redrawn from scratch when the language changes; signed-in state lives above. */
function LocalizedRoutes() {
  const lang = useLang();
  return (
    <Routes key={lang}>
      <Route path="/" element={isNativeApp ? <AppStart /> : <LandingPage />} />
      <Route path="*" element={<AppShell />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AppStateProvider>
      <BrowserRouter>
        <LocalizedRoutes />
      </BrowserRouter>
    </AppStateProvider>
  );
}
