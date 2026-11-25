/**
 * Security records: audit log, alerts and IP blocks.
 *
 * Roles (Siber Güvenliğe Giriş, Hafta 2 — "Roller ve Sorumluluklar"):
 *  - ADMIN   (sistem yöneticisi)  : reads everything here and may lift IP blocks.
 *  - AUDITOR (güvenlik denetmeni) : READ-ONLY reviewer. Can read the audit log,
 *    verify the hash chain and acknowledge alerts, but cannot change users,
 *    requests or devices. The person who administers the system is not the
 *    only one who watches it (separation of duties).
 * Nobody — not even an admin — can edit or delete audit rows.
 */
import { Router } from 'express'
import { and, count, desc, eq, gt, ilike, isNull, lt, or, sql } from 'drizzle-orm'
import { z } from 'zod'
import { alertAcks, auditLogs, db, ipBlocks } from '../db/index.js'
import { clearBlockCache } from '../lib/alerts.js'
import { audit, verifyChain } from '../lib/audit.js'
import { HttpError, parse } from '../lib/http.js'
import { clean } from '../lib/rules.js'
import { requireRole } from '../middleware/auth.js'

export const securityRouter = Router()
securityRouter.use(requireRole('ADMIN', 'AUDITOR'))

/* ------------------------------ Audit log ------------------------------ */

securityRouter.get('/audit', async (req, res) => {
  const f = parse(
    z.object({
      severity: z.enum(['info', 'warning', 'critical', '']).optional(),
      q: z.string().max(80).optional(),
      before: z.coerce.number().int().positive().optional(), // cursor for paging
    }),
    req.query,
  )
  const term = f.q ? `%${clean(f.q).replace(/[%_\\]/g, '\\$&')}%` : null
  const where = and(
    f.severity ? eq(auditLogs.severity, f.severity) : undefined,
    term ? or(ilike(auditLogs.action, term), ilike(auditLogs.actorEmail, term), ilike(auditLogs.entityId, term), ilike(auditLogs.ip, term)) : undefined,
    f.before ? lt(auditLogs.id, f.before) : undefined,
  )
  const rows = await db.select().from(auditLogs).where(where).orderBy(desc(auditLogs.id)).limit(100)
  const totals = await db.select({ severity: auditLogs.severity, n: count() }).from(auditLogs).groupBy(auditLogs.severity)
  res.json({ rows, totals: Object.fromEntries(totals.map((t) => [t.severity, t.n])) })
})

securityRouter.get('/audit/verify', async (req, res) => {
  const r = await verifyChain()
  await audit(req, { action: 'security.audit_verify', severity: r.ok ? 'info' : 'critical', after: r })
  res.json(r)
})

/* -------------------------------- Alerts -------------------------------- */
// An alert = a critical audit event or an automatic IP block (last 30 days)
const isAlert = or(eq(auditLogs.severity, 'critical'), eq(auditLogs.action, 'security.ip_blocked'))

securityRouter.get('/alerts', async (req, res) => {
  const { open } = parse(z.object({ open: z.enum(['1', '0']).optional() }), req.query)
  const since = new Date(Date.now() - 30 * 864e5)
  const rows = await db
    .select({ a: auditLogs, ackedAt: alertAcks.ackedAt, ackedBy: sql<string | null>`(SELECT email FROM users WHERE id = ${alertAcks.userId})` })
    .from(auditLogs)
    .leftJoin(alertAcks, eq(alertAcks.auditId, auditLogs.id))
    .where(and(isAlert, gt(auditLogs.at, since), open === '1' ? isNull(alertAcks.auditId) : undefined))
    .orderBy(desc(auditLogs.id))
    .limit(200)
  const [{ n }] = await db
    .select({ n: count() })
    .from(auditLogs)
    .leftJoin(alertAcks, eq(alertAcks.auditId, auditLogs.id))
    .where(and(isAlert, gt(auditLogs.at, since), isNull(alertAcks.auditId)))
  res.json({
    open: n,
    rows: rows.map(({ a, ackedAt, ackedBy }) => ({
      id: a.id, at: a.at, action: a.action, severity: a.severity, actorEmail: a.actorEmail, ip: a.ip, entity: a.entity, entityId: a.entityId, after: a.after, ackedAt, ackedBy,
    })),
  })
})

/** "I have reviewed this event" — recorded, and the acknowledgement itself is audited */
securityRouter.post('/alerts/:id/ack', async (req, res) => {
  const id = parse(z.coerce.number().int().positive(), req.params.id)
  const [row] = await db.select({ id: auditLogs.id }).from(auditLogs).where(and(eq(auditLogs.id, id), isAlert)).limit(1)
  if (!row) throw new HttpError(404, 'Uyarı bulunamadı.')
  const inserted = await db.insert(alertAcks).values({ auditId: id, userId: req.user!.id }).onConflictDoNothing().returning()
  if (inserted.length) await audit(req, { action: 'security.alert_ack', entity: 'audit', entityId: String(id) })
  res.json({ ok: true })
})

/* ------------------------------- IP blocks ------------------------------- */

securityRouter.get('/ip-blocks', async (_req, res) => {
  res.json(await db.select().from(ipBlocks).where(gt(ipBlocks.blockedUntil, new Date())).orderBy(desc(ipBlocks.createdAt)))
})

/** Only an admin may lift a block (the auditor only observes) */
securityRouter.delete('/ip-blocks/:ip', requireRole('ADMIN'), async (req, res) => {
  const ip = parse(z.string().min(2).max(64).regex(/^[0-9a-fA-F:.]+$/, 'Geçersiz IP'), req.params.ip)
  const [b] = await db.delete(ipBlocks).where(eq(ipBlocks.ip, ip)).returning()
  if (!b) throw new HttpError(404, 'Engel bulunamadı.')
  clearBlockCache()
  await audit(req, { action: 'security.ip_unblocked', severity: 'warning', entity: 'ip', entityId: ip, before: { until: b.blockedUntil, reason: b.reason } })
  res.json({ ok: true })
})
