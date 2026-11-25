/**
 * Environment configuration, validated at startup.
 * The server refuses to start with missing or weak secrets.
 */
import 'dotenv/config'
import { z } from 'zod'

const key32 = z
  .string()
  .refine((s) => Buffer.from(s, 'base64').length === 32, 'must be 32 random bytes, base64-encoded (run: npm run gen:keys)')

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().default(4000),
  /** Public address of the website, e.g. https://localhost:5173 — used for links and Origin checks */
  APP_ORIGIN: z.url().default('https://localhost:5173'),
  DATABASE_URL: z.string().min(1),
  /** AES-256-GCM key for personal data at rest */
  DATA_KEY: key32,
  /** HMAC key for searchable hashes (student number uniqueness) */
  HMAC_KEY: key32,
  /**
   * "log" = e-mails are written to the server log instead of being sent. Default in
   * development. In production only when set explicitly (classroom demo: no mails go
   * to real @bartin.edu.tr inboxes, links are visible only in the private platform log).
   */
  MAIL_MODE: z.enum(['smtp', 'log']).optional(),
  /** Optional: smtp://user:pass@host:587 — without it, e-mails are printed to the console (development) */
  SMTP_URL: z.string().optional(),
  MAIL_FROM: z.string().default('BaruLab <no-reply@barulab.local>'),
  /** Optional HTTPS certificate (e.g. created with mkcert) */
  TLS_CERT: z.string().optional(),
  TLS_KEY: z.string().optional(),
  /**
   * Which proxy may set X-Forwarded-For. "loopback" = only a proxy on this machine
   * (Vite in development, nginx on the same server). Use "false" to trust nobody.
   */
  TRUST_PROXY: z.string().default('loopback').transform((v) => (v === 'false' ? false : /^\d+$/.test(v) ? Number(v) : v)),
  UPLOAD_DIR: z.string().default('./storage/uploads'),
  /** Encrypted database backups (npm run backup) */
  BACKUP_DIR: z.string().default('./storage/backups'),
  /** How many backups to keep (older ones are removed) */
  BACKUP_KEEP: z.coerce.number().int().min(1).max(365).default(14),
  /** Folder of pg_dump / psql if they are not on PATH, e.g. C:\\Program Files\\PostgreSQL\\16\\bin */
  PG_BIN: z.string().optional(),
  /**
   * Automatic IP blocking also for 127.0.0.1. Off by default so a local demo
   * (attacker and admin on the same laptop) does not lock the admin out.
   */
  /**
   * Network address to listen on (plain HTTP). 127.0.0.1 = only this machine (local
   * development behind Vite). A hosting platform with its own HTTPS proxy needs 0.0.0.0.
   */
  HOST: z.string().default('127.0.0.1'),
  /** Adds "X-Robots-Tag: noindex" so search engines do not list a demo deployment */
  NOINDEX: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),
  /** First admin for a fresh online deployment (an invitation e-mail is sent once) */
  BOOTSTRAP_ADMIN_EMAIL: z.string().optional(),
  BOOTSTRAP_ADMIN_NAME: z.string().default('Sistem Yöneticisi'),
  IP_BLOCK_LOOPBACK: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),
})

const parsed = schema.safeParse(process.env)
if (!parsed.success) {
  console.error('Invalid server/.env configuration:')
  for (const i of parsed.error.issues) console.error(`  - ${i.path.join('.')}: ${i.message}`)
  process.exit(1)
}

export const config = parsed.data
export const isProd = config.NODE_ENV === 'production'
