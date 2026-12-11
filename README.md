# CINI Smart Diaper

A fullstack, cross-platform prototype for **CINI (Care Intelligence for Neonates & Infants)** — a smart-diaper monitoring app for NICU clinical staff and parents.

- **Staff app** (NICU workspace): authorized-baby list, live diaper/garment dashboard, moisture timeline, alert center, care records, and device pairing.
- **Parent app**: diaper care, log a change, care journal, notifications, and family profile.
- **Backend**: Node.js + Express REST API with a PostgreSQL database (or an in-memory fallback for local demos).
- **Mobile**: the same web app wrapped with [Capacitor](https://capacitorjs.com) into native iOS and Android projects.

---

## Repository layout

```
smart-diaper/
├─ src/                 # React + TypeScript frontend (Vite)
│  ├─ apps/staff/       # NICU staff screens
│  ├─ apps/parent/      # Parent screens
│  ├─ api/client.ts     # typed REST client (offline-first)
│  ├─ state/            # global app state (hydrates from the API)
│  └─ data/mockData.ts  # bundled demo data (fallback)
├─ server/              # Node + Express API
│  ├─ src/              # routes, store, db helpers
│  └─ scripts/          # db-setup
├─ database/
│  ├─ schema.sql        # PostgreSQL tables
│  └─ seed.sql          # seed data
├─ android/             # Capacitor Android project (build APK here)
├─ ios/                 # Capacitor iOS project (build on a Mac)
├─ capacitor.config.ts  # Capacitor config
└─ package.json         # web + mobile tooling
```

---

## 1. Run the web app

```bash
npm install
npm run dev
```

Open the printed URL (default `http://localhost:5173`). The app runs on its bundled demo data until you start the API.

Production build:

```bash
npm run build      # outputs to dist/
npm run preview    # serve the built bundle
```

---

## 2. Run the backend API

```bash
cd server
npm install
npm start          # http://localhost:4000
```

The API runs in two modes, selected automatically:

| Mode       | When                                        | Notes                                        |
|------------|---------------------------------------------|----------------------------------------------|
| `postgres` | `DATABASE_URL` is set and reachable         | Auto-applies schema + seed on startup        |
| `memory`   | no `DATABASE_URL`, or DB unreachable        | In-memory copy of the seed (works offline)   |

Config lives in `server/.env` (copy `server/.env.example` first).

---

## 3. PostgreSQL setup

1. Install PostgreSQL and create a database:

   ```sql
   CREATE DATABASE cini_smart_diaper;
   ```

2. Copy `server/.env.example` to `server/.env` and set your connection string, e.g.:

   ```dotenv
   DATABASE_URL=postgres://postgres:yourpassword@localhost:5432/cini_smart_diaper
   ```

3. Apply the schema + seed (idempotent):

   ```bash
   npm run db:setup        # from the repo root
   # or: cd server && npm run db:setup
   ```

   The server also applies `database/schema.sql` + `database/seed.sql` automatically
   when `AUTO_MIGRATE=true` (the default).

---

## 4. Frontend ↔ API wiring

The frontend is **offline-first**:

- On load it calls `GET /api/bootstrap` and replaces the demo data with the server
  snapshot when the API is reachable.
- Every mutation (acknowledge alert, save care record, log a diaper change, mark
  notifications read, edit profile, pair a sensor) is applied optimistically and
  then POSTed to the API.
- If the server is down, the app simply keeps working on the bundled mock data.

Set the API base URL in a frontend `.env` (copy `.env.example`):

```dotenv
VITE_API_URL=http://localhost:4000/api
```

### API endpoints

| Method | Path                              | Description                          |
|--------|-----------------------------------|--------------------------------------|
| GET    | `/api/health`                     | Health + storage mode                |
| GET    | `/api/bootstrap`                  | Full initial dataset (one call)      |
| POST   | `/api/staff/sign-in`              | Staff sign-in                        |
| POST   | `/api/alerts/:id/acknowledge`     | Acknowledge an alert                 |
| POST   | `/api/care-records`               | Save a care record                   |
| POST   | `/api/devices/pair`               | Pair / swap a sensor                 |
| POST   | `/api/parent/diaper-logs`         | Log a diaper change                  |
| POST   | `/api/parent/feed-sleep`          | Log a feed or sleep                  |
| POST   | `/api/parent/notifications/read`  | Mark notifications read              |
| PUT    | `/api/parent/account`             | Update parent account                |

---

## 5. Mobile (iOS + Android via Capacitor)

The native projects (`android/`, `ios/`) are already scaffolded. After any change to
the web app, rebuild and re-sync:

```bash
npm run build
npx cap sync            # copies dist/ + updates both native projects
```

### Android — build an APK

Prerequisites: **Java 21**, **Android Studio / Android SDK** (or just the SDK +
command-line tools), and `ANDROID_HOME` set.

```bash
npm run build
npx cap sync android
npx cap open android          # opens in Android Studio
```

Then in Android Studio: **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
The APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`.

Command-line alternative (debug APK):

```bash
cd android
./gradlew assembleDebug       # Windows: gradlew.bat assembleDebug
```

### iOS — run on a physical iPhone

> iOS builds **require a Mac with Xcode** (Apple's toolchain does not run on
> Windows/Linux). The `ios/` folder is ready; open it on a Mac.

```bash
npm run build
npx cap sync ios
npx cap open ios              # opens ios/App in Xcode
```

In Xcode:

1. Select the **App** target and your signing team (Xcode → Signing & Capabilities).
2. Change the bundle id to a unique one (e.g. `com.yourname.smartdiaper`) if needed.
3. Connect your iPhone via USB (or use wireless debugging), select it as the run
   destination, and press **Run** (⌘R).

### Reaching the API from a physical device

On a phone, `localhost` points to the phone itself. Set `VITE_API_URL` to your
computer's LAN IP before building, e.g.:

```dotenv
VITE_API_URL=http://192.168.1.50:4000/api
```

Keep the phone and computer on the same network, and run the backend with
`npm run api`.

---

## Notes

- **Vigilance aid only.** This prototype is non-diagnostic and does not replace
  clinical assessment or NICU monitors.
- The demo ships with a seeded staff account (`claire.vance@hospital.org`) and a
  parent account (`maya.morgan@email.com`).
