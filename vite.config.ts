import { existsSync, readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Local HTTPS certificate created with mkcert (see README). Without it, Vite runs on http.
const cert = 'certs/localhost.pem'
const key = 'certs/localhost-key.pem'
const https = existsSync(cert) && existsSync(key) ? { cert: readFileSync(cert), key: readFileSync(key) } : undefined

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    https,
    port: 5173,
    strictPort: true,
    // The browser talks only to Vite; /api is forwarded to the Express server (same origin → no CORS)
    proxy: {
      '/api': { target: 'http://localhost:4000', changeOrigin: false, xfwd: true },
    },
    headers: {
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    },
  },
})
