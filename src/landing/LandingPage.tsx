// ---------------------------------------------------------------------------
// CINI landing page (route "/").
// Product-marketing layout: floating pill nav, hero with live UI cards, bento
// feature grid, dark NICU band, CTA card, multi-column footer.
// Real app screens via ./Devices. Styles: landing.css (`lp-` prefix).
// ---------------------------------------------------------------------------
import React, { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { isDemoMode } from '../api/client';
import './landing.css';
import { Phone } from './Devices';
import { Logo } from './Logo';

/* ---------- Icons (24px stroke) ---------- */
const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const Icon = {
  drop: <svg viewBox="0 0 24 24" {...P}><path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11Z" /></svg>,
  bell: <svg viewBox="0 0 24 24" {...P}><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Z" /><path d="M10 20a2 2 0 0 0 4 0" /></svg>,
  check: <svg viewBox="0 0 24 24" {...P}><rect x="4" y="4" width="16" height="16" rx="5" /><path d="m8.5 12 2.5 2.5 4.5-5" /></svg>,
  book: <svg viewBox="0 0 24 24" {...P}><path d="M5 4h10a4 4 0 0 1 4 4v12H9a4 4 0 0 1-4-4V4Z" /><path d="M9 9h6M9 13h4" /></svg>,
  users: <svg viewBox="0 0 24 24" {...P}><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0" /><path d="M16 5.2a3 3 0 0 1 0 5.6M17.5 14.2A5.5 5.5 0 0 1 20.5 19" /></svg>,
  shield: <svg viewBox="0 0 24 24" {...P}><path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6l-7-3Z" /><path d="m9 12 2 2 4-4" /></svg>,
  pulse: <svg viewBox="0 0 24 24" {...P}><path d="M3 12h4l2-5 4 10 2-5h6" /></svg>,
  thermo: <svg viewBox="0 0 24 24" {...P}><path d="M10 14.5V5a2 2 0 1 1 4 0v9.5a4 4 0 1 1-4 0Z" /><path d="M12 9v7" /></svg>,
  alert: <svg viewBox="0 0 24 24" {...P}><path d="M12 4 2.8 19.5h18.4L12 4Z" /><path d="M12 10v4M12 17h.01" /></svg>,
  clock: <svg viewBox="0 0 24 24" {...P}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>,
  devices: <svg viewBox="0 0 24 24" {...P}><rect x="2.5" y="5" width="14" height="10" rx="1.5" /><path d="M1 18h17" /><rect x="17.5" y="9" width="5" height="10" rx="1.2" /></svg>,
  bluetooth: <svg viewBox="0 0 24 24" {...P}><path d="m7 7 10 10-5 4V3l5 4L7 17" /></svg>,
};

function Arrow() {
  return (
    <svg className="lp-arrow" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" {...P}>
      <path d="M4 10h12M11 5l5 5-5 5" />
    </svg>
  );
}

/* ---------- Scroll reveal ---------- */
function Reveal({ children, className = '', delay = 0, as: Tag = 'div' }: { children: ReactNode; className?: string; delay?: number; as?: 'div' | 'li' | 'section' }) {
  const ref = useRef<HTMLElement | null>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setShown(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } }, { threshold: 0.12 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag
      ref={ref as never}
      className={`lp-reveal ${shown ? 'is-in' : ''} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </Tag>
  );
}

/* ---------- Content ---------- */
const STEPS = [
  { icon: Icon.drop, title: 'It senses', body: 'A thin, soft sensor sits inside the diaper and notices wetness the moment it happens.' },
  { icon: Icon.bluetooth, title: 'It tells you', body: 'The reading reaches your phone over Bluetooth LE and becomes a short, calm message.' },
  { icon: Icon.check, title: 'You log it', body: 'One tap records the change, skin check and a note. Feeds and naps live in the same journal.' },
];

const NICU = [
  { icon: Icon.pulse, k: 'Moisture', v: '24-hour relative timeline per baby' },
  { icon: Icon.thermo, k: 'Garment', v: 'Temperature and SpO₂ at a glance' },
  { icon: Icon.alert, k: 'Alerts', v: 'Care vs technical, with acknowledge' },
  { icon: Icon.clock, k: 'Records', v: 'Timestamped, with who did it' },
];

const FAQ = [
  ['Does it diagnose anything?', 'No. Smart Diaper notices wetness and keeps a care record. Clinical judgement always stays with people.'],
  ['Who can see my baby’s data?', 'Only your family account sees your care journal. Administrators can see your contact details, your babies’ names and birth dates, and your shared caregivers. In hospital, only verified staff from a baby’s own care team can open its record.'],
  ['Do I need the sensor to try it?', isDemoMode
    ? 'No. The parent app and the NICU workspace both have demo accounts on their sign-in screens.'
    : 'No. Create a parent account and keep your care journal without a sensor. NICU staff also create their own account; an administrator then verifies them before they can see any baby.'],
  ['Does it work on my computer too?', 'Yes. Native apps for iPhone and Android, plus the full app in any modern browser on Mac, Windows or Linux, with a wider layout on big screens.'],
];

/* ---------- Motion: pointer parallax, scroll progress, card tilt ---------- */
function useLandingMotion(root: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const vh = window.innerHeight;
        el.querySelectorAll<HTMLElement>('[data-scroll]').forEach((n) => {
          const r = n.getBoundingClientRect();
          const p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh));
          n.style.setProperty('--sp', p.toFixed(3));
        });
      });
    };
    const hero = el.querySelector<HTMLElement>('.lp-hero');
    const onMove = (e: PointerEvent) => {
      if (!hero) return;
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
      hero.style.setProperty('--my', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
    };
    const onTilt = (e: PointerEvent) => {
      const card = (e.target as HTMLElement).closest<HTMLElement>('[data-tilt]');
      el.querySelectorAll<HTMLElement>('[data-tilt]').forEach((c) => { if (c !== card) { c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); } });
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width) - 0.5) * 10}deg`);
      card.style.setProperty('--rx', `${(0.5 - ((e.clientY - r.top) / r.height)) * 10}deg`);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    hero?.addEventListener('pointermove', onMove);
    el.addEventListener('pointermove', onTilt);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      hero?.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointermove', onTilt);
    };
  }, [root]);
}

function Words({ text }: { text: string }) {
  return (
    <>
      {text.split(' ').map((w, i) => (
        <React.Fragment key={i}>
          {i > 0 && ' '}
          <span className="lp-word" style={{ animationDelay: `${120 + i * 70}ms` }}>{w}</span>
        </React.Fragment>
      ))}
    </>
  );
}

type Item = { t: string; d: string };
function Panel({ id, tone, eyebrow, title, items, phone, cta }: {
  id: string; tone: 'lime' | 'ink' | 'soft'; eyebrow: string; title: ReactNode; items: Item[];
  phone: { src: string; alt: string; kind?: 'ios' | 'android' }; cta?: ReactNode;
}) {
  return (
    <section id={id} className="lp-panel-wrap">
      <div className="lp-wrap">
        <div className={`lp-panel lp-panel--${tone}`}>
          <Reveal className="lp-panel__copy">
            <p className="lp-eyebrow">{eyebrow}</p>
            <h2 className="lp-panel__title">{title}</h2>
            <ol className="lp-numbered">
              {items.map((it, i) => (
                <li key={it.t}>
                  <span className="lp-numbered__n">{i + 1}</span>
                  <div><h3>{it.t}</h3><p>{it.d}</p></div>
                </li>
              ))}
            </ol>
            {cta}
          </Reveal>
          <Reveal delay={120} className="lp-panel__media"><div className="lp-panel__spin" data-scroll>
            <Phone kind={phone.kind ?? 'ios'} width={330} className="lp-panel__phone" src={phone.src} alt={phone.alt} />
          </div></Reveal>
        </div>
      </div>
    </section>
  );
}

export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const close = () => setMenuOpen(false);
  const rootRef = useRef<HTMLDivElement>(null);
  useLandingMotion(rootRef);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  return (
    <div className="lp" ref={rootRef}>
      <a href="#main" className="lp-skip">Skip to content</a>

      {/* ---------------- Nav ---------------- */}
      <header className={`lp-nav ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="lp-nav__pill">
          <Link to="/" className="lp-wordmark" aria-label="Smart diaper, home"><Logo /></Link>
          <nav className={`lp-nav__links ${menuOpen ? 'is-open' : ''}`} aria-label="Main">
            <a href="#how" onClick={close}>How it works</a>
            <a href="#parents" onClick={close}>Parents</a>
            <a href="#nicu" onClick={close}>NICU teams</a>
            <a href="#everywhere" onClick={close}>Platforms</a>
            <a href="#questions" onClick={close}>FAQ</a>
          </nav>
          <div className="lp-nav__end">
            <Link to="/staff/sign-in" className="lp-nav__signin">Staff sign in</Link>
            <Link to="/parent/splash" className="lp-btn lp-btn--ink lp-btn--sm lp-nav__cta">Get started <span className="lp-nav__cta-ico"><Arrow /></span></Link>
            <button
              type="button"
              className="lp-menu"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
            >
              <span /><span />
            </button>
          </div>
        </div>
      </header>

      <main id="main">
        {/* ---------------- Hero ---------------- */}
        <section className="lp-hero">
          <div className="lp-hero__bg" aria-hidden="true" />
          <div className="lp-wrap lp-hero__grid">
            <div className="lp-hero__copy">
              <Reveal>
                <span className="lp-badge"><b>New</b> NICU workspace now on desktop <Arrow /></span>
              </Reveal>
              <Reveal delay={0}>
                <h1 className="lp-h1"><Words text="Closer to every" /> <em className="lp-word" style={{ animationDelay: '330ms' }}>little</em> <Words text="moment." /></h1>
              </Reveal>
              <Reveal delay={120}>
                <p className="lp-hero__lead">
                  A smart diaper sensor that notices wetness and gently tells your phone. Parents stop guessing.
                  NICU nurses see which baby needs them next.
                </p>
              </Reveal>
              <Reveal delay={180} className="lp-actions">
                <Link to="/parent/splash" className="lp-btn lp-btn--ink">Try the parent app <Arrow /></Link>
                <Link to="/staff/sign-in" className="lp-btn lp-btn--ghost">Explore NICU workspace</Link>
              </Reveal>
              <Reveal delay={240}>
                <ul className="lp-hero__stats">
                  <li><b>Real-time</b><span>wetness alerts</span></li>
                  <li><b>1 tap</b><span>to log a change</span></li>
                  <li><b>iOS · Android · Web</b><span>one account</span></li>
                </ul>
              </Reveal>
            </div>

            <div className="lp-hero__screens" data-scroll>
              <div className="lp-hero__ring" aria-hidden="true" />
              <Phone
                kind="android"
                className="lp-hero__phone lp-hero__phone--back"
                width={262}
                time="14:32"
                src="/assets/landing/m-staff-dashboard.jpg"
                alt="Smart Diaper NICU baby dashboard on Android showing moisture level, temperature and SpO2"
              />
              <Phone
                kind="ios"
                className="lp-hero__phone lp-hero__phone--front"
                width={292}
                src="/assets/landing/m-parent-home.jpg"
                alt="Smart Diaper parent home screen on iPhone: diaper update, today at a glance and recent care"
              />
              <div className="lp-float lp-float--a" aria-hidden="true">
                <span className="lp-float__icon lp-float__icon--lime">{Icon.drop}</span>
                <div><b>Diaper is wet</b><small>Mia · just now</small></div>
              </div>
              <div className="lp-float lp-float--b" aria-hidden="true">
                <span className="lp-float__icon">{Icon.check}</span>
                <div><b>Change logged</b><small>Skin looks good</small></div>
              </div>
              <div className="lp-float lp-float--c" aria-hidden="true">
                <span className="lp-live" /> Sensor connected
              </div>
            </div>
          </div>
        </section>

        {/* ---------------- Trust strip ---------------- */}
        <section className="lp-strip" aria-label="Highlights">
          <div className="lp-wrap lp-strip__inner">
            <span>{Icon.bluetooth} Bluetooth LE sensor</span>
            <span>{Icon.shield} Private family accounts</span>
            <span>{Icon.users} Role-based NICU access</span>
            <span>{Icon.devices} Phone, tablet &amp; desktop</span>
          </div>
        </section>

        {/* ---------------- How it works ---------------- */}
        <section id="how" className="lp-section">
          <div className="lp-wrap">
            <Reveal className="lp-head lp-head--center">
              <p className="lp-eyebrow">How it works</p>
              <h2 className="lp-h2">Three small steps. No more guessing.</h2>
              <p className="lp-body">
                The diaper does the noticing. You do the caring. Smart Diaper keeps a record of both, so the next person on
                shift picks up exactly where you left off.
              </p>
            </Reveal>
            <ol className="lp-steps">
              {STEPS.map((s, i) => (
                <Reveal as="li" key={s.title} delay={i * 90} className="lp-card lp-step" data-tilt>
                  <div className="lp-step__top">
                    <span className="lp-iconbox">{s.icon}</span>
                    <span className="lp-step__n">0{i + 1}</span>
                  </div>
                  <h3>{s.title}</h3>
                  <p className="lp-body">{s.body}</p>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        <Panel
          id="parents"
          tone="lime"
          eyebrow="For parents"
          title={<>Small updates.<br />More peace of mind.</>}
          items={[
            { t: 'Diaper status, at a glance', d: 'Dry, or time for a fresh start. A calm notification instead of a midnight check.' },
            { t: 'One care journal', d: 'Changes, feeds and naps together, in order, readable in ten seconds.' },
            { t: 'More than one baby', d: 'Switch profiles in a single tap. Twins welcome.' },
            { t: 'Private by default', d: 'Only your family account sees your baby’s data.' },
          ]}
          phone={{ src: '/assets/landing/m-parent-home.jpg', alt: 'Parent home screen with diaper status' }}
          cta={<Link to="/parent/splash" className="lp-btn lp-btn--ink">Try the parent app <Arrow /></Link>}
        />

        {/* ---------------- NICU ---------------- */}
        <section id="nicu" className="lp-section lp-section--ink">
          <div className="lp-nicu__glow" aria-hidden="true" />
          <div className="lp-wrap lp-split">
            <Reveal className="lp-split__copy">
              <p className="lp-eyebrow lp-eyebrow--lime">For NICU teams</p>
              <h2 className="lp-h2">Know which baby needs you next.</h2>
              <p className="lp-body">
                Each nurse sees only the babies they are authorized for. Babies with an active alert are pinned to the
                top, and care alerts are kept apart from a sensor that simply lost signal.
              </p>
              <ul className="lp-features">
                {NICU.map((f) => (
                  <li key={f.k}>
                    <span className="lp-iconbox lp-iconbox--dark">{f.icon}</span>
                    <div><b>{f.k}</b><span>{f.v}</span></div>
                  </li>
                ))}
              </ul>
              <Link to="/staff/sign-in" className="lp-btn lp-btn--lime">Open the NICU workspace <Arrow /></Link>
            </Reveal>
            <Reveal delay={120} className="lp-pair">
              <Phone kind="ios" width={262} time="14:32" className="lp-pair__a" src="/assets/landing/m-staff-babies.jpg" alt="Authorized babies list with a pinned baby that needs attention" />
              <Phone kind="android" width={262} time="14:33" className="lp-pair__b" src="/assets/landing/m-staff-alerts.jpg" alt="Alert center separating care alerts from technical alerts" />
              <div className="lp-float lp-float--dark lp-float--d" aria-hidden="true">
                <span className="lp-float__icon lp-float__icon--alert">{Icon.alert}</span>
                <div><b>Bed 4 · High moisture</b><small>Pinned to top</small></div>
              </div>
            </Reveal>
          </div>
        </section>

        <Panel
          id="everywhere"
          tone="ink"
          eyebrow="Platforms"
          title={<>One app. Phone,<br />tablet and desktop.</>}
          items={[
            { t: 'iPhone & iPad', d: 'A native app, with notifications the moment a diaper is wet.' },
            { t: 'Android phones', d: 'The same native app and the same calm alerts.' },
            { t: 'Mac, Windows, Linux', d: 'The full app in Chrome, Safari, Edge or Firefox, with a wide NICU layout.' },
            { t: 'One account', d: 'The same data on every device, so the next person picks up where you left off.' },
          ]}
          phone={{ src: '/assets/landing/m-parent-journal.jpg', alt: 'Care journal on iPhone' }}
        />

        {/* ---------------- Principle ---------------- */}
        <section className="lp-section lp-section--soft lp-principle">
          <Reveal className="lp-wrap">
            <span className="lp-iconbox lp-iconbox--lime lp-principle__icon">{Icon.shield}</span>
            <p className="lp-statement">
              Smart Diaper is a <mark>vigilance aid</mark>. It tells you a diaper is wet. It does not diagnose, and it never
              replaces a bedside check or the NICU monitors.
            </p>
          </Reveal>
        </section>

        <Panel
          id="questions"
          tone="soft"
          eyebrow="FAQ"
          title={<>Asked by parents<br />&amp; nurses.</>}
          items={FAQ.map(([t, d]) => ({ t, d }))}
          phone={{ src: '/assets/landing/m-staff-alerts.jpg', alt: 'Alert center separating care alerts from technical alerts', kind: 'android' }}
        />

        {/* ---------------- CTA ---------------- */}
        <section className="lp-cta-wrap">
          <Reveal className="lp-wrap">
            <div className="lp-cta">
              <div className="lp-cta__copy">
                <h2 className="lp-h2">Try it tonight.</h2>
                <p className="lp-body">{isDemoMode
                  ? 'Demo accounts are ready on both sign-in screens. It takes less than a minute.'
                  : 'Create your parent account in less than a minute.'}</p>
              </div>
              <div className="lp-actions">
                <Link to="/parent/splash" className="lp-btn lp-btn--ink">Open the parent app <Arrow /></Link>
                <Link to="/staff/sign-in" className="lp-btn lp-btn--ghost">NICU workspace</Link>
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      {/* ---------------- Footer ---------------- */}
      <footer className="lp-footer">
        <div className="lp-wrap">
          <div className="lp-footer__grid">
            <div className="lp-footer__brand">
              <Link to="/" className="lp-wordmark" aria-label="Smart diaper, home"><Logo /></Link>
              <p>Care Intelligence for Neonates &amp; Infants. A smart diaper for home and the NICU.</p>
            </div>
            <div>
              <h4>Product</h4>
              <a href="#how">How it works</a>
              <a href="#parents">For parents</a>
              <a href="#nicu">For NICU teams</a>
              <a href="#everywhere">Platforms</a>
            </div>
            <div>
              <h4>Apps</h4>
              <Link to="/parent/splash">Parent app</Link>
              <Link to="/staff/sign-in">NICU workspace</Link>
            </div>
            <div>
              <h4>Help</h4>
              <a href="#questions">FAQ</a>
            </div>
          </div>
          <div className="lp-footer__bottom">
            <span>© {new Date().getFullYear()} Smart Diaper Labs. All rights reserved.</span>
            <span>Vigilance aid only · non-diagnostic</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
