import type { CapacitorConfig } from '@capacitor/cli';

// CINI Smart Diaper — Capacitor config (wraps the Vite web app into iOS + Android).
const config: CapacitorConfig = {
  appId: 'com.cini.smartdiaper',
  appName: 'CINI Smart Diaper',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    LocalNotifications: { smallIcon: 'ic_stat_diaper', iconColor: '#B4441C' },
  },
};

export default config;
