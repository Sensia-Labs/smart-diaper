import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, isDemoMode } from '../../api/client';
import { DEMO_ACCOUNTS } from '../../api/demo';
import { saveAdmin } from './adminSession';
import './admin.css';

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
      setError(err instanceof Error ? err.message : 'Could not sign in.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="adm-signin">
      <div className="adm-signin__head">
        <span className="adm-badge">ADMIN</span>
        <h1>Hospital admin</h1>
        <p>Manage NICU staff accounts and which babies each nurse can see.</p>
      </div>

      {isDemoMode && (
        <div className="adm-demo">
          <p><b>Demo admin</b> · {DEMO_ACCOUNTS.admin.email} · {DEMO_ACCOUNTS.admin.password}</p>
          <button type="button" className="adm-btn adm-btn--lime" disabled={busy}
            onClick={() => signIn(undefined, { email: DEMO_ACCOUNTS.admin.email, password: DEMO_ACCOUNTS.admin.password })}>
            Open the demo admin console
          </button>
        </div>
      )}

      <form className="adm-form" onSubmit={signIn}>
        <label>Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" placeholder="admin@hospital.org" />
        </label>
        <label>Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" placeholder="Your password" />
        </label>
        {error && <p className="adm-error" role="alert">{error}</p>}
        <button type="submit" className="adm-btn adm-btn--ink" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>

      <p className="adm-foot">NICU staff? <Link to="/staff/sign-in">Staff sign in</Link></p>
    </div>
  );
}
