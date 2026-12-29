// Verification requests: staff open their own accounts, the admin answers here.
import { useState } from 'react';
import { api } from '../../api/client';
import type { AdminStaffRow } from '../../types/cini';
import { t as tr } from '../../i18n';
import { Verified } from '../../components/Verified';
import { when } from './People';

export function Requests({ adminId, staff, offline, avatar, refresh }: {
  adminId: string; staff: AdminStaffRow[]; offline: boolean; avatar: (name: string) => React.ReactNode; refresh: () => Promise<void>;
}) {
  const [refusing, setRefusing] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const answer = async (id: string, action: 'approve' | 'reject') => {
    setBusy(id);
    setError(null);
    try {
      await api.adminSetStaffVerification(adminId, id, action, action === 'reject' ? reason : '');
      setRefusing(null);
      setReason('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update verification.');
    }
    await refresh();
    setBusy(null);
  };

  return (
    <div className="rq">
      <p className="adm-note rq-note">{tr('Before you accept, check with the unit that this person works here. A verified account can add babies and see those of its care teams.')}</p>
      {error && <p className="adm-error" role="alert">{tr(error)}</p>}
      {staff.length === 0 && <section className="adm-card"><p className="adm-muted">{tr('No request is waiting. New ones appear here by themselves.')}</p></section>}
      {staff.map((s) => (
        <article key={s.id} className="adm-card rq-card">
          <header>{avatar(s.name)}<div><h2>{s.name}</h2><p className="adm-muted">{tr(s.role)} · {s.email}</p></div></header>
          <dl>
            <div><dt>{tr('Professional ID')}</dt><dd>{s.verification.professionalId}</dd></div>
            <div><dt>{tr('Hospital and unit')}</dt><dd>{s.verification.department}</dd></div>
            <div><dt>{tr('Phone')}</dt><dd>{s.phone || '—'}</dd></div>
            <div><dt>{tr('Requested')}</dt><dd>{when(s.verification.requestedAt)}</dd></div>
          </dl>
          {s.verification.message && <blockquote>{s.verification.message}</blockquote>}
          {refusing === s.id ? (
            <form className="adm-form" onSubmit={(e) => { e.preventDefault(); void answer(s.id, 'reject'); }}>
              <label>{tr('Reason, shown to this person')}<input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} autoFocus placeholder={tr('e.g. The professional ID was not found')} /></label>
              <div className="adm-row">
                <button type="button" className="adm-btn adm-btn--line" onClick={() => setRefusing(null)}>{tr('Cancel')}</button>
                <button type="submit" className="adm-btn adm-btn--danger" disabled={busy === s.id || offline}>{tr('Refuse the request')}</button>
              </div>
            </form>
          ) : (
            <div className="adm-row">
              <button type="button" className="adm-btn adm-btn--line" disabled={offline || busy === s.id} onClick={() => { setRefusing(s.id); setReason(''); }}>{tr('Refuse')}</button>
              <button type="button" className="adm-btn pd-verify" disabled={offline || busy === s.id} onClick={() => void answer(s.id, 'approve')}><Verified kind="staff" size={16} /> {tr('Verify this account')}</button>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
