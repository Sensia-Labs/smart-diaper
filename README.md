<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/logo-dark.png">
  <img src="docs/screenshots/logo-light.png" alt="Smart Diaper (cini)" height="110">
</picture>

<hr>

![license](https://img.shields.io/badge/license-MIT-0a7bbb?style=flat-square)
![react](https://img.shields.io/badge/react-19-149eca?style=flat-square&logo=react&logoColor=white)
![typescript](https://img.shields.io/badge/typescript-5.7-3178c6?style=flat-square&logo=typescript&logoColor=white)
![capacitor](https://img.shields.io/badge/runs%20on-iOS%20%C2%B7%20Android%20%C2%B7%20web-d4e77c?style=flat-square&logo=capacitor&logoColor=white)
![backend](https://img.shields.io/badge/backend-Express%20%2B%20PostgreSQL-336791?style=flat-square&logo=postgresql&logoColor=white)
![status](https://img.shields.io/badge/use-vigilance%20aid%20only-e0623e?style=flat-square)

### The smart diaper that tells you when. For parents at home and nurses in the NICU.

<img src="docs/screenshots/banner.jpg" alt="CINI on iPhone, laptop and Android: parent home, NICU desktop workspace and baby dashboard" width="100%">

<sub><b>CINI</b> · Care Intelligence for Neonates &amp; Infants</sub>

</div>

## Screenshots

### Landing page
<img src="docs/screenshots/landing.jpg" alt="Smart Diaper landing page: floating nav with the bear logo, hero with live notification cards" width="100%" />

Floating pill navigation with the Smart Diaper bear logo, a hero with live notification cards and pointer/scroll parallax, step cards, rounded panels for parents, platforms and FAQ, and a call-to-action band.

### NICU workspace on desktop
<img src="docs/screenshots/desktop-nicu.jpg" alt="NICU workspace desktop layout: sidebar with authorized babies, wide baby dashboard" width="100%" />

### Mobile

| Parent home | Care journal | Baby dashboard | Authorized babies | Alert center |
| :---: | :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/mobile-parent-home.jpg" width="170" alt="Parent home" /> | <img src="docs/screenshots/mobile-parent-journal.jpg" width="170" alt="Care journal" /> | <img src="docs/screenshots/mobile-staff-dashboard.jpg" width="170" alt="NICU baby dashboard" /> | <img src="docs/screenshots/mobile-staff-babies.jpg" width="170" alt="Authorized babies" /> | <img src="docs/screenshots/mobile-staff-alerts.jpg" width="170" alt="Alert center" /> |
| *Parent app* | *Parent app* | *NICU staff* | *NICU staff* | *NICU staff* |

### Sign in, two spaces

| NICU staff | Parents |
| :---: | :---: |
| <img src="docs/screenshots/signin-staff.jpg" alt="Staff sign-in: dark brand panel and form card" /> | <img src="docs/screenshots/signin-parent.jpg" alt="Parent sign-in: lime brand panel and form card" /> |

> **Vigilance aid only.** CINI tells you a diaper is wet. It does not diagnose, and it never replaces a bedside check or the NICU monitors.

---

## What's inside

The PostgreSQL database is the single source of truth in `api` mode; `demo` mode runs fully in the browser with sample data (see `VITE_DATA_MODE` below).

- **Staff app** (NICU workspace): authorized-baby list, diaper/garment dashboard, moisture timeline, alert center, care records, and device pairing.
- **Parent app**: create an account, add baby profiles, log diaper care / feeds / sleep, notifications, and a family profile with:
  - **Devices**: one card per child to connect their own diaper module, get live alerts, simulate a wet diaper, or remove the module.
  - **Shared caregivers** (`/parent/caregivers`): add and remove the people who help care for the baby, with their relationship.
  - **Member since**: the date the account was created.
- **Landing page & sign-in**: marketing page at `/` and desktop sign-in screens with the Smart Diaper branding (the bear logo is also the favicon).
- **Backend**: Node.js + Express REST API backed by PostgreSQL (scrypt password hashing).
- **Mobile**: the same web app wrapped with [Capacitor](https://capacitorjs.com) into native iOS and Android projects.

---

## Repository layout

```
smart-diaper/
├─ src/                 # React + TypeScript frontend (Vite)
│  ├─ landing/          # marketing page, device frames, logo
│  ├─ apps/staff/       # NICU staff screens
│  ├─ apps/parent/      # Parent screens
│  ├─ api/client.ts     # typed REST client
│  ├─ state/            # global app state (data-driven)
│  └─ types/            # shared TypeScript types
├─ server/              # Node + Express API
│  ├─ src/              # routes, store, auth, db helpers
│  └─ scripts/          # db-setup + create-staff
├─ database/
│  └─ schema.sql        # PostgreSQL tables (no seed data)
├─ android/             # Capacitor Android project (build APK here)
├─ ios/                 # Capacitor iOS project (build on a Mac)
├─ capacitor.config.ts  # Capacitor config
└─ package.json         # web + mobile tooling
```

---

## 1. PostgreSQL (required)

The app starts with an **empty database** — there is no seed data.

1. Install PostgreSQL and create a database:

   ```sql
   CREATE DATABASE cini_smart_diaper;
   ```

2. Copy `server/.env.example` to `server/.env` and set your connection string:

   ```dotenv
   DATABASE_URL=postgres://postgres:yourpassword@localhost:5432/cini_smart_diaper
   ```

3. Apply the schema:

   ```bash
   npm run db:setup          # from the repo root
   # or: cd server && npm run db:setup
   ```

   The server also applies `database/schema.sql` automatically when
   `AUTO_MIGRATE=true` (the default).

   **Upgrading an existing database?** Run `npm run db:setup` again: it adds
   `parent_accounts.created_at` and `parent_babies.sensor_id` without touching
   existing data.

---

## 2. Run the backend API

```bash
cd server
npm install
npm start                   # http://localhost:4000
```

The server refuses to start without a reachable `DATABASE_URL`.

---

## 3. Staff accounts

Clinical staff create their own account at `/staff/create-account`. A new account is
**not verified**: the server sends it no patient data until it sends a verification
request and an administrator approves it (admin console, *Verification requests*).
Administrators cannot create staff accounts. Verified staff add the NICU babies and
manage their care teams.

Babies whose ID starts with `TEST-` are for trying the app: only they accept simulated
sensor readings, and they are left out of the hospital's statistics.

For a local setup, a technician can also create an already verified account
(staff sign in with **email or phone number**):

```bash
cd server
node scripts/create-staff.js \
  --name "Dr. Claire Vance" \
  --email claire.vance@hospital.org \
  --phone "+1 555 010 1000" \
  --password "change-me" \
  --role "NICU Charge Nurse" \
  --add-baby NICU-B04-892 --weeks 29 --days 4
```

### Free demo accounts (quick start)

For a ready-to-run local environment, seed two demo accounts:

```bash
cd server
npm run seed-demo
```

| Role   | Email / phone                    | Password    |
|--------|----------------------------------|-------------|
| Staff  | `claire.vance@hospital.org`      | `Staff@123` |
| Staff  | `+1 555 010 1000` (phone login)  | `Staff@123` |
| Parent | `parent@cini.health`             | `Parent@123` |
| Admin  | `admin@cini.health` (sign in at `/admin/sign-in`) | `Admin@123` |

`seed-demo` also creates one authorized NICU baby (with devices) and one parent
baby so the dashboards show content.

`--add-baby` creates a NICU baby and authorizes this staff member for it.
Parents self-register in the app (see below).

---

## 4. Run the web app

```bash
npm install
npm run dev                 # http://localhost:5173
```

Set the data source and API base URL in a frontend `.env` (copy `.env.example`):

```dotenv
VITE_DATA_MODE=api                      # default is "demo"
VITE_API_URL=http://localhost:4000/api
```

> **Data mode.** Without `VITE_DATA_MODE=api` the app runs in **demo mode**:
> it never calls the backend and keeps sample data in the browser's
> localStorage (see `src/api/demo.ts`). Use demo mode for showcases only —
> its passwords are stored in plain text in the browser.

> **Language.** The app is available in French and English (switch on the first
> screen, the sign-in screens and the profile/account menus). Wrap new interface
> text in `t('English text')` and add the French in `src/i18n/fr.ts`. Always save
> data in English: it is translated on display. The landing page is not translated.

Production build: `npm run build` (outputs `dist/`).

---

## Put it online (Neon)

Neon hosts both the PostgreSQL database and the API, which runs as a Neon
Function (`server/neon.ts`, `server/functions/api.js`). Neon does not host
websites: the web app (`dist/`) needs a static host; the mobile app does not.

From `server/`, in PowerShell:

```powershell
npm install
npx neon login
npx neon link --no-env-pull --no-config   # pick or create a project in Frankfurt (aws-eu-central-1)

# Tables and first administrator, on the online database
$env:DATABASE_URL = npx neon connection-string
npm run db:setup
node scripts/create-admin.js --name "Hospital Admin" --email admin@example.org
Remove-Item Env:DATABASE_URL

npm run deploy
npx neon functions get api                # shows the public address
```

Browsers may call the API only from the addresses listed in `server/neon.ts`:
add the address of the public site there, then deploy again.

Then build the app with `VITE_DATA_MODE=api` and `VITE_API_URL=<address>/api`.
After a change to `database/schema.sql`, run `db:setup` again before deploying.
Never run `seed-demo` online: its passwords are public.

---

## 5. API endpoints

Everything except `/health` and `/auth/*` needs `Authorization: Bearer <token>`.

| Method | Path                              | Description                          |
|--------|-----------------------------------|--------------------------------------|
| GET    | `/api/health`                     | Health check                         |
| POST   | `/api/auth/staff/sign-in`         | Staff sign-in (email + password)     |
| POST   | `/api/auth/parent/sign-up`        | Parent account creation              |
| POST   | `/api/auth/parent/sign-in`        | Parent sign-in (email + password)    |
| GET    | `/api/staff/bootstrap`            | Staff's authorized babies + data     |
| GET    | `/api/parent/bootstrap`           | Parent's account + babies + logs     |
| POST   | `/api/alerts/:id/acknowledge`     | Acknowledge an alert                 |
| POST   | `/api/care-records`               | Save a care record                   |
| POST   | `/api/devices/pair`               | Pair / swap a sensor                 |
| POST   | `/api/parent/babies`              | Add a baby profile                   |
| POST   | `/api/parent/diaper-logs`         | Log a diaper change                  |
| POST   | `/api/parent/feed-sleep`          | Log a feed or sleep                  |
| POST   | `/api/parent/notifications/read`  | Mark notifications read              |
| PUT    | `/api/parent/account`             | Update parent account (incl. shared caregivers) |
| PUT    | `/api/parent/babies/:babyId/sensor` | Pair (`connected: true`, `sensorId`) or remove a baby's diaper module |

---

## 6. Mobile (iOS + Android via Capacitor)

The native projects (`android/`, `ios/`) are already scaffolded. After any web
change:

```bash
npm run build
npx cap sync
```

### Android — build an APK

Prerequisites: **Java 21**, **Android Studio / Android SDK**, `ANDROID_HOME` set.

```bash
npm run build
npx cap sync android
npx cap open android            # opens Android Studio
```

Then **Build → Build Bundle(s) / APK(s) → Build APK(s)** (or
`cd android && gradlew.bat assembleDebug`).

### iOS — run on a physical iPhone

> Requires a **Mac with Xcode**.

```bash
npm run build
npx cap sync ios
npx cap open ios                # opens ios/App in Xcode
```

Set your signing team, pick a unique bundle id, connect your iPhone, and Run.

### Reaching the API from a device

Set `VITE_API_URL=http://<your-computer-LAN-IP>:4000/api` before building, keep
phone and computer on the same network, and run the backend.

---

## Notes

- **Vigilance aid only.** Non-diagnostic; does not replace clinical assessment
  or NICU monitors.
- Passwords are stored as scrypt hashes with a per-user salt. Sign-in returns a
  random session token, checked on every request (staff 12 h, admin 8 h, parents
  30 days); an account is blocked for 15 minutes after 5 wrong passwords.
