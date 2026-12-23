// Smart Diaper logo: bear mark (drop + heart) in a rounded tile + wordmark.
// Colors come from CSS vars so the tile can flip on dark backgrounds.
export const BEAR_BODY =
  'M155 132 Q305 10 455 132 L540 285 Q566 330 562 372 A190 190 0 0 1 372 540 L342 540 Q312 535 305 485 Q298 535 268 540 L238 540 A190 190 0 0 1 48 372 Q44 330 70 285 Z';
export const BEAR_DROP =
  'M305 160 C330 160 345 185 360 210 C380 245 356 282 325 282 L305 278 L285 282 C254 282 230 245 250 210 C265 185 280 160 305 160Z';
export const BEAR_HEART =
  'M305 355 C320 318 390 318 390 370 C390 398 368 410 355 413 C330 419 310 440 305 466 C300 440 280 419 255 413 C242 410 220 398 220 370 C220 318 290 318 305 355Z';

export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg className="lp-logo__mark" viewBox="0 0 610 560" width={size} height={(size * 560) / 610} aria-hidden="true">
      <g fill="var(--logo-body, #d9ff1a)">
        <circle cx="185" cy="100" r="44" />
        <circle cx="425" cy="100" r="44" />
        <path d={BEAR_BODY} />
      </g>
      <g fill="var(--logo-detail, #0f1115)">
        <path d={BEAR_DROP} />
        <path d={BEAR_HEART} />
      </g>
      <circle cx="305" cy="232" r="30" fill="var(--logo-body, #d9ff1a)" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="lp-logo">
      <span className="lp-logo__tile"><LogoMark /></span>
      <span className="lp-logo__text">Smart<b>diaper</b></span>
    </span>
  );
}
