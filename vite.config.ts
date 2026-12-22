import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  plugins: [react()],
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
