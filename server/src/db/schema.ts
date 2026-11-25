/**
 * BaruLab database schema (PostgreSQL, Drizzle ORM).
 * Every query in this project goes through Drizzle, which always sends
 * values as bound parameters ($1, $2 ...) — never string-concatenated SQL.
 */
import {
  bigint, bigserial, boolean, date, index, integer, jsonb, pgEnum, pgTable, primaryKey, serial, text, timestamp, unique, uuid, varchar,
} from 'drizzle-orm/pg-core'

/** AUDITOR = Güvenlik Denetmeni: read-only access to security records (separation of duties) */
export const roleEnum = pgEnum('role', ['STUDENT', 'SUPERVISOR', 'ADMIN', 'AUDITOR'])
export const statusEnum = pgEnum('request_status', ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'])
export const tokenPurposeEnum = pgEnum('token_purpose', ['VERIFY_EMAIL', 'RESET_PASSWORD', 'STAFF_INVITE'])

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' })

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  fullName: text('full_name').notNull(),
  department: text('department').notNull(),
  role: roleEnum('role').notNull().default('STUDENT'),
  active: boolean('active').notNull().default(true),
  emailVerifiedAt: ts('email_verified_at'),
  /** Argon2id hash. Null until a staff invite is accepted. */
  passwordHash: text('password_hash'),
  /** Student number is personal data: AES-256-GCM encrypted at rest. */
  studentNoEnc: text('student_no_enc'),
  /** Keyed HMAC of the student number so uniqueness works without decrypting. */
  studentNoHmac: text('student_no_hmac').unique(),
  /** TOTP secret for 2FA (encrypted). Required for SUPERVISOR and ADMIN. */
  totpSecretEnc: text('totp_secret_enc'),
  totpEnabledAt: ts('totp_enabled_at'),
  /** Last accepted TOTP time-step: the same code cannot be replayed */
  totpLastStep: integer('totp_last_step'),
  /** Per-account brute-force lockout */
  failedLogins: integer('failed_logins').notNull().default(0),
  lockedUntil: ts('locked_until'),
  passwordChangedAt: ts('password_changed_at'),
  createdAt: ts('created_at').notNull().defaultNow(),
  updatedAt: ts('updated_at').notNull().defaultNow(),
})

export const sessions = pgTable('sessions', {
  /** SHA-256 of the cookie token — a leaked DB dump cannot be used to log in */
  idHash: text('id_hash').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  csrfToken: text('csrf_token').notNull(),
  /** Password OK but 2FA not finished: may only call /api/auth/mfa/* */
  mfaPending: boolean('mfa_pending').notNull().default(false),
  createdAt: ts('created_at').notNull().defaultNow(),
  lastSeenAt: ts('last_seen_at').notNull().defaultNow(),
  expiresAt: ts('expires_at').notNull(),
  ip: text('ip').notNull(),
  userAgent: text('user_agent').notNull(),
}, (t) => [index('sessions_user_idx').on(t.userId)])

export const emailTokens = pgTable('email_tokens', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull().unique(),
  purpose: tokenPurposeEnum('purpose').notNull(),
  expiresAt: ts('expires_at').notNull(),
  usedAt: ts('used_at'),
  createdAt: ts('created_at').notNull().defaultNow(),
})

export const labs = pgTable('labs', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  capacity: integer('capacity'),
})

export const devices = pgTable('devices', {
  id: serial('id').primaryKey(),
  labId: text('lab_id').notNull().references(() => labs.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  count: integer('count').notNull().default(1),
  broken: boolean('broken').notNull().default(false),
}, (t) => [unique('devices_lab_name_uq').on(t.labId, t.name)])

export const labSupervisors = pgTable('lab_supervisors', {
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  labId: text('lab_id').notNull().references(() => labs.id, { onDelete: 'cascade' }),
}, (t) => [primaryKey({ columns: [t.userId, t.labId] })])

export const uploads = pgTable('uploads', {
  id: uuid('id').primaryKey().defaultRandom(),
  ownerId: uuid('owner_id').notNull().references(() => users.id),
  /** Random UUID file name on disk — never the user's file name */
  storedName: text('stored_name').notNull().unique(),
  originalName: text('original_name').notNull(),
  size: integer('size').notNull(),
  sha256: text('sha256').notNull(),
  createdAt: ts('created_at').notNull().defaultNow(),
})

export const labRequests = pgTable('lab_requests', {
  /** UUID: ids cannot be guessed or enumerated (IDOR defence in depth) */
  id: uuid('id').primaryKey().defaultRandom(),
  /** Short number shown to humans; never used for access decisions */
  number: serial('number').notNull().unique(),
  ownerId: uuid('owner_id').notNull().references(() => users.id),
  labId: text('lab_id').notNull().references(() => labs.id),
  deviceName: text('device_name'),
  date: date('date', { mode: 'string' }).notNull(),
  startMin: integer('start_min').notNull(),
  endMin: integer('end_min').notNull(),
  people: integer('people').notNull(),
  purpose: text('purpose').notNull(),
  advisor: text('advisor').notNull(),
  description: text('description').notNull(),
  uploadId: uuid('upload_id').unique().references(() => uploads.id),
  status: statusEnum('status').notNull().default('PENDING'),
  decisionNote: text('decision_note'),
  decidedById: uuid('decided_by_id').references(() => users.id),
  decidedAt: ts('decided_at'),
  /** Optimistic locking: a decision must send the version it saw */
  version: integer('version').notNull().default(1),
  createdAt: ts('created_at').notNull().defaultNow(),
  updatedAt: ts('updated_at').notNull().defaultNow(),
}, (t) => [index('requests_owner_idx').on(t.ownerId), index('requests_lab_status_idx').on(t.labId, t.status)])

/**
 * Append-only, hash-chained audit log.
 * A trigger in the migration blocks UPDATE/DELETE/TRUNCATE, and the app role
 * has those privileges revoked. Each row stores SHA-256(prevHash + row data).
 */
export const auditLogs = pgTable('audit_logs', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  at: ts('at').notNull().defaultNow(),
  actorId: uuid('actor_id'),
  actorEmail: text('actor_email'),
  actorRole: text('actor_role'),
  action: text('action').notNull(),
  severity: text('severity').notNull().default('info'),
  entity: text('entity'),
  entityId: text('entity_id'),
  ip: text('ip').notNull(),
  userAgent: text('user_agent').notNull(),
  before: jsonb('before'),
  after: jsonb('after'),
  prevHash: text('prev_hash').notNull(),
  hash: text('hash').notNull().unique(),
}, (t) => [index('audit_at_idx').on(t.at), index('audit_entity_idx').on(t.entity, t.entityId)])


/**
 * Rate-limit counters (rate-limiter-flexible format). Stored in PostgreSQL so
 * brute-force counters survive a server restart. Created by migration because
 * the runtime role is not allowed to create tables.
 */
export const rateLimits = pgTable('rate_limits', {
  key: varchar('key', { length: 255 }).primaryKey(),
  points: integer('points').notNull().default(0),
  expire: bigint('expire', { mode: 'number' }),
})

/** Automatic reaction (Tepki): IPs that produced repeated critical events are blocked for a while */
export const ipBlocks = pgTable('ip_blocks', {
  ip: text('ip').primaryKey(),
  reason: text('reason').notNull(),
  blockedUntil: ts('blocked_until').notNull(),
  createdAt: ts('created_at').notNull().defaultNow(),
})

/** Detection (Tespit): which critical audit events a person has reviewed */
export const alertAcks = pgTable('alert_acks', {
  auditId: bigint('audit_id', { mode: 'number' }).primaryKey().references(() => auditLogs.id),
  userId: uuid('user_id').notNull().references(() => users.id),
  ackedAt: ts('acked_at').notNull().defaultNow(),
})
