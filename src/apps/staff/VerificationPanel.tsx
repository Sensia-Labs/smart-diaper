import { useState } from 'react';
import { Card, PillButton } from '../../components/primitives';
import { Verified } from '../../components/Verified';
import { useAppState } from '../../state/AppStateContext';
import { t } from '../../i18n';
import { ROLES, whenLabel } from './helpers';

/** Shown on every tab until an admin has verified the account. */
export function VerificationPanel({ preview }: { preview: string }) {
  const { staffUser, requestStaffVerification } = useAppState();
  const v = staffUser?.verification;
  const [form, setForm] = useState({
    role: staffUser?.role ?? '', professionalId: v?.professionalId ?? '', department: v?.department ?? '', message: v?.message ?? '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const out = await requestStaffVerification(form);
    setBusy(false);
    if (!out.ok) setError(out.error ?? 'Could not send your request.');
  };

  if (v?.status === 'pending') {
    return (
      <Card variant="staff-pinned">
        <div className="verif" role="status">
          <h2>{t('Request sent')}</h2>
          <p>{t('An administrator is checking your details. This page opens by itself once your account is verified.')}</p>
          <dl>
            <dt>{t('Sent')}</dt><dd>{whenLabel(v.requestedAt)}</dd>
            <dt>{t('Role')}</dt><dd>{t(staffUser!.role)}</dd>
            <dt>{t('Professional ID')}</dt><dd>{v.professionalId}</dd>
            <dt>{t('Unit')}</dt><dd>{v.department}</dd>
          </dl>
        </div>
      </Card>
    );
  }

  return (
    <>
      {v?.status === 'rejected' && (
        <div className="verif-refused" role="alert">
          <b>{t('Your account is not verified.')}</b>{' '}
          {v.rejectReason ? t('Reason given by the administrator: {0}', v.rejectReason) : t('The administrator gave no reason.')}{' '}
          {t('Correct your details and send a new request.')}
        </div>
      )}
      <Card variant="staff">
        <div className="verif">
          <h2>{t('Get your verified badge')} <Verified kind="staff" size={22} /></h2>
          <p>{t(preview)} {t('To protect the babies’ data, an administrator must first confirm that you work here.')}</p>
          <form className="staff-sheet-form" onSubmit={submit}>
            <div className="sf-row">
              <label className="sf-field"><span>{t('Your role')}</span><select value={form.role} onChange={set('role')} required>
                {[...new Set([staffUser?.role ?? '', ...ROLES])].filter(Boolean).map((r) => <option key={r} value={r}>{t(r)}</option>)}
              </select></label>
              <label className="sf-field"><span>{t('Professional ID')}</span><input value={form.professionalId} onChange={set('professionalId')} required maxLength={60} placeholder={t('Staff number or licence')} /></label>
            </div>
            <label className="sf-field"><span>{t('Hospital and unit')}</span><input value={form.department} onChange={set('department')} required maxLength={120} placeholder={t('e.g. University Hospital, NICU')} /></label>
            <label className="sf-field"><span>{t('Message to the administrator (optional)')}</span><textarea value={form.message} onChange={set('message')} rows={3} maxLength={500} /></label>
            {error && <p className="sf-error" role="alert">{t(error)}</p>}
            <PillButton type="submit" variant="lime" disabled={busy}>{busy ? t('Sending…') : t('Request verification')}</PillButton>
          </form>
        </div>
      </Card>
    </>
  );
}
