# CINI Smart Diaper (V1.1)

A mobile-first (440 px viewport) React + TypeScript + Vite web application for the **CINI** neonatal care system, built around a **Smart Diaper** (moisture sensor module) and **Smart Garment** (temperature and SpO2 wearable).

The repository implements two distinct role-based mobile apps sharing a unified data model and state store:

- **Staff App (NICU Workspace)** — Screens `00`–`05` plus `History` for authorized clinical staff to monitor assigned babies, review alerts, log completed diaper care, and pair bedside sensors.
- **Parent App** — Screens `P01`–`P12` for parents and guardians to view calm daily summaries, respond to moisture updates, log diaper changes, track feeds/sleep in the care journal, and manage family profiles.

---

## Tech Stack

- **UI & Routing:** React 19, TypeScript, Vite 6, React Router DOM 7
- **Motion:** `motion/react` (respecting `prefers-reduced-motion` via `<MotionConfig reducedMotion="user">`)
- **Styling:** Plain CSS with separate design token sheets:
  - Staff tokens (`--s-*`): `src/styles/tokens-staff.css` (`Inter` + `Roboto Mono` tabular figures)
  - Parent tokens (`--p-*`): `src/styles/tokens-parent.css` (`Manrope`)
- **Assets:** Local SVG icons and illustrations in `public/assets/staff/` and `public/assets/parent/`

---

## Getting Started

```bash
npm install
npm run dev
```

To create a production build:

```bash
npm run build
```

Use the top **Staff (NICU) / Parent** switcher bar to move between the two role-based apps while testing locally.

---

## Screens & Routes

### Staff App (NICU Workspace)
| Screen | Route | Purpose |
| --- | --- | --- |
| `00` Staff sign in | `/staff/sign-in` | Hospital email/password sign-in & SSO entry |
| `01` Authorized babies | `/staff/babies` | Scoped care list with search and pinned alert cards |
| `02` Baby dashboard | `/staff/dashboard` | Live diaper status, Temp/SpO2 cards, offline garment notice |
| `03` Smart Diaper timeline | `/staff/timeline` | 24h relative moisture chart (`?care=1` opens `Confirm care` sheet) |
| `04` Alert center | `/staff/alerts` | Separate `CARE / HUMIDITY` and `TECHNICAL / CONNECTIVITY` feeds |
| `History` | `/staff/history` | Completed care records for the selected baby |
| `05` Devices & pairing | `/staff/devices` | Smart Diaper & Smart Garment BLE status and bedside pairing confirm |

### Parent App
| Screen | Route | Purpose |
| --- | --- | --- |
| `P01` Splash | `/parent/splash` | Branded lime splash screen |
| `P02` Care close by | `/parent/onboarding-1` | Onboarding step 1 |
| `P03` Stay connected | `/parent/onboarding-2` | Onboarding step 2 |
| `P04` Parent sign in | `/parent/sign-in` | Email/password & Apple sign-in |
| `P05` Create account | `/parent/create-account` | Parent space registration |
| `P06` Parent home | `/parent/home` | Daily summary, baby switcher, diaper update card, recent care |
| `P07` Diaper care | `/parent/diaper` | Sensor status, current moisture state, today's diaper activity |
| `P08` Log diaper change | `/parent/log-change` | Record change time, type (`Wet`/`Dirty`/`Both`), skin check, notes |
| `P09` Notifications | `/parent/updates` | Filtered care/device updates and quiet-hours preferences |
| `P10` Care journal | `/parent/journal` | Weekly selector, daily rhythm summary, filtered timeline & quick-add |
| `P11` Parent profile | `/parent/profile` | Family account, baby profile, caregivers, privacy & sign out |
| `P12` Edit parent profile | `/parent/edit-profile` | Update name, email, phone, and caregiver role |

---

## Clinical & Design Rules Enforced

- **Scoped staff access:** Staff views list, search, and open only babies assigned to the signed-in clinician (`authorizedStaffIds`).
- **Non-diagnostic wording:** Retains `"Vigilance aid only. Non-diagnostic; does not replace clinical assessment or NICU monitors."`, `"Relative moisture · not a clinical measure"`, and `"Sensor updates support your care routine. Always check your baby directly."`.
- **Completed care only:** `Confirm care` checkboxes start unchecked; `Save & Timestamp` stays disabled until at least one item is checked and stamps the saved time and staff member.
- **Acknowledge is not resolve:** Care and technical alerts are separated with independent `Acknowledge` actions that record receipt (who and when) without resolving the underlying alert.
- **Stale vs. live telemetry:** When the Smart Garment is disconnected, readings are marked `"Not live · last known"` with last-seen timestamps and the `"Garment offline"` notice.
- **Status clarity & accessibility:** Status chips combine colour, icon, and text; minimum 44 px tap targets; visible keyboard focus; reduced-motion support.

---

## Project Structure

```text
├── public/assets/          # Local SVG icons & illustrations (staff / parent)
├── src/
│   ├── apps/
│   │   ├── staff/          # StaffShell & screens 00–05 + CareHistoryScreen
│   │   └── parent/         # ParentShell & screens P01–P12
│   ├── components/         # Shared PillButton, StatusChip, Card, TabBar
│   ├── data/               # Mock clinical and parent datasets
│   ├── state/              # AppStateContext (scoped auth, alerts, care logs)
│   ├── styles/             # Separate tokens-staff.css, tokens-parent.css, global.css
│   └── types/              # Domain TypeScript interfaces
├── index.html
├── package.json
└── vite.config.ts
```

---

## License

See [LICENSE](LICENSE).
