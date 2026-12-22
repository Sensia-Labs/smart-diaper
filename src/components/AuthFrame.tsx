import type { ReactNode } from 'react';
import { useIsDesktop } from '../hooks/useIsDesktop';
import '../styles/auth-frame.css';

/** Desktop (≥1100px) split layout for sign-in screens. Phones get the form unchanged. */
export function AuthFrame({ role, children }: { role: 'staff' | 'parent'; children: ReactNode }) {
  const isDesktop = useIsDesktop();
  if (!isDesktop) return <>{children}</>;

  return (
    <div className={`auth-split auth-split--${role}`}>
      <aside className="auth-split__panel">
        <div className="auth-split__brand">
          <span className="auth-split__wordmark">cini</span>
          <span className="auth-split__sub">{role === 'staff' ? 'NICU workspace' : 'for parents'}</span>
        </div>

        {role === 'staff' ? (
          <>
            <div className="auth-split__copy">
              <p className="auth-split__eyebrow">For authorized clinical staff</p>
              <h2 className="auth-split__title">Every assigned baby, one screen.</h2>
              <p className="auth-split__text">
                Moisture, temperature and SpO₂ from each smart diaper, with care alerts kept apart from
                technical ones.
              </p>
            </div>
            <img className="auth-split__shot auth-split__shot--wide" src="/assets/landing/d-staff-dashboard.jpg" alt="" />
            <ul className="auth-split__facts">
              <li>Access limited to your assigned babies</li>
              <li>Every check timestamped with who did it</li>
              <li>Vigilance aid only · non-diagnostic</li>
            </ul>
          </>
        ) : (
          <>
            <div className="auth-split__copy">
              <p className="auth-split__eyebrow">Welcome back</p>
              <h2 className="auth-split__title">Closer to every little moment.</h2>
              <p className="auth-split__text">
                Know when it’s time for a fresh diaper, and keep feeds, naps and changes in one calm journal.
              </p>
            </div>
            <img className="auth-split__art" src="/assets/landing/parent-illustration.svg" alt="" />
            <p className="auth-split__note">Your baby’s data is only shared with the people you choose.</p>
          </>
        )}
      </aside>
      <div className="auth-split__form">
        <div className="auth-split__card">{children}</div>
      </div>
    </div>
  );
}
