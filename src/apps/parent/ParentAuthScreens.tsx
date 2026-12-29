import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DEMO_ACCOUNTS } from '../../api/demo';
import { DemoAccess } from '../../components/DemoAccess';
import { PillButton } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import './parent.css';
import { t } from '../../i18n';
import { LangSwitch } from '../../components/LangSwitch';

function OrDivider() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: '#70727a', fontSize: 13 }}>
      <span style={{ flex: 1, height: 1, background: '#ecedef' }} />
      <span>{t('or')}</span>
      <span style={{ flex: 1, height: 1, background: '#ecedef' }} />
    </div>
  );
}

function SocialButtons() {
  const [note, setNote] = useState<string | null>(null);
  return (
    <>
      <OrDivider />
      <PillButton
        variant="parent-outline"
        size="lg"
        leadingIcon={<img src="/assets/parent/google.svg" alt="" width={20} height={20} />}
        onClick={() => setNote(t('Google sign-in will be available once OAuth is configured.'))}
      >
        {t('Continue with Google')}
      </PillButton>
      <PillButton
        variant="parent-outline"
        size="lg"
        leadingIcon={<img src="/assets/parent/apple.svg" alt="" width={18} height={20} />}
        onClick={() => setNote(t('Sign in with Apple will be available once it is configured.'))}
      >
        {t('Continue with Apple')}
      </PillButton>
      {note && (
        <p style={{ margin: 0, fontSize: 13, lineHeight: '19px', color: '#70727a', textAlign: 'center' }}>
          {note}
        </p>
      )}
    </>
  );
}

function PasswordInput({
  id,
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoComplete?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label className="parent-field-label" htmlFor={id}>
        {label}
      </label>
      <div className="parent-input-wrap">
        <img src="/assets/parent/lock-field.svg" alt="" width={20} height={20} />
        <input
          id={id}
          type={show ? 'text' : 'password'}
          className="parent-input"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required
          autoComplete={autoComplete}
        />
        <button
          type="button"
          className="staff-icon-btn"
          aria-label={show ? t('Hide {0}', label.toLowerCase()) : t('Show {0}', label.toLowerCase())}
          onClick={() => setShow((v) => !v)}
        >
          <img src="/assets/parent/eye.svg" alt="" width={20} height={20} />
        </button>
      </div>
    </div>
  );
}

function AuthToggle({
  mode,
  onChange,
}: {
  mode: 'signin' | 'signup';
  onChange: (mode: 'signin' | 'signup') => void;
}) {
  const base: React.CSSProperties = {
    flex: 1,
    minHeight: 44,
    borderRadius: 22,
    border: 'none',
    background: 'transparent',
    fontSize: 15,
    fontWeight: 700,
    color: '#70727a',
    cursor: 'pointer',
  };
  const active: React.CSSProperties = { background: '#ffffff', color: '#101117' };
  return (
    <div
      style={{ display: 'flex', gap: 4, padding: 4, background: '#ecedef', borderRadius: 26 }}
      role="tablist"
      aria-label={t('Sign in or create account')}
    >
      <button
        type="button"
        role="tab"
        aria-selected={mode === 'signin'}
        style={{ ...base, ...(mode === 'signin' ? active : {}) }}
        onClick={() => onChange('signin')}
      >
        {t('Sign in')}
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={mode === 'signup'}
        style={{ ...base, ...(mode === 'signup' ? active : {}) }}
        onClick={() => onChange('signup')}
      >
        {t('Create account')}
      </button>
    </div>
  );
}

function ParentAuthScreen({ initialMode }: { initialMode: 'signin' | 'signup' }) {
  const navigate = useNavigate();
  const { signInParent, signUpParent } = useAppState();
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [name, setName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (m: 'signin' | 'signup') => {
    setMode(m);
    setError(null);
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const ok = await signInParent(email, password);
    setSubmitting(false);
    if (ok) {
      navigate('/parent/home');
    } else {
      setError(t('Invalid email or password.'));
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (signupPassword.length < 10 || !/[A-Za-z]/.test(signupPassword) || !/[0-9]/.test(signupPassword)) {
      setError(t('Password must be at least 10 characters and contain letters and numbers.'));
      return;
    }
    if (signupPassword !== confirm) {
      setError(t('Passwords do not match.'));
      return;
    }
    setSubmitting(true);
    const res = await signUpParent(name, signupEmail, signupPassword);
    setSubmitting(false);
    if (res.ok) {
      navigate('/parent/home');
    } else {
      setError(res.error ?? t('Could not create account.'));
    }
  };

  const handleDemoSignIn = async () => {
    setError(null);
    setSubmitting(true);
    const ok = await signInParent(DEMO_ACCOUNTS.parent.email, DEMO_ACCOUNTS.parent.password);
    setSubmitting(false);
    if (ok) {
      navigate('/parent/home');
    } else {
      setError(t('Could not open the demo family. Reset the sample data and try again.'));
    }
  };

  return (
    <div className="parent-theme parent-auth">
      <div className="parent-auth__brand" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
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
            Smart Diaper
          </span>
        </div>
        <p className="parent-caps" style={{ margin: 0, fontSize: 11 }}>
          {t('PARENT SPACE')}
        </p>
      </div>

      <LangSwitch />

      <AuthToggle mode={mode} onChange={switchMode} />

      {mode === 'signin' && (
        <DemoAccess role="parent" onUseDemo={handleDemoSignIn} busy={submitting} />
      )}

      {mode === 'signin' ? (
        <form onSubmit={handleSignIn} style={{ display: 'flex', flexDirection: 'column', gap: 14, flex: 1 }}>
          <div style={{ textAlign: 'center', marginTop: 2 }}>
            <h1
              style={{
                margin: 0,
                fontSize: 30,
                lineHeight: '40px',
                fontWeight: 800,
                letterSpacing: -0.8,
              }}
            >
              {t('Small moments.')}
              <br />
              {t('Closer together.')}
            </h1>
            <p style={{ margin: '10px 0 0', fontSize: 15, lineHeight: '22px', color: '#70727a' }}>
              {t('A calmer way to follow your baby’s everyday care.')}
            </p>
          </div>

          <div>
            <label className="parent-field-label" htmlFor="parent-email">
              {t('Email address')}
            </label>
            <div className="parent-input-wrap">
              <img src="/assets/parent/mail.svg" alt="" width={22} height={22} />
              <input
                id="parent-email"
                type="email"
                className="parent-input"
                placeholder={t('you@example.com')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>
          </div>

          <div>
            <label className="parent-field-label" htmlFor="parent-password">
              {t('Password')}
            </label>
            <div className="parent-input-wrap">
              <img src="/assets/parent/lock.svg" alt="" width={22} height={22} />
              <input
                id="parent-password"
                type={showPassword ? 'text' : 'password'}
                className="parent-input"
                placeholder={t('Enter your password')}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
              <button
                type="button"
                className="staff-icon-btn"
                aria-label={showPassword ? t('Hide password') : t('Show password')}
                onClick={() => setShowPassword((v) => !v)}
              >
                <img src="/assets/parent/eye.svg" alt="" width={20} height={20} />
              </button>
            </div>
          </div>

          {error && (
            <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#c2410c' }}>{t(error)}</p>
          )}

          <PillButton type="submit" variant="parent-lime" size="lg" disabled={submitting}>
            {submitting ? t('Signing in…') : t('Sign in')}
          </PillButton>

          <SocialButtons />

          <div style={{ textAlign: 'center', fontSize: 15 }}>
            <span style={{ color: '#70727a' }}>{t('New to Smart Diaper?')}{' '}</span>
            <button type="button" className="parent-section-link" style={{ fontSize: 15 }} onClick={() => switchMode('signup')}>
              {t('Create an account')}
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleSignUp} style={{ display: 'flex', flexDirection: 'column', gap: 14, flex: 1 }}>
          <div style={{ textAlign: 'center', marginTop: 2 }}>
            <h1
              style={{
                margin: 0,
                fontSize: 30,
                lineHeight: '40px',
                fontWeight: 800,
                letterSpacing: -0.8,
              }}
            >
              {t('Create your')}
              <br />
              {t('parent space.')}
            </h1>
            <p style={{ margin: '10px 0 0', fontSize: 15, color: '#70727a' }}>
              {t('A little support for your everyday care.')}
            </p>
          </div>

          <div>
            <label className="parent-field-label" htmlFor="create-name">
              {t('Full name')}
            </label>
            <div className="parent-input-wrap">
              <img src="/assets/parent/user-field.svg" alt="" width={20} height={20} />
              <input
                id="create-name"
                type="text"
                className="parent-input"
                placeholder={t('Your name')}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoComplete="name"
              />
            </div>
          </div>

          <div>
            <label className="parent-field-label" htmlFor="create-email">
              {t('Email address')}
            </label>
            <div className="parent-input-wrap">
              <img src="/assets/parent/mail-field.svg" alt="" width={20} height={20} />
              <input
                id="create-email"
                type="email"
                className="parent-input"
                placeholder={t('you@example.com')}
                value={signupEmail}
                onChange={(e) => setSignupEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>
          </div>

          <PasswordInput
            id="create-password"
            label={t('Password')}
            value={signupPassword}
            onChange={setSignupPassword}
            placeholder={t('10+ characters, letters and numbers')}
            autoComplete="new-password"
          />

          <PasswordInput
            id="create-confirm"
            label={t('Confirm password')}
            value={confirm}
            onChange={(v) => {
              setError(null);
              setConfirm(v);
            }}
            placeholder={t('Re-enter your password')}
            autoComplete="new-password"
          />

          {error && (
            <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#c2410c' }}>{t(error)}</p>
          )}

          <PillButton type="submit" variant="parent-lime" size="lg" disabled={submitting}>
            {submitting ? t('Creating…') : t('Create account')}
          </PillButton>

          <SocialButtons />

          <p style={{ margin: 0, fontSize: 12, lineHeight: '16px', color: '#70727a', textAlign: 'center' }}>
            {t('By continuing, you agree to our Terms of use and Privacy policy.')}
          </p>

          <div style={{ textAlign: 'center' }}>
            <button type="button" className="parent-section-link" style={{ fontSize: 14 }} onClick={() => switchMode('signin')}>
              {t('Already have an account? Sign in')}
            </button>
          </div>
        </form>
      )}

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
          <span>{t('Your family’s information stays private.')}</span>
        </div>
        <p style={{ margin: 0, fontSize: 12 }}>{t('Privacy policy · Terms of use')}</p>
      </div>
    </div>
  );
}

export function ParentSignInScreen() {
  return <ParentAuthScreen initialMode="signin" />;
}

export function ParentCreateAccountScreen() {
  return <ParentAuthScreen initialMode="signup" />;
}
