import { useState } from 'react';
import { isDemoMode } from '../api/client';
import { DEMO_ACCOUNTS, resetDemoData } from '../api/demo';
import { t } from '../i18n';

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
    <aside className="demo-access" aria-label={t('Demo account access')}>
      <div className="demo-access__top">
        <span className="demo-access__badge">{t('DEMO MODE')}</span>
        <span className="demo-access__note">{t('No backend · saved in this browser')}</span>
      </div>
      <p className="demo-access__lead">
        {isStaff
          ? t('Explore a NICU workspace with three sample babies, live readings and alerts.')
          : t('Explore a family profile with sample care logs, sensor updates and a journal.')}
      </p>
      <dl className="demo-access__creds">
        <div>
          <dt>{t('Email')}</dt>
          <dd>{identifier}</dd>
        </div>
        <div>
          <dt>{t('Password')}</dt>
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
          {busy ? t('Opening demo…') : isStaff ? t('Open the demo NICU workspace') : t('Open the demo family')}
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
          {t('Reset sample data')}
        </button>
      </div>
    </aside>
  );
}
