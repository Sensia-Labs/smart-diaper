import { useState } from 'react';
import { PillButton } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import { t } from '../../i18n';
import { Sheet } from './Sheet';

const ACTIONS = [
  ['diaperChanged', 'Diaper changed'],
  ['diaperChecked', 'Diaper checked'],
  ['skinInspected', 'Skin integrity inspected'],
] as const;

export function CareSheet({ babyId, onClose, onSaved }: { babyId: string; onClose: () => void; onSaved: (notice: string) => void }) {
  const { saveCareRecord } = useAppState();
  // Always starts unticked: only what was really done is recorded.
  const [done, setDone] = useState({ diaperChanged: false, diaperChecked: false, skinInspected: false });

  const save = () => {
    const record = saveCareRecord({ babyId, ...done });
    onSaved(t('Saved · {0} by {1}', record.savedAt.slice(0, 5), record.savedBy));
    onClose();
  };

  return (
    <Sheet title={t('Confirm care')} onClose={onClose}>
      <p className="care-sheet__helper">{t('Record completed care only.')}</p>
      {ACTIONS.map(([key, label]) => (
        <label key={key} className="care-check-row">
          <input type="checkbox" className="sf-hidden" checked={done[key]} onChange={() => setDone((d) => ({ ...d, [key]: !d[key] }))} />
          <span className={`care-check-box ${done[key] ? 'care-check-box--checked' : ''}`} aria-hidden="true">
            {done[key] && <img src="/assets/staff/checkmark.svg" alt="" width={20} height={20} />}
          </span>
          <span className="care-check-row__label">{t(label)}</span>
        </label>
      ))}
      <p className="care-sheet__record-meta">{t('Baby {0} · recorded on save', babyId)}</p>
      <PillButton
        variant="lime"
        disabled={!Object.values(done).some(Boolean)}
        leadingIcon={<img src="/assets/staff/save-care-record.svg" alt="" width={22} height={22} />}
        onClick={save}
      >
        {t('Save & Timestamp')}
      </PillButton>
    </Sheet>
  );
}
