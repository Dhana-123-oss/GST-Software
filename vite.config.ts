import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// In development the API runs on :5071; the proxy keeps requests same-origin (no CORS).
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': { target: 'http://localhost:5071', changeOrigin: true },
    },
  },
})
