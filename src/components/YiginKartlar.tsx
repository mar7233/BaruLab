import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowUpRight, ChevronLeft, ChevronRight } from './ikon'
import { bolumAdi, toplamCihaz, type Laboratuvar } from '../data/labs'
import { KATEGORI_IKON } from './ui'

/**
 * Stacked glass cards (Polar White · Glacier Blue · Racing Red), cycling
 * through every lab. The front card shows the details.
 */
const ROL = [
  // back (Polar White)
  { y: 0, scale: 0.88, z: 1, cls: 'bg-polar-100/80 text-glacier-900 ring-white/60', etiket: 'text-glacier-700/70' },
  // middle (Glacier Blue)
  { y: 74, scale: 0.94, z: 2, cls: 'bg-glacier-300/85 text-glacier-950 ring-white/50', etiket: 'text-glacier-900/60' },
  // front (Racing Red)
  { y: 148, scale: 1, z: 3, cls: 'bg-racing-500/95 text-white ring-racing-300/60', etiket: 'text-white/75' },
]

export default function YiginKartlar({ labs }: { labs: Laboratuvar[] }) {
  const [i, setI] = useState(0)
  const [duraklat, setDuraklat] = useState(false)
  const n = labs.length

  useEffect(() => {
    if (duraklat) return
    const t = window.setTimeout(() => setI((x) => (x + 1) % n), 4200)
    return () => window.clearTimeout(t)
  }, [i, duraklat, n])

  // [back, middle, front]
  const gorunen = [labs[(i + 2) % n], labs[(i + 1) % n], labs[i % n]]

  return (
    <div className="relative mx-auto w-full max-w-md" onMouseEnter={() => setDuraklat(true)} onMouseLeave={() => setDuraklat(false)}>
      <div className="relative h-[24rem]">
        <AnimatePresence initial={false}>
          {gorunen.map((lab, rol) => {
            const r = ROL[rol]
            const on = rol === 2
            const Ikon = KATEGORI_IKON[lab.kategori]
            return (
              <motion.div
                key={lab.id}
                initial={{ opacity: 0, y: -30, scale: 0.82 }}
                animate={{ opacity: 1, y: r.y, scale: r.scale, zIndex: r.z }}
                exit={{ opacity: 0, y: 260, scale: 0.96, zIndex: 4 }}
                transition={{ type: 'spring', stiffness: 170, damping: 24 }}
                className={`glass absolute inset-x-0 top-0 rounded-[1.75rem] p-6 shadow-2xl shadow-glacier-950/35 ring-1 ${r.cls}`}
                style={{ transformOrigin: 'top center' }}
              >
                <div className="flex items-start justify-between gap-4">
                  <p className="font-display text-2xl font-bold leading-tight tracking-tight">{lab.ad.replace(' Laboratuvarı', '').replace(' (Devre)', '')}</p>
                  <div className="text-right">
                    <p className="font-display text-3xl font-extrabold leading-none tabular-nums">{toplamCihaz(lab)}</p>
                    <p className={`mt-1 text-[9px] font-semibold uppercase tracking-[0.18em] ${r.etiket}`}>cihaz</p>
                  </div>
                </div>
                {on && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="mt-5 flex items-end gap-5">
                    <span className="grid size-20 shrink-0 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/30">
                      <Ikon className="size-10" aria-hidden />
                    </span>
                    <dl className="grid flex-1 grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
                      <dt className="font-bold">BÖLÜM</dt>
                      <dd className="truncate text-white/85">{bolumAdi(lab.bolumler[0]).replace(' Mühendisliği', ' Müh.')}</dd>
                      <dt className="font-bold">KATEGORİ</dt>
                      <dd className="text-white/85">{lab.kategori}</dd>
                      <dt className="font-bold">{lab.kapasite ? 'KAPASİTE' : 'DURUM'}</dt>
                      <dd className="text-white/85">{lab.kapasite ? `${lab.kapasite} kişi` : lab.cihazlar.some((c) => c.durum === 'arizali') ? 'Kısmen arızalı' : 'Aktif'}</dd>
                    </dl>
                  </motion.div>
                )}
                {on && (
                  <Link to={`/laboratuvarlar/${lab.id}`} className="mt-5 inline-flex min-h-9 items-center gap-1 rounded-full border border-white/60 px-3.5 text-xs font-semibold transition hover:bg-white hover:text-racing-600">
                    İncele <ArrowUpRight className="size-3.5" aria-hidden />
                  </Link>
                )}
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
      <div className="mt-2 flex items-center justify-between text-white">
        <p className="font-mono text-xs text-white/80" aria-live="polite">
          {String(i + 1).padStart(2, '0')} / {String(n).padStart(2, '0')} · {labs[i].ad}
        </p>
        <div className="flex gap-2">
          <button onClick={() => setI((x) => (x - 1 + n) % n)} className="grid size-10 place-items-center rounded-full bg-white/15 ring-1 ring-white/30 backdrop-blur hover:bg-white/25" aria-label="Önceki laboratuvar"><ChevronLeft className="size-4" /></button>
          <button onClick={() => setI((x) => (x + 1) % n)} className="grid size-10 place-items-center rounded-full bg-white/15 ring-1 ring-white/30 backdrop-blur hover:bg-white/25" aria-label="Sonraki laboratuvar"><ChevronRight className="size-4" /></button>
        </div>
      </div>
    </div>
  )
}
