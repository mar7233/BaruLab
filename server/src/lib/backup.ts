/**
 * Shared helpers for encrypted database backups.
 *
 * File format (.sql.gz.enc):  "BLBK1" | 12-byte IV | AES-256-GCM(gzip(pg_dump SQL)) | 16-byte tag
 * The key is derived from DATA_KEY with HKDF, so the backup key is never stored
 * in a separate file. Consequence: after DATA_KEY changes (VERITABANI-SIFIRLA.bat),
 * older backups can no longer be opened — on purpose.
 */
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto'
import { existsSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'
import { config } from '../config.js'

const MAGIC = Buffer.from('BLBK1')
const key = () => Buffer.from(hkdfSync('sha256', Buffer.from(config.DATA_KEY, 'base64'), 'barulab', 'backup-v1', 32))

export function sealBackup(sql: Buffer): Buffer {
  const iv = randomBytes(12)
  const c = createCipheriv('aes-256-gcm', key(), iv)
  const body = Buffer.concat([c.update(gzipSync(sql, { level: 9 })), c.final()])
  return Buffer.concat([MAGIC, iv, body, c.getAuthTag()])
}

export function openBackup(file: Buffer): Buffer {
  if (file.length < MAGIC.length + 12 + 16 || !file.subarray(0, MAGIC.length).equals(MAGIC)) throw new Error('Bu bir BaruLab yedek dosyası değil.')
  const iv = file.subarray(MAGIC.length, MAGIC.length + 12)
  const tag = file.subarray(file.length - 16)
  const d = createDecipheriv('aes-256-gcm', key(), iv)
  d.setAuthTag(tag)
  try {
    return gunzipSync(Buffer.concat([d.update(file.subarray(MAGIC.length + 12, file.length - 16)), d.final()]))
  } catch {
    // Wrong key (DATA_KEY changed) or the file was modified: GCM refuses both
    throw new Error('Yedek açılamadı: dosya değiştirilmiş ya da farklı bir DATA_KEY ile alınmış.')
  }
}

/** Finds pg_dump / psql: PG_BIN in .env → PATH → the default Windows install folder */
export function pgTool(name: 'pg_dump' | 'psql'): string {
  const exe = process.platform === 'win32' ? `${name}.exe` : name
  if (config.PG_BIN) return path.join(config.PG_BIN, exe)
  if (process.platform === 'win32') {
    const base = 'C:\\Program Files\\PostgreSQL'
    if (existsSync(base)) {
      const versions = readdirSync(base).filter((v) => /^\d+$/.test(v)).sort((a, b) => Number(b) - Number(a))
      for (const v of versions) {
        const p = path.join(base, v, 'bin', exe)
        if (existsSync(p)) return p
      }
    }
  }
  return exe
}

/**
 * Connection for pg_dump/psql WITHOUT the password on the command line
 * (command lines are visible to other programs); the password goes in PGPASSWORD.
 */
export function pgConnection(url: string) {
  const u = new URL(url)
  const password = decodeURIComponent(u.password)
  u.password = ''
  return { url: u.toString(), env: { ...process.env, PGPASSWORD: password } }
}

export const backupDir = () => path.resolve(config.BACKUP_DIR)
export const listBackups = () =>
  existsSync(backupDir())
    ? readdirSync(backupDir()).filter((f) => /^barulab-\d{8}-\d{6}\.sql\.gz\.enc$/.test(f)).sort().reverse()
    : []
