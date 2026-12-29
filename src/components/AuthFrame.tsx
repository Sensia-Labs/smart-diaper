import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useIsDesktop } from '../hooks/useIsDesktop';
import { LogoMark } from '../landing/Logo';
import '../styles/auth-frame.css';
import { t } from '../i18n';

type Role = 'staff' | 'parent' | 'admin';

// A function, so the titles follow the current language.
const copy = (): Record<Role, {
  sub: string; eyebrow: string; title: ReactNode; text: string; shot: string; shotAlt: string;
  chips: string[]; cards: [string, string][];
}> => ({
  parent: {
    sub: 'Parent space',
    eyebrow: 'Welcome back',
    title: <>{t('Closer to every')}{' '}<em>{t('little')}</em>{' '}{t('moment.')}</>,
    text: 'Know when it’s time for a fresh diaper, and keep feeds, naps and changes in one calm journal.',
    shot: '/assets/landing/m-parent-home.jpg',
    shotAlt: 'Parent home screen',
    chips: ['Real-time alerts', 'Shared journal', 'Private by default'],
    cards: [['Diaper is wet', 'Just now'], ['Change logged', 'Skin looks good']],
  },
  staff: {
    sub: 'NICU workspace',
    eyebrow: 'For authorized clinical staff',
    title: <>{t('Every assigned baby,')}{' '}<em>{t('one')}</em>{' '}{t('screen.')}</>,
    text: 'Moisture, temperature and SpO₂ from each smart diaper, with care alerts kept apart from technical ones.',
    shot: '/assets/landing/m-staff-babies.jpg',
    shotAlt: 'Authorized babies list',
    chips: ['Assigned babies only', 'Timestamped checks', 'Non-diagnostic'],
    cards: [['Bed 4 · High moisture', 'Pinned to top'], ['Check confirmed', '14:28 · by you']],
  },
  admin: {
    sub: 'Hospital admin',
    eyebrow: 'For hospital administrators',
    title: <>{t('Who sees which baby,')}{' '}<em>{t('decided')}</em>{' '}{t('here.')}</>,
    text: 'Create NICU staff accounts, assign each nurse to their babies, and see which babies still need someone.',
    shot: '/assets/landing/m-staff-alerts.jpg',
    shotAlt: 'Alert center',
    chips: ['Role-based access', 'Private parent logs', 'Non-diagnostic'],
    cards: [['3 nurses assigned', 'NICU ward A'], ['1 baby unassigned', 'Needs attention']],
  },
});

/** Desktop (≥1100px) split layout for sign-in screens. Phones get the form unchanged. */
export function AuthFrame({ role, children }: { role: Role; children: ReactNode }) {
  const isDesktop = useIsDesktop();
  if (!isDesktop) return <>{children}</>;
  const c = copy()[role];
  const tone = role === 'parent' ? 'parent' : 'staff';

  return (
    <div className={`auth2 auth2--${tone}`}>
      <aside className="auth2__panel">
        <div className="auth2__grid" aria-hidden="true" />
        <Link to="/" className="auth2__brand" aria-label={t('Smart diaper, home')}>
          <span className="auth2__tile"><LogoMark size={30} /></span>
          <span className="auth2__name">{t('Smart')}{' '}<b>{t('diaper')}</b></span>
          <span className="auth2__sub">{t(c.sub)}</span>
        </Link>

        <div className="auth2__copy">
          <p className="auth2__eyebrow"><span />{t(c.eyebrow)}</p>
          <h2 className="auth2__title">{c.title}</h2>
          <p className="auth2__text">{t(c.text)}</p>
        </div>

        <div className="auth2__stage" aria-hidden="true">
          <div className="auth2__ring" />
          <div className="auth2__phone">
            <div className="auth2__screen"><img src={c.shot} alt={t(c.shotAlt)} /></div>
          </div>
          <div className="auth2__card auth2__card--a"><i className="auth2__dot auth2__dot--lime" /><div><b>{t(c.cards[0][0])}</b><small>{t(c.cards[0][1])}</small></div></div>
          <div className="auth2__card auth2__card--b"><i className="auth2__dot" /><div><b>{t(c.cards[1][0])}</b><small>{t(c.cards[1][1])}</small></div></div>
        </div>

        <ul className="auth2__chips">
          {c.chips.map((chip) => <li key={chip}>{t(chip)}</li>)}
        </ul>
      </aside>

      <main className="auth2__side">
        <header className="auth2__top">
          <Link to="/" className="auth2__back"><span aria-hidden="true">←</span>{' '}{t('Back to home')}</Link>
          {role === 'parent' ? (
            <Link to="/staff/sign-in" className="auth2__switch">{t('NICU staff?')}{' '}<b>{t('Sign in here')}</b></Link>
          ) : (
            <Link to="/parent/sign-in" className="auth2__switch">{t('A parent?')}{' '}<b>{t('Parent app')}</b></Link>
          )}
        </header>
        <div className="auth2__form">
          <div className="auth2__card-wrap">{children}</div>
        </div>
        <footer className="auth2__foot">
          <span>{t('© {0} Smart Diaper Labs', new Date().getFullYear())}</span>
          <span>{t('Vigilance aid only · non-diagnostic')}</span>
        </footer>
      </main>
    </div>
  );
}
