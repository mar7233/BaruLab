/**
 * Tamper-evident audit log.
 * Each row stores hash = SHA-256(prevHash + canonical JSON of the row).
 * Changing or deleting any old row breaks every hash after it, so
 * `npm run audit:verify` (or Admin > Audit > Verify) detects it.
 * The database also blocks UPDATE/DELETE on the table (see drizzle/0001).
 */
import type { Request } from 'express'
import { asc, sql } from 'drizzle-orm'
import { auditLogs, db } from '../db/index.js'
import { sha256 } from './crypto.js'

export type Severity = 'info' | 'warning' | 'critical'

export interface AuditEntry {
  action: string
  severity?: Severity
  entity?: string
  entityId?: string
  before?: unknown
  after?: unknown
  /** Override the actor (e.g. failed login for an e-mail with no session) */
  actorEmail?: string
}

const GENESIS = '0'.repeat(64)

/** JSON with sorted keys, so the same data always gives the same hash */
export function canonical(v: unknown): string {
  if (v === null || v === undefined) return 'null'
  if (v instanceof Date) return JSON.stringify(v.toISOString())
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>
    return `{${Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`).join(',')}}`
  }
  return JSON.stringify(v)
}

interface HashedFields {
  at: Date
  actorId: string | null
  actorEmail: string | null
  actorRole: string | null
  action: string
  severity: string
  entity: string | null
  entityId: string | null
  ip: string
  userAgent: string
  before: unknown
  after: unknown
}

export const rowHash = (prevHash: string, r: HashedFields) => sha256(prevHash + canonical(r))

export function clientIp(req: Request) {
  return (req.ip ?? req.socket.remoteAddress ?? 'unknown').replace(/^::ffff:/, '')
}

/** Who/where an audit entry comes from (an HTTP request or a command-line script) */
export interface AuditContext {
  actorId: string | null
  actorEmail: string | null
  actorRole: string | null
  ip: string
  userAgent: string
}

export interface WrittenAudit extends HashedFields {
  id: number
}

/** Hook for detection/reaction (lib/alerts.ts). Kept as a setter to avoid an import cycle. */
type AuditHook = (row: WrittenAudit) => Promise<void> | void
let hook: AuditHook | null = null
export const onAudit = (f: AuditHook) => {
  hook = f
}

export const contextFromRequest = (req: Request): AuditContext => ({
  actorId: req.user?.id ?? null,
  actorEmail: req.user?.email ?? null,
  actorRole: req.user?.role ?? null,
  ip: clientIp(req),
  userAgent: (req.get('user-agent') ?? '').slice(0, 300),
})

/** Context for scripts (backup, restore …) run on the server itself */
export const systemContext = (who: string): AuditContext => ({ actorId: null, actorEmail: who, actorRole: 'SYSTEM', ip: 'local', userAgent: 'cli' })

export async function writeAudit(ctx: AuditContext, e: AuditEntry, { runHook = true } = {}): Promise<WrittenAudit> {
  const row: HashedFields = {
    at: new Date(),
    actorId: ctx.actorId,
    actorEmail: e.actorEmail ?? ctx.actorEmail,
    actorRole: ctx.actorRole,
    action: e.action,
    severity: e.severity ?? 'info',
    entity: e.entity ?? null,
    entityId: e.entityId ?? null,
    ip: ctx.ip,
    userAgent: ctx.userAgent,
    before: e.before === undefined ? null : JSON.parse(JSON.stringify(e.before)),
    after: e.after === undefined ? null : JSON.parse(JSON.stringify(e.after)),
  }
  const id = await db.transaction(async (tx) => {
    // Serialise writers so the chain has no forks
    await tx.execute(sql`SELECT pg_advisory_xact_lock(727274)`)
    const last = await tx.execute<{ hash: string }>(sql`SELECT hash FROM audit_logs ORDER BY id DESC LIMIT 1`)
    const prevHash = last.rows[0]?.hash ?? GENESIS
    const [ins] = await tx.insert(auditLogs).values({ ...row, prevHash, hash: rowHash(prevHash, row) }).returning({ id: auditLogs.id })
    return ins.id
  })
  const written = { ...row, id }
  if (runHook && hook) {
    // Alerts must never break the request that caused them
    try {
      await hook(written)
    } catch (err) {
      console.error('audit hook failed:', err)
    }
  }
  return written
}

export const audit = (req: Request, e: AuditEntry) => writeAudit(contextFromRequest(req), e)

/** Recomputes the whole chain. Returns the first broken row id, or null if intact. */
export async function verifyChain(): Promise<{ ok: boolean; checked: number; brokenAt: number | null }> {
  const rows = await db.select().from(auditLogs).orderBy(asc(auditLogs.id))
  let prev = GENESIS
  for (const r of rows) {
    const { id, hash, prevHash, ...fields } = r
    if (prevHash !== prev || rowHash(prev, fields) !== hash) return { ok: false, checked: rows.length, brokenAt: id }
    prev = hash
  }
  return { ok: true, checked: rows.length, brokenAt: null }
}
