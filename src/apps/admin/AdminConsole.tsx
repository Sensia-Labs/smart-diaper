import { useCallback, useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api, signOutSession } from '../../api/client';
import type { AdminOverview, AdminStaffRow } from '../../types/cini';
import { loadAdmin, saveAdmin } from './adminSession';
import { LiveDashboard } from './LiveDashboard';
import { Statistics } from './Statistics';
import { Requests } from './Requests';
import { Verified } from '../../components/Verified';
import { clearCache, readCache, useOnline, writeCache } from './offline';
import { PersonDrawer, STAFF_STATUS, type Person } from './People';
import { AdminSettings } from './AdminSettings';
import { Logo } from '../../landing/Logo';
import { LangSwitch } from '../../components/LangSwitch';
import { locale, t as tr } from '../../i18n';
import './admin.css';

type Tab = 'overview' | 'stats' | 'requests' | 'staff' | 'parents' | 'settings';
type Dialog =
  | { kind: 'assign'; staff: AdminStaffRow }
  | { kind: 'remove'; staff: AdminStaffRow }
  | { kind: 'revoke'; staff: AdminStaffRow }
  | null;

const ICONS: Record<Tab, string> = {
  overview: 'M3 13h8V3H3v10Zm0 8h8v-6H3v6Zm10 0h8V11h-8v10Zm0-18v6h8V3h-8Z',
  stats: 'M4 20V10h4v10H4Zm6 0V4h4v16h-4Zm6 0v-7h4v7h-4Z',
  requests: 'M12 1.8l2.3 1.7 2.9-.2 1 2.7 2.5 1.6-.6 2.8 1.3 2.5-1.8 2.2.1 2.9-2.8.8-1.5 2.5-2.8-.7L12 22.4l-2.2-1.8-2.8.7-1.5-2.5-2.8-.8.1-2.9L1 12.9l1.3-2.5-.6-2.8L4.200 6l1-2.700 2.900.2L12 1.800Zm-1.200 13.900 6-6.300-1.400-1.400-4.600 4.800-2.300-2.200-1.400 1.400 3.700 3.700Z',
  staff: 'M16 11a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm-8 0a3 3 0 1 0-3-3 3 3 0 0 0 3 3Zm0 2c-2.7 0-6 1.3-6 3.5V19h6v-2.5c0-1.2.5-2.3 1.5-3.2A9 9 0 0 0 8 13Zm8 0c-3 0-7 1.5-7 4v2h14v-2c0-2.5-4-4-7-4Z',
  settings: 'M19.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 0 0-1.7-1L15 3h-4l-.4 2.6a7.4 7.4 0 0 0-1.7 1l-2.5-1-2 3.5L6.5 11a7.5 7.5 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.4 7.4 0 0 0 1.7 1L11 21h4l.4-2.6a7.4 7.4 0 0 0 1.7-1l2.5 1 2-3.5L19.4 13ZM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z',
  parents: 'M12 21s-7-4.4-9.3-8.6C1 9.2 3 5 6.7 5c2 0 3.3 1 4.3 2.4h2C14 6 15.3 5 17.3 5 21 5 23 9.2 21.3 12.4 19 16.6 12 21 12 21Z',
};

const TABS: { id: Tab; label: string; sub: string }[] = [
  { id: 'overview', label: 'Live dashboard', sub: 'What is happening in the unit right now.' },
  { id: 'stats', label: 'Statistics', sub: 'All the figures of the hospital: alerts, care, sensors, staff and families.' },
  { id: 'requests', label: 'Verification requests', sub: 'Staff who created an account and ask for their verified badge.' },
  { id: 'staff', label: 'Staff', sub: 'Every staff account, verified or not.' },
  { id: 'parents', label: 'Parent accounts', sub: 'Families using the parent app.' },
  { id: 'settings', label: 'Settings', sub: 'Your admin profile.' },
];

const initials = (name: string) => name.split(/\s+/).map((w) => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();
function Icon({ d }: { d: string }) {
  return <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden><path d={d} fill="currentColor" /></svg>;
}
function Avatar({ name, big }: { name: string; big?: boolean }) {
  const hue = [...name].reduce((h, c) => h + c.charCodeAt(0), 0) % 360;
  return <span className={`adm-av${big ? ' adm-av--big' : ''}`} style={{ background: `hsl(${hue} 60% 92%)`, color: `hsl(${hue} 45% 28%)` }}>{initials(name)}</span>;
}
const avatar = (name: string, big?: boolean) => <Avatar name={name} big={big} />;

export function AdminConsole() {
  const navigate = useNavigate();
  const [admin, setAdmin] = useState(loadAdmin);
  const [person, setPerson] = useState<Person | null>(null);
  const [tab, setTabState] = useState<Tab>(() => {
    const h = window.location.hash.slice(1) as Tab;
    return TABS.some((t) => t.id === h) ? h : 'overview';
  });
  const setTab = useCallback((t: Tab) => { setTabState(t); window.history.replaceState(null, '', `#${t}`); }, []);
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [query, setQuery] = useState('');
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  const online = useOnline();

  // Show the offline copy straight away, then replace it with fresh data.
  useEffect(() => {
    if (!admin) return;
    const c = readCache(admin.id);
    if (c?.overview) setData((d) => d ?? c.overview!);
    if (c) setSavedAt(c.savedAt);
  }, [admin]);

  const refresh = useCallback(async () => {
    if (!admin) return;
    try {
      const overview = await api.fetchAdminOverview(admin.id);
      setData(overview);
      writeCache(admin.id, { overview });
      setSavedAt(new Date().toISOString());
      setStale(false);
      setLoadError(null);
    } catch (err) {
      // Session expired or revoked: wipe the offline copy and sign out.
      const status = (err as { status?: number }).status;
      if (status === 401 || status === 403) {
        clearCache(); saveAdmin(null); void signOutSession('admin'); navigate('/admin/sign-in');
        return;
      }
      const c = readCache(admin.id);
      if (c?.overview) { setStale(true); setLoadError(null); return; }
      setLoadError(err instanceof Error ? err.message : tr('Could not load data.'));
    }
  }, [admin, navigate]);

  useEffect(() => { if (online) void refresh(); }, [online, refresh]);

  useEffect(() => { void refresh(); }, [refresh]);

  // Requests arrive while the console is open; the live dashboard polls by itself.
  useEffect(() => {
    if (tab === 'overview' || !online) return;
    const timer = window.setInterval(() => { if (!document.hidden) void refresh(); }, 20_000);
    return () => window.clearInterval(timer);
  }, [tab, online, refresh]);

  if (!admin) return <Navigate to="/admin/sign-in" replace />;

  const signOut = () => { saveAdmin(null); clearCache(); void signOutSession('admin'); navigate('/admin/sign-in'); };
  const offline = !online || stale;
  const savedLabel = savedAt ? new Date(savedAt).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : null;

  const q = query.trim().toLowerCase();
  const has = (...v: (string | undefined)[]) => !q || v.some((x) => x?.toLowerCase().includes(q));
  const staff = data?.staff.filter((s) => has(s.name, s.email, s.role, s.verification.professionalId, s.verification.department, ...s.babyIds)) ?? [];
  const pending = data?.staff.filter((s) => s.verification.status === 'pending').sort((a, b) => ((a.verification.requestedAt ?? '') < (b.verification.requestedAt ?? '') ? -1 : 1)) ?? [];
  const parents = data?.parents.filter((p) => has(p.name, p.email)) ?? [];
  const counts: Record<Tab, number | undefined> = {
    overview: data?.babies.reduce((n, b) => n + (b.id.startsWith('TEST-') ? 0 : b.activeAlerts), 0) || undefined,
    settings: undefined, stats: undefined, requests: pending.length || undefined, staff: data?.staff.length, parents: data?.parents.length,
  };
  const current = TABS.find((t) => t.id === tab)!;
  const today = new Date().toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="adm">
      <aside className="adm-side">
        <div className="adm-brand"><Logo /><span className="adm-tag">{tr('Admin')}</span></div>
        <p className="adm-sec">{tr('Workspace')}</p>
        <nav className="adm-nav" aria-label={tr('Admin sections')}>
          {TABS.map((t) => (
            <button key={t.id} type="button" className={tab === t.id ? 'is-active' : ''} onClick={() => { setTab(t.id); setQuery(''); }}>
              <Icon d={ICONS[t.id]} />
              <span>{tr(t.label)}</span>
              {counts[t.id] !== undefined && <em className={t.id === 'overview' || t.id === 'requests' ? 'is-warn' : ''}>{counts[t.id]}</em>}
            </button>
          ))}
        </nav>
        <LangSwitch />
        <div className="adm-help">
          <b>{tr('Need help?')}</b>
          <p>{tr('Staff create their own account. Check who they are, then verify them from the requests tab.')}</p>
        </div>
        <div className="adm-me">
          <Avatar name={admin.name} />
          <div><b className="adm-me__name">{admin.name} <Verified kind="admin" size={14} /></b><small>{admin.email}</small></div>
          <button type="button" className="adm-icon-btn" onClick={signOut} aria-label={tr('Sign out')} title={tr('Sign out')}>
            <Icon d="M10 17v-2h4V9h-4V7h6v10h-6Zm-1-1.6L4.6 12 9 7.6 10.4 9l-2 2H14v2H8.4l2 2L9 16.4Z" />
          </button>
        </div>
        <p className="adm-version">{tr('Version {0}', __APP_VERSION__)}</p>
      </aside>

      <main className="adm-main">
        <div className="adm-top">
          <p className="adm-date">{today}</p>
          {offline && <span className="adm-offline-chip">{tr('Offline')}</span>}
          {(tab === 'staff' || tab === 'parents') && (
            <label className="adm-search">
              <Icon d="M10 2a8 8 0 0 1 6.3 12.9l5.4 5.4-1.4 1.4-5.4-5.4A8 8 0 1 1 10 2Zm0 2a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z" />
              <input type="search" placeholder={tr('Search…')} value={query} onChange={(e) => setQuery(e.target.value)} />
            </label>
          )}
        </div>
        <header className="adm-head">
          <div>
            <h1>{tr(current.label)}</h1>
            <p className="adm-sub">{tr(current.sub)}</p>
          </div>
        </header>

        {offline && data && (
          <div className="adm-offline" role="status">
            <b>{tr('You are offline.')}</b> {savedLabel ? tr('Showing the copy saved on {0}.', savedLabel) : tr('Showing the copy saved earlier.')} {tr('Changes are turned off until the connection is back.')}
            {online && <button type="button" className="adm-link" onClick={refresh}>{tr('Try again')}</button>}
          </div>
        )}
        {loadError && <p className="adm-error" role="alert">{tr(loadError)} <button type="button" className="adm-link" onClick={refresh}>{tr('Try again')}</button></p>}
        {!data && !loadError && <p className="adm-muted">{tr('Loading…')}</p>}

        {data && tab === 'overview' && (
          <LiveDashboard data={data} refresh={refresh} onAssign={() => setTab('staff')} />
        )}

        {tab === 'settings' && (
          <AdminSettings adminId={admin.id} avatar={avatar} offline={offline}
            onSaved={(p) => { const next = { id: p.id, name: p.name, email: p.email }; saveAdmin(next); setAdmin(next); }} />
        )}

        {tab === 'stats' && <Statistics adminId={admin.id} online={!offline} onRequests={() => setTab('requests')} />}

        {data && tab === 'requests' && <Requests adminId={admin.id} staff={pending} offline={offline} avatar={avatar} refresh={refresh} />}

        {data && tab === 'staff' && (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th>{tr('Name')}</th><th>{tr('Status')}</th><th>{tr('Role')}</th><th>{tr('Contact')}</th><th>{tr('Babies')}</th><th>{tr('Registered')}</th><th /></tr></thead>
              <tbody>
                {staff.map((s) => (
                  <tr key={s.id} className="adm-click" tabIndex={0} onClick={() => setPerson({ kind: 'staff', row: s })} onKeyDown={(e) => { if (e.key === 'Enter') setPerson({ kind: 'staff', row: s }); }}>
                    <td><div className="adm-person"><Avatar name={s.name} /><b>{s.name}</b>{s.verification.status === 'approved' && <Verified kind="staff" size={15} />}</div></td>
                    <td><span className={`adm-pill adm-pill--${STAFF_STATUS[s.verification.status][1]}`}>{tr(STAFF_STATUS[s.verification.status][0])}</span></td>
                    <td><span className="adm-role">{tr(s.role)}</span></td>
                    <td>{s.email}<br /><small>{s.phone || '—'}</small></td>
                    <td>{s.babyIds.length ? s.babyIds.map((id) => <span key={id} className="adm-chip">{id}</span>) : <span className="adm-pill adm-pill--mute">{tr('None')}</span>}</td>
                    <td>{s.createdAt ? new Date(s.createdAt).toLocaleDateString(locale()) : '—'}</td>
                    <td className="adm-actions" onClick={(e) => e.stopPropagation()}>
                      {s.verification.status === 'pending' && <button type="button" className="adm-btn adm-btn--line" onClick={() => setTab('requests')}>{tr('Answer')}</button>}
                      {s.verification.status === 'approved' && <button type="button" className="adm-btn adm-btn--line" disabled={offline} onClick={() => setDialog({ kind: 'assign', staff: s })}>{tr('Access to babies')}</button>}
                      <button type="button" className="adm-link adm-link--danger" disabled={offline} onClick={() => setDialog({ kind: 'remove', staff: s })}>{tr('Remove')}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {data && tab === 'parents' && (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th>{tr('Name')}</th><th>{tr('Email')}</th><th>{tr('Babies')}</th><th>{tr('Registered')}</th></tr></thead>
              <tbody>
                {parents.map((p) => (
                  <tr key={p.id} className="adm-click" tabIndex={0} onClick={() => setPerson({ kind: 'parent', row: p })} onKeyDown={(e) => { if (e.key === 'Enter') setPerson({ kind: 'parent', row: p }); }}><td><div className="adm-person"><Avatar name={p.name} /><b>{p.name}</b>{p.verifiedAt ? <Verified kind="parent" size={15} /> : <span className="adm-pill adm-pill--mute">{tr('Unverified')}</span>}</div></td><td>{p.email}</td><td>{p.babyCount}</td><td>{p.createdAt ? new Date(p.createdAt).toLocaleDateString(locale()) : '—'}</td></tr>
                ))}
              </tbody>
            </table>
            <p className="adm-muted adm-note">{tr('Parents manage their own family data. Admins can see accounts but not their care logs.')}</p>
          </div>
        )}
      </main>

      {person && (
        <PersonDrawer person={person} avatar={avatar} offline={offline} onClose={() => setPerson(null)}
          onAssign={person.kind === 'staff' ? () => { setDialog({ kind: 'assign', staff: person.row }); setPerson(null); } : undefined}
          onRemove={person.kind === 'staff' ? () => { setDialog({ kind: 'remove', staff: person.row }); setPerson(null); } : undefined}
          onRevoke={person.kind === 'staff' ? () => { setDialog({ kind: 'revoke', staff: person.row }); setPerson(null); } : undefined}
          onVerify={person.kind === 'parent' ? async (v) => {
            try {
              await api.adminSetParentVerified(admin.id, person.row.id, v);
              setPerson({ kind: 'parent', row: { ...person.row, verifiedAt: v ? new Date().toISOString() : null } });
              await refresh();
            } catch (err) { setLoadError(err instanceof Error ? err.message : tr('Could not update verification.')); }
          } : undefined} />
      )}

      {dialog && data && (
        <div className="adm-backdrop" role="dialog" aria-modal="true" onClick={() => setDialog(null)}>
          <div className="adm-dialog" onClick={(e) => e.stopPropagation()}>
            {dialog.kind === 'revoke' && <RevokeStaff adminId={admin.id} staff={dialog.staff} onDone={async () => { setDialog(null); await refresh(); }} onCancel={() => setDialog(null)} />}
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
      setError(err instanceof Error ? err.message : tr('Something went wrong.'));
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run };
}

function RevokeStaff({ adminId, staff, onDone, onCancel }: FormProps & { staff: AdminStaffRow }) {
  const [reason, setReason] = useState('');
  const { busy, error, run } = useSubmit(onDone);
  return (
    <form className="adm-form" onSubmit={(e) => { e.preventDefault(); void run(() => api.adminSetStaffVerification(adminId, staff.id, 'revoke', reason)); }}>
      <h2>{tr('Remove the verification of {0}?', staff.name)}</h2>
      <p className="adm-muted">{tr('They lose access to every baby straight away, but keep their account and can ask again.')}</p>
      <label>{tr('Reason, shown to this person')}<input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} /></label>
      {error && <p className="adm-error" role="alert">{tr(error)}</p>}
      <div className="adm-row">
        <button type="button" className="adm-btn adm-btn--line" onClick={onCancel}>{tr('Cancel')}</button>
        <button type="submit" className="adm-btn adm-btn--danger" disabled={busy}>{busy ? tr('Saving…') : tr('Remove verification')}</button>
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
      <h2>{tr('Babies for {0}', staff.name)}</h2>
      <p className="adm-muted">{tr('Care teams manage this themselves. Use it to help, for example when a baby has lost its whole team.')}</p>
      <div className="adm-checks">
        {babyIds.length === 0 && <p className="adm-muted">{tr('No NICU babies yet. Staff add them from their own space.')}</p>}
        {babyIds.map((id) => (
          <label key={id} className="adm-check"><input type="checkbox" checked={picked.has(id)} onChange={() => toggle(id)} /><span className="adm-mono">{id}</span></label>
        ))}
      </div>
      {error && <p className="adm-error" role="alert">{tr(error)}</p>}
      <div className="adm-row">
        <button type="button" className="adm-btn adm-btn--line" onClick={onCancel}>{tr('Cancel')}</button>
        <button type="submit" className="adm-btn adm-btn--ink" disabled={busy}>{busy ? tr('Saving…') : tr('Save')}</button>
      </div>
    </form>
  );
}

function RemoveStaff({ adminId, staff, onDone, onCancel }: FormProps & { staff: AdminStaffRow }) {
  const { busy, error, run } = useSubmit(onDone);
  return (
    <div className="adm-form">
      <h2>{tr('Remove {0}?', staff.name)}</h2>
      <p className="adm-muted">{tr('Their account is deleted and they lose access to all babies. Care records they saved stay in the history.')}</p>
      {error && <p className="adm-error" role="alert">{tr(error)}</p>}
      <div className="adm-row">
        <button type="button" className="adm-btn adm-btn--line" onClick={onCancel}>{tr('Cancel')}</button>
        <button type="button" className="adm-btn adm-btn--danger" disabled={busy} onClick={() => void run(() => api.adminDeleteStaff(adminId, staff.id))}>{busy ? tr('Removing…') : tr('Remove account')}</button>
      </div>
    </div>
  );
}
