import { useId } from 'react';
import './time-field.css';
import { t } from '../i18n';

export interface TimeValue {
  day: 'today' | 'yesterday';
  /** 24-hour "HH:MM", or null for "now" */
  time: string | null;
}

export const NOW: TimeValue = { day: 'today', time: null };

function to12(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function nowHHMM(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** Display label stored with the entry: "3:39 PM" or "Yesterday, 11:20 PM". */
export function timeLabelOf(value: TimeValue): string {
  const time = to12(value.time ?? nowHHMM());
  return value.day === 'yesterday' ? `Yesterday, ${time}` : time;
}

/** A time later than now, today, cannot be logged. */
export function timeError(value: TimeValue): string | null {
  if (value.day === 'today' && value.time && value.time > nowHHMM()) return t('That time is later than now. Choose an earlier time or Yesterday.');
  return null;
}

export function TimeField({ label, value, onChange }: { label: string; value: TimeValue; onChange: (v: TimeValue) => void }) {
  const id = useId();
  const error = timeError(value);
  return (
    <div className="tf">
      <label className="parent-field-label tf__label" htmlFor={id}>{label}</label>
      <div className="tf__row">
        <div className="tf__seg" role="radiogroup" aria-label={t('Day')}>
          {(['today', 'yesterday'] as const).map((d) => (
            <button key={d} type="button" role="radio" aria-checked={value.day === d}
              className={value.day === d ? 'is-on' : ''}
              onClick={() => onChange({ day: d, time: d === 'yesterday' && value.time === null ? nowHHMM() : value.time })}>
              {d === 'today' ? t('Today') : t('Yesterday')}
            </button>
          ))}
        </div>
        <div className="tf__time">
          <input id={id} type="time" value={value.time ?? nowHHMM()}
            onChange={(e) => onChange({ ...value, time: e.target.value || null })}
            aria-describedby={error ? `${id}-err` : undefined} />
        </div>
      </div>
      <div className="tf__foot">
        {value.time === null && value.day === 'today'
          ? <span className="tf__hint">{t('Now · tap the time to change it')}</span>
          : <button type="button" className="tf__now" onClick={() => onChange(NOW)}>{t('Use the current time')}</button>}
      </div>
      {error && <p id={`${id}-err`} className="tf__error" role="alert">{error}</p>}
    </div>
  );
}
