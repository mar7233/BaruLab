/**
 * BaruLab API server.
 *   npm run dev      → http(s)://localhost:4000 (Vite proxies /api here)
 * In production it also serves the built frontend (../dist) from the same origin.
 */
import { existsSync, readFileSync } from 'node:fs'
import { createServer as createHttps } from 'node:https'
import path from 'node:path'
import cookieParser from 'cookie-parser'
import express from 'express'
import helmet from 'helmet'
import { eq } from 'drizzle-orm'
import { config, isProd } from './config.js'
import { db, devices } from './db/index.js'
import { ipBlockGuard } from './lib/alerts.js' // also registers the detection/reaction hook
import { apiNotFound, errorHandler } from './lib/http.js'
import { csrfProtection, loadSession } from './middleware/auth.js'
import { limit, limiters } from './middleware/rateLimit.js'
import { adminRouter } from './routes/admin.js'
import { authRouter } from './routes/auth.js'
import { manageRouter, requestsRouter } from './routes/requests.js'
import { securityRouter } from './routes/security.js'

const app = express()
app.disable('x-powered-by')
app.set('trust proxy', config.TRUST_PROXY)

// Security headers (CSP, HSTS, frame blocking, nosniff, referrer policy …)
app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        'default-src': ["'self'"],
        'script-src': ["'self'"],
        'style-src': ["'self'", "'unsafe-inline'"], // animation libraries set inline styles
        'img-src': ["'self'", 'data:', 'https://cdn.bartin.edu.tr', 'https://images.unsplash.com', 'https://images.pexels.com'],
        'media-src': ["'self'", 'https://videos.pexels.com'],
        'font-src': ["'self'"], // fonts are bundled: no visitor IP is sent to a font CDN (KVKK)
        'connect-src': ["'self'"],
        'frame-ancestors': ["'none'"],
        'form-action': ["'self'"],
        'object-src': ["'none'"],
        'base-uri': ["'self'"],
      },
    },
    strictTransportSecurity: { maxAge: 31536000, includeSubDomains: true },
    frameguard: { action: 'deny' },
    crossOriginEmbedderPolicy: false, // allow university CDN images
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  }),
)
app.use((_req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()')
  if (config.NOINDEX) res.setHeader('X-Robots-Tag', 'noindex, nofollow')
  next()
})

const api = express.Router()
api.use(ipBlockGuard) // automatic reaction: blocked IPs stop here
api.use(limit(limiters.api))
api.use(express.json({ limit: '20kb', strict: true }))
api.use(cookieParser())
api.use(loadSession)
api.use(csrfProtection)
api.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store')
  next()
})

api.get('/health', (_req, res) => {
  res.json({ ok: true })
})

/** Public: which devices are currently broken */
api.get('/labs/status', async (_req, res) => {
  const rows = await db.select({ labId: devices.labId, name: devices.name }).from(devices).where(eq(devices.broken, true))
  res.setHeader('Cache-Control', 'public, max-age=60')
  res.json(rows)
})

api.use('/auth', authRouter)
api.use('/requests', requestsRouter)
api.use('/manage', manageRouter)
api.use('/admin', adminRouter)
api.use('/security', securityRouter)
api.use(apiNotFound)

app.use('/api', api)

// RFC 9116 security contact, built from the real public address (also on the online demo)
app.get('/.well-known/security.txt', (_req, res) => {
  const expires = new Date(Date.now() + 365 * 864e5).toISOString()
  res.type('text/plain').send(`# BaruLab — güvenlik açığı bildirimi (RFC 9116)\nContact: ${new URL('/guvenlik', config.APP_ORIGIN)}\nExpires: ${expires}\nPreferred-Languages: tr, en\nPolicy: ${new URL('/guvenlik', config.APP_ORIGIN)}\n`)
})

// Production: serve the built React app from the same origin
const dist = path.resolve('../dist')
if (isProd && existsSync(dist)) {
  app.use(express.static(dist, { index: false, maxAge: '1h' }))
  app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')))
}

app.use(errorHandler)

if (config.TLS_CERT && config.TLS_KEY) {
  createHttps({ cert: readFileSync(config.TLS_CERT), key: readFileSync(config.TLS_KEY) }, app).listen(config.PORT, () => {
    console.log(`BaruLab API → https://localhost:${config.PORT}`)
  })
} else {
  if (isProd && config.TRUST_PROXY === false) {
    console.error('Production needs HTTPS: set TLS_CERT / TLS_KEY, or run behind an HTTPS reverse proxy and set TRUST_PROXY.')
    process.exit(1)
  }
  // Plain HTTP: by default only on 127.0.0.1 (reachable by Vite / a local reverse proxy, not by the
  // network). On a hosting platform HOST=0.0.0.0 and the platform's proxy terminates HTTPS.
  app.listen(config.PORT, config.HOST, () => console.log(`BaruLab API → http://${config.HOST}:${config.PORT}${isProd ? '' : '  (dev: open the site via Vite)'}`))
}
