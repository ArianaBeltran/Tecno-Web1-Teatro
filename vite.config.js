import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  // En GitHub Pages la página vive en /nombre-del-repo/ (lo define el workflow con BASE_PATH).
  base: process.env.BASE_PATH || '/',
  plugins: [react()],
  server: { port: 5173, open: true },
  build: {
    rollupOptions: {
      output: {
        // Librerías en archivos aparte: el navegador las guarda en caché entre despliegues.
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          supabase: ['@supabase/supabase-js'],
        },
      },
    },
  },
});
