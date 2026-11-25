/**
 * Creates the first admin account and prints an invitation link.
 * Usage: npm run create-admin -- ad.soyad@bartin.edu.tr "Ad Soyad"
 * The password is set from the link (never typed into the terminal).
 */
import { eq } from 'drizzle-orm'
import { db, pool, users } from '../db/index.js'
import { link } from '../lib/mail.js'
import { STAFF_EMAIL } from '../lib/rules.js'
import { issueToken } from '../routes/auth.js'

const [email, fullName] = process.argv.slice(2)
if (!email || !fullName || !STAFF_EMAIL.test(email.toLowerCase())) {
  console.error('Usage: npm run create-admin -- ad.soyad@bartin.edu.tr "Ad Soyad"')
  process.exit(1)
}
const e = email.toLowerCase()
let [u] = await db.select().from(users).where(eq(users.email, e)).limit(1)
if (!u) [u] = await db.insert(users).values({ email: e, fullName, department: 'BM', role: 'ADMIN' }).returning()
else if (u.role !== 'ADMIN') [u] = await db.update(users).set({ role: 'ADMIN' }).where(eq(users.id, u.id)).returning()
const token = await issueToken(u.id, 'STAFF_INVITE')
console.log(`\nAdmin: ${u.email}\nSet the password here (valid 48 h):\n${link(`/sifre-sifirla#${token}`)}\n`)
await pool.end()
