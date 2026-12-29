import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, isDemoMode } from '../../api/client';
import { DEMO_ACCOUNTS } from '../../api/demo';
import { saveAdmin } from './adminSession';
import './admin.css';
import { t } from '../../i18n';
import { LangSwitch } from '../../components/LangSwitch';

export function AdminSignIn() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const signIn = async (e?: React.FormEvent, creds?: { email: string; password: string }) => {
    e?.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const { admin } = await api.signInAdmin(creds?.email ?? email, creds?.password ?? password);
      saveAdmin(admin);
      navigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Could not sign in.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="adm-signin">
      <div className="adm-signin__head">
        <span className="adm-badge">{t('ADMIN')}</span>
        <h1>{t('Hospital admin')}</h1>
        <p>{t('Manage NICU staff accounts and which babies each nurse can see.')}</p>
      </div>

      <LangSwitch />

      {isDemoMode && (
        <div className="adm-demo">
          <p><b>{t('Demo admin')}</b> · {DEMO_ACCOUNTS.admin.email} · {DEMO_ACCOUNTS.admin.password}</p>
          <button type="button" className="adm-btn adm-btn--lime" disabled={busy}
            onClick={() => signIn(undefined, { email: DEMO_ACCOUNTS.admin.email, password: DEMO_ACCOUNTS.admin.password })}>
            {t('Open the demo admin console')}
          </button>
        </div>
      )}

      <form className="adm-form" onSubmit={signIn}>
        <label>{t('Email')}
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" placeholder={t('admin@hospital.org')} />
        </label>
        <label>{t('Password')}
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" placeholder={t('Your password')} />
        </label>
        {error && <p className="adm-error" role="alert">{t(error)}</p>}
        <button type="submit" className="adm-btn adm-btn--ink" disabled={busy}>{busy ? t('Signing in…') : t('Sign in')}</button>
      </form>

      <p className="adm-foot">{t('NICU staff?')}{' '}<Link to="/staff/sign-in">{t('Staff sign in')}</Link></p>
    </div>
  );
}
