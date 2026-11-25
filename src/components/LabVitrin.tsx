import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Atom, CalendarPlus, ChevronLeft, ChevronRight, CircuitBoard, Cpu, FlaskConical, Microscope, Users, Wrench } from './ikon'
import { toplamCihaz, type Kategori, type Laboratuvar } from '../data/labs'
import { labKapak } from '../data/medya'
import { LabFoto } from './Gorsel'
import { KATEGORI_IKON } from './ui'
import { tohum, useAzHareket, useEkran } from './boyut'

/**
 * Lab showcase, adapted from a product "arc carousel" landing page:
 *  - lab cards sit on a 3D arc, the selected one in front;
 *  - on every change a colour circle grows from the centre (palette colours);
 *  - a short "storm" of lab icons bursts out of the selected card;
 *  - the info panel flips in for the new lab.
 */

/** Colour circle per category — whites, skies and light browns only */
export const VITRIN_RENK: Record<Kategori, string> = {
  'Bilişim': '#DCEEF8',
  'Elektrik-Elektronik': '#EADBC9',
  'Temel Bilimler': '#CFE6F3',
  'İmalat': '#E3D2BE',
  'Enerji': '#D6EBF5',
  'Malzeme': '#EFE4D6',
  'Yapı ve Zemin': '#C7DDEB',
  'Biyoloji': '#E6F2F8',
}

const FIRTINA_IKON = [Wrench, Atom, Cpu, FlaskConical, Microscope, CircuitBoard]

/** Signed shortest distance between two positions on a ring of n items */
const fark = (k: number, i: number, n: number) => {
  let d = (k - i) % n
  if (d > n / 2) d -= n
  if (d < -n / 2) d += n
  return d
}

export default function LabVitrin({ labs, secili, setSecili, dur = false }: {
  labs: Laboratuvar[]
  secili: number
  setSecili: (i: number) => void
  /** Pause auto-advance (e.g. while the journey below is playing) */
  dur?: boolean
}) {
  const n = labs.length
  const lab = labs[secili]
  const { w } = useEkran()
  const az = useAzHareket()
  const nav = useNavigate()
  const [ustunde, setUstunde] = useState(false)
  const kutu = useRef<HTMLElement>(null)

  // The colour that stays behind the newly growing circle
  const [arka, setArka] = useState(VITRIN_RENK[lab.kategori])
  const renk = VITRIN_RENK[lab.kategori]

  // Card geometry for the arc
  const kucuk = w < 640
  const kartW = kucuk ? 200 : 250
  const kartH = kucuk ? 260 : 320
  const R = Math.min(900, Math.max(420, w * 0.62))
  const aci = kucuk ? 24 : 15
  const gorunen = kucuk ? 1 : 3

  const sonraki = () => setSecili((secili + 1) % n)
  const onceki = () => setSecili((secili - 1 + n) % n)

  // Auto-advance unless hovered or the journey below is running, so the
  // journey shows a different lab each time
  useEffect(() => {
    if (az || ustunde || dur) return
    const t = window.setTimeout(sonraki, 5200)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secili, az, ustunde, dur])

  // Icon storm: positions are random-looking but stable for each lab
  const firtina = useMemo(() => {
    const r = tohum(secili + 3)
    const KatIkon = KATEGORI_IKON[lab.kategori]
    return Array.from({ length: 16 }, (_, k) => {
      const a = r() * Math.PI * 2
      const uzak = 180 + r() * (kucuk ? 160 : 380)
      return {
        I: k % 3 === 0 ? KatIkon : FIRTINA_IKON[k % FIRTINA_IKON.length],
        x: Math.cos(a) * uzak,
        y: Math.sin(a) * uzak * 0.6,
        rot: (r() - 0.5) * 540,
        boy: 18 + r() * 22,
        gecikme: r() * 0.15,
      }
    })
  }, [secili, lab.kategori, kucuk])

  const KatIkon = KATEGORI_IKON[lab.kategori]

  return (
    <section
      ref={kutu}
      aria-roledescription="carousel"
      aria-label="Laboratuvar vitrini"
      className="relative isolate overflow-clip text-ink"
      style={{ backgroundColor: arka }}
      onMouseEnter={() => setUstunde(true)}
      onMouseLeave={() => setUstunde(false)}
    >
      {/* Colour circle that grows from the centre on every change */}
      <AnimatePresence initial={false}>
        <motion.div
          key={secili}
          className="pointer-events-none absolute left-1/2 top-[48%] -z-10 aspect-square w-[260vmax] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ backgroundColor: renk }}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ duration: az ? 0 : 0.9, ease: [0.65, 0, 0.35, 1] }}
          onAnimationComplete={() => setArka(renk)}
        />
      </AnimatePresence>
      <div className="pointer-events-none absolute inset-0 -z-10 opacity-60" aria-hidden />

      <div className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="ust-baslik">Bölüm IV — Vitrin</p>
            <h2 className="mt-3 text-[clamp(36px,4.4vw,60px)] leading-[1.05]">Laboratuvarlar arasında <em className="text-accent">gezinin</em></h2>
          </div>
          <p className="text-sm tabular-nums text-mist-600" aria-live="polite">
            <span className="font-display text-[44px] leading-none text-ink">{String(secili + 1).padStart(2, '0')}</span> / {String(n).padStart(2, '0')}
          </p>
        </div>
      </div>

      {/* ---------- 3D arc ---------- */}
      <motion.div
        className="relative mx-auto mt-6 touch-pan-y select-none"
        style={{ height: kartH + 90, perspective: 1600 }}
        onPanEnd={(_, info) => {
          if (info.offset.x < -50) sonraki()
          else if (info.offset.x > 50) onceki()
        }}
      >
        <div className="absolute left-1/2 top-4" style={{ transformStyle: 'preserve-3d' }}>
          {labs.map((l, k) => {
            const d = fark(k, secili, n)
            const gizli = Math.abs(d) > gorunen
            const t = (d * aci * Math.PI) / 180
            const x = Math.sin(t) * R
            const z = (Math.cos(t) - 1) * R
            const y = (1 - Math.cos(t)) * R * 0.45
            return (
              <motion.button
                key={l.id}
                type="button"
                tabIndex={gizli ? -1 : 0}
                aria-hidden={gizli}
                aria-label={d === 0 ? `${l.ad} — sayfasını aç` : `${l.ad} — seç`}
                onClick={() => (d === 0 ? nav(`/laboratuvarlar/${l.id}`) : setSecili(k))}
                className="absolute overflow-hidden rounded-[1.75rem] bg-glacier-200 text-left shadow-[0_30px_60px_-28px_rgb(23_52_71/0.55)] ring-1 ring-white/60"
                style={{ width: kartW, height: kartH, left: -kartW / 2, zIndex: 20 - Math.abs(d) }}
                initial={false}
                animate={{
                  x,
                  y,
                  z,
                  rotateY: d * aci,
                  opacity: gizli ? 0 : 1 - Math.abs(d) * 0.16,
                  scale: d === 0 ? 1 : 0.92,
                }}
                transition={{ type: 'spring', stiffness: 120, damping: 20, mass: 0.9 }}
              >
                <LabFoto src={labKapak(l.id, l.kategori, 640)} alt="" kategori={l.kategori} className="absolute inset-0" />
                <div className="absolute inset-0 bg-gradient-to-t from-glacier-950/85 via-glacier-950/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-racing-200">{l.kategori}</p>
                  <p className="font-display mt-1 text-xl leading-tight text-white">{l.ad}</p>
                </div>
                {d === 0 && (
                  <motion.span layoutId="vitrin-isaret" className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-white text-glacier-900 shadow">
                    <ArrowRight className="size-4 -rotate-45" aria-hidden />
                  </motion.span>
                )}
              </motion.button>
            )
          })}

          {/* Icon storm around the selected card */}
          {!az && (
            <div className="pointer-events-none absolute left-0 z-30" style={{ top: kartH / 2 }} aria-hidden>
              <AnimatePresence>
                {firtina.map(({ I, x, y, rot, boy, gecikme }, k) => (
                  <motion.span
                    key={`${secili}-${k}`}
                    className="absolute grid place-items-center rounded-full bg-polar-50 text-glacier-600 shadow-lg"
                    style={{ width: boy + 14, height: boy + 14, marginLeft: -(boy + 14) / 2, marginTop: -(boy + 14) / 2 }}
                    initial={{ x: 0, y: 0, scale: 0.2, opacity: 0, rotate: 0 }}
                    animate={{ x, y, scale: 1, opacity: [0, 1, 1, 0], rotate: rot }}
                    transition={{ duration: 1.5, delay: gecikme, ease: [0.16, 1, 0.3, 1], opacity: { duration: 1.5, delay: gecikme, times: [0, 0.15, 0.65, 1] } }}
                  >
                    <I style={{ width: boy * 0.62, height: boy * 0.62 }} />
                  </motion.span>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Arrows */}
        <button type="button" onClick={onceki} className="absolute left-3 top-1/2 z-40 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-polar-50/75 text-ink ring-1 ring-racing-500/30 backdrop-blur transition hover:bg-white sm:left-8 md:left-20" aria-label="Önceki laboratuvar">
          <ChevronLeft className="size-5" />
        </button>
        <button type="button" onClick={sonraki} className="absolute right-3 top-1/2 z-40 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-polar-50/75 text-ink ring-1 ring-racing-500/30 backdrop-blur transition hover:bg-white sm:right-8 md:right-20" aria-label="Sonraki laboratuvar">
          <ChevronRight className="size-5" />
        </button>
      </motion.div>

      {/* ---------- Info panel that flips in ---------- */}
      <div className="mx-auto max-w-3xl px-4 pb-20 sm:px-6" style={{ perspective: 1200 }}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={lab.id}
            initial={{ rotateX: -75, opacity: 0, y: 20 }}
            animate={{ rotateX: 0, opacity: 1, y: 0 }}
            exit={{ rotateX: 75, opacity: 0, y: -20 }}
            transition={{ duration: az ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="cam rounded-[26px] p-6 sm:p-7"
            style={{ transformOrigin: '50% 0%' }}
          >
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-polar-50 text-accent shadow-sm ring-1 ring-racing-400/40">
                <KatIkon className="size-7" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="font-display text-2xl leading-tight sm:text-[28px]">{lab.ad}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-mist-700">{lab.aciklama}</p>
                <div className="mt-3 flex flex-wrap gap-4 text-xs text-mist-600">
                  <span className="inline-flex items-center gap-1.5"><Wrench className="size-4" aria-hidden /> {toplamCihaz(lab)} cihaz / set</span>
                  {lab.kapasite && <span className="inline-flex items-center gap-1.5"><Users className="size-4" aria-hidden /> {lab.kapasite} kişi</span>}
                  <span className="inline-flex items-center gap-1.5"><KatIkon className="size-4" aria-hidden /> {lab.kategori}</span>
                </div>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link to={`/laboratuvarlar/${lab.id}`} className="hayalet">
                Laboratuvarı incele <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link to={`/talep?lab=${lab.id}`} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-polar-50 transition hover:bg-glacier-800 hover:text-polar-50">
                <CalendarPlus className="size-4" aria-hidden /> Talep oluştur
              </Link>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Dots */}
        <div className="mt-6 flex flex-wrap justify-center gap-1.5" role="tablist" aria-label="Laboratuvar seç">
          {labs.map((l, k) => (
            <button key={l.id} role="tab" aria-selected={k === secili} aria-label={l.ad} onClick={() => setSecili(k)} className="grid h-6 place-items-center">
              <span className={`block h-1.5 rounded-full transition-all ${k === secili ? 'w-8 bg-accent' : 'w-3 bg-glacier-900/25 hover:bg-glacier-900/50'}`} />
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
