/**
 * Online deployment: creates the FIRST admin once, from BOOTSTRAP_ADMIN_EMAIL.
 * The invitation link is e-mailed (never printed to the platform's logs).
 * Does nothing if any admin already exists.
 */
import { eq } from 'drizzle-orm'
import { config } from '../config.js'
import { db, pool, users } from '../db/index.js'
import { systemContext, writeAudit } from '../lib/audit.js'
import { link, sendMail } from '../lib/mail.js'
import { STAFF_EMAIL } from '../lib/rules.js'
import { issueToken } from '../routes/auth.js'

const email = config.BOOTSTRAP_ADMIN_EMAIL?.toLowerCase().trim()
const [anyAdmin] = await db.select({ id: users.id }).from(users).where(eq(users.role, 'ADMIN')).limit(1)

if (anyAdmin || !email) {
  console.log(anyAdmin ? 'Admin exists — bootstrap skipped.' : 'BOOTSTRAP_ADMIN_EMAIL not set — bootstrap skipped.')
} else if (!STAFF_EMAIL.test(email)) {
  console.error('BOOTSTRAP_ADMIN_EMAIL must be a staff address ending in @bartin.edu.tr')
} else {
  const [u] = await db.insert(users).values({ email, fullName: config.BOOTSTRAP_ADMIN_NAME, department: 'BM', role: 'ADMIN' }).returning()
  const token = await issueToken(u.id, 'STAFF_INVITE')
  await sendMail(email, 'BaruLab — yönetici hesabınız', `Yönetici şifrenizi belirlemek için (48 saat geçerli):\n${link(`/sifre-sifirla#${token}`)}\n\nİlk girişte iki adımlı doğrulama kurmanız istenecek.`)
  await writeAudit(systemContext('kurulum'), { action: 'system.bootstrap_admin', severity: 'warning', entity: 'user', entityId: u.id, after: { email } })
  console.log('First admin created; invitation e-mail sent.')
}
await pool.end()
