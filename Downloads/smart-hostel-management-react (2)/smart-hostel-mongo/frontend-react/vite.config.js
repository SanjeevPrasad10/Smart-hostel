import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// During `npm run dev`, the React app runs on Vite's own dev server
// (usually :5173) while the Express + Socket.io backend runs separately
// on :5000. These proxy rules forward /api and /socket.io calls to the
// backend so the browser never needs CORS configured for local dev, and
// the frontend code can just call fetch('/api/...') the same way it will
// in production once this is built and served BY the backend.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': { target: 'http://localhost:5000', changeOrigin: true },
      '/socket.io': { target: 'http://localhost:5000', changeOrigin: true, ws: true },
    },
  },
})
