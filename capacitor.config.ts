import type { CapacitorConfig } from '@capacitor/cli';

// Smart Diaper — Capacitor config (wraps the Vite web app into iOS + Android).
const config: CapacitorConfig = {
  appId: 'com.cini.smartdiaper',
  appName: 'Smart Diaper',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    // Light screens: keep the phone's clock and icons dark, even in dark mode.
    SystemBars: { style: 'LIGHT', initialViewportFitValueHint: 'cover' },
    LocalNotifications: { smallIcon: 'ic_stat_diaper', iconColor: '#B4441C' },
  },
};

export default config;
