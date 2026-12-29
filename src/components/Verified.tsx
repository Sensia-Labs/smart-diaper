import { t } from '../i18n';

export type BadgeKind = 'admin' | 'staff' | 'parent';
const BADGE_LABEL: Record<BadgeKind, string> = { admin: 'Verified admin', staff: 'Verified medical staff', parent: 'Verified parent' };

/** Check-mark seal: yellow for admins, blue for medical staff and parents. */
export function Verified({ kind, size = 16 }: { kind: BadgeKind; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" role="img" aria-label={t(BADGE_LABEL[kind])} style={{ flex: 'none', verticalAlign: -2 }}>
      <title>{t(BADGE_LABEL[kind])}</title>
      <path fill={kind === 'admin' ? '#f5b700' : '#1d9bf0'} d="M12 1.5l2.4 1.8 3-.2 1 2.8 2.6 1.6-.6 2.9 1.4 2.6-1.9 2.3.1 3-2.9.8-1.5 2.6-2.9-.7L12 22.5l-2.3-1.9-2.9.7-1.5-2.6-2.9-.8.1-3-1.9-2.3 1.4-2.6-.6-2.9 2.6-1.6 1-2.8 3 .2z" />
      <path d="M7.5 12.3l3 3 6-6.3" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
