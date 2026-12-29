// What `npm run deploy` puts on Neon.
import { defineConfig } from '@neon/config/v1';

// Who may call the API from a browser: the mobile apps, development, and the
// public site (add its address here).
const origins = [
  'https://localhost',
  'capacitor://localhost',
  'http://localhost:5173',
  'http://localhost:4173',
];

export default defineConfig({
  functions: {
    api: {
      name: 'Smart Diaper API',
      source: './functions/api.js',
      env: { CORS_ORIGINS: origins.join(','), APP_TIME_ZONE: 'Africa/Douala' },
    },
  },
});
