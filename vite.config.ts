import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    watch: {
      // Ignore the sandbox's atomic-write temp dirs so the watcher never crashes (EBUSY).
      ignored: ['**/.*.tmpdir/**', '**/.*.tmp'],
    },
  },
});

