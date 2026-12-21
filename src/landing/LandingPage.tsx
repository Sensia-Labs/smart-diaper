import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import './landing.css';

/* ---------------------------------------------------------------------------
   Icons (stroke-based, currentColor)
   ------------------------------------------------------------------------- */

type IconProps = { size?: number; color?: string; className?: string };

function makeIcon(children: ReactNode) {
  return function Icon({ size = 24, color, className }: IconProps) {
    return (
      <svg
        className={className}
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={color ? { color } : undefined}
        aria-hidden="true"
      >
        {children}
      </svg>
    );
  };
}

const ArrowRight = makeIcon(
  <>
    <path d="M5 12h14" />
    <path d="M12 5l7 7-7 7" />
  </>,
);
const ChevronDown = makeIcon(<path d="M6 9l6 6 6-6" />);
const ChevronRight = makeIcon(<path d="M9 6l6 6-6 6" />);
const Heart = makeIcon(
  <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />,
);
const Drop = makeIcon(
  <path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z" />,
);
const Bell = makeIcon(
  <>
    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
  </>,
);
const Home = makeIcon(
  <>
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <path d="M9 22V12h6v10" />
  </>,
);
const Book = makeIcon(
  <>
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
  </>,
);
const Person = makeIcon(
  <>
    <circle cx="12" cy="7" r="4" />
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
  </>,
);
const Clock = makeIcon(
  <>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 6v6l4 2" />
  </>,
);
const Grid = makeIcon(
  <>
    <rect x="3" y="3" width="7" height="7" rx="1.5" />
    <rect x="14" y="3" width="7" height="7" rx="1.5" />
    <rect x="3" y="14" width="7" height="7" rx="1.5" />
    <rect x="14" y="14" width="7" height="7" rx="1.5" />
  </>,
);
const Bluetooth = makeIcon(<path d="M7 7l10 10-5 5V2l5 5L7 17" />);
const Check = makeIcon(<path d="M20 6L9 17l-5-5" />);
const CheckCircle = makeIcon(
  <>
    <circle cx="12" cy="12" r="10" />
    <path d="M8 12l3 3 5-6" />
  </>,
);
const Thermo = makeIcon(<path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0z" />);
const Pulse = makeIcon(<path d="M22 12h-4l-3 9L9 3l-3 9H2" />);
const Lock = makeIcon(
  <>
    <rect x="3" y="11" width="18" height="11" rx="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </>,
);
const Bolt = makeIcon(<path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />);
const Signal = makeIcon(
  <>
    <path d="M12 12h.01" />
    <path d="M5.5 15.5a6.5 6.5 0 0 1 0-7" />
    <path d="M18.5 8.5a6.5 6.5 0 0 1 0 7" />
    <path d="M2 18a10 10 0 0 1 0-12" />
    <path d="M22 18a10 10 0 0 0 0-12" />
  </>,
);
const Shield = makeIcon(<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />);
const Info = makeIcon(
  <>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 16v-4" />
    <path d="M12 8h.01" />
  </>,
);

const muted = '#70727a';

/* ---------------------------------------------------------------------------
   Status bar
   ------------------------------------------------------------------------- */

function StatusBar() {
  return (
    <div className="ph-status">
      <span className="mono">9:41</span>
      <span className="ph-status__icons">
        <svg width="16" height="11" viewBox="0 0 16 11" fill="currentColor" aria-hidden="true">
          <rect x="0" y="7" width="3" height="4" rx="1" opacity="0.4" />
          <rect x="4" y="5" width="3" height="6" rx="1" opacity="0.6" />
          <rect x="8" y="3" width="3" height="8" rx="1" opacity="0.8" />
          <rect x="12" y="0" width="3" height="11" rx="1" />
        </svg>
        <svg
          width="15"
          height="11"
          viewBox="0 0 15 11"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M1 4a9.5 9.5 0 0 1 13 0" />
          <path d="M3.4 6.6a6 6 0 0 1 8.2 0" />
          <circle cx="7.5" cy="8.8" r="1.1" fill="currentColor" stroke="none" />
        </svg>
        <svg width="24" height="12" viewBox="0 0 24 12" fill="none" aria-hidden="true">
          <rect x="0.5" y="0.5" width="20" height="11" rx="3" stroke="currentColor" opacity="0.5" />
          <rect x="2.2" y="2.2" width="14.6" height="7.6" rx="2" fill="currentColor" />
          <rect x="22" y="3.5" width="2" height="5" rx="1" fill="currentColor" opacity="0.5" />
        </svg>
      </span>
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Phone frame
   ------------------------------------------------------------------------- */

function PhoneFrame({
  variant,
  children,
}: {
  variant?: 'left' | 'center' | 'right';
  children: ReactNode;
}) {
  return (
    <div className={`phone ${variant ? `phone--${variant}` : ''}`}>
      <div className="phone__screen">
        <div className="phone__island" />
        {children}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Parent app — Home screen mockup
   ------------------------------------------------------------------------- */

function ParentHomeScreen() {
  return (
    <div
      className="ph-app--parent"
      style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}
    >
      <StatusBar />
      <div className="ph-scroll">
        <div className="ph-toprow">
          <div>
            <div className="ph-cap">GOOD MORNING</div>
            <div className="ph-greet">Hello, Maya.</div>
          </div>
          <div className="ph-iconbtn" aria-hidden="true">
            <Bell size={19} />
            <span className="ph-dot" />
          </div>
        </div>

        <div className="ph-card">
          <div className="ph-baby">
            <span className="ph-chip ph-chip--sage">
              <Heart size={17} />
            </span>
            <span style={{ flex: 1 }}>
              <span className="ph-baby__name" style={{ display: 'block' }}>
                Noah
              </span>
              <span className="ph-baby__meta" style={{ display: 'block' }}>
                6 weeks · 4.2 kg
              </span>
            </span>
            <ChevronDown size={17} color={muted} />
          </div>
        </div>

        <div className="ph-card ph-card--peach">
          <div className="ph-update">
            <div className="ph-update__top">
              <span className="ph-update__label">DIAPER UPDATE</span>
              <Drop size={19} color="#8b4f35" />
            </div>
            <div className="ph-update__headline">Time for a fresh start.</div>
            <div className="ph-update__body">Moisture detected at 12:47.</div>
            <span className="ph-pill">
              Check diaper
              <ArrowRight size={16} />
            </span>
          </div>
        </div>

        <div className="ph-sec">
          <span className="ph-sec__title">Today, at a glance</span>
          <span className="ph-sec__link">View journal</span>
        </div>

        <div className="ph-stats">
          <div className="ph-stat ph-stat--sage">
            <span className="ph-stat__num">6</span>
            <span className="ph-stat__label">Diaper changes</span>
          </div>
          <div className="ph-stat ph-stat--mint">
            <span className="ph-stat__num">5</span>
            <span className="ph-stat__label">Feeds</span>
          </div>
          <div className="ph-stat ph-stat--peach">
            <span className="ph-stat__num">14h</span>
            <span className="ph-stat__label">Sleep</span>
          </div>
        </div>

        <div className="ph-sec">
          <span className="ph-sec__title">Recent care</span>
        </div>

        <div className="ph-card">
          <div className="ph-row">
            <span className="ph-chip ph-chip--sage">
              <Drop size={16} />
            </span>
            <span style={{ flex: 1 }}>
              <span className="ph-row__title" style={{ display: 'block' }}>
                Diaper changed
              </span>
              <span className="ph-row__sub" style={{ display: 'block' }}>
                12:20 · Logged by you
              </span>
            </span>
            <ChevronRight size={14} color={muted} />
          </div>
        </div>
      </div>

      <ParentTabBar />
    </div>
  );
}

function ParentTabBar() {
  const tabs = [
    { icon: Home, label: 'Home', active: true },
    { icon: Drop, label: 'Diaper', active: false },
    { icon: Bell, label: 'Updates', active: false },
    { icon: Book, label: 'Journal', active: false },
    { icon: Person, label: 'Profile', active: false },
  ];
  return (
    <div className="ph-tabbar ph-tabbar--5">
      {tabs.map((t) => (
        <div key={t.label} className="ph-tab">
          <span className="ph-tab__pillwrap">
            {t.active && <span className="ph-tab__pill" />}
            <span className={`ph-tab__icon${t.active ? ' ph-tab__icon--active' : ''}`}>
              <t.icon size={19} />
            </span>
          </span>
          <span className={`ph-tab__label${t.active ? ' ph-tab__label--active' : ''}`}>
            {t.label}
          </span>
        </div>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Staff app — Baby dashboard mockup
   ------------------------------------------------------------------------- */

function StaffDashboardScreen() {
  return (
    <div
      className="ph-app--staff"
      style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}
    >
      <StatusBar />
      <div className="ph-header">
        <div className="ph-header__top">
          <div className="ph-brand">
            <span className="ph-brand__mark">CINI</span>
            <span className="ph-brand__sub">NICU workspace</span>
          </div>
          <span className="ph-account">
            <Person size={18} />
          </span>
        </div>
        <div className="ph-header__title">Baby dashboard</div>
        <div className="ph-babypill">
          <span className="ph-babypill__id">NICU-B04-892</span>
          <span className="ph-babypill__ble">
            <Bluetooth size={14} />
            <span>Diaper connected</span>
          </span>
        </div>
      </div>

      <div className="ph-scroll">
        <div className="ph-card">
          <div className="ph-dhero">
            <div className="ph-dhero__head">
              <span className="ph-dhero__title">Smart Diaper</span>
              <span className="ph-dhero__battery">
                <Bolt size={14} />
                <span className="mono">86%</span>
              </span>
            </div>
            <div className="ph-alert ph-alert--ok">
              <CheckCircle size={22} />
              <div>
                <div className="ph-alert__headline">Dry — Normal</div>
                <div className="ph-alert__sub">No moisture alert active</div>
              </div>
            </div>
            <div className="ph-dhero__meta">
              <span className="ph-dhero__meta-label">Last synced</span>
              <span className="ph-dhero__meta-time mono">12:41</span>
            </div>
            <span className="ph-pill">
              <Check size={16} />
              Confirm Check / Change
            </span>
          </div>
        </div>

        <div className="ph-readings">
          <div className="ph-card ph-reading">
            <div className="ph-reading__head">
              <Thermo size={17} />
              <span>Temperature</span>
            </div>
            <div className="ph-reading__val-row">
              <span className="ph-reading__val mono">36.7</span>
              <span className="ph-reading__unit">°C</span>
            </div>
            <div>
              <div className="ph-reading__status">
                <CheckCircle size={14} />
                <span>Within set range</span>
              </div>
              <div className="ph-reading__time mono">Last · 12:40</div>
            </div>
          </div>
          <div className="ph-card ph-reading">
            <div className="ph-reading__head">
              <Pulse size={17} />
              <span>SpO₂</span>
            </div>
            <div className="ph-reading__val-row">
              <span className="ph-reading__val mono">98%</span>
            </div>
            <div>
              <div className="ph-reading__status">
                <CheckCircle size={14} />
                <span>Strong signal</span>
              </div>
              <div className="ph-reading__time mono">Last · 12:40</div>
            </div>
          </div>
        </div>

        <div className="ph-note">
          <Info size={14} />
          <span>Vigilance aid only. Non-diagnostic; does not replace clinical assessment.</span>
        </div>
      </div>

      <StaffTabBar active="dashboard" />
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Staff app — Alert center mockup
   ------------------------------------------------------------------------- */

function AlertCenterScreen() {
  return (
    <div
      className="ph-app--staff"
      style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}
    >
      <StatusBar />
      <div className="ph-header">
        <div className="ph-header__top">
          <div className="ph-brand">
            <span className="ph-brand__mark">CINI</span>
            <span className="ph-brand__sub">NICU workspace</span>
          </div>
          <span className="ph-account">
            <Person size={18} />
          </span>
        </div>
        <div className="ph-header__title">Alerts</div>
      </div>

      <div className="ph-scroll">
        <div className="ph-seg">
          <span className="ph-seg__btn ph-seg__btn--active">Active</span>
          <span className="ph-seg__btn">Resolved</span>
        </div>

        <div className="ph-card ph-alertcard">
          <div className="ph-alertcard__top">
            <span className="ph-badge ph-badge--care">
              <Drop size={13} />
              Care
            </span>
            <span className="ph-alertcard__time mono">12:47</span>
          </div>
          <div className="ph-alertcard__title">High moisture level</div>
          <div className="ph-alertcard__detail">
            Smart Diaper detected high moisture for NICU-B04-892. Check diaper &amp; skin.
          </div>
          <span className="ph-alertcard__ack">Acknowledge</span>
        </div>

        <div className="ph-card ph-alertcard">
          <div className="ph-alertcard__top">
            <span className="ph-badge ph-badge--tech">
              <Bluetooth size={13} />
              Device
            </span>
            <span className="ph-alertcard__time mono">11:58</span>
          </div>
          <div className="ph-alertcard__title">Garment offline</div>
          <div className="ph-alertcard__detail">
            Sensor disconnected. Readings are not live — check the garment sensor.
          </div>
          <span className="ph-alertcard__ack">Acknowledge</span>
        </div>
      </div>

      <StaffTabBar active="alerts" />
    </div>
  );
}

function StaffTabBar({ active }: { active: 'dashboard' | 'alerts' }) {
  const tabs = [
    { icon: Grid, label: 'Dashboard', id: 'dashboard', badge: 0 },
    { icon: Bell, label: 'Alerts', id: 'alerts', badge: 2 },
    { icon: Clock, label: 'History', id: 'history', badge: 0 },
    { icon: Bluetooth, label: 'Devices', id: 'devices', badge: 0 },
  ];
  return (
    <div className="ph-tabbar ph-tabbar--4">
      {tabs.map((t) => {
        const isActive = t.id === active;
        return (
          <div key={t.id} className="ph-tab">
            <span className="ph-tab__pillwrap">
              {isActive && <span className="ph-tab__pill" />}
              <span className={`ph-tab__icon${isActive ? ' ph-tab__icon--active' : ''}`}>
                <t.icon size={19} />
              </span>
              {t.badge > 0 && <span className="ph-tab__badge">{t.badge}</span>}
            </span>
            <span className={`ph-tab__label${isActive ? ' ph-tab__label--active' : ''}`}>
              {t.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Reveal wrapper (motion)
   ------------------------------------------------------------------------- */

function Reveal({
  children,
  delay = 0,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.55, ease: 'easeOut', delay }}
    >
      {children}
    </motion.div>
  );
}

/* ---------------------------------------------------------------------------
   Landing page
   ------------------------------------------------------------------------- */

const tickerItems = [
  'Moisture detection',
  'Temperature',
  'SpO₂',
  'Instant alerts',
  'Care journal',
  'Device pairing',
];

function MarqueeGroup() {
  return (
    <div className="marquee__group" aria-hidden="true">
      {tickerItems.map((t) => (
        <span key={t}>
          {t}
          <span className="sep"> / </span>
        </span>
      ))}
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="landing">
      {/* Nav */}
      <header className="nav">
        <div className="container nav__inner">
          <Link to="/" className="nav__brand" aria-label="CINI home">
            <span className="brand-mark" />
            cini
          </Link>
          <nav className="nav__links" aria-label="Landing page">
            <a className="nav__link" href="#features">
              Features
            </a>
            <a className="nav__link" href="#experiences">
              Experiences
            </a>
            <a className="nav__link" href="#device">
              Device
            </a>
          </nav>
          <Link to="/parent/home" className="lk-btn lk-btn--ink nav__cta">
            Open the app
            <ArrowRight size={16} />
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="hero">
        <div className="container hero__grid">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          >
            <span className="hero__eyebrow">
              <span className="dot" />
              CINI · Smart Diaper Monitoring
            </span>
            <h1>
              Closer to every
              <br />
              <span className="accent">little moment.</span>
            </h1>
            <p className="hero__sub">
              CINI turns every diaper into real-time insight. NICU clinical teams and parents stay
              in sync — from moisture detection to temperature and SpO₂ — so no little moment goes
              unnoticed.
            </p>
            <div className="hero__actions">
              <Link to="/parent/home" className="lk-btn lk-btn--ink">
                For parents
                <ArrowRight size={17} />
              </Link>
              <Link to="/staff/babies" className="lk-btn lk-btn--ghost">
                For NICU teams
              </Link>
            </div>
            <div className="hero__note">
              <Shield size={15} />
              Vigilance aid only · non-diagnostic
            </div>
          </motion.div>

          <div className="hero__phones">
            <motion.div
              initial={{ opacity: 0, x: -30, rotate: -9 }}
              animate={{ opacity: 1, x: 0, rotate: -9 }}
              transition={{ duration: 0.7, delay: 0.15, ease: 'easeOut' }}
              className="phone__slot phone__slot--left"
            >
              <PhoneFrame variant="left">
                <StaffDashboardScreen />
              </PhoneFrame>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
              className="phone__slot phone__slot--center"
            >
              <PhoneFrame variant="center">
                <ParentHomeScreen />
              </PhoneFrame>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 30, rotate: 9 }}
              animate={{ opacity: 1, x: 0, rotate: 9 }}
              transition={{ duration: 0.7, delay: 0.25, ease: 'easeOut' }}
              className="phone__slot phone__slot--right"
            >
              <PhoneFrame variant="right">
                <AlertCenterScreen />
              </PhoneFrame>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Ticker */}
      <div className="marquee">
        <div className="marquee__track">
          <MarqueeGroup />
          <MarqueeGroup />
        </div>
      </div>

      {/* Features (bento) */}
      <section className="section" id="features">
        <div className="container">
          <Reveal>
            <div className="section__head section__head--left">
              <span className="section__eyebrow">What it does</span>
              <h2 className="section__title">Every little signal, captured and cared for.</h2>
              <p className="section__sub">
                One connected system for the clinical team at the cot-side and the family at home.
              </p>
            </div>
          </Reveal>

          <div className="bento">
            <Reveal className="span-7">
              <div className="bento__card">
                <div>
                  <span className="bento__label">01 · Real-time</span>
                  <h3 className="bento__title">Moisture detection</h3>
                </div>
                <p className="bento__body">
                  Smart Diaper senses wetness the moment it happens and flags the next change.
                </p>
                <div className="bento__visual mini-alert">
                  <span className="mini-alert__chip">
                    <Drop size={19} />
                  </span>
                  <div>
                    <div className="mini-alert__title">Moisture detected</div>
                    <div className="mini-alert__sub">12:47 · Noah</div>
                  </div>
                </div>
              </div>
            </Reveal>

            <Reveal className="span-5">
              <div className="bento__card bento__card--lime">
                <div>
                  <span className="bento__label">02 · Vitals</span>
                  <h3 className="bento__title">Temperature &amp; SpO₂</h3>
                </div>
                <p className="bento__body">
                  The NICU garment streams temperature and oxygen saturation for every baby.
                </p>
                <div className="bento__visual mini-readings">
                  <div className="mini-reading">
                    <div className="mini-reading__label">Temp</div>
                    <div className="mini-reading__val">36.7°</div>
                  </div>
                  <div className="mini-reading">
                    <div className="mini-reading__label">SpO₂</div>
                    <div className="mini-reading__val">98%</div>
                  </div>
                </div>
              </div>
            </Reveal>

            <Reveal className="span-5">
              <div className="bento__card">
                <div>
                  <span className="bento__label">03 · Alerts</span>
                  <h3 className="bento__title">Instant, ack-able</h3>
                </div>
                <p className="bento__body">
                  Care and device alerts reach the right person with one-tap acknowledgement.
                </p>
                <div className="bento__visual mini-alert">
                  <span className="mini-alert__chip">
                    <Bell size={18} />
                  </span>
                  <div>
                    <div className="mini-alert__title">High moisture level</div>
                    <div className="mini-alert__sub">Acknowledge →</div>
                  </div>
                </div>
              </div>
            </Reveal>

            <Reveal className="span-7">
              <div className="bento__card">
                <div>
                  <span className="bento__label">04 · History</span>
                  <h3 className="bento__title">Moisture timeline</h3>
                </div>
                <p className="bento__body">
                  A minute-by-minute history of diaper state, ready for clinical review.
                </p>
                <div className="bento__visual mini-bars">
                  {[34, 52, 46, 70, 60, 40, 28, 44, 58, 38, 30, 50, 42, 34, 26, 20, 30, 24].map(
                    (h, i) => (
                      <span key={i} className={i === 9 ? 'hot' : ''} style={{ height: `${h}px` }} />
                    ),
                  )}
                </div>
              </div>
            </Reveal>

            <Reveal className="span-6">
              <div className="bento__card bento__card--peach">
                <div>
                  <span className="bento__label">05 · Family</span>
                  <h3 className="bento__title">Care journal</h3>
                </div>
                <p className="bento__body">
                  Parents log feeds, sleep and diaper changes in one warm, simple journal.
                </p>
                <div className="bento__visual mini-log">
                  <span className="mini-log__chip">
                    <Drop size={16} />
                  </span>
                  <div>
                    <div className="mini-log__title">Diaper changed</div>
                    <div className="mini-log__sub">12:20 · Logged by you</div>
                  </div>
                </div>
              </div>
            </Reveal>

            <Reveal className="span-6">
              <div className="bento__card bento__card--ink">
                <div>
                  <span className="bento__label">06 · Secure</span>
                  <h3 className="bento__title">Secure &amp; paired</h3>
                </div>
                <p className="bento__body">
                  Scrypt-hashed accounts and per-baby device pairing keep every record protected.
                </p>
                <div className="bento__visual mini-lock">
                  <Lock size={16} />
                  <span className="hash">$scrypt$N=16,r=8,p=1…</span>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Experiences */}
      <section className="section" id="experiences" style={{ paddingTop: 0 }}>
        <div className="container">
          <Reveal>
            <div className="section__head section__head--left">
              <span className="section__eyebrow">Two experiences</span>
              <h2 className="section__title">Built for the team, made for the family.</h2>
            </div>
          </Reveal>

          <Reveal>
            <div className="exp exp--parent">
              <div>
                <span className="exp__kicker">
                  <Heart size={15} />
                  For Parents
                </span>
                <h3 className="exp__title">Closer to every little moment.</h3>
                <p className="exp__body">
                  A warm, simple companion that keeps you in the loop between feeds, sleeps and
                  changes.
                </p>
                <ul className="exp__list">
                  <li>
                    <CheckCircle size={19} />
                    Diaper updates at a glance
                  </li>
                  <li>
                    <CheckCircle size={19} />
                    Log feeds, sleep &amp; changes
                  </li>
                  <li>
                    <CheckCircle size={19} />
                    Gentle, timely notifications
                  </li>
                  <li>
                    <CheckCircle size={19} />
                    Add every baby's profile
                  </li>
                </ul>
                <div className="exp__cta">
                  <Link to="/parent/home" className="lk-btn lk-btn--ink">
                    Open the parent app
                    <ArrowRight size={17} />
                  </Link>
                </div>
              </div>
              <div className="exp__screen">
                <PhoneFrame>
                  <ParentHomeScreen />
                </PhoneFrame>
                <span className="exp__screen-note">Parent · Home</span>
              </div>
            </div>
          </Reveal>

          <Reveal>
            <div className="exp exp--staff">
              <div className="exp__screen">
                <PhoneFrame>
                  <StaffDashboardScreen />
                </PhoneFrame>
                <span className="exp__screen-note">NICU · Dashboard</span>
              </div>
              <div>
                <span className="exp__kicker">
                  <Pulse size={15} />
                  For NICU Teams
                </span>
                <h3 className="exp__title">A clinical-grade view of every baby.</h3>
                <p className="exp__body">
                  A focused workspace that keeps cot-side staff ahead of moisture, temperature and
                  SpO₂ changes.
                </p>
                <ul className="exp__list">
                  <li>
                    <CheckCircle size={19} />
                    Authorized-baby roster
                  </li>
                  <li>
                    <CheckCircle size={19} />
                    Live temperature &amp; SpO₂
                  </li>
                  <li>
                    <CheckCircle size={19} />
                    High-moisture alert center
                  </li>
                  <li>
                    <CheckCircle size={19} />
                    Care history &amp; device pairing
                  </li>
                </ul>
                <div className="exp__cta">
                  <Link to="/staff/babies" className="lk-btn lk-btn--lime">
                    Open the NICU workspace
                    <ArrowRight size={17} />
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Device */}
      <section className="section" id="device" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="device">
            <Reveal>
              <div className="device__art">
                <div className="device__badge">
                  <div className="device__badge-inner">
                    <Signal size={52} />
                  </div>
                </div>
              </div>
            </Reveal>
            <Reveal delay={0.1}>
              <div>
                <span className="section__eyebrow">The device</span>
                <h2 className="section__title">One sensor. Total peace of mind.</h2>
                <p className="section__sub">
                  A discreet sensor lives in the diaper and talks to the app over Bluetooth —
                  nothing to charge, nothing to learn.
                </p>
                <ul className="device__specs">
                  <li>
                    <span className="device__spec-label">Connectivity</span>
                    <span className="device__spec-value">Bluetooth LE</span>
                  </li>
                  <li>
                    <span className="device__spec-label">Battery</span>
                    <span className="device__spec-value">30-day</span>
                  </li>
                  <li>
                    <span className="device__spec-label">Sensors</span>
                    <span className="device__spec-value">Moisture · Temp · SpO₂</span>
                  </li>
                  <li>
                    <span className="device__spec-label">Rating</span>
                    <span className="device__spec-value">IPX4 · Medical-grade</span>
                  </li>
                </ul>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Disclaimer */}
      <section className="disclaimer">
        <div className="container">
          <div className="disclaimer__inner">
            <span className="disclaimer__icon">
              <Info size={19} />
            </span>
            <div>
              <div className="disclaimer__title">Vigilance aid only</div>
              <p className="disclaimer__body">
                CINI is non-diagnostic and does not replace clinical assessment or NICU monitors.
                Always follow your care team's guidance.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="final">
        <div className="container">
          <Reveal>
            <h2 className="final__title">Ready to get closer to every little moment?</h2>
            <p className="final__sub">
              Open the app for parents, or step into the NICU workspace for clinical staff.
            </p>
            <div className="final__actions">
              <Link to="/parent/home" className="lk-btn lk-btn--ink">
                For parents
                <ArrowRight size={18} />
              </Link>
              <Link to="/staff/babies" className="lk-btn lk-btn--ghost">
                For NICU teams
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container footer__inner">
          <div className="footer__brand">
            <span className="brand-mark" />
            cini
          </div>
          <div className="footer__note">
            Care Intelligence for Neonates &amp; Infants. Vigilance aid only — non-diagnostic.
          </div>
          <div className="footer__links">
            <a href="#features">Features</a>
            <a href="#experiences">Experiences</a>
            <a href="#device">Device</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
