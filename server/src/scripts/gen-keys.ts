/** Prints fresh random keys for server/.env (never commit .env to Git). */
import { randomBytes } from 'node:crypto'

console.log(`DATA_KEY="${randomBytes(32).toString('base64')}"`)
console.log(`HMAC_KEY="${randomBytes(32).toString('base64')}"`)
