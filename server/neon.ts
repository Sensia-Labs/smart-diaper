// What `npm run deploy` puts on Neon. SESSION_SECRET is read from server/.env.neon.
import { defineConfig } from '@neon/config/v1';

const secret = process.env.SESSION_SECRET ?? '';
if (secret.length < 32) throw new Error('Set SESSION_SECRET (32 characters minimum) in server/.env.neon.');

export default defineConfig({
  functions: {
    api: {
      name: 'Smart Diaper API',
      source: './functions/api.js',
      env: { SESSION_SECRET: secret, APP_TIME_ZONE: 'Africa/Douala' },
    },
  },
});
