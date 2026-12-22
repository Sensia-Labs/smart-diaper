# CINI Smart Diaper

A fullstack, cross-platform app for **CINI (Care Intelligence for Neonates & Infants)** — a smart-diaper monitoring app for NICU clinical staff and parents. Built from scratch as a real, data-driven application (no bundled demo/mock data): the PostgreSQL database is the single source of truth.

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
