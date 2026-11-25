/**
 * Lab requests.
 *
 * Authorization model (prevents IDOR — "a student viewing another student's request"):
 *  - Students: every query is filtered by owner_id = the logged-in user's id.
 *    The id in the URL is never trusted on its own.
 *  - Supervisors: only requests of labs they supervise.
 *  - Admins: everything.
 *  Unauthorized access returns 404 (does not confirm the request exists)
 *  and is written to the audit log as critical.
 */
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { Router, type Request } from 'express'
import multer from 'multer'
import { and, count, desc, eq, gt, inArray, lt, ne } from 'drizzle-orm'
import { z } from 'zod'
import { config } from '../config.js'
import { db, devices, labRequests, labs, labSupervisors, uploads, users } from '../db/index.js'
import { audit } from '../lib/audit.js'
import { HttpError, notFound, parse } from '../lib/http.js'
import { clean, requestSchema, uuidParam } from '../lib/rules.js'
import { inspectPdf, MAX_UPLOAD } from '../lib/upload.js'
import { isSupervisorOf, requireAuth, requireRole, type SessionUser } from '../middleware/auth.js'
import { hit, limiters, tooMany } from '../middleware/rateLimit.js'

export const requestsRouter = Router()
export const manageRouter = Router()

const UPLOAD_DIR = path.resolve(config.UPLOAD_DIR)

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD, files: 1, fields: 20, fieldSize: 4000, parts: 22 },
})

const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

type Row = typeof labRequests.$inferSelect
function toDto(r: Row, extra: { labName?: string; ownerName?: string; ownerEmail?: string; fileName?: string | null } = {}) {
  return {
    id: r.id,
    number: r.number,
    labId: r.labId,
    labName: extra.labName,
    deviceName: r.deviceName,
    date: r.date,
    start: hhmm(r.startMin),
    end: hhmm(r.endMin),
    people: r.people,
    purpose: r.purpose,
    advisor: r.advisor,
    description: r.description,
    status: r.status,
    decisionNote: r.decisionNote,
    decidedAt: r.decidedAt,
    version: r.version,
    createdAt: r.createdAt,
    hasFile: !!r.uploadId,
    fileName: extra.fileName ?? null,
    ownerName: extra.ownerName,
    ownerEmail: extra.ownerEmail,
  }
}

/** Object-level authorization for a single request */
async function canView(u: SessionUser, r: Row) {
  if (u.role === 'ADMIN') return true
  if (u.role === 'STUDENT') return r.ownerId === u.id
  return isSupervisorOf(u.id, r.labId)
}

async function loadAuthorized(req: Request, id: unknown) {
  const ok = uuidParam.safeParse(id)
  if (!ok.success) throw notFound()
  const [r] = await db.select().from(labRequests).where(eq(labRequests.id, ok.data)).limit(1)
  if (!r) throw notFound()
  if (!(await canView(req.user!, r))) {
    await audit(req, { action: 'authz.idor_attempt', severity: 'critical', entity: 'lab_request', entityId: r.id, after: { ownerId: r.ownerId, labId: r.labId } })
    throw notFound()
  }
  return r
}

/* --------------------------- Student endpoints --------------------------- */

requestsRouter.get('/mine', requireRole('STUDENT'), async (req, res) => {
  const rows = await db
    .select({ r: labRequests, labName: labs.name, fileName: uploads.originalName })
    .from(labRequests)
    .innerJoin(labs, eq(labs.id, labRequests.labId))
    .leftJoin(uploads, eq(uploads.id, labRequests.uploadId))
    .where(eq(labRequests.ownerId, req.user!.id)) // ← the only filter that matters: owner = me
    .orderBy(desc(labRequests.createdAt))
  res.json(rows.map((x) => toDto(x.r, { labName: x.labName, fileName: x.fileName })))
})

requestsRouter.post('/', requireRole('STUDENT'), async (req, res, next) => {
  const wait = await hit(limiters.createRequest, req.user!.id)
  if (wait) return tooMany(res, wait)
  upload.single('file')(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError) {
      const msg = err.code === 'LIMIT_FILE_SIZE' ? 'Dosya boyutu en fazla 5 MB olabilir.' : 'Dosya yüklenemedi.'
      void audit(req, { action: 'upload.rejected', severity: 'warning', after: { reason: err.code } })
      return next(new HttpError(400, msg, { file: msg }))
    }
    if (err) return next(err)
    createRequest(req).then((dto) => res.status(201).json(dto), next)
  })
})

async function createRequest(req: Request) {
  const d = parse(requestSchema, req.body)
  const u = req.user!

  const [lab] = await db.select().from(labs).where(eq(labs.id, d.labId)).limit(1)
  if (!lab) throw new HttpError(400, 'Gönderilen bilgiler geçersiz.', { labId: 'Laboratuvar bulunamadı' })
  if (lab.capacity && d.people > lab.capacity) throw new HttpError(400, 'Gönderilen bilgiler geçersiz.', { people: `En fazla ${lab.capacity} kişi` })

  if (d.deviceName) {
    const [dev] = await db.select().from(devices).where(and(eq(devices.labId, lab.id), eq(devices.name, d.deviceName))).limit(1)
    if (!dev) throw new HttpError(400, 'Gönderilen bilgiler geçersiz.', { deviceName: 'Cihaz bulunamadı' })
    if (dev.broken) throw new HttpError(400, 'Gönderilen bilgiler geçersiz.', { deviceName: 'Seçilen cihaz arızalı olduğu için talep oluşturulamaz' })
    // The same device cannot be booked twice for overlapping hours
    const [{ n }] = await db
      .select({ n: count() })
      .from(labRequests)
      .where(and(eq(labRequests.labId, lab.id), eq(labRequests.deviceName, d.deviceName), eq(labRequests.date, d.date), eq(labRequests.status, 'APPROVED'), lt(labRequests.startMin, d.end), gt(labRequests.endMin, d.start)))
    if (n > 0) throw new HttpError(409, 'Bu cihaz seçilen saatlerde dolu.', { start: 'Bu saat aralığı dolu' })
  }

  const [{ pending }] = await db.select({ pending: count() }).from(labRequests).where(and(eq(labRequests.ownerId, u.id), eq(labRequests.status, 'PENDING')))
  if (pending >= 5) throw new HttpError(429, 'Aynı anda en fazla 5 bekleyen talebiniz olabilir.')

  // ---- Optional PDF attachment: validated on the server, stored outside the web root ----
  let uploadId: string | undefined
  let fileName: string | null = null
  if (req.file) {
    const problem = inspectPdf(req.file.buffer, req.file.originalname, req.file.mimetype)
    if (problem) {
      await audit(req, { action: 'upload.rejected', severity: 'warning', after: { reason: problem, name: req.file.originalname.slice(0, 100), size: req.file.size } })
      throw new HttpError(400, problem, { file: problem })
    }
    const storedName = crypto.randomUUID()
    await mkdir(UPLOAD_DIR, { recursive: true })
    await writeFile(path.join(UPLOAD_DIR, storedName), req.file.buffer, { mode: 0o600, flag: 'wx' })
    fileName = clean(req.file.originalname).replace(/[^\p{L}\p{N} ._()-]/gu, '_').slice(0, 100) || 'belge.pdf'
    const [up] = await db
      .insert(uploads)
      .values({ ownerId: u.id, storedName, originalName: fileName, size: req.file.size, sha256: createHash('sha256').update(req.file.buffer).digest('hex') })
      .returning()
    uploadId = up.id
  }

  const [r] = await db
    .insert(labRequests)
    .values({
      ownerId: u.id,
      labId: lab.id,
      deviceName: d.deviceName ?? null,
      date: d.date,
      startMin: d.start,
      endMin: d.end,
      people: d.people,
      purpose: d.purpose,
      advisor: d.advisor,
      description: d.description,
      uploadId,
    })
    .returning()
  const dto = toDto(r, { labName: lab.name, fileName })
  await audit(req, { action: 'request.create', entity: 'lab_request', entityId: r.id, after: dto })
  return dto
}

requestsRouter.post('/:id/cancel', requireRole('STUDENT'), async (req, res) => {
  const r = await loadAuthorized(req, req.params.id)
  const [after] = await db
    .update(labRequests)
    .set({ status: 'CANCELLED', version: r.version + 1, updatedAt: new Date() })
    .where(and(eq(labRequests.id, r.id), eq(labRequests.ownerId, req.user!.id), eq(labRequests.status, 'PENDING')))
    .returning()
  if (!after) throw new HttpError(409, 'Yalnızca değerlendirmedeki talepler iptal edilebilir.')
  await audit(req, { action: 'request.cancel', entity: 'lab_request', entityId: r.id, before: { status: r.status }, after: { status: after.status } })
  res.json(toDto(after))
})

/** Any role: details of one request (object-level check inside) */
requestsRouter.get('/:id', requireAuth, async (req, res) => {
  const r = await loadAuthorized(req, req.params.id)
  const [lab] = await db.select({ name: labs.name }).from(labs).where(eq(labs.id, r.labId))
  res.json(toDto(r, { labName: lab?.name }))
})

/** Download the attachment: same authorization as viewing the request */
requestsRouter.get('/:id/file', requireAuth, async (req, res) => {
  const r = await loadAuthorized(req, req.params.id)
  if (!r.uploadId) throw notFound()
  const [up] = await db.select().from(uploads).where(eq(uploads.id, r.uploadId))
  if (!up || !/^[0-9a-f-]{36}$/.test(up.storedName)) throw notFound()
  const buf = await readFile(path.join(UPLOAD_DIR, up.storedName))
  if (createHash('sha256').update(buf).digest('hex') !== up.sha256) {
    await audit(req, { action: 'upload.integrity_failed', severity: 'critical', entity: 'upload', entityId: up.id })
    throw new HttpError(500, 'Dosya bütünlük kontrolünden geçemedi.')
  }
  await audit(req, { action: 'upload.download', entity: 'upload', entityId: up.id })
  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader('Content-Disposition', `attachment; filename="belge.pdf"; filename*=UTF-8''${encodeURIComponent(up.originalName)}`)
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox")
  res.send(buf)
})

/* ------------------------ Supervisor / Admin ------------------------ */

const labsOf = async (u: SessionUser) =>
  u.role === 'ADMIN' ? null : (await db.select({ id: labSupervisors.labId }).from(labSupervisors).where(eq(labSupervisors.userId, u.id))).map((x) => x.id)

manageRouter.get('/requests', requireRole('SUPERVISOR', 'ADMIN'), async (req, res) => {
  const { status } = parse(z.object({ status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', '']).optional() }), req.query)
  const mine = await labsOf(req.user!)
  if (mine && mine.length === 0) {
    res.json([])
    return
  }
  const rows = await db
    .select({ r: labRequests, labName: labs.name, ownerName: users.fullName, ownerEmail: users.email, fileName: uploads.originalName })
    .from(labRequests)
    .innerJoin(labs, eq(labs.id, labRequests.labId))
    .innerJoin(users, eq(users.id, labRequests.ownerId))
    .leftJoin(uploads, eq(uploads.id, labRequests.uploadId))
    .where(and(mine ? inArray(labRequests.labId, mine) : undefined, status ? eq(labRequests.status, status) : undefined))
    .orderBy(desc(labRequests.createdAt))
    .limit(500)
  res.json(rows.map((x) => toDto(x.r, x)))
})

manageRouter.post('/requests/:id/decision', requireRole('SUPERVISOR', 'ADMIN'), async (req, res) => {
  const r = await loadAuthorized(req, req.params.id)
  const d = parse(
    z.object({
      decision: z.enum(['APPROVED', 'REJECTED']),
      note: z.string().transform(clean).pipe(z.string().max(300)).optional(),
      version: z.number().int(),
    }),
    req.body,
  )
  if (d.decision === 'REJECTED' && !d.note) throw new HttpError(400, 'Gönderilen bilgiler geçersiz.', { note: 'Ret gerekçesi yazınız' })
  // State machine + optimistic lock: only PENDING → APPROVED/REJECTED, and only the version we saw
  const [after] = await db
    .update(labRequests)
    .set({ status: d.decision, decisionNote: d.note || null, decidedById: req.user!.id, decidedAt: new Date(), version: r.version + 1, updatedAt: new Date() })
    .where(and(eq(labRequests.id, r.id), eq(labRequests.status, 'PENDING'), eq(labRequests.version, d.version)))
    .returning()
  if (!after) throw new HttpError(409, 'Talep bu arada değişti veya zaten sonuçlandı. Listeyi yenileyin.')
  await audit(req, {
    action: 'request.decision',
    entity: 'lab_request',
    entityId: r.id,
    before: { status: r.status, version: r.version },
    after: { status: after.status, note: after.decisionNote, version: after.version },
  })
  res.json(toDto(after))
})

/** Supervisors can mark devices of THEIR labs as broken/working */
manageRouter.get('/devices', requireRole('SUPERVISOR', 'ADMIN'), async (req, res) => {
  const mine = await labsOf(req.user!)
  const rows = await db
    .select({ d: devices, labName: labs.name })
    .from(devices)
    .innerJoin(labs, eq(labs.id, devices.labId))
    .where(mine ? (mine.length ? inArray(devices.labId, mine) : eq(devices.id, -1)) : undefined)
    .orderBy(labs.name, devices.name)
  res.json(rows.map((x) => ({ ...x.d, labName: x.labName })))
})

manageRouter.patch('/devices/:id', requireRole('SUPERVISOR', 'ADMIN'), async (req, res) => {
  const id = parse(z.coerce.number().int().positive(), req.params.id)
  const { broken } = parse(z.object({ broken: z.boolean() }), req.body)
  const [dev] = await db.select().from(devices).where(eq(devices.id, id)).limit(1)
  if (!dev) throw notFound()
  if (req.user!.role !== 'ADMIN' && !(await isSupervisorOf(req.user!.id, dev.labId))) {
    await audit(req, { action: 'authz.device_update_denied', severity: 'critical', entity: 'device', entityId: String(id) })
    throw notFound()
  }
  const [after] = await db.update(devices).set({ broken }).where(and(eq(devices.id, id), ne(devices.broken, broken))).returning()
  if (after) await audit(req, { action: 'device.update', entity: 'device', entityId: String(id), before: { broken: dev.broken }, after: { broken } })
  res.json(after ?? dev)
})

