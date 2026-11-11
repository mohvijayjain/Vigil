import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// The browser only ever calls /api/... on this dev server. The dev server
// forwards those calls to the Sentinel-AI API and adds the X-API-Key header
// itself, so the key never reaches the browser bundle.
//
// SENTINEL_API_URL / SENTINEL_API_KEY come from web/.env.local. They are NOT
// prefixed with VITE_, which is what keeps Vite from exposing them to
// client code.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'SENTINEL_')
  const target = env.SENTINEL_API_URL || 'http://localhost:8000'

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ''),
          headers: env.SENTINEL_API_KEY ? { 'X-API-Key': env.SENTINEL_API_KEY } : {},
          // Monitoring runs take minutes: don't cut the request off
          timeout: 15 * 60 * 1000,
          proxyTimeout: 15 * 60 * 1000,
        },
      },
    },
  }
})
