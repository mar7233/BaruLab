/**
 * Rate limiting (brute-force and abuse protection).
 *
 * Security-relevant counters (login, 2FA, registration, e-mail, new requests)
 * are stored in PostgreSQL (table rate_limits), so restarting the server does
 * NOT reset an attacker's counter. If the database is briefly unavailable, an
 * in-memory "insurance" limiter keeps protecting.
 * The general API limiter stays in memory: it is checked on every request and
 * only protects availability.
 * Per-account lockout is also stored in the database (users.locked_until).
 */
import type { Request, RequestHandler } from 'express'
import { RateLimiterMemory, RateLimiterPostgres, RateLimiterRes, type RateLimiterAbstract } from 'rate-limiter-flexible'
import { pool } from '../db/index.js'
import { audit, clientIp } from '../lib/audit.js'

type Opts = { keyPrefix: string; points: number; duration: number; blockDuration?: number }

/** PostgreSQL-backed limiter; the table is created by migration 0002 (the app role cannot create tables) */
const persistent = (o: Opts) =>
  new RateLimiterPostgres({
    ...o,
    storeClient: pool,
    storeType: 'pool',
    tableName: 'rate_limits',
    tableCreated: true,
    clearExpiredByTimeout: true,
    insuranceLimiter: new RateLimiterMemory(o),
  })

export const limiters = {
  /** Every API call: 300 per minute per IP (memory) */
  api: new RateLimiterMemory({ keyPrefix: 'api', points: 300, duration: 60 }),
  /** Login attempts: 50 per 15 min per IP (campus Wi-Fi shares one IP; per-account lockout below is the main guard) */
  loginIp: persistent({ keyPrefix: 'login_ip', points: 50, duration: 15 * 60 }),
  /** Login attempts per e-mail (also for non-existent e-mails, so responses look the same) */
  loginEmail: persistent({ keyPrefix: 'login_email', points: 5, duration: 15 * 60, blockDuration: 15 * 60 }),
  /** 2FA codes: 5 per 10 min per user */
  mfa: persistent({ keyPrefix: 'mfa', points: 5, duration: 10 * 60 }),
  /** Registrations: 20 per hour per IP (many students may share a campus IP) */
  register: persistent({ keyPrefix: 'register', points: 20, duration: 60 * 60 }),
  /** Outgoing e-mails (verify / reset): 3 per hour per address, 10 per hour per IP */
  mailAddr: persistent({ keyPrefix: 'mail_addr', points: 3, duration: 60 * 60 }),
  mailIp: persistent({ keyPrefix: 'mail_ip', points: 10, duration: 60 * 60 }),
  /** New lab requests: 10 per hour per user */
  createRequest: persistent({ keyPrefix: 'create_req', points: 10, duration: 60 * 60 }),
}

/** Consumes one point; returns seconds to wait if blocked, otherwise 0 */
export async function hit(limiter: RateLimiterAbstract, key: string): Promise<number> {
  try {
    await limiter.consume(key)
    return 0
  } catch (e) {
    if (e instanceof RateLimiterRes) return Math.ceil(e.msBeforeNext / 1000)
    throw e
  }
}

export function tooMany(res: Parameters<RequestHandler>[1], seconds: number) {
  res.setHeader('Retry-After', String(seconds))
  res.status(429).json({ error: `Çok fazla deneme yapıldı. ${Math.max(1, Math.ceil(seconds / 60))} dakika sonra tekrar deneyin.` })
}

// Log a block once per key per window, so an attacker cannot flood the audit log
const recentlyLogged = new Map<string, number>()
function shouldLog(key: string, seconds: number) {
  const now = Date.now()
  if ((recentlyLogged.get(key) ?? 0) > now) return false
  recentlyLogged.set(key, now + seconds * 1000)
  if (recentlyLogged.size > 10_000) recentlyLogged.clear()
  return true
}

/** Express middleware for a limiter keyed by IP (or by a custom key) */
export function limit(limiter: RateLimiterAbstract, key: (req: Request) => string = clientIp): RequestHandler {
  return async (req, res, next) => {
    const wait = await hit(limiter, key(req))
    if (!wait) return next()
    const k = key(req)
    if (shouldLog(`${limiter.keyPrefix}:${k}`, wait)) await audit(req, { action: `ratelimit.block.${limiter.keyPrefix}`, severity: 'warning' })
    tooMany(res, wait)
  }
}
