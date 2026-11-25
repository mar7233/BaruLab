/**
 * Automated attack scenarios against a running server (npm run dev first).
 *   npm run test:security
 * Uses a fresh set of throw-away accounts each run. Rate-limit counters are stored
 * in the database; if a re-run hits a limit, wait 15 minutes or reset the database.
 */
import { eq, sql } from 'drizzle-orm'
import { db, pool, users } from '../db/index.js'
import { totpNow } from '../lib/crypto.js'
import { issueToken } from '../routes/auth.js'

const BASE = process.env.TEST_BASE ?? 'http://localhost:4000'
const ORIGIN = process.env.APP_ORIGIN ?? 'https://localhost:5173'
const run = Date.now().toString(36)
let passed = 0
let failed = 0

function check(name: string, ok: boolean, detail = '') {
  if (ok) passed++
  else failed++
  console.log(`${ok ? '  ✔' : '  ✘'} ${name}${ok ? '' : `  → ${detail}`}`)
}

class Client {
  cookie = ''
  csrf = ''
  setCookie = ''
  /** Extra headers, e.g. a different User-Agent or X-Forwarded-For (simulated attacker IP) */
  headers: Record<string, string> = {}
  async call(method: string, url: string, body?: unknown, opts: { origin?: string | null; csrf?: string | null; form?: FormData } = {}) {
    const h: Record<string, string> = { ...this.headers }
    if (this.cookie) h.cookie = this.cookie
    if (opts.origin !== null) h.origin = opts.origin ?? ORIGIN
    const token = opts.csrf === undefined ? this.csrf : opts.csrf
    if (token) h['x-csrf-token'] = token
    let payload: BodyInit | undefined
    if (opts.form) payload = opts.form
    else if (body !== undefined) {
      h['content-type'] = 'application/json'
      payload = JSON.stringify(body)
    }
    const r = await fetch(BASE + '/api' + url, { method, headers: h, body: payload, redirect: 'manual' })
    const sc = r.headers.get('set-cookie')
    if (sc) {
      this.setCookie = sc
      const m = sc.match(/^([^=]+=[^;]*)/)
      if (m) this.cookie = m[1].endsWith('=') ? '' : m[1]
    }
    const text = await r.text()
    let json: any = null
    try { json = JSON.parse(text) } catch { json = text }
    if (json?.csrfToken) this.csrf = json.csrfToken
    return { status: r.status, json }
  }
}

const pw = 'Mavi.Gokyuzu-2026!'
const futureWeekday = () => {
  const d = new Date()
  d.setDate(d.getDate() + 3)
  while ([0, 6].includes(d.getDay())) d.setDate(d.getDate() + 1)
  return d.toISOString().slice(0, 10)
}
const reqBody = (labId: string, extra: Record<string, string> = {}) => {
  const f = new FormData()
  const v = { labId, date: futureWeekday(), start: '10:00', end: '12:00', people: '2', purpose: 'Bitirme projesi', advisor: 'Dr. Öğr. Üyesi Test', description: 'Bitirme projesi kapsamında ölçüm yapılacaktır.', kvkk: 'true', ...extra }
  for (const [k, x] of Object.entries(v)) f.append(k, x)
  return f
}
const pdf = (content: string) => new Blob([`%PDF-1.4\n1 0 obj << /Type /Catalog ${content} >> endobj\n${'x'.repeat(80)}\n%%EOF\n`], { type: 'application/pdf' })

async function student(tag: string) {
  const c = new Client()
  const email = `${String(2300000000 + Math.floor(Math.random() * 99999999))}@ogrenci.bartin.edu.tr`
  const r = await c.call('POST', '/auth/register', { fullName: `Test Ogrenci ${tag.toUpperCase()}`, email, department: 'BM', password: pw, kvkk: true })
  const [u] = await db.select().from(users).where(eq(users.email, email))
  return { c, email, u, status: r.status }
}

async function staffLogin(email: string, role: 'ADMIN' | 'SUPERVISOR' | 'AUDITOR') {
  const c = new Client()
  const token = await issueToken((await db.select().from(users).where(eq(users.email, email)))[0].id, 'STAFF_INVITE')
  await c.call('POST', '/auth/reset-password', { token, password: pw })
  const l = await c.call('POST', '/auth/login', { email, password: pw })
  const setup = await c.call('POST', '/auth/mfa/setup', {})
  const code = totpNow(setup.json.secret)
  const v = await c.call('POST', '/auth/mfa/verify', { code })
  return { c, l, v, code, role }
}

console.log('\n1) Authentication — "someone tries to log into another person\'s account"')
const gmail = await new Client().call('POST', '/auth/register', { fullName: 'X Y', email: `x${run}@gmail.com`, department: 'BM', password: pw, kvkk: true })
check('Register with @gmail.com is rejected', gmail.status === 400, JSON.stringify(gmail.json))
const staffReg = await new Client().call('POST', '/auth/register', { fullName: 'X Y', email: `x${run}@bartin.edu.tr`, department: 'BM', password: pw, kvkk: true })
check('Self-registration with a staff address (@bartin.edu.tr) is rejected', staffReg.status === 400)
const nameMail = await new Client().call('POST', '/auth/register', { fullName: 'X Y', email: `ad.soyad${run}@ogrenci.bartin.edu.tr`, department: 'BM', password: pw, kvkk: true })
check('Student e-mail must be <student number>@ogrenci.bartin.edu.tr', nameMail.status === 400)
const A = await student('a')
const B = await student('b')
check('Student registration with @ogrenci.bartin.edu.tr accepted (202)', A.status === 202 && !!A.u)
check('Password stored as Argon2id hash, not plaintext', A.u.passwordHash!.startsWith('$argon2id$') && !A.u.passwordHash!.includes(pw))
check('Student number taken from the e-mail and stored encrypted (AES-256-GCM)', !!A.u.studentNoEnc?.startsWith('v1.') && !A.u.studentNoEnc.includes(A.email.split('@')[0]))
const early = await A.c.call('POST', '/auth/login', { email: A.email, password: pw })
check('Login blocked until e-mail is verified', early.status === 403)
for (const s of [A, B]) {
  const t = await issueToken(s.u.id, 'VERIFY_EMAIL')
  await s.c.call('POST', '/auth/verify-email', { token: t })
}
const reuse = await new Client().call('POST', '/auth/verify-email', { token: 'x'.repeat(43) })
check('Invalid / reused verification token rejected', reuse.status === 400)
const wrong = await new Client().call('POST', '/auth/login', { email: A.email, password: 'Yanlis.Parola-2026!' })
const unknown = await new Client().call('POST', '/auth/login', { email: `yok${run}@ogrenci.bartin.edu.tr`, password: 'Yanlis.Parola-2026!' })
check('Wrong password and unknown e-mail give the SAME message (no user enumeration)', wrong.status === 401 && unknown.status === 401 && wrong.json.error === unknown.json.error)
const la = await A.c.call('POST', '/auth/login', { email: A.email, password: pw })
await B.c.call('POST', '/auth/login', { email: B.email, password: pw })
check('Correct login works', la.status === 200 && la.json.user?.email === A.email)
check('Session cookie is HttpOnly + Secure + SameSite=Strict + __Host-', /__Host-/.test(A.c.setCookie) && /HttpOnly/i.test(A.c.setCookie) && /Secure/i.test(A.c.setCookie) && /SameSite=Strict/i.test(A.c.setCookie))
const sessRow = await db.execute<{ id_hash: string }>(sql`SELECT id_hash FROM sessions LIMIT 1`)
check('Database stores only the SHA-256 of session tokens', sessRow.rows[0].id_hash.length === 64 && !A.c.cookie.includes(sessRow.rows[0].id_hash))

console.log('\n2) Admin & supervisor accounts with 2FA')
const adminEmail = `admin${run}@bartin.edu.tr`
await db.insert(users).values({ email: adminEmail, fullName: 'Test Yonetici', department: 'BM', role: 'ADMIN' })
const ADM = await staffLogin(adminEmail, 'ADMIN')
check('Staff login requires 2FA after password', ADM.l.json.mfa === 'setup' && ADM.l.json.user === null)
check('Correct TOTP code completes login', ADM.v.status === 200 && ADM.v.json.user?.role === 'ADMIN')
const supEmail = `sorumlu${run}@bartin.edu.tr`
const sup2Email = `sorumlu2${run}@bartin.edu.tr`
const cs = await ADM.c.call('POST', '/admin/users', { email: supEmail, fullName: 'Elektronik Sorumlusu', department: 'EEM', role: 'SUPERVISOR', labs: ['elektronik'] })
await ADM.c.call('POST', '/admin/users', { email: sup2Email, fullName: 'Yapi Sorumlusu', department: 'INS', role: 'SUPERVISOR', labs: ['yapi'] })
check('Admin can create staff accounts', cs.status === 201)
const SUP = await staffLogin(supEmail, 'SUPERVISOR')
const SUP2 = await staffLogin(sup2Email, 'SUPERVISOR')
check('Supervisors complete 2FA', SUP.v.status === 200 && SUP2.v.status === 200)
const replay = new Client()
await replay.call('POST', '/auth/login', { email: supEmail, password: pw })
const rp = await replay.call('POST', '/auth/mfa/verify', { code: SUP.code })
check('A TOTP code cannot be replayed', rp.status === 401)
const pending = new Client()
await pending.call('POST', '/auth/login', { email: adminEmail, password: pw })
const half = await pending.call('GET', '/admin/users')
check('Password-only (2FA pending) session cannot use admin API', half.status === 401)

console.log('\n3) File validation — "someone uploads a malicious file"')
const exe = reqBody('elektronik'); exe.append('file', new Blob(['MZ\x90\x00 this is an exe'], { type: 'application/pdf' }), 'odev.pdf')
let r = await A.c.call('POST', '/requests', undefined, { form: exe })
check('EXE renamed to .pdf (wrong magic bytes) rejected', r.status === 400, JSON.stringify(r.json))
const js = reqBody('elektronik'); js.append('file', pdf('/OpenAction << /S /JavaScript /JS (app.alert(1)) >>'), 'rapor.pdf')
r = await A.c.call('POST', '/requests', undefined, { form: js })
check('PDF with embedded JavaScript rejected', r.status === 400)
const dbl = reqBody('elektronik'); dbl.append('file', pdf(''), 'rapor.exe.pdf')
r = await A.c.call('POST', '/requests', undefined, { form: dbl })
check('Double extension (rapor.exe.pdf) rejected', r.status === 400)
const big = reqBody('elektronik'); big.append('file', new Blob(['%PDF-1.4\n' + 'a'.repeat(6 * 1024 * 1024)], { type: 'application/pdf' }), 'buyuk.pdf')
r = await A.c.call('POST', '/requests', undefined, { form: big })
check('File over 5 MB rejected', r.status === 400)
const html = reqBody('elektronik'); html.append('file', new Blob(['<script>alert(1)</script>'], { type: 'text/html' }), 'x.html')
r = await A.c.call('POST', '/requests', undefined, { form: html })
check('HTML file rejected', r.status === 400)
const good = reqBody('elektronik'); good.append('file', pdf('/Pages 2 0 R'), 'proje-ozeti.pdf')
const created = await A.c.call('POST', '/requests', undefined, { form: good })
check('Valid PDF + request accepted', created.status === 201, JSON.stringify(created.json))
const reqId: string = created.json.id
const broken = await A.c.call('POST', '/requests', undefined, { form: reqBody('yapi', { deviceName: 'Elektronik Terazi' }) })
check('Request for a BROKEN device rejected by the server', broken.status === 400)
const tooMany = await A.c.call('POST', '/requests', undefined, { form: reqBody('elektronik', { people: '500' }) })
check('People above lab capacity rejected by the server', tooMany.status === 400)

console.log('\n4) Authorization (IDOR) — "a student tries to see another student\'s request"')
const mineB = await B.c.call('GET', '/requests/mine')
check("Student B's list does not contain A's request", Array.isArray(mineB.json) && !mineB.json.some((x: any) => x.id === reqId))
const peek = await B.c.call('GET', `/requests/${reqId}`)
check("Student B opening A's request by id → 404", peek.status === 404)
const file = await B.c.call('GET', `/requests/${reqId}/file`)
check("Student B downloading A's attachment → 404", file.status === 404)
const cancel = await B.c.call('POST', `/requests/${reqId}/cancel`, {})
check("Student B cancelling A's request → 404", cancel.status === 404)
const own = await A.c.call('GET', `/requests/${reqId}`)
check('Owner can view own request', own.status === 200)
const dl = await fetch(BASE + `/api/requests/${reqId}/file`, { headers: { cookie: A.c.cookie } })
check('Download is forced as attachment with nosniff', /attachment/.test(dl.headers.get('content-disposition') ?? '') && dl.headers.get('x-content-type-options') === 'nosniff')
const idorLog = await db.execute<{ n: number }>(sql`SELECT count(*)::int n FROM audit_logs WHERE action = 'authz.idor_attempt' AND entity_id = ${reqId}`)
check('IDOR attempts written to the audit log as critical', idorLog.rows[0].n >= 3)

console.log('\n5) Role-based access — "staff edits a request without permission"')
const stuDecide = await A.c.call('POST', `/manage/requests/${reqId}/decision`, { decision: 'APPROVED', version: 1 })
check('Student cannot approve requests (403)', stuDecide.status === 403)
const stuAdmin = await A.c.call('GET', '/admin/users')
check('Student cannot open admin API (403)', stuAdmin.status === 403)
const otherLab = await SUP2.c.call('POST', `/manage/requests/${reqId}/decision`, { decision: 'APPROVED', version: 1 })
check('Supervisor of ANOTHER lab cannot decide (404)', otherLab.status === 404)
const list2 = await SUP2.c.call('GET', '/manage/requests')
check("Other lab's supervisor does not see the request in the list", !list2.json.some((x: any) => x.id === reqId))
const supAdmin = await SUP.c.call('POST', '/admin/users', { email: `x${run}@bartin.edu.tr`, fullName: 'X Y', department: 'BM', role: 'ADMIN' })
check('Supervisor cannot create admin accounts (403)', supAdmin.status === 403)
const noNote = await SUP.c.call('POST', `/manage/requests/${reqId}/decision`, { decision: 'REJECTED', version: 1 })
check('Rejection without a reason is refused', noNote.status === 400)
const ok = await SUP.c.call('POST', `/manage/requests/${reqId}/decision`, { decision: 'APPROVED', note: 'Uygun', version: 1 })
check('Correct supervisor approves (200)', ok.status === 200 && ok.json.status === 'APPROVED')
const again = await SUP.c.call('POST', `/manage/requests/${reqId}/decision`, { decision: 'REJECTED', note: 'x', version: 1 })
check('Stale/second decision refused (409, state machine + version lock)', again.status === 409)
const promote = await ADM.c.call('PATCH', `/admin/users/${A.u.id}`, { role: 'ADMIN' })
check('A student account can never be promoted to staff', promote.status === 400)
const selfDemote = await ADM.c.call('PATCH', `/admin/users/${ADM.v.json.user.id}`, { active: false })
check('Admin cannot disable own account', selfDemote.status === 400)

console.log('\n6) CSRF / cross-site requests')
const noTok = await A.c.call('POST', '/requests', undefined, { form: reqBody('fizik'), csrf: null })
check('State-changing request without CSRF token → 403', noTok.status === 403)
const evil = await A.c.call('POST', '/auth/logout', {}, { origin: 'https://evil.example' })
check('Request from a foreign Origin → 403', evil.status === 403)

console.log('\n7) Audit log — "someone denies changing a request"')
const trail = await db.execute<{ action: string; actor_email: string; before: unknown; after: any }>(sql`SELECT action, actor_email, before, after FROM audit_logs WHERE entity_id = ${reqId} AND action = 'request.decision'`)
check('Decision recorded with who + before/after', trail.rows.length === 1 && trail.rows[0].actor_email === supEmail && trail.rows[0].after.status === 'APPROVED')
let updErr = ''
try { await db.execute(sql`UPDATE audit_logs SET action = 'x' WHERE id = (SELECT min(id) FROM audit_logs)`) } catch (e: any) { updErr = String(e.cause?.message ?? e.message) }
check('App role cannot UPDATE audit rows', /permission denied|append-only/.test(updErr), updErr)
let delErr = ''
try { await db.execute(sql`DELETE FROM audit_logs`) } catch (e: any) { delErr = String(e.cause?.message ?? e.message) }
check('App role cannot DELETE audit rows', /permission denied|append-only/.test(delErr), delErr)
const v = await ADM.c.call('GET', '/security/audit/verify')
check('Hash chain verifies as intact', v.json.ok === true, JSON.stringify(v.json))

console.log('\n8) Rate limiting — "someone tries many passwords"')
const victim = await student('c')
await victim.c.call('POST', '/auth/verify-email', { token: await issueToken(victim.u.id, 'VERIFY_EMAIL') })
const atk = new Client()
const codes: number[] = []
for (let i = 0; i < 7; i++) codes.push((await atk.call('POST', '/auth/login', { email: victim.email, password: `Deneme.${i}-Parola!` })).status)
check('After 5 wrong passwords further attempts are blocked (429)', codes.slice(0, 5).every((c) => c === 401) && codes.slice(5).every((c) => c === 429), codes.join(','))
const real = await atk.call('POST', '/auth/login', { email: victim.email, password: pw })
check('Even the CORRECT password is refused while locked', real.status === 429)
const lockLog = await db.execute<{ n: number }>(sql`SELECT count(*)::int n FROM audit_logs WHERE action = 'auth.account_locked' AND actor_email = ${victim.email}`)
check('Account lock written to audit log', lockLog.rows[0].n === 1)


console.log('\n9) Separation of duties — "Güvenlik Denetmeni" (auditor) role')
const audEmail = `denetmen${run}@bartin.edu.tr`
const ca = await ADM.c.call('POST', '/admin/users', { email: audEmail, fullName: 'Guvenlik Denetmeni', department: 'BM', role: 'AUDITOR' })
check('Admin can create an auditor account', ca.status === 201, JSON.stringify(ca.json))
const AUD = await staffLogin(audEmail, 'AUDITOR')
check('Auditor must also pass 2FA', AUD.l.json.mfa === 'setup' && AUD.v.status === 200)
check('Auditor can read the audit log', (await AUD.c.call('GET', '/security/audit')).status === 200)
check('Auditor can verify the hash chain', (await AUD.c.call('GET', '/security/audit/verify')).json.ok === true)
check('Auditor cannot open user management (403)', (await AUD.c.call('GET', '/admin/users')).status === 403)
check('Auditor cannot decide lab requests (403)', (await AUD.c.call('GET', '/manage/requests')).status === 403)
check('Auditor cannot lift IP blocks (403)', (await AUD.c.call('DELETE', '/security/ip-blocks/203.0.113.1')).status === 403)
check('Supervisor cannot read the audit log (403)', (await SUP.c.call('GET', '/security/audit')).status === 403)
check('Student cannot read the audit log (403)', (await A.c.call('GET', '/security/audit')).status === 403)

console.log('\n10) Detection & reaction — alerts and automatic IP blocking')
const al = await ADM.c.call('GET', '/security/alerts?open=1')
check('Critical events appear as open alerts', al.status === 200 && al.json.open > 0 && al.json.rows.every((x: any) => !x.ackedAt))
const first = al.json.rows[0]
const ack = await AUD.c.call('POST', `/security/alerts/${first.id}/ack`, {})
const al2 = await ADM.c.call('GET', '/security/alerts')
check('Auditor acknowledges an alert; who/when is shown', ack.status === 200 && al2.json.rows.find((x: any) => x.id === first.id)?.ackedBy === audEmail)
const atkIp = `203.0.113.${(Date.now() % 200) + 20}`
const bot = new Client()
bot.headers['x-forwarded-for'] = atkIp
for (let i = 0; i < 5; i++) await bot.call('POST', '/auth/logout', {}, { origin: 'https://evil.example' })
const after = await bot.call('GET', '/health')
check(`IP with 5 critical events in 10 min is blocked automatically (${atkIp} → 403)`, after.status === 403, String(after.status))
const blk = await ADM.c.call('GET', '/security/ip-blocks')
check('Block is stored in the database with a reason', blk.json.some((b: any) => b.ip === atkIp && /kritik/.test(b.reason)))
const other = new Client()
other.headers['x-forwarded-for'] = '198.51.100.7'
check('Other IPs are not affected', (await other.call('GET', '/health')).status === 200)
const lift = await ADM.c.call('DELETE', `/security/ip-blocks/${atkIp}`)
check('Admin lifts the block; the IP works again', lift.status === 200 && (await bot.call('GET', '/health')).status === 200)

console.log('\n11) Account security — "someone logs in with a stolen password"')
const info = await A.c.call('GET', '/auth/security-info')
check('User sees own recent logins and failed attempts', info.status === 200 && info.json.logins.length >= 1 && info.json.failed.length >= 1)
const thief = new Client()
thief.headers['user-agent'] = 'Mozilla/5.0 (X11; Linux x86_64) Firefox/140.0'
thief.headers['x-forwarded-for'] = '192.0.2.44'
await thief.call('POST', '/auth/login', { email: A.email, password: pw })
const nd = await db.execute<{ n: number }>(sql`SELECT count(*)::int n FROM audit_logs WHERE action = 'auth.new_device_login' AND entity_id = ${A.u.id}`)
check('Login from a new device is detected (owner is e-mailed)', nd.rows[0].n === 1)
check('Thief session works before the owner reacts', (await thief.call('GET', '/requests/mine')).status === 200)
const all = await A.c.call('POST', '/auth/logout-all', {})
check('Owner ends ALL sessions → the thief is logged out', all.status === 200 && (await thief.call('GET', '/requests/mine')).status === 401)

console.log('\n12) Persistence')
const rl = await db.execute<{ n: number }>(sql`SELECT count(*)::int n FROM rate_limits WHERE key LIKE 'login_email%'`)
check('Brute-force counters are stored in PostgreSQL (survive a restart)', rl.rows[0].n > 0)

console.log(`\n${failed ? '✘' : '✔'} ${passed} passed, ${failed} failed\n`)
await pool.end()
process.exit(failed ? 1 : 0)
