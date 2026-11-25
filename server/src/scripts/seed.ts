/**
 * Loads labs and devices from the frontend data file (single source of truth)
 * into the database. Safe to run again: existing rows are updated.
 */
import { sql } from 'drizzle-orm'
import { LABORATUVARLAR } from '../../../src/data/labs.js'
import { db, devices, labs, pool } from '../db/index.js'

for (const l of LABORATUVARLAR) {
  await db.insert(labs).values({ id: l.id, name: l.ad, capacity: l.kapasite ?? null })
    .onConflictDoUpdate({ target: labs.id, set: { name: l.ad, capacity: l.kapasite ?? null } })
  for (const c of l.cihazlar) {
    await db.insert(devices).values({ labId: l.id, name: c.ad, count: c.adet ?? 1, broken: c.durum === 'arizali' })
      .onConflictDoUpdate({ target: [devices.labId, devices.name], set: { count: sql`excluded.count` } })
  }
}
console.log(`Seeded ${LABORATUVARLAR.length} labs.`)
await pool.end()
