import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [
    react(),
  ],
  server: {
    port: 5173,
  },
  // Ensure env variables are properly loaded
  envPrefix: 'VITE_',
});