import { useEffect, useId, type ReactNode } from 'react';
import { t } from '../../i18n';

/** Bottom sheet on phones, centred dialog on computers. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const id = useId();
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);
  return (
    <div className="sheet-backdrop" role="dialog" aria-modal="true" aria-labelledby={id} onClick={onClose}>
      <div className="care-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="care-sheet__handle" />
        <div className="care-sheet__top">
          <h2 id={id} className="care-sheet__title">{title}</h2>
          <button type="button" className="staff-icon-btn" aria-label={t('Close')} onClick={onClose}>
            <img src="/assets/staff/close.svg" alt="" width={24} height={24} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
