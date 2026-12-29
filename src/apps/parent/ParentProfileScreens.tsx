import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, PillButton } from '../../components/primitives';
import { isDemoMode } from '../../api/client';
import { useAppState } from '../../state/AppStateContext';
import { ParentShell } from './ParentShell';
import { BabyDeviceCard } from './BabyDeviceCard';
import { locale, t } from '../../i18n';
import { LangSwitch } from '../../components/LangSwitch';

export function ParentProfileScreen() {
  const navigate = useNavigate();
  const { parentAccount, parentBabies, signOutParent } = useAppState();
  const [infoSheet, setInfoSheet] = useState<string | null>(null);

  return (
    <ParentShell activeTab="profile">
      <div>
        <h1 className="parent-greeting">{t('My family')}</h1>
        <p className="parent-subtitle">{t('Your space, your people, your preferences.')}</p>
      </div>

      {/* Parent account card */}
      <Card variant="parent-lime">
        <div style={{ padding: 20, display: 'flex', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 24, lineHeight: '34px', fontWeight: 700, letterSpacing: -0.4 }}>
              {parentAccount?.name ?? t('Parent')}
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: 14, color: '#101117' }}>
              {t(parentAccount?.role ?? 'Parent')} · {parentAccount?.email ?? ''}
            </p>
            {parentAccount?.createdAt && (
              <p style={{ margin: '8px 0 0', fontSize: 13, color: '#3c4214' }}>
                {t('Member since {0}', new Date(parentAccount.createdAt).toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}
              </p>
            )}
          </div>
          <button
            type="button"
            className="parent-section-link"
            style={{ alignSelf: 'flex-start', fontSize: 14 }}
            onClick={() => navigate('/parent/edit-profile')}
          >
            {t('Edit')}
          </button>
        </div>
      </Card>

      <p className="parent-caps parent-caps--muted" style={{ marginBottom: -8 }}>
        {t('YOUR FAMILY')}
      </p>

      <Card variant="parent">
        {parentBabies.length > 0 ? parentBabies.map((baby) => (
          <button
            key={baby.id}
            type="button"
            className="parent-list-row"
            style={{ padding: 16 }}
            onClick={() =>
              setInfoSheet(t('{0} · {1} months{2}.', baby.name, baby.ageMonths, baby.birthDateLabel ? ` (${t(baby.birthDateLabel)})` : ''))
            }
          >
            <span className="parent-chip-44 parent-chip-44--peach">
              <img src="/assets/parent/heart-sage.svg" alt="" width={22} height={22} />
            </span>
            <span style={{ flex: 1 }}>
              <span className="parent-list-row__title" style={{ display: 'block', fontSize: 17 }}>
                {t('{0}’s profile', baby.name)}
              </span>
              <span className="parent-list-row__sub" style={{ display: 'block' }}>
                {t(baby.ageSubtitle || baby.birthDateLabel || 'Your little one')}
              </span>
            </span>
            <img src="/assets/parent/chev-profile.svg" alt="" width={18} height={18} />
          </button>
        )) : (
          <button
            type="button"
            className="parent-list-row"
            style={{ padding: 16 }}
            onClick={() => navigate('/parent/home')}
          >
            <span className="parent-chip-44 parent-chip-44--peach">
              <img src="/assets/parent/heart-sage.svg" alt="" width={22} height={22} />
            </span>
            <span style={{ flex: 1 }}>
              <span className="parent-list-row__title" style={{ display: 'block', fontSize: 17 }}>
                {t('Add a baby')}
              </span>
              <span className="parent-list-row__sub" style={{ display: 'block' }}>
                {t('No baby profile yet — add one from Home.')}
              </span>
            </span>
            <img src="/assets/parent/chev-profile.svg" alt="" width={18} height={18} />
          </button>
        )}
      </Card>

      {parentBabies.length > 0 && (
        <>
          <p className="parent-caps parent-caps--muted" style={{ marginBottom: -8 }}>
            {t('DEVICES · ONE PER CHILD')}
          </p>
          {parentBabies.map((b) => <BabyDeviceCard key={b.id} baby={b} />)}
        </>
      )}

      {/* Family settings */}
      <Card variant="parent">
        <div>
          <button
            type="button"
            className="parent-list-row"
            style={{ padding: '14px 16px' }}
            onClick={() => navigate('/parent/caregivers')}
          >
            <img src="/assets/parent/users.svg" alt="" width={22} height={22} />
            <span style={{ flex: 1 }}>
              <span className="parent-list-row__title" style={{ display: 'block', fontSize: 15 }}>
                {t('Shared caregivers')}
              </span>
              <span className="parent-list-row__sub" style={{ display: 'block' }}>
                {parentAccount?.sharedCaregivers?.replace(/\(([^)]*)\)/g, (_, rel) => `(${t(rel)})`) || t('None added yet')}
              </span>
            </span>
            <img src="/assets/parent/chev-profile.svg" alt="" width={18} height={18} />
          </button>
          <div style={{ height: 1, background: '#ecedef', marginLeft: 54, marginRight: 16 }} />

          <button
            type="button"
            className="parent-list-row"
            style={{ padding: '14px 16px' }}
            onClick={() => navigate('/parent/updates')}
          >
            <img src="/assets/parent/bell-settings.svg" alt="" width={22} height={22} />
            <span style={{ flex: 1 }}>
              <span className="parent-list-row__title" style={{ display: 'block', fontSize: 15 }}>
                {t('Notification preferences')}
              </span>
              <span className="parent-list-row__sub" style={{ display: 'block' }}>
                {t('Reminders and quiet hours')}
              </span>
            </span>
            <img src="/assets/parent/chev-profile.svg" alt="" width={18} height={18} />
          </button>
        </div>
      </Card>

      <Card variant="parent">
        <div style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <span style={{ fontSize: 15, fontWeight: 700 }}>{t('Language')}</span>
          <LangSwitch />
        </div>
      </Card>

      {/* Privacy & Support */}
      <Card variant="parent">
        <div>
          <button
            type="button"
            className="parent-list-row"
            style={{ padding: '16px' }}
            onClick={() =>
              setInfoSheet(
                isDemoMode
                  ? t('In this browser demo, your sample family data is stored only in this browser and is never sent to a server. A production deployment would add encrypted server-side storage.')
                  : t('Your family data is sent over an encrypted connection and stored on our server. Only you can see your care journal. Administrators can see your contact details, your babies’ names and birth dates, and your shared caregivers.'),
              )
            }
          >
            <img src="/assets/parent/shield-settings.svg" alt="" width={20} height={20} />
            <span style={{ flex: 1, fontSize: 15, fontWeight: 500 }}>{t('Privacy & security')}</span>
            <img src="/assets/parent/chev-profile.svg" alt="" width={18} height={18} />
          </button>
          <div style={{ height: 1, background: '#ecedef', marginLeft: 54, marginRight: 16 }} />
          <button
            type="button"
            className="parent-list-row"
            style={{ padding: '16px' }}
            onClick={() =>
              setInfoSheet(
                isDemoMode
                  ? t('Sensor updates support everyday care routines and are not a diagnosis. In this demo, use “Reset sample data” on the sign-in page to start over.')
                  : t('Sensor updates support everyday care routines and are not a diagnosis. If you are worried about your baby, contact a health professional.'),
              )
            }
          >
            <img src="/assets/parent/help.svg" alt="" width={20} height={20} />
            <span style={{ flex: 1, fontSize: 15, fontWeight: 500 }}>{t('Help & support')}</span>
            <img src="/assets/parent/chev-profile.svg" alt="" width={18} height={18} />
          </button>
        </div>
      </Card>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <button
          type="button"
          className="parent-skip-btn"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 12, paddingLeft: 4 }}
          onClick={() => {
            signOutParent();
            navigate('/parent/sign-in');
          }}
        >
          <img src="/assets/parent/logout.svg" alt="" width={20} height={20} />
          <span style={{ fontSize: 15, color: '#70727a' }}>{t('Sign out')}</span>
        </button>
      </div>

      <p style={{ margin: 0, fontSize: 11, color: '#70727a' }}>{t('Smart Diaper for parents · Version {0}', __APP_VERSION__)}</p>

      {infoSheet && (
        <div
          className="sheet-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setInfoSheet(null)}
        >
          <div className="care-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="care-sheet__handle" />
            <h2 className="care-sheet__title" style={{ fontSize: 20 }}>
              {t('Family Space')}
            </h2>
            <p className="care-sheet__helper">{infoSheet}</p>
            <PillButton variant="parent-lime" onClick={() => setInfoSheet(null)}>
              {t('Close')}
            </PillButton>
          </div>
        </div>
      )}
    </ParentShell>
  );
}

export function EditParentProfileScreen() {
  const navigate = useNavigate();
  const { parentAccount, updateParentAccount } = useAppState();
  const [name, setName] = useState(parentAccount?.name ?? '');
  const [email, setEmail] = useState(parentAccount?.email ?? '');
  const [phone, setPhone] = useState(parentAccount?.phone ?? '');
  const [role, setRole] = useState(parentAccount?.role ?? 'Parent');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError(t('Please enter your name.'));
      return;
    }
    if (!email.trim().includes('@')) {
      setError(t('Please enter a valid email address.'));
      return;
    }
    setSaving(true);
    const res = await updateParentAccount({ name, email, phone, role });
    setSaving(false);
    if (res.ok) navigate('/parent/profile');
    else setError(res.error ?? t('Could not save your profile.'));
  };

  return (
    <div className="parent-theme parent-auth">
      <div className="parent-back-row">
        <button
          type="button"
          className="parent-icon-circle"
          aria-label={t('Back to profile')}
          onClick={() => navigate('/parent/profile')}
        >
          <img src="/assets/parent/back.svg" alt="" width={20} height={20} />
        </button>
        <h1 className="parent-back-row__title">{t('Edit profile')}</h1>
        <span style={{ width: 48 }} aria-hidden="true" />
      </div>

      <p style={{ margin: 0, fontSize: 15, color: '#70727a' }}>
        {t('Keep your parent space up to date.')}
      </p>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18, flex: 1 }}>
        <div>
          <label className="parent-field-label" htmlFor="edit-name">
            {t('Full name')}
          </label>
          <div className="parent-input-wrap">
            <input
              id="edit-name"
              type="text"
              className="parent-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="parent-field-label" htmlFor="edit-email">
            {t('Email address')}
          </label>
          <div className="parent-input-wrap">
            <input
              id="edit-email"
              type="email"
              className="parent-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="parent-field-label" htmlFor="edit-phone">
            {t('Phone number')}
          </label>
          <div className="parent-input-wrap">
            <input
              id="edit-phone"
              type="tel"
              className="parent-input"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="parent-field-label" htmlFor="edit-role">
            {t('Your role')}
          </label>
          <div className="parent-input-wrap">
            <select
              id="edit-role"
              className="parent-input"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="Parent">{t('Parent')}</option>
              <option value="Guardian">{t('Guardian')}</option>
              <option value="Caregiver">{t('Caregiver')}</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, color: '#70727a', fontSize: 13 }}>
          <img src="/assets/parent/shield-edit.svg" alt="" width={20} height={20} />
          <span>
            {t('Your contact information is private.')}
            <br />
            {t('You choose what to share with caregivers.')}
          </span>
        </div>

        <div style={{ marginTop: 'auto' }}>
          {error && (
            <p role="alert" style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#c2410c' }}>{t(error)}</p>
          )}
          <PillButton type="submit" variant="parent-lime" size="lg" disabled={saving}>
            {t('Save changes')}
          </PillButton>
        </div>
      </form>
    </div>
  );
}
