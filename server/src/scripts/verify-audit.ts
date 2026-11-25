/** Recomputes the audit-log hash chain and reports the first tampered row. */
import { pool } from '../db/index.js'
import { verifyChain } from '../lib/audit.js'

const r = await verifyChain()
console.log(r.ok ? `Audit log intact (${r.checked} rows).` : `TAMPERING DETECTED at row #${r.brokenAt} (${r.checked} rows checked).`)
await pool.end()
process.exit(r.ok ? 0 : 2)
