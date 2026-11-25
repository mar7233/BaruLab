/**
 * Restores an encrypted backup into an EMPTY barulab database.
 *   npm run restore -- <file name or path>      (default: the newest backup)
 * Use YEDEKTEN-GERI-YUKLE.bat: it first recreates the empty database.
 */
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import pg from 'pg'
import { pool } from '../db/index.js'
import { systemContext, writeAudit } from '../lib/audit.js'
import { backupDir, listBackups, openBackup, pgConnection, pgTool } from '../lib/backup.js'

const url = process.env.DIRECT_DATABASE_URL
if (!url) throw new Error('DIRECT_DATABASE_URL is missing in server/.env')

const arg = process.argv[2]
const file = arg ? (existsSync(arg) ? arg : path.join(backupDir(), arg)) : listBackups()[0] && path.join(backupDir(), listBackups()[0])
if (!file || !existsSync(file)) {
  console.error('Yedek dosyası bulunamadı. Klasör:', backupDir())
  process.exit(1)
}

const sealed = readFileSync(file)
// 1) Integrity: compare with the SHA-256 saved at backup time
const shaFile = `${file}.sha256`
if (existsSync(shaFile)) {
  const expected = readFileSync(shaFile, 'utf8').split(/\s+/)[0]
  const actual = createHash('sha256').update(sealed).digest('hex')
  if (expected !== actual) {
    console.error('UYARI: Yedek dosyası alındıktan sonra değiştirilmiş (SHA-256 uyuşmuyor). Geri yükleme durduruldu.')
    process.exit(1)
  }
}
// 2) Decrypt (GCM also detects tampering)
const sql = openBackup(sealed)

// 3) The database must be empty (VERITABANI-SIFIRLA / YEDEKTEN-GERI-YUKLE recreate it)
const owner = new pg.Client({ connectionString: url })
await owner.connect()
const { rows } = await owner.query(`SELECT count(*)::int n FROM information_schema.tables WHERE table_schema = 'public'`)
await owner.end()
if (rows[0].n > 0) {
  console.error('Veritabanı boş değil. Önce YEDEKTEN-GERI-YUKLE.bat ile veritabanını yeniden oluşturun.')
  process.exit(1)
}

// 4) Feed the SQL to psql as the schema owner; stop at the first error
const { url: conn, env } = pgConnection(url)
await new Promise<void>((resolve, reject) => {
  const p = spawn(pgTool('psql'), ['--dbname', conn, '--quiet', '--set', 'ON_ERROR_STOP=1', '--single-transaction'], { env, stdio: ['pipe', 'inherit', 'inherit'] })
  p.on('error', (e) => reject(new Error(`psql çalıştırılamadı (${e.message}). .env içinde PG_BIN belirtin.`)))
  p.on('close', (code) => (code === 0 ? resolve() : reject(new Error('psql geri yüklemeyi tamamlayamadı.'))))
  p.stdin.end(sql)
})

// 5) Re-apply least privilege. Default privileges of the fresh database grant the app
//    role UPDATE/DELETE on every new table; the audit log must stay append-only.
const fix = new pg.Client({ connectionString: url })
await fix.connect()
await fix.query(`DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'barulab_app') THEN
    REVOKE UPDATE, DELETE, TRUNCATE ON audit_logs FROM barulab_app;
  END IF;
END $$`)
await fix.end()

await writeAudit(systemContext('geri-yukleme-betigi'), { action: 'system.restore', severity: 'warning', entity: 'backup', entityId: path.basename(file) })
console.log(`Geri yüklendi: ${path.basename(file)}`)
await pool.end()
