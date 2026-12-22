<div align="center">

# CINI Smart Diaper

**Care Intelligence for Neonates & Infants**
A smart-diaper monitoring app for NICU clinical staff and parents. One codebase, on iPhone, Android and desktop.

![React](https://img.shields.io/badge/React-19-20232a?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Capacitor](https://img.shields.io/badge/Capacitor-iOS%20%7C%20Android-119EFF?logo=capacitor&logoColor=white)
![Node](https://img.shields.io/badge/Express-PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-lightgrey)

<img src="docs/screenshots/landing.jpg" alt="CINI landing page with the parent app on iPhone and the NICU workspace on Android" width="100%" />

</div>

## Screenshots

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
| <img src="docs/screenshots/signin-staff.jpg" alt="Staff sign-in, dark clinical layout" /> | <img src="docs/screenshots/signin-parent.jpg" alt="Parent sign-in, light layout" /> |

> **Vigilance aid only.** CINI tells you a diaper is wet. It does not diagnose, and it never replaces a bedside check or the NICU monitors.

---

## What's inside

The PostgreSQL database is the single source of truth in `api` mode; `demo` mode runs fully in the browser with sample data (see `VITE_DATA_MODE` below).

- **Staff app** (NICU workspace): authorized-baby list, diaper/garment dashboard, moisture timeline, alert center, care records, and device pairing.
- **Parent app**: create an account, add baby profiles, log diaper care / feeds / sleep, notifications, and a family profile.
- **Backend**: Node.js + Express REST API backed by PostgreSQL (scrypt password hashing).
- **Mobile**: the same web app wrapped with [Capacitor](https://capacitorjs.com) into native iOS and Android projects.

---

## Repository layout

```
smart-diaper/
├─ src/                 # React + TypeScript frontend (Vite)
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

---

## 2. Run the backend API

```bash
cd server
npm install
npm start                   # http://localhost:4000
```

The server refuses to start without a reachable `DATABASE_URL`.

---

## 3. Provision a staff account

Clinical staff are provisioned by an administrator (no self-registration).
Staff sign in with **email or phone number**:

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

Production build: `npm run build` (outputs `dist/`).

---

## 5. API endpoints

| Method | Path                              | Description                          |
|--------|-----------------------------------|--------------------------------------|
| GET    | `/api/health`                     | Health check                         |
| POST   | `/api/auth/staff/sign-in`         | Staff sign-in (email + password)     |
| POST   | `/api/auth/parent/sign-up`        | Parent account creation              |
| POST   | `/api/auth/parent/sign-in`        | Parent sign-in (email + password)    |
| GET    | `/api/staff/bootstrap?staffId=`   | Staff's authorized babies + data     |
| GET    | `/api/parent/bootstrap?accountId=`| Parent's account + babies + logs     |
| POST   | `/api/alerts/:id/acknowledge`     | Acknowledge an alert                 |
| POST   | `/api/care-records`               | Save a care record                   |
| POST   | `/api/devices/pair`               | Pair / swap a sensor                 |
| POST   | `/api/parent/babies`              | Add a baby profile                   |
| POST   | `/api/parent/diaper-logs`         | Log a diaper change                  |
| POST   | `/api/parent/feed-sleep`          | Log a feed or sleep                  |
| POST   | `/api/parent/notifications/read`  | Mark notifications read              |
| PUT    | `/api/parent/account`             | Update parent account                |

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
- Passwords are stored as scrypt hashes with a per-user salt. Production would
  add JWT sessions, rate limiting, and HTTPS.
