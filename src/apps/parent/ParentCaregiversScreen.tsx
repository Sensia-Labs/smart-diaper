import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, PillButton } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import { ParentShell } from './ParentShell';
import { t } from '../../i18n';

/** Caregivers are stored on the account as a comma-separated list: "Name (relation), …". */
const parse = (raw: string | undefined) =>
  (raw ?? '').split(',').map((s) => s.trim()).filter(Boolean);

const RELATIONS = ['Partner', 'Grandparent', 'Nanny', 'Family member', 'Other'];

export function ParentCaregiversScreen() {
  const navigate = useNavigate();
  const { parentAccount, updateParentAccount } = useAppState();
  const list = parse(parentAccount?.sharedCaregivers);

  const [name, setName] = useState('');
  const [relation, setRelation] = useState(RELATIONS[0]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (next: string[]) => {
    setSaving(true);
    const res = await updateParentAccount({ sharedCaregivers: next.join(', ') });
    setSaving(false);
    if (!res.ok) setError(res.error ?? t('Could not save. Please try again.'));
    return res.ok;
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.trim().replace(/[,()]/g, '');
    if (!clean) { setError(t('Enter the caregiver’s name.')); return; }
    if (list.some((c) => c.toLowerCase().startsWith(clean.toLowerCase() + ' ('))) {
      setError(t('That person is already a caregiver.'));
      return;
    }
    setError(null);
    if (await save([...list, `${clean} (${relation})`])) setName('');
  };

  return (
    <ParentShell activeTab="profile">
      <div className="parent-back-row">
        <button type="button" className="parent-icon-circle" aria-label={t('Back to profile')} onClick={() => navigate('/parent/profile')}>
          <img src="/assets/parent/back.svg" alt="" width={20} height={20} />
        </button>
        <h1 className="parent-back-row__title">{t('Shared caregivers')}</h1>
        <span style={{ width: 48 }} aria-hidden="true" />
      </div>

      <p style={{ margin: 0, fontSize: 15, color: '#70727a' }}>
        {t('People who help care for your baby. They are listed on your family profile.')}
      </p>

      <Card variant="parent">
        {list.length === 0 ? (
          <p style={{ margin: 0, padding: 20, fontSize: 14, color: '#70727a' }}>{t('No caregivers added yet.')}</p>
        ) : (
          list.map((c, i) => {
            const m = c.match(/^(.*?)\s*\((.*)\)$/);
            const who = m ? m[1] : c;
            const rel = m ? m[2] : '';
            return (
              <div key={c} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px', borderTop: i ? '1px solid #ecedef' : 'none' }}>
                <span className="parent-chip-44" style={{ background: '#f0f4de', fontWeight: 700 }}>{who.charAt(0).toUpperCase()}</span>
                <span style={{ flex: 1 }}>
                  <span className="parent-list-row__title" style={{ display: 'block', fontSize: 15 }}>{who}</span>
                  {rel && <span className="parent-list-row__sub" style={{ display: 'block' }}>{t(rel)}</span>}
                </span>
                <button
                  type="button"
                  className="parent-section-link"
                  style={{ fontSize: 14, color: '#b4441c' }}
                  disabled={saving}
                  onClick={() => save(list.filter((x) => x !== c))}
                >
                  {t('Remove')}
                </button>
              </div>
            );
          })
        )}
      </Card>

      <Card variant="parent">
        <form onSubmit={add} style={{ padding: 20, display: 'grid', gap: 16 }}>
          <strong style={{ fontSize: 18 }}>{t('Add a caregiver')}</strong>
          <div>
            <label className="parent-field-label" htmlFor="cg-name">{t('Name')}</label>
            <div className="parent-input-wrap">
              <input id="cg-name" className="parent-input" placeholder={t('e.g. Daniel Thompson')} value={name} onChange={(e) => setName(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="parent-field-label" htmlFor="cg-rel">{t('Relationship')}</label>
            <div className="parent-input-wrap">
              <select id="cg-rel" className="parent-input" value={relation} onChange={(e) => setRelation(e.target.value)} style={{ background: 'transparent', border: 0 }}>
                {RELATIONS.map((r) => <option key={r} value={r}>{t(r)}</option>)}
              </select>
            </div>
          </div>
          {error && <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#c2410c' }}>{t(error)}</p>}
          <PillButton type="submit" variant="parent-lime" disabled={saving}>{saving ? t('Saving…') : t('Add caregiver')}</PillButton>
        </form>
      </Card>
    </ParentShell>
  );
}
