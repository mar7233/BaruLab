/**
 * Admin-only endpoints: staff accounts, roles and lab assignments.
 * (Audit log, alerts and IP blocks live in routes/security.ts.)
 * Every change is recorded with before/after values (non-repudiation).
 */
import { Router } from 'express'
import { asc, eq, ilike, inArray, or } from 'drizzle-orm'
import { z } from 'zod'
import { db, labs, labSupervisors, users } from '../db/index.js'
import { audit } from '../lib/audit.js'
import { decrypt } from '../lib/crypto.js'
import { HttpError, notFound, parse } from '../lib/http.js'
import { link, sendMail } from '../lib/mail.js'
import { clean, staffEmail, uuidParam } from '../lib/rules.js'
import { endAllSessions, requireRole } from '../middleware/auth.js'
import { issueToken } from './auth.js'

const ROLE_NAME = { SUPERVISOR: 'laboratuvar sorumlusu', ADMIN: 'sistem yöneticisi', AUDITOR: 'güvenlik denetmeni' } as const

export const adminRouter = Router()
adminRouter.use(requireRole('ADMIN'))

const mask = (enc: string | null) => {
  if (!enc) return null
  const n = decrypt(enc)
  return `${n.slice(0, 2)}${'•'.repeat(Math.max(0, n.length - 4))}${n.slice(-2)}`
}

adminRouter.get('/users', async (req, res) => {
  const { q } = parse(z.object({ q: z.string().max(60).optional() }), req.query)
  const term = q ? `%${clean(q).replace(/[%_\\]/g, '\\$&')}%` : null
  const rows = await db
    .select()
    .from(users)
    .where(term ? or(ilike(users.email, term), ilike(users.fullName, term)) : undefined)
    .orderBy(asc(users.role), asc(users.fullName))
    .limit(300)
  const sup = await db.select().from(labSupervisors)
  res.json(
    rows.map((u) => ({
      id: u.id,
      email: u.email,
      fullName: u.fullName,
      department: u.department,
      role: u.role,
      active: u.active,
      emailVerified: !!u.emailVerifiedAt,
      mfaEnabled: !!u.totpEnabledAt,
      locked: !!u.lockedUntil && u.lockedUntil.getTime() > Date.now(),
      studentNo: mask(u.studentNoEnc), // personal data is masked even for admins
      labs: sup.filter((s) => s.userId === u.id).map((s) => s.labId),
      createdAt: u.createdAt,
    })),
  )
})

const labIds = z.array(z.string().regex(/^[a-z0-9-]{2,40}$/)).max(20)

/** Staff accounts are created only by an admin; the person sets a password from the invite link */
adminRouter.post('/users', async (req, res) => {
  const d = parse(
    z.object({
      email: staffEmail,
      fullName: z.string().transform(clean).pipe(z.string().min(3, 'Ad soyad giriniz').max(80)),
      department: z.string().min(1).max(10),
      role: z.enum(['SUPERVISOR', 'ADMIN', 'AUDITOR']),
      labs: labIds.default([]),
    }),
    req.body,
  )
  const [exists] = await db.select({ id: users.id }).from(users).where(eq(users.email, d.email)).limit(1)
  if (exists) throw new HttpError(409, 'Bu e-posta ile bir hesap zaten var.', { email: 'Kayıtlı e-posta' })
  if (d.labs.length) {
    const found = await db.select({ id: labs.id }).from(labs).where(inArray(labs.id, d.labs))
    if (found.length !== d.labs.length) throw new HttpError(400, 'Geçersiz laboratuvar seçimi.')
  }
  const [u] = await db.insert(users).values({ email: d.email, fullName: d.fullName, department: d.department, role: d.role }).returning()
  if (d.labs.length) await db.insert(labSupervisors).values(d.labs.map((labId) => ({ userId: u.id, labId })))
  const token = await issueToken(u.id, 'STAFF_INVITE')
  await sendMail(u.email, 'BaruLab — hesabınız oluşturuldu', `Merhaba ${u.fullName},\n\nBaruLab'da ${ROLE_NAME[d.role]} hesabınız açıldı.\nŞifrenizi belirlemek için (48 saat geçerli):\n${link(`/sifre-sifirla#${token}`)}\n\nİlk girişte iki adımlı doğrulama (Google/Microsoft Authenticator) kurmanız istenecek.`)
  await audit(req, { action: 'admin.user_create', severity: 'warning', entity: 'user', entityId: u.id, after: { email: u.email, role: u.role, labs: d.labs } })
  res.status(201).json({ id: u.id })
})

adminRouter.patch('/users/:id', async (req, res) => {
  const id = parse(uuidParam, req.params.id)
  const d = parse(z.object({ role: z.enum(['STUDENT', 'SUPERVISOR', 'ADMIN', 'AUDITOR']).optional(), active: z.boolean().optional(), labs: labIds.optional() }), req.body)
  if (id === req.user!.id && (d.role || d.active === false)) throw new HttpError(400, 'Kendi rolünüzü veya hesabınızın durumunu değiştiremezsiniz.')
  const [u] = await db.select().from(users).where(eq(users.id, id)).limit(1)
  if (!u) throw notFound()
  // Students (@ogrenci) can never be promoted: staff must have a staff e-mail
  if (d.role && d.role !== 'STUDENT' && u.email.endsWith('@ogrenci.bartin.edu.tr')) throw new HttpError(400, 'Öğrenci hesapları personel rolüne yükseltilemez.')
  const beforeLabs = (await db.select().from(labSupervisors).where(eq(labSupervisors.userId, id))).map((x) => x.labId)

  await db.transaction(async (tx) => {
    if (d.role !== undefined || d.active !== undefined) {
      await tx.update(users).set({ ...(d.role ? { role: d.role } : {}), ...(d.active !== undefined ? { active: d.active } : {}), updatedAt: new Date() }).where(eq(users.id, id))
    }
    if (d.labs) {
      await tx.delete(labSupervisors).where(eq(labSupervisors.userId, id))
      if (d.labs.length) await tx.insert(labSupervisors).values(d.labs.map((labId) => ({ userId: id, labId })))
    }
  })
  // Role or status change → existing sessions must re-authenticate
  if (d.role || d.active === false) await endAllSessions(id)
  await audit(req, {
    action: 'admin.user_update',
    severity: 'warning',
    entity: 'user',
    entityId: id,
    before: { role: u.role, active: u.active, labs: beforeLabs },
    after: { role: d.role ?? u.role, active: d.active ?? u.active, labs: d.labs ?? beforeLabs },
  })
  res.json({ ok: true })
})

adminRouter.post('/users/:id/unlock', async (req, res) => {
  const id = parse(uuidParam, req.params.id)
  await db.update(users).set({ failedLogins: 0, lockedUntil: null }).where(eq(users.id, id))
  await audit(req, { action: 'admin.user_unlock', severity: 'warning', entity: 'user', entityId: id })
  res.json({ ok: true })
})
