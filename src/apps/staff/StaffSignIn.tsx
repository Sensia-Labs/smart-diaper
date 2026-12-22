import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DEMO_ACCOUNTS } from '../../api/demo';
import { DemoAccess } from '../../components/DemoAccess';
import { PillButton } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import './staff.css';

export function StaffSignIn() {
  const navigate = useNavigate();
  const { signInStaff } = useAppState();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [helpDialog, setHelpDialog] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const ok = await signInStaff(identifier, password);
    setSubmitting(false);
    if (ok) {
      navigate('/staff/babies');
    } else {
      setError('Invalid email/phone or password.');
    }
  };

  const handleDemoSignIn = async () => {
    setError(null);
    setSubmitting(true);
    const ok = await signInStaff(DEMO_ACCOUNTS.staff.identifier, DEMO_ACCOUNTS.staff.password);
    setSubmitting(false);
    if (ok) {
      navigate('/staff/babies');
    } else {
      setError('Could not open the demo workspace. Reset the sample data and try again.');
    }
  };

  return (
    <div className="staff-theme staff-signin">
      <div className="staff-signin__hero">
        <div className="staff-signin__badge">CINI</div>
        <p className="staff-signin__tagline">Neonatal care monitoring</p>
        <h1 className="staff-signin__title">Staff sign in</h1>
        <p className="staff-signin__desc">
          Use your hospital account to access your assigned babies and connected devices.
        </p>
      </div>

      <DemoAccess role="staff" onUseDemo={handleDemoSignIn} busy={submitting} />

      <form className="staff-form" onSubmit={handleSubmit}>
        <label className="staff-field-label" htmlFor="staff-email">
          Email or phone
        </label>
        <div className="staff-input-wrap">
          <img src="/assets/staff/email-address.svg" alt="" width={22} height={22} />
          <input
            id="staff-email"
            type="text"
            className="staff-input"
            placeholder="Email or phone number"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
            autoComplete="username"
          />
        </div>

        <div className="staff-field-head" style={{ marginTop: 6 }}>
          <label className="staff-field-label" htmlFor="staff-password">
            Password
          </label>
          <button
            type="button"
            className="staff-text-link"
            onClick={() =>
              setHelpDialog('Password resets are managed by your hospital IT / NICU administrator.')
            }
          >
            Forgot password?
          </button>
        </div>
        <div className="staff-input-wrap">
          <img src="/assets/staff/password-lock.svg" alt="" width={22} height={22} />
          <input
            id="staff-password"
            type={showPassword ? 'text' : 'password'}
            className="staff-input"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
          <button
            type="button"
            className="staff-icon-btn"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            onClick={() => setShowPassword((prev) => !prev)}
          >
            <img src="/assets/staff/show-password.svg" alt="" width={22} height={22} />
          </button>
        </div>

        {error && (
          <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#c2410c' }}>{error}</p>
        )}

        <div style={{ marginTop: 14 }}>
          <PillButton type="submit" variant="lime" size="lg" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </PillButton>
        </div>
      </form>

      <div style={{ marginTop: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#6b6c76', fontSize: 13 }}>
          <img src="/assets/staff/authorized-staff-notice.svg" alt="" width={18} height={18} />
          <span style={{ fontWeight: 500 }}>For authorized clinical staff only.</span>
        </div>
        <p style={{ margin: '10px 0 8px', fontSize: 13, lineHeight: '20px', color: '#6b6c76' }}>
          Need access? Contact your NICU administrator.
        </p>
        <p style={{ margin: '0 0 10px', fontSize: 13, color: '#6b6c76' }}>
          Hospital admin? <a href="/admin/sign-in" style={{ color: '#101117', fontWeight: 600 }}>Admin sign in</a>
        </p>
        <div style={{ display: 'flex', gap: 16 }}>
          <button
            type="button"
            className="staff-text-link"
            onClick={() =>
              setHelpDialog(
                'CINI NICU workspace scopes access strictly to babies assigned to your clinical account.',
              )
            }
          >
            Privacy
          </button>
          <button
            type="button"
            className="staff-text-link"
            onClick={() =>
              setHelpDialog(
                'Sign in with the work email and password issued by your NICU administrator.',
              )
            }
          >
            Sign-in help
          </button>
        </div>
      </div>

      {helpDialog && (
        <div
          className="sheet-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setHelpDialog(null)}
        >
          <div className="care-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="care-sheet__handle" />
            <h2 className="care-sheet__title" style={{ fontSize: 20 }}>
              NICU Sign-in Info
            </h2>
            <p className="care-sheet__helper">{helpDialog}</p>
            <PillButton variant="lime" onClick={() => setHelpDialog(null)}>
              Got it
            </PillButton>
          </div>
        </div>
      )}
    </div>
  );
}
