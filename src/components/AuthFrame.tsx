import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useIsDesktop } from '../hooks/useIsDesktop';
import { LogoMark } from '../landing/Logo';
import '../styles/auth-frame.css';

type Role = 'staff' | 'parent' | 'admin';

const COPY: Record<Role, {
  sub: string; eyebrow: string; title: ReactNode; text: string; shot: string; shotAlt: string;
  chips: string[]; cards: [string, string][];
}> = {
  parent: {
    sub: 'Parent space',
    eyebrow: 'Welcome back',
    title: <>Closer to every <em>little</em> moment.</>,
    text: 'Know when it’s time for a fresh diaper, and keep feeds, naps and changes in one calm journal.',
    shot: '/assets/landing/m-parent-home.jpg',
    shotAlt: 'Parent home screen',
    chips: ['Real-time alerts', 'Shared journal', 'Private by default'],
    cards: [['Diaper is wet', 'Just now'], ['Change logged', 'Skin looks good']],
  },
  staff: {
    sub: 'NICU workspace',
    eyebrow: 'For authorized clinical staff',
    title: <>Every assigned baby, <em>one</em> screen.</>,
    text: 'Moisture, temperature and SpO₂ from each smart diaper, with care alerts kept apart from technical ones.',
    shot: '/assets/landing/m-staff-babies.jpg',
    shotAlt: 'Authorized babies list',
    chips: ['Assigned babies only', 'Timestamped checks', 'Non-diagnostic'],
    cards: [['Bed 4 · High moisture', 'Pinned to top'], ['Check confirmed', '14:28 · by you']],
  },
  admin: {
    sub: 'Hospital admin',
    eyebrow: 'For hospital administrators',
    title: <>Who sees which baby, <em>decided</em> here.</>,
    text: 'Create NICU staff accounts, assign each nurse to their babies, and see which babies still need someone.',
    shot: '/assets/landing/m-staff-alerts.jpg',
    shotAlt: 'Alert center',
    chips: ['Role-based access', 'Private parent logs', 'Non-diagnostic'],
    cards: [['3 nurses assigned', 'NICU ward A'], ['1 baby unassigned', 'Needs attention']],
  },
};

/** Desktop (≥1100px) split layout for sign-in screens. Phones get the form unchanged. */
export function AuthFrame({ role, children }: { role: Role; children: ReactNode }) {
  const isDesktop = useIsDesktop();
  if (!isDesktop) return <>{children}</>;
  const c = COPY[role];
  const tone = role === 'parent' ? 'parent' : 'staff';

  return (
    <div className={`auth2 auth2--${tone}`}>
      <aside className="auth2__panel">
        <div className="auth2__grid" aria-hidden="true" />
        <Link to="/" className="auth2__brand" aria-label="Smart diaper, home">
          <span className="auth2__tile"><LogoMark size={30} /></span>
          <span className="auth2__name">Smart <b>diaper</b></span>
          <span className="auth2__sub">{c.sub}</span>
        </Link>

        <div className="auth2__copy">
          <p className="auth2__eyebrow"><span />{c.eyebrow}</p>
          <h2 className="auth2__title">{c.title}</h2>
          <p className="auth2__text">{c.text}</p>
        </div>

        <div className="auth2__stage" aria-hidden="true">
          <div className="auth2__ring" />
          <div className="auth2__phone">
            <div className="auth2__screen"><img src={c.shot} alt={c.shotAlt} /></div>
          </div>
          <div className="auth2__card auth2__card--a"><i className="auth2__dot auth2__dot--lime" /><div><b>{c.cards[0][0]}</b><small>{c.cards[0][1]}</small></div></div>
          <div className="auth2__card auth2__card--b"><i className="auth2__dot" /><div><b>{c.cards[1][0]}</b><small>{c.cards[1][1]}</small></div></div>
        </div>

        <ul className="auth2__chips">
          {c.chips.map((t) => <li key={t}>{t}</li>)}
        </ul>
      </aside>

      <main className="auth2__side">
        <header className="auth2__top">
          <Link to="/" className="auth2__back"><span aria-hidden="true">←</span> Back to home</Link>
          {role === 'parent' ? (
            <Link to="/staff/sign-in" className="auth2__switch">NICU staff? <b>Sign in here</b></Link>
          ) : (
            <Link to="/parent/sign-in" className="auth2__switch">A parent? <b>Parent app</b></Link>
          )}
        </header>
        <div className="auth2__form">
          <div className="auth2__card-wrap">{children}</div>
        </div>
        <footer className="auth2__foot">
          <span>© {new Date().getFullYear()} Smart Diaper Labs</span>
          <span>Vigilance aid only · non-diagnostic</span>
        </footer>
      </main>
    </div>
  );
}
