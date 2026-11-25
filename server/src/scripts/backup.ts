/**
 * Encrypted database backup.   npm run backup
 *
 * 1. pg_dump (schema owner role, password via PGPASSWORD)
 * 2. gzip + AES-256-GCM  →  storage/backups/barulab-YYYYMMDD-HHMMSS.sql.gz.enc
 * 3. Test: the file is decrypted again and checked before it is accepted
 * 4. SHA-256 of the file is saved next to it (integrity check)
 * 5. Only the newest BACKUP_KEEP backups are kept
 * 6. The backup is written to the audit log
 */
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, unlinkSync, writeFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { config } from '../config.js'
import { pool } from '../db/index.js'
import { systemContext, writeAudit } from '../lib/audit.js'
import { backupDir, listBackups, openBackup, pgConnection, pgTool, sealBackup } from '../lib/backup.js'

const url = process.env.DIRECT_DATABASE_URL
if (!url) throw new Error('DIRECT_DATABASE_URL is missing in server/.env')

function dump(): Promise<Buffer> {
  const { url: conn, env } = pgConnection(url!)
  return new Promise((resolve, reject) => {
    const p = spawn(pgTool('pg_dump'), ['--dbname', conn, '--no-owner', '--format=plain', '--encoding=UTF8'], { env })
    const out: Buffer[] = []
    let err = ''
    p.stdout.on('data', (b: Buffer) => out.push(b))
    p.stderr.on('data', (b: Buffer) => (err += b.toString()))
    p.on('error', (e) => reject(new Error(`pg_dump çalıştırılamadı (${e.message}). PostgreSQL bin klasörünü .env içinde PG_BIN olarak belirtin.`)))
    p.on('close', (code) => (code === 0 ? resolve(Buffer.concat(out)) : reject(new Error(`pg_dump hata verdi:\n${err}`))))
  })
}

const stamp = () => {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`
}

const sql = await dump()
if (!sql.toString('utf8', Math.max(0, sql.length - 200)).includes('PostgreSQL database dump complete')) throw new Error('pg_dump çıktısı eksik görünüyor.')

const sealed = sealBackup(sql)
// Never accept a backup that cannot be read back
if (!openBackup(sealed).equals(sql)) throw new Error('Yedek doğrulaması başarısız.')

mkdirSync(backupDir(), { recursive: true })
const name = `barulab-${stamp()}.sql.gz.enc`
const file = path.join(backupDir(), name)
writeFileSync(file, sealed, { mode: 0o600 })
const sha256 = createHash('sha256').update(sealed).digest('hex')
writeFileSync(`${file}.sha256`, `${sha256}  ${name}\n`)

// Retention: keep the newest BACKUP_KEEP
const removed: string[] = []
for (const old of listBackups().slice(config.BACKUP_KEEP)) {
  const p = path.join(backupDir(), old)
  unlinkSync(p)
  if (existsSync(`${p}.sha256`)) unlinkSync(`${p}.sha256`)
  removed.push(old)
}

await writeAudit(systemContext('yedekleme-betigi'), { action: 'system.backup', entity: 'backup', entityId: name, after: { bytes: sealed.length, sha256, removed } })
console.log(`Yedek alındı: ${file}\n  Boyut : ${(sealed.length / 1024).toFixed(1)} KB (şifreli)\n  SHA-256: ${sha256}${removed.length ? `\n  Silinen eski yedekler: ${removed.join(', ')}` : ''}`)
await pool.end()
