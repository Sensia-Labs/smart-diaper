import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Card, PillButton } from '../../components/primitives';
import { NOW, TimeField, timeError, timeLabelOf, type TimeValue } from '../../components/TimeField';
import { useAppState } from '../../state/AppStateContext';
import { BabyPicker } from './BabyParts';
import './parent.css';
import { t } from '../../i18n';

export function LogDiaperChangeScreen() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { parentBabies, logDiaperChange } = useAppState();
  const [pickedId, setPickedId] = useState(params.get('baby') ?? '');
  // An only child needs no choice; with several, the parent says which one.
  const baby = parentBabies.length === 1 ? parentBabies[0] : parentBabies.find((b) => b.id === pickedId);
  const [when, setWhen] = useState<TimeValue>(NOW);
  const [diaperType, setDiaperType] = useState<'Wet' | 'Dirty' | 'Both'>('Wet');
  const [skinChecked, setSkinChecked] = useState(false);
  const [notes, setNotes] = useState('');

  if (parentBabies.length === 0) {
    return (
      <div className="parent-theme parent-auth">
        <div className="parent-back-row">
          <button
            type="button"
            className="parent-icon-circle"
            aria-label={t('Back to home')}
            onClick={() => navigate('/parent/home')}
          >
            <img src="/assets/parent/back.svg" alt="" width={20} height={20} />
          </button>
          <h1 className="parent-back-row__title">{t('Log a change')}</h1>
          <span style={{ width: 48 }} aria-hidden="true" />
        </div>
        <Card variant="parent-sage">
          <div className="diaper-update-card">
            <h2 className="diaper-update-card__headline">{t('No baby yet')}</h2>
            <p className="diaper-update-card__body" style={{ color: '#70727a' }}>
              {t('Add a baby from Home before logging a change.')}
            </p>
            <PillButton variant="parent-lime" onClick={() => navigate('/parent/home')}>
              {t('Go to Home')}
            </PillButton>
          </div>
        </Card>
      </div>
    );
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!baby || timeError(when)) return;
    logDiaperChange({
      babyId: baby.id,
      type: diaperType,
      timeLabel: timeLabelOf(when),
      isNow: when.time === null && when.day === 'today',
      skinChecked,
      notes,
    });
    navigate('/parent/diaper');
  };

  return (
    <div className="parent-theme parent-auth">
      <div className="parent-back-row">
        <button
          type="button"
          className="parent-icon-circle"
          aria-label={t('Back to diaper care')}
          onClick={() => navigate('/parent/diaper')}
        >
          <img src="/assets/parent/back.svg" alt="" width={20} height={20} />
        </button>
        <h1 className="parent-back-row__title">{t('Log a change')}</h1>
        <span style={{ width: 48 }} aria-hidden="true" />
      </div>

      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 18, flex: 1 }}>
        <BabyPicker babies={parentBabies} value={baby?.id ?? ''} onChange={setPickedId} />

        <TimeField label={t('When was the diaper changed?')} value={when} onChange={setWhen} />

        <div>
          <p className="parent-field-label" style={{ fontSize: 16 }}>
            {t('Diaper type')}
          </p>
          <div className="parent-type-pills" role="radiogroup" aria-label={t('Diaper type')}>
            {(['Wet', 'Dirty', 'Both'] as const).map((type) => (
              <button
                key={type}
                type="button"
                role="radio"
                aria-checked={diaperType === type}
                className={`parent-type-pill ${
                  diaperType === type ? 'parent-type-pill--selected' : ''
                }`}
                onClick={() => setDiaperType(type)}
              >
                {t(type)}
              </button>
            ))}
          </div>
        </div>

        <Card variant="parent">
          <label
            style={{
              minHeight: 70,
              padding: '14px 18px',
              display: 'flex',
              alignItems: 'center',
              gap: 16,
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={skinChecked}
              onChange={(e) => setSkinChecked(e.target.checked)}
              style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
            />
            <span
              style={{
                width: 24,
                height: 24,
                borderRadius: 7,
                border: skinChecked ? '1.5px solid #cdee3d' : '1.5px solid #b6bac1',
                background: skinChecked ? '#cdee3d' : '#ffffff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
              aria-hidden="true"
            >
              {skinChecked && (
                <img src="/assets/staff/checkmark.svg" alt="" width={16} height={16} />
              )}
            </span>
            <span>
              <span style={{ display: 'block', fontSize: 16, fontWeight: 700 }}>{t('Skin checked')}</span>
              <span style={{ display: 'block', fontSize: 12, color: '#70727a' }}>
                {t('Record only after checking your baby.')}
              </span>
            </span>
          </label>
        </Card>

        <div>
          <label className="parent-field-label" htmlFor="care-notes">
            {t('Notes (optional)')}
          </label>
          <textarea
            id="care-notes"
            className="parent-textarea"
            placeholder={t('Anything you’d like to remember…')}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <div style={{ marginTop: 'auto' }}>
          <PillButton type="submit" variant="parent-lime" size="lg" disabled={!baby || Boolean(timeError(when))}>
            {t('Save change')}
          </PillButton>
        </div>
      </form>
    </div>
  );
}
