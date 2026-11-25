/**
 * Sessions, CSRF and role checks.
 *
 * - The session cookie holds a random 256-bit token; the DB stores only its SHA-256.
 * - Cookie flags: HttpOnly (no JS access), Secure (HTTPS only), SameSite=Strict
 *   (not sent from other sites), __Host- prefix (no domain, path=/).
 * - Idle timeout 15 min, absolute lifetime 8 h; 2FA-pending sessions live 5 min.
 * - CSRF: state-changing requests must come from our Origin AND carry the
 *   per-session X-CSRF-Token header.
 */
import type { NextFunction, Request, RequestHandler, Response } from 'express'
import { and, eq } from 'drizzle-orm'
import { config, isProd } from '../config.js'
import { db, labSupervisors, sessions, users } from '../db/index.js'
import { audit, clientIp } from '../lib/audit.js'
import { randomToken, safeEqual, sha256 } from '../lib/crypto.js'
import { HttpError } from '../lib/http.js'

export type Role = 'STUDENT' | 'SUPERVISOR' | 'ADMIN' | 'AUDITOR'

export interface SessionUser {
  id: string
  email: string
  fullName: string
  role: Role
  department: string
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: SessionUser
      session?: { idHash: string; csrfToken: string; mfaPending: boolean }
    }
  }
}

export const COOKIE = '__Host-barulab'
const IDLE_MS = 15 * 60 * 1000
const ABSOLUTE_MS = 8 * 60 * 60 * 1000
const MFA_MS = 5 * 60 * 1000

const cookieOpts = (maxAge: number) => ({ httpOnly: true, secure: true, sameSite: 'strict' as const, path: '/', maxAge })

/** Creates a new session (always a fresh token: prevents session fixation) */
export async function startSession(req: Request, res: Response, userId: string, mfaPending: boolean) {
  const old = req.cookies?.[COOKIE]
  if (typeof old === 'string') await db.delete(sessions).where(eq(sessions.idHash, sha256(old)))
  const token = randomToken(32)
  const csrfToken = randomToken(24)
  await db.insert(sessions).values({
    idHash: sha256(token),
    userId,
    csrfToken,
    mfaPending,
    expiresAt: new Date(Date.now() + (mfaPending ? MFA_MS : ABSOLUTE_MS)),
    ip: clientIp(req),
    userAgent: (req.get('user-agent') ?? '').slice(0, 300),
  })
  res.cookie(COOKIE, token, cookieOpts(mfaPending ? MFA_MS : ABSOLUTE_MS))
  return csrfToken
}

export async function endSession(req: Request, res: Response) {
  const t = req.cookies?.[COOKIE]
  if (typeof t === 'string') await db.delete(sessions).where(eq(sessions.idHash, sha256(t)))
  res.clearCookie(COOKIE, { httpOnly: true, secure: true, sameSite: 'strict', path: '/' })
}

export const endAllSessions = (userId: string) => db.delete(sessions).where(eq(sessions.userId, userId))

/** Loads req.user / req.session from the cookie (does not require login) */
export const loadSession: RequestHandler = async (req, res, next) => {
  const t = req.cookies?.[COOKIE]
  if (typeof t !== 'string' || t.length > 100) return next()
  const idHash = sha256(t)
  const [row] = await db
    .select({ s: sessions, u: users })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(eq(sessions.idHash, idHash))
    .limit(1)
  const now = Date.now()
  if (!row || row.s.expiresAt.getTime() < now || now - row.s.lastSeenAt.getTime() > IDLE_MS || !row.u.active) {
    if (row) await db.delete(sessions).where(eq(sessions.idHash, idHash))
    res.clearCookie(COOKIE, { httpOnly: true, secure: true, sameSite: 'strict', path: '/' })
    return next()
  }
  // Sliding idle timeout (write at most once a minute)
  if (now - row.s.lastSeenAt.getTime() > 60_000) {
    await db.update(sessions).set({ lastSeenAt: new Date() }).where(eq(sessions.idHash, idHash))
  }
  req.session = { idHash, csrfToken: row.s.csrfToken, mfaPending: row.s.mfaPending }
  req.user = { id: row.u.id, email: row.u.email, fullName: row.u.fullName, role: row.u.role, department: row.u.department }
  next()
}

/** Blocks cross-site state-changing requests */
export const csrfProtection: RequestHandler = async (req, _res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()
  const origin = req.get('origin')
  const allowed = new URL(config.APP_ORIGIN).origin
  // Development convenience: accept the same localhost address over http too (before mkcert is set up)
  const alsoAllowed = !isProd ? allowed.replace(/^https:/, 'http:') : allowed
  // Same-origin requests through the Vite proxy may omit Origin; Sec-Fetch-Site then tells us
  const site = req.get('sec-fetch-site')
  const okOrigin = origin ? origin === allowed || origin === alsoAllowed : site ? site === 'same-origin' || site === 'none' : true
  const header = req.get('x-csrf-token') ?? ''
  const okToken = !req.session || safeEqual(header, req.session.csrfToken)
  if (okOrigin && okToken) return next()
  await audit(req, { action: 'security.csrf_blocked', severity: 'critical', after: { origin, site, path: req.path } })
  next(new HttpError(403, 'Güvenlik doğrulaması başarısız. Sayfayı yenileyip tekrar deneyin.'))
}

/** Requires a fully logged-in user (2FA completed) */
export const requireAuth: RequestHandler = (req, _res, next) => {
  if (!req.user || !req.session || req.session.mfaPending) return next(new HttpError(401, 'Oturum açmanız gerekiyor.'))
  next()
}

/** Role-based access control. Denials are written to the audit log as critical. */
export function requireRole(...roles: Role[]): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user || !req.session || req.session.mfaPending) return next(new HttpError(401, 'Oturum açmanız gerekiyor.'))
    if (roles.includes(req.user.role)) return next()
    await audit(req, { action: 'authz.role_denied', severity: 'critical', after: { path: req.originalUrl, method: req.method, needed: roles } })
    next(new HttpError(403, 'Bu işlem için yetkiniz yok.'))
  }
}

/** Object-level check: is this user a supervisor of this specific lab? */
export const isSupervisorOf = async (userId: string, labId: string) => {
  const r = await db.select().from(labSupervisors).where(and(eq(labSupervisors.userId, userId), eq(labSupervisors.labId, labId))).limit(1)
  return r.length > 0
}
