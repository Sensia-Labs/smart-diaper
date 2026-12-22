// ---------------------------------------------------------------------------
// CINI landing page (route "/").
// Source design: Figma "CINI-SMART-DIAPER-V1.1" → page "Landing · Web".
// Visual language comes from the app itself: flat brand lime, ink, warm paper,
// Manrope / Inter / Roboto Mono, real app screens, hairline rules. No
// gradients, glows or decorative blobs. Styles: landing.css (`lp-` prefix).
// ---------------------------------------------------------------------------
import { useState } from 'react';
import { Link } from 'react-router-dom';
import './landing.css';
import { Laptop, Phone } from './Devices';

const STEPS = [
  ['01', 'It senses', 'A thin sensor sits inside the diaper and notices wetness the moment it happens.'],
  ['02', 'It tells you', 'The reading reaches the phone over Bluetooth LE and becomes a short, calm message.'],
  ['03', 'You log it', 'One tap records the change, the skin check and a note. Feeds and naps go in the same journal.'],
];

const PARENT_ROWS = [
  ['Diaper status', 'Dry, or time for a fresh start'],
  ['Care journal', 'Changes, feeds and naps together'],
  ['More than one baby', 'Switch profiles in one tap'],
  ['Updates', 'Today and earlier, mark all read'],
];

const NICU_ROWS = [
  ['Moisture', '24-hour relative timeline'],
  ['Garment', 'Temperature · SpO₂'],
  ['Alerts', 'Care vs technical, acknowledge'],
  ['Records', 'Timestamped, with who did it'],
];

const FAQ = [
  ['Does it diagnose anything?', 'No. It notices wetness and keeps a care record. Clinical judgement stays with people.'],
  ['Who can see my baby’s data?', 'Only your family account. In hospital, only staff authorized for that baby.'],
  ['Do I need the sensor to try it?', 'No. The parent app and the NICU workspace both have demo accounts on their sign-in screens.'],
  ['Does it work on my computer too?', 'Yes. Native apps for iPhone and Android, and the full app in any modern browser on Mac, Windows or Linux, with a wider layout on big screens.'],
];

function Arrow() {
  return <span aria-hidden="true" className="lp-arrow">→</span>;
}

export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const close = () => setMenuOpen(false);

  return (
    <div className="lp">
      <a href="#main" className="lp-skip">Skip to content</a>

      {/* ---------------- Nav ---------------- */}
      <header className="lp-nav">
        <div className="lp-wrap lp-nav__inner">
          <Link to="/" className="lp-wordmark" aria-label="cini, home">cini</Link>
          <nav className={`lp-nav__links ${menuOpen ? 'is-open' : ''}`} aria-label="Main">
            <a href="#how" onClick={close}>how it works</a>
            <a href="#parents" onClick={close}>for parents</a>
            <a href="#nicu" onClick={close}>for nicu teams</a>
            <a href="#everywhere" onClick={close}>everywhere</a>
            <a href="#questions" onClick={close}>questions</a>
          </nav>
          <div className="lp-nav__end">
            <Link to="/parent/splash" className="lp-btn lp-btn--ink lp-btn--sm">Open the app</Link>
            <button
              type="button"
              className="lp-menu"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
            >
              {menuOpen ? 'close' : 'menu'}
            </button>
          </div>
        </div>
      </header>

      <main id="main">
        {/* ---------------- Hero ---------------- */}
        <section className="lp-hero">
          <div className="lp-wrap lp-hero__grid">
            <div className="lp-hero__copy">
              <p className="lp-mono">cini / smart diaper for home &amp; the nicu</p>
              <h1 className="lp-h1">Closer to every little moment.</h1>
              <p className="lp-hero__lead">
                A small sensor in the diaper notices wetness and tells your phone. Parents stop guessing.
                NICU nurses see which baby needs them next.
              </p>
              <div className="lp-actions">
                <Link to="/parent/splash" className="lp-btn lp-btn--ink">Try the parent app <Arrow /></Link>
                <Link to="/staff/sign-in" className="lp-btn lp-btn--line">NICU workspace</Link>
              </div>
              <p className="lp-mono lp-hero__note">Vigilance aid only · non-diagnostic</p>
            </div>

            <div className="lp-hero__screens">
              <p className="lp-mono lp-hero__cap lp-hero__cap--a">fig. 1 — parent app, iPhone</p>
              <p className="lp-mono lp-hero__cap lp-hero__cap--b">fig. 2 — nicu workspace, Android</p>
              <Phone
                kind="android"
                className="lp-hero__phone lp-hero__phone--back"
                width={268}
                time="14:32"
                src="/assets/landing/m-staff-dashboard.jpg"
                alt="CINI NICU baby dashboard on Android showing a high moisture level, temperature and SpO2"
              />
              <Phone
                kind="ios"
                className="lp-hero__phone lp-hero__phone--front"
                width={300}
                src="/assets/landing/m-parent-home.jpg"
                alt="CINI parent home screen on iPhone: diaper update, today at a glance and recent care"
              />
            </div>
          </div>
        </section>

        {/* ---------------- How it works ---------------- */}
        <section id="how" className="lp-section">
          <div className="lp-wrap">
            <div className="lp-head">
              <div>
                <p className="lp-label">01 — how it works</p>
                <h2 className="lp-h2">Three small steps.<br />No more guessing.</h2>
              </div>
              <p className="lp-body lp-head__aside">
                The diaper does the noticing. You do the caring. The app keeps a record of both, so the next person
                on shift or the other parent at home picks up exactly where you left off.
              </p>
            </div>
            <hr className="lp-rule" />
            <ol className="lp-steps">
              {STEPS.map(([n, title, body]) => (
                <li key={n}>
                  <span className="lp-mono lp-muted">{n}</span>
                  <h3>{title}</h3>
                  <p className="lp-body">{body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------------- Parents ---------------- */}
        <section id="parents" className="lp-section lp-section--paper">
          <div className="lp-wrap lp-split">
            <div className="lp-art">
              <img src="/assets/landing/parent-illustration.svg" alt="A parent holding a phone, with a diaper sensor confirming a check" width={360} height={400} />
            </div>
            <div className="lp-split__copy">
              <p className="lp-label">02 — for parents</p>
              <h2 className="lp-h2 lp-h2--md">Small updates.<br />More peace of mind.</h2>
              <p className="lp-body">
                The first months are loud enough. CINI only speaks up when something changed, and keeps the rest
                of the day in a journal you can read in ten seconds.
              </p>
              <dl className="lp-table">
                {PARENT_ROWS.map(([k, v]) => (
                  <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
                ))}
              </dl>
              <Link to="/parent/splash" className="lp-btn lp-btn--ink">Try the parent app <Arrow /></Link>
            </div>
          </div>
        </section>

        {/* ---------------- NICU ---------------- */}
        <section id="nicu" className="lp-section lp-section--ink">
          <div className="lp-wrap lp-split lp-split--reverse">
            <div className="lp-split__copy">
              <p className="lp-label lp-label--dim">03 — for nicu teams</p>
              <h2 className="lp-h2 lp-h2--md">Which baby needs you next.</h2>
              <p className="lp-body">
                Each nurse sees only the babies they are authorized for. Babies with an active alert are pinned to
                the top, and care alerts are kept apart from a sensor that simply lost signal.
              </p>
              <dl className="lp-table lp-table--spec">
                {NICU_ROWS.map(([k, v]) => (
                  <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
                ))}
              </dl>
              <Link to="/staff/sign-in" className="lp-btn lp-btn--lime">Open the NICU workspace <Arrow /></Link>
            </div>
            <div className="lp-pair">
              <Phone kind="ios" width={268} time="14:32" className="lp-pair__a" src="/assets/landing/m-staff-babies.jpg" alt="Authorized babies list with a pinned baby that needs attention" />
              <Phone kind="android" width={268} time="14:33" className="lp-pair__b" src="/assets/landing/m-staff-alerts.jpg" alt="Alert center separating care alerts from technical alerts" />
            </div>
          </div>
        </section>

        {/* ---------------- Everywhere ---------------- */}
        <section id="everywhere" className="lp-section lp-section--paper lp-every">
          <div className="lp-wrap">
            <div className="lp-head">
              <div>
                <p className="lp-label">04 — everywhere</p>
                <h2 className="lp-h2">One app. Phone,<br />tablet and desktop.</h2>
              </div>
              <p className="lp-body lp-head__aside">
                The same CINI runs as a native app on iPhone and Android, and in the browser on any laptop or
                ward computer. On a big screen the NICU workspace opens up: every authorized baby in a sidebar,
                the selected baby’s dashboard beside it.
              </p>
            </div>

            <div className="lp-stage">
              <Laptop
                className="lp-stage__laptop"
                src="/assets/landing/d-staff-dashboard.jpg"
                alt="CINI NICU workspace on a laptop: sidebar with authorized babies and alerts, wide baby dashboard"
              />
              <Phone kind="ios" width={210} className="lp-stage__ios" src="/assets/landing/m-parent-journal.jpg" alt="CINI care journal on iPhone" />
              <Phone kind="android" width={196} time="14:33" className="lp-stage__android" src="/assets/landing/m-staff-alerts.jpg" alt="CINI alert center on Android" />
            </div>

            <ul className="lp-platforms">
              <li><span className="lp-mono">ios</span><b>iPhone &amp; iPad</b><small>Native app</small></li>
              <li><span className="lp-mono">android</span><b>Android phones</b><small>Native app</small></li>
              <li><span className="lp-mono">web</span><b>Mac, Windows, Linux</b><small>Chrome, Safari, Edge, Firefox</small></li>
              <li><span className="lp-mono">sync</span><b>One account</b><small>Same data on every device</small></li>
            </ul>
          </div>
        </section>

        {/* ---------------- Principle ---------------- */}
        <section className="lp-section lp-section--tall">
          <div className="lp-wrap">
            <p className="lp-label">05 — what it is not</p>
            <p className="lp-statement">
              CINI is a vigilance aid. It tells you a diaper is wet. It does not diagnose, and it never replaces a
              bedside check or the NICU monitors.
            </p>
          </div>
        </section>

        {/* ---------------- Questions ---------------- */}
        <section id="questions" className="lp-section lp-section--paper">
          <div className="lp-wrap lp-faq">
            <div>
              <p className="lp-label">06 — questions</p>
              <h2 className="lp-h2 lp-h2--sm">Asked by<br />parents &amp; nurses.</h2>
            </div>
            <div className="lp-faq__list">
              {FAQ.map(([q, a]) => (
                <details key={q}>
                  <summary>{q}</summary>
                  <p className="lp-body">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* ---------------- Footer ---------------- */}
      <footer className="lp-footer">
        <div className="lp-wrap">
          <div className="lp-footer__top">
            <p className="lp-h2 lp-h2--sm">Try it tonight.</p>
            <div className="lp-actions">
              <Link to="/parent/splash" className="lp-btn lp-btn--ink">Parent app <Arrow /></Link>
              <Link to="/staff/sign-in" className="lp-btn lp-btn--line">NICU workspace</Link>
            </div>
          </div>
          <p className="lp-giant" aria-hidden="true">cini</p>
          <hr className="lp-rule" />
          <div className="lp-footer__bottom lp-mono">
            <span>Care Intelligence for Neonates &amp; Infants</span>
            <span>Vigilance aid only · non-diagnostic</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
