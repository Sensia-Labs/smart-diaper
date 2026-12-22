import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

// One version for web, Android and iOS: package.json is the source of truth
// (android/app/build.gradle and the Xcode project are kept in step with it).
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

export default defineConfig({
  plugins: [react()],
  define: { __APP_VERSION__: JSON.stringify(version) },
  build: {
    rollupOptions: {
      input: {
        app: fileURLToPath(new URL('./index.html', import.meta.url)),
        landing: fileURLToPath(new URL('./landing-pages/index.html', import.meta.url)),
      },
    },
  },
  server: {
    watch: {
      // Ignore the sandbox's atomic-write temp dirs so the watcher never crashes (EBUSY).
      ignored: ['**/.*.tmpdir/**', '**/.*.tmp'],
    },
  },
});
