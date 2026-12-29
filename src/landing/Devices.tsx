// ---------------------------------------------------------------------------
// Pure-CSS device frames for the landing page. Screens are real screenshots of
// the running app (public/assets/landing/m-*.jpg, d-*.jpg). Every dimension is
// in `em`, so a frame scales from one --w value. Styles: devices.css (`dv-`).
// ---------------------------------------------------------------------------
import './devices.css';

function StatusBar({ time = '9:41' }: { time?: string }) {
  return (
    <div className="dv-status" aria-hidden="true">
      <span className="dv-status__time">{time}</span>
      <span className="dv-status__icons">
        <svg viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg>
        <svg viewBox="0 0 16 12"><path d="M8 11.5 5.6 9a3.4 3.4 0 0 1 4.8 0L8 11.5Zm-4.2-4.3L2.1 5.5a8.4 8.4 0 0 1 11.8 0l-1.7 1.7a6 6 0 0 0-8.4 0ZM.4 3.8-.9 2.5a12.8 12.8 0 0 1 17.8 0l-1.3 1.3a11 11 0 0 0-15.2 0Z" /></svg>
        <span className="dv-batt"><i /></span>
      </span>
    </div>
  );
}

interface PhoneProps {
  src: string;
  alt: string;
  kind?: 'ios' | 'android';
  width?: number;
  time?: string;
  className?: string;
}

export function Phone({ src, alt, kind = 'ios', width = 300, time, className = '' }: PhoneProps) {
  return (
    <figure className={`dv-phone dv-phone--${kind} ${className}`} style={{ ['--w' as string]: `${width}px` }}>
      <span className="dv-btn dv-btn--a" aria-hidden="true" />
      <span className="dv-btn dv-btn--b" aria-hidden="true" />
      <span className="dv-btn dv-btn--c" aria-hidden="true" />
      <div className="dv-phone__bezel">
        <div className="dv-phone__screen">
          <StatusBar time={time} />
          <img src={src} alt={alt} loading="lazy" />
          {kind === 'ios' ? <span className="dv-island" aria-hidden="true" /> : <span className="dv-punch" aria-hidden="true" />}
          <span className="dv-home" aria-hidden="true" />
        </div>
      </div>
    </figure>
  );
}

export function Laptop({ src, alt, title = 'Smart Diaper · NICU workspace', className = '' }: { src: string; alt: string; title?: string; className?: string }) {
  return (
    <figure className={`dv-laptop ${className}`}>
      <div className="dv-laptop__lid">
        <span className="dv-laptop__cam" aria-hidden="true" />
        <div className="dv-laptop__screen">
          <div className="dv-window" aria-hidden="true">
            <span /><span /><span />
            <em>{title}</em>
          </div>
          <img src={src} alt={alt} loading="lazy" />
        </div>
      </div>
      <div className="dv-laptop__base" aria-hidden="true"><i /></div>
    </figure>
  );
}
