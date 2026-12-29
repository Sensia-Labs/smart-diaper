import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Card, PillButton } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import { StaffShell } from './StaffShell';
import { t } from '../../i18n';

export function SmartDiaperTimelineScreen() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { authorizedBabies, selectedBabyId, moisturePoints, saveCareRecord } = useAppState();

  const authorizedBaby =
    authorizedBabies.find((b) => b.id === selectedBabyId) ?? authorizedBabies[0];

  const [sheetOpen, setSheetOpen] = useState(() => searchParams.get('care') === '1');
  // Section 5 rule: start unchecked in real behaviour
  const [diaperChanged, setDiaperChanged] = useState(false);
  const [diaperChecked, setDiaperChecked] = useState(false);
  const [skinInspected, setSkinInspected] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const babyPoints = useMemo(
    () => moisturePoints.filter((p) => p.babyId === authorizedBaby?.id),
    [moisturePoints, authorizedBaby?.id],
  );

  // Build SVG polyline & markers from data points (360 x 100)
  const chartGeometry = useMemo(() => {
    const width = 360;
    const height = 100;
    const padX = 12;
    const padY = 12;
    // With no readings there is nothing to draw; a single reading is drawn as a flat line.
    if (babyPoints.length === 0) {
      return { width, height, coords: [], linePath: '', areaPath: '' };
    }
    const pts = babyPoints.length === 1 ? [babyPoints[0], babyPoints[0]] : babyPoints;
    const coords = pts.map((p, idx) => {
      const x = padX + (idx / (pts.length - 1)) * (width - padX * 2);
      const y = height - padY - (Math.min(100, Math.max(0, p.relativeMoisture)) / 100) * (height - padY * 2);
      return { ...p, x, y };
    });
    const linePath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');
    const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${height} L ${coords[0].x.toFixed(1)} ${height} Z`;
    return { width, height, coords, linePath, areaPath };
  }, [babyPoints]);

  const canSave = diaperChanged || diaperChecked || skinInspected;

  const closeSheet = () => {
    setSheetOpen(false);
    setSearchParams({});
  };

  const openSheet = () => {
    setDiaperChanged(false);
    setDiaperChecked(false);
    setSkinInspected(false);
    setSavedNotice(null);
    setSheetOpen(true);
  };

  const handleSave = () => {
    if (!authorizedBaby || !canSave) return;
    const record = saveCareRecord({
      babyId: authorizedBaby.id,
      diaperChanged,
      diaperChecked,
      skinInspected,
    });
    setSheetOpen(false);
    setSearchParams({});
    setSavedNotice(t('Saved · {0} by {1}', record.savedAt, record.savedBy));
  };

  const markerEvents = babyPoints.filter((p) => p.marker);

  return (
    <StaffShell title={t('Smart Diaper')} activeTab="dashboard" showBabyPill>
      <Card variant="staff">
        <div className="timeline-card">
          <div className="timeline-card__head">
            <h2 className="timeline-card__title">{t('Moisture timeline')}</h2>
            <span className="timeline-card__pill">24h</span>
          </div>
          <p className="timeline-card__caption">{t('Relative moisture · not a clinical measure')}</p>

          <svg
            viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
            width="100%"
            height="100"
            role="img"
            aria-label={t('24-hour relative moisture trend chart')}
            style={{ display: 'block', overflow: 'visible' }}
          >
            <line x1="0" y1="88" x2="360" y2="88" stroke="#e9e9ed" strokeWidth="1" />
            <line x1="0" y1="50" x2="360" y2="50" stroke="#e9e9ed" strokeDasharray="3 4" strokeWidth="1" />
            {chartGeometry.linePath && (
              <>
                <path d={chartGeometry.areaPath} fill="#eff4d9" opacity="0.7" />
                <path d={chartGeometry.linePath} fill="none" stroke="#111217" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </>
            )}
            {!chartGeometry.linePath && (
              <text x="180" y="54" textAnchor="middle" fontSize="13" fill="#6b6c76">
                {t('No moisture readings yet')}
              </text>
            )}
            {chartGeometry.coords.map((pt, idx) => {
              if (!pt.marker) return null;
              const fill =
                pt.marker === 'alert'
                  ? '#c2410c'
                  : pt.marker === 'humidity'
                  ? '#6b6c76'
                  : '#cdee3d';
              const stroke = pt.marker === 'changed' ? '#111217' : '#ffffff';
              return (
                <circle
                  key={`${pt.id}-${idx}`}
                  cx={pt.x}
                  cy={pt.y}
                  r="5.5"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth="2"
                />
              );
            })}
          </svg>

          <div className="timeline-axis">
            <span>{babyPoints[0]?.t ?? '—'}</span>
            <span>{babyPoints[babyPoints.length - 1]?.t ?? '—'}</span>
          </div>

          <div className="timeline-legend">
            {markerEvents.map((ev) => {
              const iconSrc =
                ev.marker === 'humidity'
                  ? '/assets/staff/marker-humidity.svg'
                  : ev.marker === 'alert'
                  ? '/assets/staff/marker-alert.svg'
                  : '/assets/staff/marker-changed.svg';
              const cls =
                ev.marker === 'alert'
                  ? 'timeline-legend__item timeline-legend__item--alert'
                  : ev.marker === 'changed'
                  ? 'timeline-legend__item timeline-legend__item--changed'
                  : 'timeline-legend__item';
              return (
                <div key={ev.id} className={cls}>
                  <img src={iconSrc} alt="" width={16} height={16} />
                  <span>{t(ev.markerLabel ?? '')}</span>
                </div>
              );
            })}
          </div>
        </div>
      </Card>

      {savedNotice && (
        <Card variant="staff-pinned">
          <div
            style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 10 }}
            role="status"
            aria-live="polite"
          >
            <img src="/assets/staff/normal.svg" alt="" width={18} height={18} />
            <span style={{ fontSize: 14, fontWeight: 600 }}>{savedNotice}</span>
          </div>
        </Card>
      )}

      <PillButton
        variant="lime"
        leadingIcon={<img src="/assets/staff/care-check.svg" alt="" width={22} height={22} />}
        onClick={openSheet}
      >
        {t('Confirm Check / Change')}
      </PillButton>

      <PillButton variant="outline" onClick={() => navigate('/staff/dashboard')}>
        {t('Back to Baby dashboard')}
      </PillButton>

      {sheetOpen && (
        <div
          className="sheet-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-care-title"
          onClick={closeSheet}
        >
          <div className="care-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="care-sheet__handle" />
            <div className="care-sheet__top">
              <h2 id="confirm-care-title" className="care-sheet__title">
                {t('Confirm care')}
              </h2>
              <button
                type="button"
                className="staff-icon-btn"
                aria-label={t('Close care sheet')}
                onClick={closeSheet}
              >
                <img src="/assets/staff/close.svg" alt="" width={24} height={24} />
              </button>
            </div>
            <p className="care-sheet__helper">{t('Record completed care only.')}</p>

            {[
              {
                id: 'changed',
                label: t('Diaper changed'),
                checked: diaperChanged,
                toggle: () => setDiaperChanged((v) => !v),
              },
              {
                id: 'checked',
                label: t('Diaper checked'),
                checked: diaperChecked,
                toggle: () => setDiaperChecked((v) => !v),
              },
              {
                id: 'skin',
                label: t('Skin integrity inspected'),
                checked: skinInspected,
                toggle: () => setSkinInspected((v) => !v),
              },
            ].map((row) => (
              <label key={row.id} className="care-check-row">
                <input
                  type="checkbox"
                  checked={row.checked}
                  onChange={row.toggle}
                  style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
                />
                <span
                  className={`care-check-box ${row.checked ? 'care-check-box--checked' : ''}`}
                  aria-hidden="true"
                >
                  {row.checked && (
                    <img src="/assets/staff/checkmark.svg" alt="" width={20} height={20} />
                  )}
                </span>
                <span className="care-check-row__label">{row.label}</span>
              </label>
            ))}

            <p className="care-sheet__record-meta">
              {t('Baby {0} · recorded on save', authorizedBaby?.id)}
            </p>

            <PillButton
              variant="lime"
              disabled={!canSave}
              leadingIcon={
                <img src="/assets/staff/save-care-record.svg" alt="" width={22} height={22} />
              }
              onClick={handleSave}
            >
              {t('Save & Timestamp')}
            </PillButton>
          </div>
        </div>
      )}
    </StaffShell>
  );
}

