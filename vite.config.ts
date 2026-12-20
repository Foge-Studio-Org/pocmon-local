import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// walt dev server runs on port 8000 per spec.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 8000,
    strictPort: true,
    host: true,
  },
  preview: {
    port: 8000,
    strictPort: true,
  },
});
