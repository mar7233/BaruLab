/**
 * Downloads the stock videos and background photos listed in src/data/medya.ts
 * into public/media, so the site works offline and loads faster.
 * Usage (project root): npm run media:download
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const src = readFileSync('src/data/medya.ts', 'utf8')
// Expand the small URL helpers used in medya.ts
const PV = (id, file) => `https://videos.pexels.com/video-files/${id}/${file}`
const PP = (id, slug) => `https://images.pexels.com/videos/${id}/${slug}.jpeg?auto=compress&cs=tinysrgb&w=1920`
const U = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1920&q=75`
const helpers = { PV, PP, U }

const pairs = []
const re = /yerel: '([^']+)',\s*(?:\n\s*)?uzak: (\w+)\(([^)]*)\)/g
for (const m of src.matchAll(re)) {
  const args = m[3].split(',').map((a) => a.trim().replace(/^'|'$/g, ''))
  pairs.push([m[1], helpers[m[2]](...args)])
}

mkdirSync('public/media', { recursive: true })
for (const [local, url] of pairs) {
  const out = path.join('public', local)
  if (existsSync(out)) {
    console.log(`✓ already there  ${local}`)
    continue
  }
  process.stdout.write(`↓ ${local} … `)
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'BaruLab-media-downloader' } })
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    writeFileSync(out, Buffer.from(await r.arrayBuffer()))
    console.log('done')
  } catch (e) {
    console.log(`failed (${e.message}) — the online version will be used`)
  }
}

// Tell the site which files are available locally (src/data/yerelMedya.ts)
const var_ = readdirSync('public/media').filter((f) => !f.startsWith('.')).map((f) => `/media/${f}`).sort()
writeFileSync(
  'src/data/yerelMedya.ts',
  `/**\n * Files that exist in public/media. Rewritten automatically by\n * \`npm run media:download\` — do not edit by hand.\n * While this list is empty the site loads every photo/video online.\n */\nexport const YEREL_MEDYA: string[] = ${JSON.stringify(var_, null, 2)}\n`,
)
console.log(`\n${var_.length} files are available locally. Restart "npm run dev" to use them.`)
