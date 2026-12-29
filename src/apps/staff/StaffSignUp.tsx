import { ROLES } from './helpers';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PillButton } from '../../components/primitives';
import { LangSwitch } from '../../components/LangSwitch';
import { useAppState } from '../../state/AppStateContext';
import type { NewStaffInput } from '../../types/cini';
import './staff.css';
import { t } from '../../i18n';


/** Anyone in the unit can open an account; it stays without a badge, and without patient data, until an admin verifies it. */
export function StaffSignUp() {
  const navigate = useNavigate();
  const { signUpStaff } = useAppState();
  const [form, setForm] = useState<NewStaffInput>({ name: '', email: '', phone: '', role: ROLES[0], password: '' });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof NewStaffInput) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const out = await signUpStaff(form);
    setBusy(false);
    if (out.ok) navigate('/staff/dashboard');
    else setError(out.error ?? 'Could not create account.');
  };

  return (
    <div className="staff-theme staff-signin">
      <div className="staff-signin__hero">
        <div className="staff-signin__badge">Smart Diaper</div>
        <h1 className="staff-signin__title">{t('Create a staff account')}</h1>
        <p className="staff-signin__desc">{t('Your account opens straight away. You then ask an administrator for your verified badge, which gives access to the babies.')}</p>
      </div>
      <LangSwitch />
      <form className="staff-form staff-sheet-form" onSubmit={submit}>
        <label className="sf-field"><span>{t('Full name')}</span><input value={form.name} onChange={set('name')} required maxLength={80} autoComplete="name" /></label>
        <label className="sf-field"><span>{t('Your role')}</span><select value={form.role} onChange={set('role')}>{ROLES.map((r) => <option key={r} value={r}>{t(r)}</option>)}</select></label>
        <label className="sf-field"><span>{t('Work email')}</span><input type="email" value={form.email} onChange={set('email')} required autoComplete="email" /></label>
        <label className="sf-field"><span>{t('Phone (optional)')}</span><input type="tel" value={form.phone} onChange={set('phone')} maxLength={30} autoComplete="tel" /></label>
        <label className="sf-field">
          <span>{t('Password')}</span>
          <input type={show ? 'text' : 'password'} value={form.password} onChange={set('password')} required minLength={10} maxLength={128} autoComplete="new-password" />
          <small>{t('10+ characters, letters and numbers')}</small>
        </label>
        <label className="sf-check"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /><span>{t('Show password')}</span></label>
        {error && <p className="sf-error" role="alert">{t(error)}</p>}
        <PillButton type="submit" variant="lime" size="lg" disabled={busy}>{busy ? t('Creating…') : t('Create my account')}</PillButton>
      </form>
      <p className="staff-signin__alt">{t('Already have an account?')}{' '}<Link to="/staff/sign-in">{t('Sign in')}</Link></p>
    </div>
  );
}
