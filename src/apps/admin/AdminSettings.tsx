// Admin settings: change your name and place, see when you became an admin.
import { useEffect, useState } from 'react';
import { api } from '../../api/client';
import type { AdminProfile } from '../../types/cini';
import { when } from './People';
import { Verified } from '../../components/Verified';
import { locale, t as tr } from '../../i18n';

export function AdminSettings({ adminId, avatar, offline, onSaved }: {
  adminId: string;
  avatar: (name: string, big?: boolean) => React.ReactNode;
  offline: boolean;
  onSaved: (p: AdminProfile) => void;
}) {
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    let live = true;
    api.fetchAdminProfile(adminId)
      .then((p) => { if (!live) return; setProfile(p); setName(p.name); setLocation(p.location); })
      .catch((e) => live && setMsg({ ok: false, text: e instanceof Error ? e.message : tr('Could not load your profile.') }));
    return () => { live = false; };
  }, [adminId]);

  if (!profile) return msg ? <p className="adm-error">{tr(msg.text)}</p> : <p className="adm-muted">{tr('Loading…')}</p>;

  const dirty = name.trim() !== profile.name || location.trim() !== profile.location;
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try {
      const p = await api.updateAdminProfile(adminId, { name, location });
      setProfile(p); setName(p.name); setLocation(p.location);
      onSaved(p);
      setMsg({ ok: true, text: tr('Saved.') });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : tr('Could not save.') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="set">
      <section className="adm-card set-hero">
        <div className="pd-cover pd-cover--admin" />
        <div className="set-id">
          {avatar(profile.name, true)}
          <div>
            <h2>{profile.name} <Verified kind="admin" size={22} /></h2>
            <p className="adm-muted">{profile.email}</p>
          </div>
          <span className="pd-tag pd-tag--admin"><Verified kind="admin" size={14} /> {tr('Verified admin')}</span>
        </div>
      </section>

      <div className="set-grid">
        <form className="adm-card adm-form set-form" onSubmit={save}>
          <h2>{tr('Profile')}</h2>
          <p className="adm-muted">{tr('This is how your name appears across the console.')}</p>
          <label>{tr('Full name')}
            <input value={name} maxLength={80} required onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </label>
          <label>{tr('Place (hospital, unit or city)')}
            <input value={location} maxLength={120} placeholder={tr('e.g. University Hospital, NICU')} onChange={(e) => setLocation(e.target.value)} />
          </label>
          <label>{tr('Email')}
            <input value={profile.email} disabled />
          </label>
          {msg && <p className={msg.ok ? 'set-ok' : 'adm-error'} role="status">{tr(msg.text)}</p>}
          <div className="adm-row">
            <button type="button" className="adm-btn adm-btn--line" disabled={!dirty || busy} onClick={() => { setName(profile.name); setLocation(profile.location); setMsg(null); }}>{tr('Cancel')}</button>
            <button type="submit" className="adm-btn adm-btn--ink" disabled={!dirty || busy || offline}>{busy ? tr('Saving…') : tr('Save changes')}</button>
          </div>
          {offline && <p className="adm-muted">{tr('You are offline. Changes can be saved when the connection is back.')}</p>}
        </form>

        <section className="adm-card set-since">
          <h2>{tr('Admin since')}</h2>
          <ul className="set-facts">
            <li><span className="set-ic">📍</span><div><small>{tr('Place')}</small><b>{profile.location || tr('Not set yet')}</b></div></li>
            <li><span className="set-ic">📅</span><div><small>{tr('Day')}</small><b>{when(profile.createdAt, false)}</b></div></li>
            <li><span className="set-ic">🕒</span><div><small>{tr('Time')}</small><b>{new Date(profile.createdAt).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })}</b></div></li>
            <li><span className="set-ic">🔐</span><div><small>{tr('Last sign-in')}</small><b>{when(profile.lastSignInAt)}</b></div></li>
          </ul>
        </section>
      </div>
    </div>
  );
}
