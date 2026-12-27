// Verified badges and the profile panel shown when an admin opens a staff
// member or a parent account.
import { useEffect } from 'react';
import type { AdminParentRow, AdminStaffRow } from '../../types/cini';

export type BadgeKind = 'admin' | 'staff' | 'parent';
const BADGE_LABEL: Record<BadgeKind, string> = { admin: 'Verified admin', staff: 'Verified medical staff', parent: 'Verified parent' };

/** Check-mark seal: yellow for admins, blue for medical staff and parents. */
export function Verified({ kind, size = 16 }: { kind: BadgeKind; size?: number }) {
  return (
    <svg className={`vbadge vbadge--${kind === 'admin' ? 'gold' : 'blue'}`} width={size} height={size} viewBox="0 0 24 24" role="img" aria-label={BADGE_LABEL[kind]}>
      <title>{BADGE_LABEL[kind]}</title>
      <path className="vbadge__seal" d="M12 1.5l2.4 1.8 3-.2 1 2.8 2.6 1.6-.6 2.9 1.4 2.6-1.9 2.3.1 3-2.9.8-1.5 2.6-2.9-.7L12 22.5l-2.3-1.9-2.9.7-1.5-2.6-2.9-.8.1-3-1.9-2.3 1.4-2.6-.6-2.9 2.6-1.6 1-2.8 3 .2z" />
      <path className="vbadge__tick" d="M7.5 12.3l3 3 6-6.3" fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function when(v?: string | null, withTime = true) {
  if (!v) return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return v;
  return d.toLocaleString(undefined, withTime
    ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }
    : { day: 'numeric', month: 'long', year: 'numeric' });
}

function ago(v?: string | null) {
  if (!v) return 'Never signed in';
  const s = Math.max(0, (Date.now() - new Date(v).getTime()) / 1000);
  if (s < 60) return 'Active just now';
  if (s < 3600) return `Active ${Math.round(s / 60)} min ago`;
  if (s < 86400) return `Active ${Math.round(s / 3600)} h ago`;
  return `Active ${Math.round(s / 86400)} days ago`;
}

export type Person = { kind: 'staff'; row: AdminStaffRow } | { kind: 'parent'; row: AdminParentRow };

export function PersonDrawer({ person, avatar, onClose, onAssign, onRemove, onVerify, offline }: {
  person: Person;
  avatar: (name: string, big?: boolean) => React.ReactNode;
  onClose: () => void;
  onAssign?: () => void;
  onRemove?: () => void;
  onVerify?: (verified: boolean) => void;
  offline: boolean;
}) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);

  const r = person.row;
  const isStaff = person.kind === 'staff';
  const role = isStaff ? (person.row as AdminStaffRow).role : 'Parent';
  // Staff accounts are created by an admin, so they are vouched for. Parents sign
  // themselves up and are verified only once an admin has checked them.
  const verified = isStaff || Boolean((person.row as AdminParentRow).verifiedAt);
  const caregivers = !isStaff ? ((person.row as AdminParentRow).sharedCaregivers ?? '').split(',').map((c) => c.trim()).filter(Boolean) : [];

  return (
    <div className="pd-backdrop" onClick={onClose}>
      <aside className="pd" role="dialog" aria-modal="true" aria-label={`${r.name} profile`} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="pd-close adm-icon-btn" onClick={onClose} aria-label="Close">✕</button>
        <div className={`pd-cover pd-cover--${person.kind}`} />
        <div className="pd-id">
          {avatar(r.name, true)}
          <h2>{r.name} {verified && <Verified kind={person.kind} size={22} />}</h2>
          <p className="adm-muted">{role} · {ago(r.lastSignInAt)}</p>
          <div className="pd-tags">
            <span className={`pd-tag pd-tag--${person.kind}`}>{isStaff ? 'Medical staff' : 'Parent account'}</span>
            <span className="pd-tag">ID <span className="adm-mono">{r.id}</span></span>
          </div>
        </div>

        <div className="pd-stats">
          {isStaff ? (
            <>
              <div><b>{(r as AdminStaffRow).babyIds.length}</b><span>Assigned babies</span></div>
              <div><b>{r.createdAt ? new Date(r.createdAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) : '—'}</b><span>Member since</span></div>
            </>
          ) : (
            <>
              <div><b>{(r as AdminParentRow).babyCount}</b><span>Babies</span></div>
              <div><b>{caregivers.length}</b><span>Caregivers</span></div>
              <div><b>{(r as AdminParentRow).babies?.filter((b) => b.sensorId && b.diaperConnected).length ?? 0}</b><span>Sensors on</span></div>
            </>
          )}
        </div>

        <section className="pd-sec">
          <h3>Registration</h3>
          <dl className="pd-dl">
            <dt>Full name</dt><dd>{r.name}</dd>
            <dt>Email</dt><dd>{r.email}</dd>
            <dt>Phone</dt><dd>{(isStaff ? (r as AdminStaffRow).phone : (r as AdminParentRow).phone) || '—'}</dd>
            <dt>Account type</dt><dd>{isStaff ? `Medical staff · ${role}` : 'Parent'}</dd>
            <dt>Registered</dt><dd>{when(r.createdAt)}</dd>
            <dt>Last sign-in</dt><dd>{when(r.lastSignInAt)}</dd>
            <dt>Verification</dt>
            <dd>
              {verified
                ? <span className={`pd-tag pd-tag--${person.kind}`}><Verified kind={person.kind} size={14} /> {isStaff ? 'Verified · added by an admin' : `Verified ${new Date((r as AdminParentRow).verifiedAt!).toLocaleDateString()}`}</span>
                : <span className="pd-tag">Not verified yet</span>}
            </dd>
          </dl>
        </section>

        {isStaff ? (
          <section className="pd-sec">
            <h3>Assigned NICU babies</h3>
            {(r as AdminStaffRow).babyIds.length
              ? <div>{(r as AdminStaffRow).babyIds.map((id) => <span key={id} className="adm-chip">{id}</span>)}</div>
              : <p className="adm-muted">No baby assigned yet.</p>}
          </section>
        ) : (
          <>
            <section className="pd-sec">
              <h3>Babies</h3>
              {(r as AdminParentRow).babies?.length ? (
                <ul className="pd-list">
                  {(r as AdminParentRow).babies!.map((b) => (
                    <li key={b.id}>
                      <span className="pd-baby">{b.name.slice(0, 1)}</span>
                      <div><b>{b.name}</b><small>{[b.birthDateLabel, b.ageSubtitle].filter(Boolean).join(' · ') || '—'}</small></div>
                      {b.sensorId
                        ? <span className={`adm-pill ${b.diaperConnected ? 'adm-pill--ok' : 'adm-pill--warn'}`}>{b.sensorId}</span>
                        : <span className="adm-pill adm-pill--mute">No sensor</span>}
                    </li>
                  ))}
                </ul>
              ) : <p className="adm-muted">No baby added yet.</p>}
            </section>
            <section className="pd-sec">
              <h3>Shared caregivers</h3>
              {caregivers.length ? <div>{caregivers.map((c) => <span key={c} className="adm-chip">{c}</span>)}</div> : <p className="adm-muted">None added.</p>}
            </section>
            <p className="adm-muted pd-note">Care logs stay private to the family. Admins see account details only.</p>
          </>
        )}

        {!isStaff && onVerify && (
          <div className="pd-actions">
            {verified
              ? <button type="button" className="adm-btn adm-btn--line" disabled={offline} onClick={() => onVerify(false)}>Remove verification</button>
              : <button type="button" className="adm-btn pd-verify" disabled={offline} onClick={() => onVerify(true)}><Verified kind="parent" size={16} /> Verify this parent</button>}
          </div>
        )}
        {!isStaff && !verified && <p className="adm-muted pd-note">Verify only after confirming who this person is, for example at the hospital desk. The blue badge tells staff the account is genuine.</p>}

        {isStaff && (
          <div className="pd-actions">
            <button type="button" className="adm-btn adm-btn--ink" disabled={offline} onClick={onAssign}>Assign babies</button>
            <button type="button" className="adm-btn adm-btn--line pd-danger" disabled={offline} onClick={onRemove}>Remove</button>
          </div>
        )}
      </aside>
    </div>
  );
}
