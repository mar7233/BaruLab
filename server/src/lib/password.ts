/**
 * Password hashing with Argon2id (OWASP recommended parameters:
 * 19 MiB memory, 2 iterations, 1 lane).
 */
import { Algorithm, hash, verify } from '@node-rs/argon2'

const OPTS = { algorithm: Algorithm.Argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 }

export const hashPassword = (pw: string) => hash(pw, OPTS)

// Used when the e-mail does not exist, so the response time is the same
// whether or not the account exists (prevents user enumeration by timing).
let dummy: string | undefined
export async function verifyPassword(stored: string | null | undefined, pw: string): Promise<boolean> {
  if (!stored) {
    dummy ??= await hash('dummy-password-for-timing', OPTS)
    await verify(dummy, pw).catch(() => false)
    return false
  }
  return verify(stored, pw).catch(() => false)
}
