/**
 * Replaces DATA_KEY and HMAC_KEY in server/.env with fresh random keys.
 * Run ONLY together with a database reset: old encrypted values (student
 * numbers, 2FA secrets) cannot be read with new keys.
 * The keys are written to .env and never printed.
 */
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const file = new URL('../../.env', import.meta.url)
if (!existsSync(file)) {
  console.error('server/.env not found. Copy .env.example to .env first.')
  process.exit(1)
}

let env = readFileSync(file, 'utf8')
for (const name of ['DATA_KEY', 'HMAC_KEY']) {
  const line = `${name}="${randomBytes(32).toString('base64')}"`
  const re = new RegExp(`^${name}=.*$`, 'm')
  env = re.test(env) ? env.replace(re, line) : `${env.trimEnd()}\n${line}\n`
}
writeFileSync(file, env, { mode: 0o600 })
console.log('DATA_KEY and HMAC_KEY were renewed in server/.env')
