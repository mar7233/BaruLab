/**
 * Authentication: register, e-mail verification, login, 2FA, logout,
 * password reset and staff invitations.
 */
import { Router } from 'express'
import { and, count, desc, eq, gt, inArray, isNull } from 'drizzle-orm'
import QRCode from 'qrcode'
import { z } from 'zod'
import { auditLogs, db, emailTokens, sessions, users } from '../db/index.js'
import { audit, clientIp } from '../lib/audit.js'
import { decrypt, encrypt, hmac, newTotpSecret, randomToken, sha256, totpUri, verifyTotp } from '../lib/crypto.js'
import { HttpError, parse } from '../lib/http.js'
import { link, sendMail } from '../lib/mail.js'
import { hashPassword, verifyPassword } from '../lib/password.js'
import { anyEmail, loginSchema, password, registerSchema } from '../lib/rules.js'
import { endAllSessions, endSession, requireAuth, startSession } from '../middleware/auth.js'
import { hit, limit, limiters, tooMany } from '../middleware/rateLimit.js'

export const authRouter = Router()

const MAX_FAILS = 5
const LOCK_MS = 15 * 60 * 1000
const GENERIC_LOGIN_ERROR = 'E-posta veya şifre hatalı.'

type Purpose = 'VERIFY_EMAIL' | 'RESET_PASSWORD' | 'STAFF_INVITE'
const TTL: Record<Purpose, number> = { VERIFY_EMAIL: 24 * 3600e3, RESET_PASSWORD: 30 * 60e3, STAFF_INVITE: 48 * 3600e3 }

/** Creates a single-use e-mail token; only its hash is stored */
export async function issueToken(userId: string, purpose: Purpose) {
  const token = randomToken(32)
  await db.update(emailTokens).set({ usedAt: new Date() }).where(and(eq(emailTokens.userId, userId), eq(emailTokens.purpose, purpose), isNull(emailTokens.usedAt)))
  await db.insert(emailTokens).values({ userId, purpose, tokenHash: sha256(token), expiresAt: new Date(Date.now() + TTL[purpose]) })
  return token
}

/** Consumes a token atomically (cannot be used twice) */
async function consumeToken(token: string, purposes: Purpose[]) {
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return null
  const [row] = await db
    .update(emailTokens)
    .set({ usedAt: new Date() })
    .where(and(eq(emailTokens.tokenHash, sha256(token)), isNull(emailTokens.usedAt), gt(emailTokens.expiresAt, new Date())))
    .returning()
  return row && purposes.includes(row.purpose) ? row : null
}

const publicUser = (u: typeof users.$inferSelect) => ({
  id: u.id,
  email: u.email,
  fullName: u.fullName,
  role: u.role,
  department: u.department,
})

/* ------------------------------ Register ------------------------------ */

authRouter.post('/register', limit(limiters.register), async (req, res) => {
  const d = parse(registerSchema, req.body)
  const generic = { message: 'Kayıt alındı. Hesabınızı etkinleştirmek için e-postanıza gönderilen bağlantıya tıklayın.' }

  // Do not reveal whether the e-mail or student number is already registered
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, d.email)).limit(1)
  const noHmac = hmac(d.studentNo)
  const [sameNo] = await db.select({ id: users.id }).from(users).where(eq(users.studentNoHmac, noHmac)).limit(1)
  if (existing || sameNo) {
    await audit(req, { action: 'auth.register_duplicate', severity: 'warning', actorEmail: d.email })
    res.status(202).json(generic)
    return
  }

  const [u] = await db
    .insert(users)
    .values({
      email: d.email,
      fullName: d.fullName,
      department: d.department,
      role: 'STUDENT',
      passwordHash: await hashPassword(d.password),
      passwordChangedAt: new Date(),
      studentNoEnc: encrypt(d.studentNo),
      studentNoHmac: noHmac,
    })
    .returning()
  const token = await issueToken(u.id, 'VERIFY_EMAIL')
  await sendMail(u.email, 'BaruLab — e-posta adresinizi doğrulayın', `Merhaba ${u.fullName},\n\nHesabınızı etkinleştirmek için bağlantıya tıklayın (24 saat geçerli):\n${link(`/dogrula#${token}`)}\n\nBu işlemi siz yapmadıysanız bu e-postayı yok sayın.`)
  await audit(req, { action: 'auth.register', entity: 'user', entityId: u.id, actorEmail: u.email, after: { email: u.email, department: u.department } })
  res.status(202).json(generic)
})

authRouter.post('/verify-email', async (req, res) => {
  const { token } = parse(z.object({ token: z.string().max(200) }), req.body)
  const t = await consumeToken(token, ['VERIFY_EMAIL'])
  if (!t) throw new HttpError(400, 'Bağlantı geçersiz veya süresi dolmuş.')
  await db.update(users).set({ emailVerifiedAt: new Date(), updatedAt: new Date() }).where(eq(users.id, t.userId))
  await audit(req, { action: 'auth.email_verified', entity: 'user', entityId: t.userId })
  res.json({ message: 'E-posta adresiniz doğrulandı. Giriş yapabilirsiniz.' })
})

/** Resend verification / send password reset — always the same answer */
authRouter.post('/resend-verification', async (req, res) => {
  const { email } = parse(z.object({ email: anyEmail }), req.body)
  const wait = Math.max(await hit(limiters.mailIp, clientIp(req)), await hit(limiters.mailAddr, email))
  if (wait) return tooMany(res, wait)
  const [u] = await db.select().from(users).where(eq(users.email, email)).limit(1)
  if (u && !u.emailVerifiedAt && u.role === 'STUDENT' && u.active) {
    const token = await issueToken(u.id, 'VERIFY_EMAIL')
    await sendMail(u.email, 'BaruLab — e-posta doğrulama', `Doğrulama bağlantınız (24 saat geçerli):\n${link(`/dogrula#${token}`)}`)
  }
  res.json({ message: 'Eğer bu adresle doğrulanmamış bir hesap varsa yeni bağlantı gönderildi.' })
})

authRouter.post('/forgot-password', async (req, res) => {
  const { email } = parse(z.object({ email: anyEmail }), req.body)
  const wait = Math.max(await hit(limiters.mailIp, clientIp(req)), await hit(limiters.mailAddr, email))
  if (wait) return tooMany(res, wait)
  const [u] = await db.select().from(users).where(eq(users.email, email)).limit(1)
  if (u && u.active && u.emailVerifiedAt) {
    const token = await issueToken(u.id, 'RESET_PASSWORD')
    await sendMail(u.email, 'BaruLab — şifre sıfırlama', `Şifrenizi sıfırlamak için (30 dakika geçerli):\n${link(`/sifre-sifirla#${token}`)}\n\nBu isteği siz yapmadıysanız hesabınız güvende; bu e-postayı yok sayın.`)
    await audit(req, { action: 'auth.password_reset_requested', entity: 'user', entityId: u.id, actorEmail: u.email })
  }
  res.json({ message: 'Eğer bu adrese ait bir hesap varsa şifre sıfırlama bağlantısı gönderildi.' })
})

/** Sets a new password from a reset link or a staff invitation */
authRouter.post('/reset-password', async (req, res) => {
  const d = parse(z.object({ token: z.string().max(200), password }), req.body)
  const t = await consumeToken(d.token, ['RESET_PASSWORD', 'STAFF_INVITE'])
  if (!t) throw new HttpError(400, 'Bağlantı geçersiz veya süresi dolmuş.')
  const now = new Date()
  await db
    .update(users)
    .set({
      passwordHash: await hashPassword(d.password),
      passwordChangedAt: now,
      failedLogins: 0,
      lockedUntil: null,
      updatedAt: now,
      ...(t.purpose === 'STAFF_INVITE' ? { emailVerifiedAt: now } : {}),
    })
    .where(eq(users.id, t.userId))
  // Log out everywhere: a stolen session must not survive a password change
  await endAllSessions(t.userId)
  await audit(req, { action: t.purpose === 'STAFF_INVITE' ? 'auth.invite_accepted' : 'auth.password_reset', severity: 'warning', entity: 'user', entityId: t.userId })
  res.json({ message: 'Şifreniz kaydedildi. Giriş yapabilirsiniz.' })
})


/* --------------------- New-device login notification --------------------- */
// Siber Güvenliğe Giriş, Hafta 1: keyloggers and phishing steal passwords. We cannot
// stop a password from being stolen on the user's own computer, but we can DETECT
// its use: a login from a browser/IP pair not seen in 90 days is e-mailed to the owner.
const LOGIN_ACTIONS = ['auth.login', 'auth.mfa_enabled']

/** "Chrome · Windows" — enough to recognise a device, without storing more */
export function deviceName(ua: string) {
  const b = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Bilinmeyen tarayıcı'
  const o = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'bilinmeyen sistem'
  return `${b} · ${o}`
}

async function noteNewDevice(req: Parameters<Parameters<typeof authRouter.post>[1]>[0], u: typeof users.$inferSelect) {
  const ip = clientIp(req)
  const ua = (req.get('user-agent') ?? '').slice(0, 300)
  const prev = await db
    .select({ ip: auditLogs.ip, ua: auditLogs.userAgent })
    .from(auditLogs)
    .where(and(eq(auditLogs.entityId, u.id), inArray(auditLogs.action, LOGIN_ACTIONS), gt(auditLogs.at, new Date(Date.now() - 90 * 864e5))))
    .orderBy(desc(auditLogs.id))
    .limit(200)
  if (!prev.length || prev.some((p) => p.ip === ip && p.ua === ua)) return // first login, or a known device
  await sendMail(
    u.email,
    'BaruLab — hesabınıza yeni bir cihazdan giriş yapıldı',
    `Merhaba ${u.fullName},\n\nHesabınıza daha önce görülmemiş bir cihazdan giriş yapıldı:\n\n  Zaman : ${new Date().toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' })}\n  Cihaz : ${deviceName(ua)}\n  IP    : ${ip}\n\nBu siz değilseniz hemen şifrenizi değiştirin: ${link('/sifremi-unuttum')}\nŞifre değişince tüm oturumlar kapanır.\n\nBaruLab sizden e-posta ile asla şifre veya doğrulama kodu istemez.`,
  )
  await audit(req, { action: 'auth.new_device_login', severity: 'warning', entity: 'user', entityId: u.id, actorEmail: u.email, after: { ip, device: deviceName(ua) } })
}

/* -------------------------------- Login -------------------------------- */

authRouter.post('/login', limit(limiters.loginIp), async (req, res) => {
  const d = parse(loginSchema, req.body)

  const waitEmail = await hit(limiters.loginEmail, d.email)
  if (waitEmail) {
    await audit(req, { action: 'auth.login_throttled', severity: 'warning', actorEmail: d.email })
    return tooMany(res, waitEmail)
  }

  const [u] = await db.select().from(users).where(eq(users.email, d.email)).limit(1)

  if (u?.lockedUntil && u.lockedUntil.getTime() > Date.now()) {
    await audit(req, { action: 'auth.login_locked', severity: 'warning', actorEmail: d.email, entity: 'user', entityId: u.id })
    return tooMany(res, Math.ceil((u.lockedUntil.getTime() - Date.now()) / 1000))
  }

  const ok = await verifyPassword(u?.passwordHash, d.password) // constant-ish time even if u is missing
  if (!u || !ok || !u.active) {
    if (u) {
      const fails = u.failedLogins + 1
      const lock = fails >= MAX_FAILS
      await db.update(users).set({ failedLogins: lock ? 0 : fails, lockedUntil: lock ? new Date(Date.now() + LOCK_MS) : u.lockedUntil }).where(eq(users.id, u.id))
      await audit(req, { action: lock ? 'auth.account_locked' : 'auth.login_failed', severity: lock ? 'critical' : 'warning', actorEmail: d.email, entity: 'user', entityId: u.id, after: { fails } })
    } else {
      await audit(req, { action: 'auth.login_failed_unknown', severity: 'warning', actorEmail: d.email })
    }
    throw new HttpError(401, GENERIC_LOGIN_ERROR)
  }

  if (!u.emailVerifiedAt) throw new HttpError(403, 'Giriş yapmadan önce e-posta adresinizi doğrulayın.')

  await db.update(users).set({ failedLogins: 0, lockedUntil: null }).where(eq(users.id, u.id))
  await limiters.loginEmail.delete(d.email)

  // Staff must pass 2FA; the session is limited until then
  const staff = u.role !== 'STUDENT'
  const csrfToken = await startSession(req, res, u.id, staff)
  if (!staff) await noteNewDevice(req, u)
  await audit(req, { action: staff ? 'auth.password_ok_mfa_pending' : 'auth.login', entity: 'user', entityId: u.id, actorEmail: u.email })
  res.json({ user: staff ? null : publicUser(u), csrfToken, mfa: staff ? (u.totpEnabledAt ? 'verify' : 'setup') : null })
})

/* --------------------------- 2FA (TOTP) --------------------------- */

const mfaUser = async (req: Parameters<Parameters<typeof authRouter.post>[1]>[0]) => {
  if (!req.user || !req.session?.mfaPending) throw new HttpError(401, 'Önce şifrenizle giriş yapın.')
  const [u] = await db.select().from(users).where(eq(users.id, req.user.id)).limit(1)
  if (!u) throw new HttpError(401, 'Önce şifrenizle giriş yapın.')
  return u
}

/** First login of a staff member: create a secret and show it as a QR code */
authRouter.post('/mfa/setup', async (req, res) => {
  const u = await mfaUser(req)
  if (u.totpEnabledAt) throw new HttpError(400, 'İki adımlı doğrulama zaten etkin.')
  const secret = newTotpSecret()
  await db.update(users).set({ totpSecretEnc: encrypt(secret) }).where(eq(users.id, u.id))
  const uri = totpUri(secret, u.email)
  res.json({ secret, qr: await QRCode.toDataURL(uri, { margin: 1, width: 220 }) })
})

authRouter.post('/mfa/verify', async (req, res) => {
  const u = await mfaUser(req)
  const { code } = parse(z.object({ code: z.string().regex(/^\d{6}$/, '6 haneli kodu giriniz') }), req.body)
  const wait = await hit(limiters.mfa, u.id)
  if (wait) {
    await endSession(req, res)
    await audit(req, { action: 'auth.mfa_throttled', severity: 'critical', entity: 'user', entityId: u.id })
    return tooMany(res, wait)
  }
  if (!u.totpSecretEnc) throw new HttpError(400, 'Önce kurulum yapın.')
  const step = verifyTotp(decrypt(u.totpSecretEnc), code)
  // Reject wrong codes and replays of an already used code
  if (step === null || (u.totpLastStep !== null && step <= u.totpLastStep)) {
    await audit(req, { action: 'auth.mfa_failed', severity: 'warning', entity: 'user', entityId: u.id })
    throw new HttpError(401, 'Doğrulama kodu hatalı.')
  }
  await db.update(users).set({ totpLastStep: step, ...(u.totpEnabledAt ? {} : { totpEnabledAt: new Date() }) }).where(eq(users.id, u.id))
  await limiters.mfa.delete(u.id)
  const csrfToken = await startSession(req, res, u.id, false) // rotate the session id after 2FA
  if (u.totpEnabledAt) await noteNewDevice(req, u)
  await audit(req, { action: u.totpEnabledAt ? 'auth.login' : 'auth.mfa_enabled', entity: 'user', entityId: u.id })
  res.json({ user: publicUser(u), csrfToken })
})

/* ------------------------------ Session ------------------------------ */

authRouter.get('/me', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  if (!req.user || !req.session) {
    res.json({ user: null })
    return
  }
  res.json({
    user: req.session.mfaPending ? null : req.user,
    mfaPending: req.session.mfaPending,
    csrfToken: req.session.csrfToken,
  })
})

authRouter.post('/logout', async (req, res) => {
  if (req.user) await audit(req, { action: 'auth.logout', entity: 'user', entityId: req.user.id })
  await endSession(req, res)
  res.json({ ok: true })
})

/* ------------------------- Account security info ------------------------- */

/** The signed-in user's own recent logins and failed attempts (to spot misuse) */
authRouter.get('/security-info', requireAuth, async (req, res) => {
  const uid = req.user!.id
  const logins = await db
    .select({ at: auditLogs.at, ip: auditLogs.ip, ua: auditLogs.userAgent })
    .from(auditLogs)
    .where(and(eq(auditLogs.entityId, uid), inArray(auditLogs.action, LOGIN_ACTIONS)))
    .orderBy(desc(auditLogs.id))
    .limit(5)
  const failed = await db
    .select({ at: auditLogs.at, ip: auditLogs.ip, action: auditLogs.action })
    .from(auditLogs)
    .where(and(eq(auditLogs.entityId, uid), inArray(auditLogs.action, ['auth.login_failed', 'auth.account_locked', 'auth.mfa_failed']), gt(auditLogs.at, new Date(Date.now() - 30 * 864e5))))
    .orderBy(desc(auditLogs.id))
    .limit(10)
  const [{ n }] = await db
    .select({ n: count() })
    .from(sessions)
    .where(and(eq(sessions.userId, uid), eq(sessions.mfaPending, false), gt(sessions.expiresAt, new Date())))
  res.json({
    logins: logins.map((l) => ({ at: l.at, ip: l.ip, device: deviceName(l.ua) })),
    failed: failed.map((f) => ({ at: f.at, ip: f.ip, locked: f.action === 'auth.account_locked', mfa: f.action === 'auth.mfa_failed' })),
    activeSessions: n,
  })
})

/** Reaction by the user: "this was not me" → end every session, including this one */
authRouter.post('/logout-all', requireAuth, async (req, res) => {
  await audit(req, { action: 'auth.logout_all', severity: 'warning', entity: 'user', entityId: req.user!.id })
  await endAllSessions(req.user!.id)
  await endSession(req, res)
  res.json({ ok: true })
})
