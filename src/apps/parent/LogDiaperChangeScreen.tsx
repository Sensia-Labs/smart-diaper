import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, PillButton } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import './parent.css';

export function LogDiaperChangeScreen() {
  const navigate = useNavigate();
  const { parentBabies, selectedParentBabyId, logDiaperChange } = useAppState();
  const baby =
    parentBabies.find((b) => b.id === selectedParentBabyId) ?? parentBabies[0];

  if (!baby) {
    return (
      <div className="parent-theme parent-auth">
        <div className="parent-back-row">
          <button
            type="button"
            className="parent-icon-circle"
            aria-label="Back to home"
            onClick={() => navigate('/parent/home')}
          >
            <img src="/assets/parent/back.svg" alt="" width={20} height={20} />
          </button>
          <h1 className="parent-back-row__title">Log a change</h1>
          <span style={{ width: 48 }} aria-hidden="true" />
        </div>
        <Card variant="parent-sage">
          <div className="diaper-update-card">
            <h2 className="diaper-update-card__headline">No baby yet</h2>
            <p className="diaper-update-card__body" style={{ color: '#70727a' }}>
              Add a baby from Home before logging a change.
            </p>
            <PillButton variant="parent-lime" onClick={() => navigate('/parent/home')}>
              Go to Home
            </PillButton>
          </div>
        </Card>
      </div>
    );
  }

  const [timeIdx, setTimeIdx] = useState(0);
  const [diaperType, setDiaperType] = useState<'Wet' | 'Dirty' | 'Both'>('Wet');
  const [skinChecked, setSkinChecked] = useState(false);
  const [notes, setNotes] = useState('');

  const timeOptions = useMemo(() => {
    const fmt = (d: Date) =>
      d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    const now = new Date();
    return [
      `Today, ${fmt(now)}`,
      `Today, ${fmt(new Date(now.getTime() - 15 * 60000))}`,
      `Today, ${fmt(new Date(now.getTime() - 45 * 60000))}`,
    ];
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    logDiaperChange({
      babyId: baby.id,
      type: diaperType,
      timeLabel: timeOptions[timeIdx],
      isNow: timeIdx === 0,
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
          aria-label="Back to diaper care"
          onClick={() => navigate('/parent/diaper')}
        >
          <img src="/assets/parent/back.svg" alt="" width={20} height={20} />
        </button>
        <h1 className="parent-back-row__title">Log a change</h1>
        <span style={{ width: 48 }} aria-hidden="true" />
      </div>

      <Card variant="parent">
        <div
          style={{
            minHeight: 78,
            padding: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: 16,
          }}
        >
          <span className="parent-chip-44 parent-chip-44--sage">
            <img src="/assets/parent/heart-context.svg" alt="" width={22} height={22} />
          </span>
          <div>
            <p style={{ margin: 0, fontSize: 18, lineHeight: '24px', fontWeight: 700 }}>
              {baby.name}
            </p>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: '#70727a' }}>
              A fresh start, recorded with care.
            </p>
          </div>
        </div>
      </Card>

      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 18, flex: 1 }}>
        <div>
          <label className="parent-field-label" style={{ fontSize: 16 }}>
            When was the diaper changed?
          </label>
          <button
            type="button"
            className="parent-input-wrap"
            style={{ width: '100%', height: 60, cursor: 'pointer', justifyContent: 'space-between' }}
            onClick={() => setTimeIdx((i) => (i + 1) % timeOptions.length)}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <img src="/assets/parent/clock-field.svg" alt="" width={22} height={22} />
              <span style={{ fontSize: 15, fontWeight: 500, color: '#101117' }}>
                {timeOptions[timeIdx]}
              </span>
            </span>
            <img src="/assets/parent/down-field.svg" alt="" width={18} height={18} />
          </button>
        </div>

        <div>
          <p className="parent-field-label" style={{ fontSize: 16 }}>
            Diaper type
          </p>
          <div className="parent-type-pills" role="radiogroup" aria-label="Diaper type">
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
                {type}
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
              <span style={{ display: 'block', fontSize: 16, fontWeight: 700 }}>Skin checked</span>
              <span style={{ display: 'block', fontSize: 12, color: '#70727a' }}>
                Record only after checking your baby.
              </span>
            </span>
          </label>
        </Card>

        <div>
          <label className="parent-field-label" htmlFor="care-notes">
            Notes (optional)
          </label>
          <textarea
            id="care-notes"
            className="parent-textarea"
            placeholder="Anything you’d like to remember…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <div style={{ marginTop: 'auto' }}>
          <PillButton type="submit" variant="parent-lime" size="lg">
            Save change
          </PillButton>
        </div>
      </form>
    </div>
  );
}

