import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Force a single React instance — guards against "Invalid hook call" caused by
  // a duplicate React ending up in the dep-optimization bundle.
  resolve: {
    dedupe: ['react', 'react-dom'],
  },
  server: {
    host: true, // bind to 0.0.0.0 so other devices on the network (e.g. iPad) can reach it
    port: 5173,
  },
})