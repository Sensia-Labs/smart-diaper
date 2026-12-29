import type { ParentBaby } from '../../types/cini';
import { t } from '../../i18n';

/** Wet / Dry, or "No device" when nothing is measuring this child's diaper. */
export function BabyStatus({ baby }: { baby: ParentBaby }) {
  const [tone, label] = baby.moistureDetected ? ['wet', t('Wet')] : baby.diaperConnected ? ['dry', t('Dry')] : ['none', t('No device')];
  return <span className={`baby-status baby-status--${tone}`}>{label}</span>;
}

/** "Which baby?" choice shown when recording care. Nothing is preselected when there are several. */
export function BabyPicker({ babies, value, onChange }: {
  babies: ParentBaby[];
  value: string;
  onChange: (babyId: string) => void;
}) {
  return (
    <div>
      <p className="parent-field-label">{t('Which baby?')}</p>
      <div className="baby-picker" role="radiogroup" aria-label={t('Which baby?')}>
        {babies.map((b) => (
          <button
            key={b.id}
            type="button"
            role="radio"
            aria-checked={value === b.id}
            className={`parent-type-pill ${value === b.id ? 'parent-type-pill--selected' : ''}`}
            onClick={() => onChange(b.id)}
          >
            {b.name}
          </button>
        ))}
      </div>
    </div>
  );
}
