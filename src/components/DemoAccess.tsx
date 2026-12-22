import { useState } from 'react';
import { isDemoMode } from '../api/client';
import { DEMO_ACCOUNTS, resetDemoData } from '../api/demo';

interface DemoAccessProps {
  role: 'staff' | 'parent';
  onUseDemo: () => void | Promise<void>;
  busy?: boolean;
}

/**
 * Quick-entry card for the browser-only demo backend. Hidden automatically
 * when the app is built against the real Express/PostgreSQL API.
 */
export function DemoAccess({ role, onUseDemo, busy = false }: DemoAccessProps) {
  const [resetting, setResetting] = useState(false);
  if (!isDemoMode) return null;

  const isStaff = role === 'staff';
  const identifier = isStaff
    ? DEMO_ACCOUNTS.staff.identifier
    : DEMO_ACCOUNTS.parent.email;
  const password = isStaff
    ? DEMO_ACCOUNTS.staff.password
    : DEMO_ACCOUNTS.parent.password;

  return (
    <aside className="demo-access" aria-label="Demo account access">
      <div className="demo-access__top">
        <span className="demo-access__badge">DEMO MODE</span>
        <span className="demo-access__note">No backend · saved in this browser</span>
      </div>
      <p className="demo-access__lead">
        {isStaff
          ? 'Explore a NICU workspace with three sample babies, live readings and alerts.'
          : 'Explore a family profile with sample care logs, sensor updates and a journal.'}
      </p>
      <dl className="demo-access__creds">
        <div>
          <dt>Email</dt>
          <dd>{identifier}</dd>
        </div>
        <div>
          <dt>Password</dt>
          <dd>{password}</dd>
        </div>
      </dl>
      <div className="demo-access__actions">
        <button
          type="button"
          className="demo-access__btn"
          onClick={() => void onUseDemo()}
          disabled={busy || resetting}
        >
          {busy ? 'Opening demo…' : isStaff ? 'Open the demo NICU workspace' : 'Open the demo family'}
        </button>
        <button
          type="button"
          className="demo-access__reset"
          disabled={busy || resetting}
          onClick={() => {
            setResetting(true);
            resetDemoData();
            window.location.reload();
          }}
        >
          Reset sample data
        </button>
      </div>
    </aside>
  );
}
