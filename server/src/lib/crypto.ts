/**
 * Cryptography helpers (Node's built-in crypto only).
 *  - AES-256-GCM: encrypt personal data at rest (authenticated encryption)
 *  - HMAC-SHA256: deterministic lookups without storing plaintext
 *  - SHA-256: store only hashes of session and e-mail tokens
 *  - TOTP (RFC 6238): two-factor authentication codes
 */
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { config } from '../config.js'

const DATA_KEY = Buffer.from(config.DATA_KEY, 'base64')
const HMAC_KEY = Buffer.from(config.HMAC_KEY, 'base64')

/** Output format: v1.<iv>.<tag>.<ciphertext> (base64url) */
export function encrypt(plain: string): string {
  const iv = randomBytes(12)
  const c = createCipheriv('aes-256-gcm', DATA_KEY, iv)
  const ct = Buffer.concat([c.update(plain, 'utf8'), c.final()])
  return ['v1', iv.toString('base64url'), c.getAuthTag().toString('base64url'), ct.toString('base64url')].join('.')
}

export function decrypt(blob: string): string {
  const [v, iv, tag, ct] = blob.split('.')
  if (v !== 'v1') throw new Error('Unknown ciphertext version')
  const d = createDecipheriv('aes-256-gcm', DATA_KEY, Buffer.from(iv, 'base64url'))
  d.setAuthTag(Buffer.from(tag, 'base64url'))
  return Buffer.concat([d.update(Buffer.from(ct, 'base64url')), d.final()]).toString('utf8')
}

export const hmac = (value: string) => createHmac('sha256', HMAC_KEY).update(value).digest('hex')
export const sha256 = (value: string | Buffer) => createHash('sha256').update(value).digest('hex')
export const randomToken = (bytes = 32) => randomBytes(bytes).toString('base64url')

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

/* ------------------------------- TOTP ------------------------------- */

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

export function base32Encode(buf: Buffer): string {
  let bits = 0
  let value = 0
  let out = ''
  for (const byte of buf) {
    value = (value << 8) | byte
    bits += 8
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31]
  return out
}

function base32Decode(s: string): Buffer {
  let bits = 0
  let value = 0
  const out: number[] = []
  for (const ch of s.replace(/=+$/, '').toUpperCase()) {
    const i = B32.indexOf(ch)
    if (i < 0) throw new Error('Invalid base32')
    value = (value << 5) | i
    bits += 5
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255)
      bits -= 8
    }
  }
  return Buffer.from(out)
}

export const newTotpSecret = () => base32Encode(randomBytes(20))

function hotp(secret: Buffer, counter: number): string {
  const msg = Buffer.alloc(8)
  msg.writeBigUInt64BE(BigInt(counter))
  const h = createHmac('sha1', secret).update(msg).digest()
  const off = h[h.length - 1] & 0xf
  const code = ((h[off] & 0x7f) << 24) | (h[off + 1] << 16) | (h[off + 2] << 8) | h[off + 3]
  return String(code % 1_000_000).padStart(6, '0')
}

/**
 * Checks a 6-digit code (±1 step of 30 s clock drift).
 * Returns the matched time-step so the caller can reject replays, or null.
 */
export function verifyTotp(secretB32: string, code: string, now = Date.now()): number | null {
  if (!/^\d{6}$/.test(code)) return null
  const key = base32Decode(secretB32)
  const step = Math.floor(now / 30_000)
  for (const d of [0, -1, 1]) {
    if (safeEqual(hotp(key, step + d), code)) return step + d
  }
  return null
}

/** Only used by the automated security tests */
export const totpNow = (secretB32: string, now = Date.now()) => hotp(base32Decode(secretB32), Math.floor(now / 30_000))

export const totpUri = (secretB32: string, email: string) =>
  `otpauth://totp/${encodeURIComponent(`BaruLab:${email}`)}?secret=${secretB32}&issuer=BaruLab&algorithm=SHA1&digits=6&period=30`
