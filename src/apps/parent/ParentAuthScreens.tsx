import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PillButton } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import './parent.css';

export function ParentSignInScreen() {
  const navigate = useNavigate();
  const { signInParent } = useAppState();
  const [email, setEmail] = useState('maya.morgan@email.com');
  const [password, setPassword] = useState('••••••••••');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    signInParent(undefined, email);
    navigate('/parent/home');
  };

  return (
    <div className="parent-theme parent-auth">
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            style={{
              width: 36,
              height: 36,
              borderRadius: 12,
              background: '#cdee3d',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <img src="/assets/parent/heart-brand.svg" alt="" width={18} height={18} />
          </span>
          <span style={{ fontSize: 28, lineHeight: '39px', fontWeight: 700, letterSpacing: -0.4 }}>
            cini
          </span>
        </div>
        <p className="parent-caps" style={{ margin: 0, fontSize: 11 }}>
          PARENT SPACE
        </p>
        <h1
          style={{
            margin: '12px 0 0',
            fontSize: 34,
            lineHeight: '42px',
            fontWeight: 800,
            letterSpacing: -0.8,
            textAlign: 'center',
          }}
        >
          Small moments.
          <br />
          Closer together.
        </h1>
        <p
          style={{
            margin: 0,
            fontSize: 16,
            lineHeight: '22px',
            color: '#70727a',
            textAlign: 'center',
          }}
        >
          A calmer way to follow your baby’s everyday care, wherever you are.
        </p>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <label className="parent-field-label" htmlFor="parent-email">
            Email address
          </label>
          <div className="parent-input-wrap">
            <img src="/assets/parent/mail.svg" alt="" width={22} height={22} />
            <input
              id="parent-email"
              type="email"
              className="parent-input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
        </div>

        <div>
          <label className="parent-field-label" htmlFor="parent-password">
            Password
          </label>
          <div className="parent-input-wrap">
            <img src="/assets/parent/lock.svg" alt="" width={22} height={22} />
            <input
              id="parent-password"
              type={showPassword ? 'text' : 'password'}
              className="parent-input"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              className="staff-icon-btn"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((v) => !v)}
            >
              <img src="/assets/parent/eye.svg" alt="" width={20} height={20} />
            </button>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 6 }}>
            <button
              type="button"
              className="parent-section-link"
              onClick={() => navigate('/parent/home')}
            >
              Forgot password?
            </button>
          </div>
        </div>

        <PillButton type="submit" variant="parent-lime" size="lg">
          Sign in
        </PillButton>

        <PillButton
          variant="parent-outline"
          size="lg"
          onClick={() => {
            signInParent('Maya Morgan', 'maya.morgan@email.com');
            navigate('/parent/home');
          }}
        >
          Continue with Apple
        </PillButton>
      </form>

      <div style={{ textAlign: 'center', fontSize: 15 }}>
        <span style={{ color: '#70727a' }}>New to Cini? </span>
        <button
          type="button"
          className="parent-section-link"
          style={{ fontSize: 15 }}
          onClick={() => navigate('/parent/create-account')}
        >
          Create an account
        </button>
      </div>

      <div
        style={{
          marginTop: 'auto',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 8,
          color: '#70727a',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
          <img src="/assets/parent/shield.svg" alt="" width={18} height={18} />
          <span>Your family’s information stays private.</span>
        </div>
        <p style={{ margin: 0, fontSize: 12 }}>Privacy policy · Terms of use</p>
      </div>
    </div>
  );
}

export function ParentCreateAccountScreen() {
  const navigate = useNavigate();
  const { signInParent } = useAppState();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password && confirm && password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    signInParent(name || 'Maya Morgan', email || 'maya.morgan@email.com');
    navigate('/parent/home');
  };

  return (
    <div className="parent-theme parent-auth">
      <div style={{ textAlign: 'center' }}>
        <h1
          style={{
            margin: '12px 0 8px',
            fontSize: 34,
            lineHeight: '46px',
            fontWeight: 800,
            letterSpacing: -0.8,
          }}
        >
          Create your
          <br />
          parent space.
        </h1>
        <p style={{ margin: 0, fontSize: 15, color: '#70727a' }}>
          A little support for your everyday care.
        </p>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <label className="parent-field-label" htmlFor="create-name">
            Full name
          </label>
          <div className="parent-input-wrap">
            <img src="/assets/parent/user-field.svg" alt="" width={20} height={20} />
            <input
              id="create-name"
              type="text"
              className="parent-input"
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="parent-field-label" htmlFor="create-email">
            Email address
          </label>
          <div className="parent-input-wrap">
            <img src="/assets/parent/mail-field.svg" alt="" width={20} height={20} />
            <input
              id="create-email"
              type="email"
              className="parent-input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="parent-field-label" htmlFor="create-password">
            Password
          </label>
          <div className="parent-input-wrap">
            <img src="/assets/parent/lock-field.svg" alt="" width={20} height={20} />
            <input
              id="create-password"
              type="password"
              className="parent-input"
              placeholder="Create a password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="parent-field-label" htmlFor="create-confirm">
            Confirm password
          </label>
          <div className="parent-input-wrap">
            <img src="/assets/parent/lock-field.svg" alt="" width={20} height={20} />
            <input
              id="create-confirm"
              type="password"
              className="parent-input"
              placeholder="Re-enter your password"
              value={confirm}
              onChange={(e) => {
                setError(null);
                setConfirm(e.target.value);
              }}
            />
          </div>
        </div>

        {error && (
          <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#c2410c' }}>{error}</p>
        )}

        <div style={{ marginTop: 10 }}>
          <PillButton type="submit" variant="parent-lime" size="lg">
            Create account
          </PillButton>
        </div>
      </form>

      <p style={{ margin: '4px 0 0', fontSize: 12, lineHeight: '16px', color: '#70727a', textAlign: 'center' }}>
        By continuing, you agree to our
        <br />
        Terms of use and Privacy policy.
      </p>

      <div style={{ marginTop: 'auto', textAlign: 'center' }}>
        <button
          type="button"
          className="parent-section-link"
          style={{ fontSize: 14 }}
          onClick={() => navigate('/parent/sign-in')}
        >
          Already have an account? Sign in
        </button>
      </div>
    </div>
  );
}

