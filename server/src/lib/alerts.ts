/**
 * Detection (Tespit) and reaction (Tepki) — "Siber Güvenliğe Giriş, Hafta 2:
 * Engelleme / Tespit Etme / Tepki Verme".
 *
 * Every audit entry passes through this hook:
 *  1. Detection: a critical event e-mails every active admin and auditor
 *     (at most once per event type every 10 minutes, so an attacker cannot
 *     flood the inboxes) and appears as an open alert in the admin panel.
 *  2. Reaction: an IP address that causes CRITICAL_LIMIT critical events within
 *     WINDOW_MIN minutes is blocked for BLOCK_MIN minutes (stored in the DB,
 *     so the block survives a restart). Admins can lift it.
 */
import type { RequestHandler } from 'express'
import { and, count, eq, gt, inArray } from 'drizzle-orm'
import { config } from '../config.js'
import { auditLogs, db, ipBlocks, users } from '../db/index.js'
import { clientIp, onAudit, writeAudit, type WrittenAudit } from './audit.js'
import { HttpError } from './http.js'
import { link, sendMail } from './mail.js'

export const CRITICAL_LIMIT = 5
export const WINDOW_MIN = 10
export const BLOCK_MIN = 60
const MAIL_EVERY_MS = 10 * 60 * 1000

const isLoopback = (ip: string) => ip === '127.0.0.1' || ip === '::1' || ip === 'localhost'
const canBlock = (ip: string) => ip !== 'local' && ip !== 'unknown' && (config.IP_BLOCK_LOOPBACK || !isLoopback(ip))

/* ------------------------------ Block cache ------------------------------ */
// Checking the DB on every request would be slow; a 20 s cache is enough
let cache: { at: number; ips: Map<string, number> } = { at: 0, ips: new Map() }
export const clearBlockCache = () => {
  cache = { at: 0, ips: new Map() }
}

async function blockedUntil(ip: string): Promise<number> {
  if (Date.now() - cache.at > 20_000) {
    const rows = await db.select().from(ipBlocks).where(gt(ipBlocks.blockedUntil, new Date()))
    cache = { at: Date.now(), ips: new Map(rows.map((r) => [r.ip, r.blockedUntil.getTime()])) }
  }
  const until = cache.ips.get(ip) ?? 0
  return until > Date.now() ? until : 0
}

/** Rejects requests from blocked IPs before anything else runs */
export const ipBlockGuard: RequestHandler = async (req, res, next) => {
  const until = await blockedUntil(clientIp(req))
  if (!until) return next()
  res.setHeader('Retry-After', String(Math.ceil((until - Date.now()) / 1000)))
  next(new HttpError(403, 'Bu adresten gelen istekler şüpheli etkinlik nedeniyle geçici olarak engellendi.'))
}

/* ------------------------------- Detection ------------------------------- */
const lastMail = new Map<string, number>()

async function notifyStaff(row: WrittenAudit) {
  const now = Date.now()
  if ((lastMail.get(row.action) ?? 0) > now - MAIL_EVERY_MS) return
  lastMail.set(row.action, now)
  const to = await db
    .select({ email: users.email })
    .from(users)
    .where(and(inArray(users.role, ['ADMIN', 'AUDITOR']), eq(users.active, true)))
  const body = [
    'BaruLab güvenlik uyarısı (kritik olay)',
    '',
    `Olay   : ${row.action}`,
    `Zaman  : ${row.at.toISOString()}`,
    `Kim    : ${row.actorEmail ?? 'anonim'}`,
    `IP     : ${row.ip}`,
    `Kayıt  : #${row.id}`,
    '',
    `İncelemek için: ${link('/yonetim?sekme=uyarilar')}`,
    'Aynı türdeki olaylar için 10 dakika boyunca tekrar e-posta gönderilmez; tümü panelde listelenir.',
  ].join('\n')
  for (const u of to) await sendMail(u.email, `BaruLab — kritik güvenlik olayı: ${row.action}`, body)
}

/* -------------------------------- Reaction ------------------------------- */
async function maybeBlock(row: WrittenAudit) {
  if (!canBlock(row.ip)) return
  const since = new Date(Date.now() - WINDOW_MIN * 60_000)
  const [{ n }] = await db
    .select({ n: count() })
    .from(auditLogs)
    .where(and(eq(auditLogs.ip, row.ip), eq(auditLogs.severity, 'critical'), gt(auditLogs.at, since)))
  if (n < CRITICAL_LIMIT) return
  const until = new Date(Date.now() + BLOCK_MIN * 60_000)
  const reason = `${WINDOW_MIN} dk içinde ${n} kritik olay (son: ${row.action})`
  const inserted = await db
    .insert(ipBlocks)
    .values({ ip: row.ip, reason, blockedUntil: until })
    .onConflictDoUpdate({ target: ipBlocks.ip, set: { reason, blockedUntil: until, createdAt: new Date() } })
    .returning()
  clearBlockCache()
  if (inserted.length) {
    await writeAudit(
      { actorId: null, actorEmail: null, actorRole: 'SYSTEM', ip: row.ip, userAgent: 'alerts' },
      { action: 'security.ip_blocked', severity: 'warning', entity: 'ip', entityId: row.ip, after: { until, reason } },
      { runHook: false },
    )
  }
}

onAudit(async (row) => {
  if (row.severity !== 'critical') return
  await maybeBlock(row)
  await notifyStaff(row)
})
