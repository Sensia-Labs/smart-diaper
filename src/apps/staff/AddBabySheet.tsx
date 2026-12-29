import { useState } from 'react';
import { PillButton } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import { t } from '../../i18n';
import { Sheet } from './Sheet';

export function AddBabySheet({ onClose }: { onClose: () => void }) {
  const { createNicuBaby } = useAppState();
  const [id, setId] = useState('');
  const [weeks, setWeeks] = useState('');
  const [days, setDays] = useState('0');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const out = await createNicuBaby({ id, weeks: Number(weeks), days: Number(days) });
    setBusy(false);
    if (out.ok) onClose();
    else setError(out.error ?? 'Could not add the baby.');
  };

  return (
    <Sheet title={t('Add a baby')} onClose={onClose}>
      <form className="staff-sheet-form" onSubmit={submit}>
        <label className="sf-field">
          <span>{t('Baby ID')}</span>
          <input className="staff-mono" value={id} onChange={(e) => setId(e.target.value.toUpperCase())} placeholder="NICU-B12-450" required maxLength={40} autoCapitalize="characters" />
          <small>{t('Use the ID on the wristband, never the baby’s name. Start it with TEST- to try the app.')}</small>
        </label>
        <div className="sf-row">
          <label className="sf-field"><span>{t('Gestational age: weeks')}</span><input type="number" inputMode="numeric" min={20} max={45} value={weeks} onChange={(e) => setWeeks(e.target.value)} placeholder="32" required /></label>
          <label className="sf-field"><span>{t('Days')}</span><input type="number" inputMode="numeric" min={0} max={6} value={days} onChange={(e) => setDays(e.target.value)} required /></label>
        </div>
        {error && <p className="sf-error" role="alert">{t(error)}</p>}
        <PillButton type="submit" variant="lime" disabled={busy}>{busy ? t('Saving…') : t('Add baby')}</PillButton>
      </form>
    </Sheet>
  );
}
