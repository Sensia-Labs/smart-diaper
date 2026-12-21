# CINI landing page

A standalone, static marketing page for **CINI — Care Intelligence for Neonates & Infants**. No backend, build step, framework, or third-party scripts are required.

## Preview locally

From the repository root:

```bash
python -m http.server 4173 --directory landing-pages
```

Then open <http://127.0.0.1:4173/>.

Any static host works too — Cloudflare Pages, Netlify, GitHub Pages, S3, or nginx. Publish the contents of this folder as-is.

## What is in this folder

| File | Purpose |
| --- | --- |
| `index.html` | Semantic page markup, inline SVG icon sprite, three app screens, and two native `<dialog>` flows |
| `styles.css` | Base layout, phone hardware, and the three in-app screen designs |
| `redesign.css` | The final art direction: paper/ink/signal-orange palette, Manrope headings, IBM Plex Mono annotations, flat panels and responsive rules |
| `script.js` | Vanilla JS: sticky header, mobile menu, scroll reveals, app-view tabs, FAQ accordion, dialogs, app-link configuration |
| `assets/fonts/` | Self-hosted Manrope and IBM Plex Mono (Latin subsets) |
| `assets/favicon.svg` | CINI favicon |

## Design direction

The page is intentionally built like a clinical product site rather than a generic SaaS template:

- **Palette:** warm paper `#F4F0E7`, near-black green ink `#13251F`, one strong vermilion signal `#EB5B38`, and butter yellow `#F2CF73` for annotations.
- **Type:** Manrope ExtraBold for headlines and body; IBM Plex Mono for section indexes, specs and technical labels. No display italic serif.
- **Devices:** a hand-built CSS phone frame holds real, readable CINI app UI in three switchable views — parent live check-in, parent care journal and NICU alerts. The reusable sensor pod is a custom vector illustration.
- **Details:** flat blocks of colour, hairline rules, numbered sections, bordered product cards and a full-bleed CTA band. No floating glass cards, decorative gradients, orbiting sparkles or scroll-jacking.

## Interactions

- **App preview tabs** — click, or use Arrow keys / Home / End inside the tab list. The phone content switches between the three app screens.
- **Home & NICU links** — open the matching app preview and scroll to it.
- **Get started / Sign in** — open accessible native dialogs. Escape, backdrop click and the close button dismiss them; focus returns to the trigger.
- **FAQ** — one answer open at a time.
- **Mobile menu** — closes on link click, outside click, Escape and resize beyond the mobile breakpoint.
- **Reduced motion** — reveal animations and transitions respect `prefers-reduced-motion`.

All app data in the phone mockups is static and illustrative.

## App links

Buttons in the dialogs point at the existing CINI frontend by default:

```html
<html lang="en" data-app-url="http://localhost:5173">
```

Edit `data-app-url` to match where the app is deployed.

- Local preview with the Vite app running: `data-app-url="http://localhost:5173"`
- Same-origin deployment: `data-app-url=""` (the links become `/parent/create-account`, `/staff/sign-in`, etc.)
- Or set `window.CINI_APP_URL` before `script.js` loads.

The landing page itself does not call an API. If the app is not running, dismiss the dialog and the rest of the page continues to work.

## App paths used by the dialogs

| Choice | Path |
| --- | --- |
| Parent create account | `/parent/create-account` |
| Parent sign in | `/parent/sign-in` |
| Staff sign in | `/staff/sign-in` |

Staff accounts are provisioned by a NICU administrator; there is no public staff sign-up, so the landing page does not imply one.
