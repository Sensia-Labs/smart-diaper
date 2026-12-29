import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './app-start.css';
import { t } from '../i18n';
import { LogoMark } from '../landing/Logo';
import { LangSwitch } from '../components/LangSwitch';

// First screen of the installed iOS / Android app. The marketing landing page
// is only shown on the web; on a phone the app opens straight to its roles.
export function AppStart() {
  const navigate = useNavigate();

  useEffect(() => {
    // Already signed in on this device: go straight back to your app.
    const has = (key: string) => {
      try {
        return Boolean(window.localStorage.getItem(key));
      } catch {
        return false;
      }
    };
    if (has('cini:session:parent')) navigate('/parent/home', { replace: true });
    else if (has('cini:session:staff')) navigate('/staff/babies', { replace: true });
    else if (has('cini:session:admin')) navigate('/admin', { replace: true });
  }, [navigate]);

  return (
    <main className="start">
      <LangSwitch />
      <div className="start__top">
        <div className="start__logo" aria-hidden="true">
          <LogoMark size={36} />
        </div>
        <h1 className="start__word">Smart Diaper</h1>
        <p className="start__tag">{t('Closer to every little moment.')}</p>
      </div>

      <img className="start__art" src="/assets/landing/parent-illustration.svg" alt="" />

      <div className="start__actions">
        <p className="start__ask">{t('Who is using Smart Diaper?')}</p>
        <Link className="start__btn start__btn--ink" to="/parent/splash">
          <b>{t('I’m a parent')}</b>
          <span>{t('Diaper updates and a care journal at home')}</span>
        </Link>
        <Link className="start__btn" to="/staff/sign-in">
          <b>{t('NICU staff')}</b>
          <span>{t('Your assigned babies, alerts and care')}</span>
        </Link>
        <Link className="start__admin" to="/admin/sign-in">{t('Hospital admin sign in')}</Link>
        <p className="start__note">{t('Vigilance aid only · non-diagnostic · v{0}', __APP_VERSION__)}</p>
      </div>
    </main>
  );
}
