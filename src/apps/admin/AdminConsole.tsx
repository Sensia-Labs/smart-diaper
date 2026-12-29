import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api } from '../../api/client';
import type { AdminOverview, AdminStaffRow, NewStaffInput } from '../../types/cini';
import { loadAdmin, saveAdmin } from './adminSession';
import './admin.css';
import { t } from '../../i18n';
import { LangSwitch } from '../../components/LangSwitch';

type Tab = 'overview' | 'staff' | 'babies' | 'parents';
type Dialog =
  | { kind: 'add-staff' }
  | { kind: 'assign'; staff: AdminStaffRow }
  | { kind: 'remove'; staff: AdminStaffRow }
  | { kind: 'add-baby' }
  | null;

const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'staff', label: 'Staff' },
  { id: 'babies', label: 'NICU babies' },
  { id: 'parents', label: 'Parent accounts' },
];

export function AdminConsole() {
  const navigate = useNavigate();
  const [admin] = useState(loadAdmin);
  const [tab, setTab] = useState<Tab>('overview');
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);

  const refresh = useCallback(async () => {
    if (!admin) return;
    try {
      setData(await api.fetchAdminOverview(admin.id));
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : t('Could not load data.'));
    }
  }, [admin]);

  useEffect(() => { void refresh(); }, [refresh]);

  const staffName = useMemo(() => {
    const map = new Map<string, string>();
    data?.staff.forEach((s) => map.set(s.id, s.name));
    return (id: string) => map.get(id) ?? id;
  }, [data]);

  if (!admin) return <Navigate to="/admin/sign-in" replace />;

  const signOut = () => { saveAdmin(null); navigate('/admin/sign-in'); };
  const unassigned = data?.babies.filter((b) => b.authorizedStaffIds.length === 0) ?? [];
  const activeAlerts = data?.babies.reduce((n, b) => n + b.activeAlerts, 0) ?? 0;

  return (
    <div className="adm">
      <aside className="adm-side">
        <div className="adm-brand"><b>Smart Diaper</b><span>{t('admin')}</span></div>
        <nav className="adm-nav" aria-label={t('Admin sections')}>
          {TABS.map((item) => (
            <button key={item.id} type="button" className={tab === item.id ? 'is-active' : ''} onClick={() => setTab(item.id)}>
              {t(item.label)}
            </button>
          ))}
        </nav>
        <LangSwitch />
        <div className="adm-me">
          <div><b>{admin.name}</b><small>{admin.email}</small></div>
          <button type="button" className="adm-link" onClick={signOut}>{t('Sign out')}</button>
        </div>
        <p className="adm-version">{t('Version {0}', __APP_VERSION__)}</p>
      </aside>

      <main className="adm-main">
        <header className="adm-head">
          <h1>{t(TABS.find((item) => item.id === tab)?.label ?? '')}</h1>
          {tab === 'staff' && <button type="button" className="adm-btn adm-btn--lime" onClick={() => setDialog({ kind: 'add-staff' })}>{t('Add staff member')}</button>}
          {tab === 'babies' && <button type="button" className="adm-btn adm-btn--lime" onClick={() => setDialog({ kind: 'add-baby' })}>{t('Add NICU baby')}</button>}
        </header>

        {loadError && <p className="adm-error" role="alert">{t(loadError)} <button type="button" className="adm-link" onClick={refresh}>{t('Try again')}</button></p>}
        {!data && !loadError && <p className="adm-muted">{t('Loading…')}</p>}

        {data && tab === 'overview' && (
          <>
            <div className="adm-stats">
              <Stat label={t('Staff accounts')} value={data.staff.length} />
              <Stat label={t('NICU babies')} value={data.babies.length} />
              <Stat label={t('Parent accounts')} value={data.parents.length} />
              <Stat label={t('Active alerts')} value={activeAlerts} tone={activeAlerts ? 'warn' : undefined} />
            </div>
            <section className="adm-card">
              <h2>{t('Babies with no assigned staff')}</h2>
              {unassigned.length === 0 ? (
                <p className="adm-muted">{t('Every NICU baby has at least one authorized staff member.')}</p>
              ) : (
                <ul className="adm-list">
                  {unassigned.map((b) => (
                    <li key={b.id}><span className="adm-mono">{b.id}</span><button type="button" className="adm-link" onClick={() => setTab('staff')}>{t('Assign staff')}</button></li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}

        {data && tab === 'staff' && (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th>{t('Name')}</th><th>{t('Role')}</th><th>{t('Contact')}</th><th>{t('Babies')}</th><th /></tr></thead>
              <tbody>
                {data.staff.map((s) => (
                  <tr key={s.id}>
                    <td><b>{s.name}</b></td>
                    <td>{t(s.role)}</td>
                    <td>{s.email}<br /><small>{s.phone || '—'}</small></td>
                    <td>{s.babyIds.length ? s.babyIds.map((id) => <span key={id} className="adm-chip">{id}</span>) : <span className="adm-muted">{t('None')}</span>}</td>
                    <td className="adm-actions">
                      <button type="button" className="adm-btn adm-btn--line" onClick={() => setDialog({ kind: 'assign', staff: s })}>{t('Assign babies')}</button>
                      <button type="button" className="adm-link adm-link--danger" onClick={() => setDialog({ kind: 'remove', staff: s })}>{t('Remove')}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {data && tab === 'babies' && (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th>{t('Baby ID')}</th><th>{t('Gestational age')}</th><th>{t('Authorized staff')}</th><th>{t('Diaper sensor')}</th><th>{t('Alerts')}</th></tr></thead>
              <tbody>
                {data.babies.map((b) => (
                  <tr key={b.id}>
                    <td className="adm-mono">{b.id}</td>
                    <td>{t('{0}w + {1}d', b.gestationalAge.weeks, b.gestationalAge.days)}</td>
                    <td>{b.authorizedStaffIds.length ? b.authorizedStaffIds.map(staffName).join(', ') : <span className="adm-warn">{t('No staff')}</span>}</td>
                    <td>{b.diaperId ? <>{b.diaperId} · {b.diaperConnected ? t('connected') : <span className="adm-warn">{t('offline')}</span>}</> : <span className="adm-muted">{t('Not paired')}</span>}</td>
                    <td>{b.activeAlerts ? <span className="adm-warn">{t('{0} active', b.activeAlerts)}</span> : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {data && tab === 'parents' && (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th>{t('Name')}</th><th>{t('Email')}</th><th>{t('Babies')}</th></tr></thead>
              <tbody>
                {data.parents.map((p) => (
                  <tr key={p.id}><td><b>{p.name}</b></td><td>{p.email}</td><td>{p.babyCount}</td></tr>
                ))}
              </tbody>
            </table>
            <p className="adm-muted adm-note">{t('Parents manage their own family data. Admins can see accounts but not their care logs.')}</p>
          </div>
        )}
      </main>

      {dialog && data && (
        <div className="adm-backdrop" role="dialog" aria-modal="true" onClick={() => setDialog(null)}>
          <div className="adm-dialog" onClick={(e) => e.stopPropagation()}>
            {dialog.kind === 'add-staff' && <AddStaff adminId={admin.id} onDone={async () => { setDialog(null); await refresh(); }} onCancel={() => setDialog(null)} />}
            {dialog.kind === 'add-baby' && <AddBaby adminId={admin.id} onDone={async () => { setDialog(null); await refresh(); }} onCancel={() => setDialog(null)} />}
            {dialog.kind === 'assign' && (
              <AssignBabies adminId={admin.id} staff={dialog.staff} babyIds={data.babies.map((b) => b.id)}
                onDone={async () => { setDialog(null); await refresh(); }} onCancel={() => setDialog(null)} />
            )}
            {dialog.kind === 'remove' && (
              <RemoveStaff adminId={admin.id} staff={dialog.staff} onDone={async () => { setDialog(null); await refresh(); }} onCancel={() => setDialog(null)} />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone?: 'warn' }) {
  return (
    <div className={`adm-stat${tone ? ` adm-stat--${tone}` : ''}`}>
      <b>{value}</b>
      <span>{label}</span>
    </div>
  );
}

interface FormProps { adminId: string; onDone: () => void | Promise<void>; onCancel: () => void }

function useSubmit(onDone: FormProps['onDone']) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      await onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Something went wrong.'));
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run };
}

function AddStaff({ adminId, onDone, onCancel }: FormProps) {
  const [form, setForm] = useState<NewStaffInput>({ name: '', email: '', phone: '', role: 'NICU Nurse', password: '' });
  const { busy, error, run } = useSubmit(onDone);
  const set = (k: keyof NewStaffInput) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });
  return (
    <form className="adm-form" onSubmit={(e) => { e.preventDefault(); void run(() => api.adminCreateStaff(adminId, form)); }}>
      <h2>{t('Add staff member')}</h2>
      <label>{t('Full name')}<input value={form.name} onChange={set('name')} required /></label>
      <label>{t('Work email')}<input type="email" value={form.email} onChange={set('email')} required /></label>
      <label>{t('Phone (optional)')}<input value={form.phone} onChange={set('phone')} /></label>
      <label>{t('Role')}<input value={form.role} onChange={set('role')} /></label>
      <label>{t('Temporary password')}<input type="text" value={form.password} onChange={set('password')} minLength={8} required placeholder={t('At least 8 characters')} /></label>
      {error && <p className="adm-error" role="alert">{t(error)}</p>}
      <div className="adm-row">
        <button type="button" className="adm-btn adm-btn--line" onClick={onCancel}>{t('Cancel')}</button>
        <button type="submit" className="adm-btn adm-btn--ink" disabled={busy}>{busy ? t('Saving…') : t('Create account')}</button>
      </div>
    </form>
  );
}

function AddBaby({ adminId, onDone, onCancel }: FormProps) {
  const [id, setId] = useState('');
  const [weeks, setWeeks] = useState('32');
  const [days, setDays] = useState('0');
  const { busy, error, run } = useSubmit(onDone);
  return (
    <form className="adm-form" onSubmit={(e) => { e.preventDefault(); void run(() => api.adminCreateBaby(adminId, { id, weeks: Number(weeks), days: Number(days) })); }}>
      <h2>{t('Add NICU baby')}</h2>
      <label>{t('Baby ID')}<input value={id} onChange={(e) => setId(e.target.value)} required placeholder={t('NICU-B12-450')} /></label>
      <div className="adm-row">
        <label>{t('Weeks')}<input type="number" min={20} max={45} value={weeks} onChange={(e) => setWeeks(e.target.value)} required /></label>
        <label>{t('Days')}<input type="number" min={0} max={6} value={days} onChange={(e) => setDays(e.target.value)} required /></label>
      </div>
      {error && <p className="adm-error" role="alert">{t(error)}</p>}
      <div className="adm-row">
        <button type="button" className="adm-btn adm-btn--line" onClick={onCancel}>{t('Cancel')}</button>
        <button type="submit" className="adm-btn adm-btn--ink" disabled={busy}>{busy ? t('Saving…') : t('Add baby')}</button>
      </div>
    </form>
  );
}

function AssignBabies({ adminId, staff, babyIds, onDone, onCancel }: FormProps & { staff: AdminStaffRow; babyIds: string[] }) {
  const [picked, setPicked] = useState<Set<string>>(new Set(staff.babyIds));
  const { busy, error, run } = useSubmit(onDone);
  const toggle = (id: string) => {
    const next = new Set(picked);
    if (next.has(id)) next.delete(id); else next.add(id);
    setPicked(next);
  };
  return (
    <form className="adm-form" onSubmit={(e) => { e.preventDefault(); void run(() => api.adminSetStaffBabies(adminId, staff.id, [...picked])); }}>
      <h2>{t('Babies for {0}', staff.name)}</h2>
      <p className="adm-muted">{t('{0} will only see the babies you tick.', staff.name)}</p>
      <div className="adm-checks">
        {babyIds.length === 0 && <p className="adm-muted">{t('No NICU babies yet. Add one first.')}</p>}
        {babyIds.map((id) => (
          <label key={id} className="adm-check"><input type="checkbox" checked={picked.has(id)} onChange={() => toggle(id)} /><span className="adm-mono">{id}</span></label>
        ))}
      </div>
      {error && <p className="adm-error" role="alert">{t(error)}</p>}
      <div className="adm-row">
        <button type="button" className="adm-btn adm-btn--line" onClick={onCancel}>{t('Cancel')}</button>
        <button type="submit" className="adm-btn adm-btn--ink" disabled={busy}>{busy ? t('Saving…') : t('Save')}</button>
      </div>
    </form>
  );
}

function RemoveStaff({ adminId, staff, onDone, onCancel }: FormProps & { staff: AdminStaffRow }) {
  const { busy, error, run } = useSubmit(onDone);
  return (
    <div className="adm-form">
      <h2>{t('Remove {0}?', staff.name)}</h2>
      <p className="adm-muted">{t('Their account is deleted and they lose access to all babies. Care records they saved stay in the history.')}</p>
      {error && <p className="adm-error" role="alert">{t(error)}</p>}
      <div className="adm-row">
        <button type="button" className="adm-btn adm-btn--line" onClick={onCancel}>{t('Cancel')}</button>
        <button type="button" className="adm-btn adm-btn--danger" disabled={busy} onClick={() => void run(() => api.adminDeleteStaff(adminId, staff.id))}>{busy ? t('Removing…') : t('Remove account')}</button>
      </div>
    </div>
  );
}
