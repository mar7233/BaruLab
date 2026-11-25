import { useRef, type RefObject } from 'react'
import { Link } from 'react-router-dom'
import { motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from 'motion/react'
import { ArrowRight, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, XCircle } from './ikon'
import { toplamCihaz, type Laboratuvar } from '../data/labs'
import { labKapak } from '../data/medya'
import { LabFoto } from './Gorsel'
import { KATEGORI_IKON } from './ui'
import { useEkran } from './boyut'
import { VITRIN_RENK } from './LabVitrin'

/**
 * Pinned "journey" for the lab selected in the showcase:
 *   1. the card drops in from the showcase above,
 *   2. flips over to show what is inside (devices),
 *   3. flips back and flies into its own place among all labs.
 * Everything is driven by the scroll position inside a tall section.
 */
export default function LabYolculuk({ labs, secili, onAktif, onBitti, setSecili }: {
  labs: Laboratuvar[]
  secili: number
  /** Called when the pinned journey starts / stops playing */
  onAktif?: (aktif: boolean) => void
  /** Called once the user has scrolled back above a finished journey */
  onBitti?: () => void
  /** Lets the user pick another lab without leaving the journey */
  setSecili?: (i: number) => void
}) {
  const dis = useRef<HTMLDivElement>(null)
  const { scrollYProgress: p } = useScroll({ target: dis, offset: ['start start', 'end end'] })
  const durum = useRef({ aktif: false, bitti: false })
  useMotionValueEvent(p, 'change', (v) => {
    const aktif = v > 0.001 && v < 0.999
    if (aktif !== durum.current.aktif) {
      durum.current.aktif = aktif
      onAktif?.(aktif)
    }
    if (v > 0.9) durum.current.bitti = true
    // Back above the journey after finishing it: move on to the next lab
    if (v <= 0.001 && durum.current.bitti) {
      durum.current.bitti = false
      onBitti?.()
    }
  })
  const { w, h } = useEkran()
  const lab = labs[secili]
  const KatIkon = KATEGORI_IKON[lab.kategori]

  // Card and grid geometry (px)
  // Screen is split into: step bar (top) · caption · card area · button (bottom),
  // so the card never covers the text or the controls.
  const dar = w < 768
  const UST = dar ? 230 : 210 // px reserved at the top (header + step bar + caption)
  const ALT = 84 // px reserved at the bottom
  const merkez = (UST + h - ALT) / 2 - h / 2 // card-area centre relative to the screen centre
  const kartH = Math.round(Math.max(220, Math.min((dar ? 220 : 280) * 1.3, h - UST - ALT - 16)))
  const kartW = Math.round(kartH / 1.3)
  const sutun = dar ? 4 : 7
  const kareW = dar ? Math.min(76, (w - 64) / 4 - 8) : 116
  const kareH = Math.round(kareW * 1.25)
  const ara = dar ? 8 : 12
  const satir = Math.ceil(labs.length / sutun)
  const izgaraW = sutun * kareW + (sutun - 1) * ara
  const izgaraH = satir * kareH + (satir - 1) * ara
  const izgaraY = merkez // grid sits in the same card area

  // Target = centre of this lab's own tile
  const sutunNo = secili % sutun
  const satirNo = Math.floor(secili / sutun)
  const hedefX = -izgaraW / 2 + sutunNo * (kareW + ara) + kareW / 2
  const hedefY = izgaraY - izgaraH / 2 + satirNo * (kareH + ara) + kareH / 2
  const hedefS = kareW / kartW

  const x = useTransform(p, [0, 0.72, 0.92], [0, 0, hedefX])
  const y = useTransform(p, [0, 0.14, 0.72, 0.92], [-h * 0.7, merkez, merkez, hedefY])
  const rotZ = useTransform(p, [0, 0.14], [-14, 0])
  const rotY = useTransform(p, [0.16, 0.34, 0.56, 0.72], [0, 180, 180, 360])
  const olcek = useTransform(p, [0, 0.14, 0.72, 0.92], [0.7, 1, 1, hedefS])
  const izgaraOp = useTransform(p, [0.7, 0.84], [0, 1])
  const sonOp = useTransform(p, [0.9, 0.98], [0, 1])

  const cihazlar = lab.cihazlar.slice(0, dar ? 4 : 7)

  return (
    <section ref={dis} className="relative h-[250vh] bg-paper" aria-label="Laboratuvar yolculuğu">
      <div className="sticky top-0 h-[100dvh] overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,var(--color-glacier-100),transparent_60%)]" aria-hidden />

        {/* Step bar: shows where you are, lets you jump to a step, switch lab or skip */}
        <AdimCubugu p={p} dis={dis} lab={lab} secili={secili} n={labs.length} setSecili={setSecili} dar={dar} />

        {/* Step captions */}
        <div className="pointer-events-none absolute inset-x-0 z-10 px-4 text-center" style={{ top: UST - (dar ? 98 : 86) }}>
          <Adim p={p} ara={[0, 0.06, 0.15, 0.2]} no="01" baslik="Laboratuvarı seçtiniz" alt={lab.ad} />
          <Adim p={p} ara={[0.2, 0.26, 0.6, 0.66]} no="02" baslik="İçinde neler var?" alt={`${toplamCihaz(lab)} cihaz ve deney seti`} />
          <Adim p={p} ara={[0.68, 0.74, 0.99, 1]} son no="03" baslik="Tüm laboratuvarlar arasındaki yeri" alt="Birine dokunun, sayfası açılsın" />
        </div>

        {/* All labs grid (the card lands into its own tile) */}
        <motion.ul
          className="absolute left-1/2 top-1/2 grid"
          style={{ opacity: izgaraOp, width: izgaraW, gap: ara, gridTemplateColumns: `repeat(${sutun}, ${kareW}px)`, x: '-50%', y: izgaraY - izgaraH / 2 }}
        >
          {labs.map((l, k) => (
            <li key={l.id} style={{ height: kareH }}>
              <Link
                to={`/laboratuvarlar/${l.id}`}
                className={`group relative block size-full overflow-hidden rounded-xl ring-1 transition hover:-translate-y-1 ${k === secili ? 'ring-2 ring-racing-500' : 'ring-mist-200'}`}
                aria-label={l.ad}
                tabIndex={-1}
              >
                {k !== secili && (
                  <>
                    <LabFoto src={labKapak(l.id, l.kategori, 320)} alt="" kategori={l.kategori} className="absolute inset-0" imgClassName="transition duration-500 group-hover:scale-110" />
                    <span className="absolute inset-0 bg-gradient-to-t from-glacier-950/80 to-transparent" />
                    <span className="absolute inset-x-1.5 bottom-1.5 line-clamp-2 text-[10px] font-semibold leading-tight text-white sm:text-[11px]">{l.ad.replace(' Laboratuvarı', '')}</span>
                  </>
                )}
              </Link>
            </li>
          ))}
        </motion.ul>

        {/* Travelling card (front: photo, back: devices) */}
        <motion.div
          className="absolute left-1/2 top-1/2 z-20"
          style={{ width: kartW, height: kartH, marginLeft: -kartW / 2, marginTop: -kartH / 2, x, y, rotateZ: rotZ, scale: olcek, perspective: 1400 }}
        >
          <motion.div className="relative size-full" style={{ rotateY: rotY, transformStyle: 'preserve-3d' }}>
            {/* Front */}
            <Link
              to={`/laboratuvarlar/${lab.id}`}
              className="absolute inset-0 overflow-hidden rounded-[1.75rem] shadow-[0_40px_80px_-30px_rgb(20_29_40/0.6)] ring-1 ring-white/40 [backface-visibility:hidden]"
            >
              <LabFoto src={labKapak(lab.id, lab.kategori, 640)} alt="" kategori={lab.kategori} className="absolute inset-0" />
              <span className="absolute inset-0 bg-gradient-to-t from-glacier-950/85 via-transparent to-transparent" />
              <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-glacier-900">
                <KatIkon className="size-3.5" aria-hidden /> {lab.kategori}
              </span>
              <span className="font-display absolute inset-x-4 bottom-4 text-xl font-bold leading-tight text-white">{lab.ad}</span>
            </Link>

            {/* Back */}
            <div
              className="absolute inset-0 overflow-hidden rounded-[1.75rem] p-5 text-white shadow-[0_40px_80px_-30px_rgb(20_29_40/0.6)] [backface-visibility:hidden] [transform:rotateY(180deg)]"
              style={{ backgroundColor: VITRIN_RENK[lab.kategori] }}
            >
              <div className="grid-bg absolute inset-0 opacity-70" aria-hidden />
              <p className="relative text-[11px] font-semibold uppercase tracking-wider text-white/75">İçinde neler var?</p>
              <p className="font-display relative mt-1 text-lg font-bold leading-tight">{lab.ad}</p>
              <ul className="relative mt-3 space-y-1.5">
                {cihazlar.map((c) => (
                  <li key={c.ad} className="flex items-center gap-2 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs ring-1 ring-white/15">
                    {c.durum === 'aktif' ? <CheckCircle2 className="size-3.5 shrink-0 text-white" aria-hidden /> : <XCircle className="size-3.5 shrink-0 text-racing-200" aria-hidden />}
                    <span className="truncate">{c.ad}</span>
                    {c.adet && c.adet > 1 && <span className="ml-auto shrink-0 tabular-nums text-white/70">×{c.adet}</span>}
                  </li>
                ))}
              </ul>
              {lab.cihazlar.length > cihazlar.length && <p className="relative mt-2 text-xs text-white/75">+{lab.cihazlar.length - cihazlar.length} cihaz daha</p>}
            </div>
          </motion.div>
        </motion.div>

        {/* Orbiting icons while the back side is shown */}
        <Yorunge p={p} y={merkez} />

        <motion.div className="absolute inset-x-0 bottom-6 z-30 flex justify-center" style={{ opacity: sonOp }}>
          <Link to="/laboratuvarlar" className="inline-flex items-center gap-2 rounded-xl bg-glacier-900 px-5 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-glacier-800">
            Tüm laboratuvarları listele <ArrowRight className="size-4" aria-hidden />
          </Link>
        </motion.div>
      </div>
    </section>
  )
}

function Adim({ p, ara, no, baslik, alt, son = false }: { p: MotionValue<number>; ara: [number, number, number, number]; no: string; baslik: string; alt: string; son?: boolean }) {
  // The last caption stays visible at the end
  const op = useTransform(p, ara, [0, 1, 1, son ? 1 : 0])
  const yy = useTransform(p, ara, [16, 0, 0, -16])
  return (
    <motion.div className="absolute inset-x-0" style={{ opacity: op, y: yy }}>
      <p className="font-display text-xs font-bold tracking-[0.2em] text-accent">{no}</p>
      <p className="font-display mt-1 text-2xl font-bold tracking-tight text-glacier-900 sm:text-3xl">{baslik}</p>
      <p className="mx-auto mt-1 max-w-md truncate text-sm text-mist-600">{alt}</p>
    </motion.div>
  )
}

/** Small palette dots/rings circling the card during step 2 */
function Yorunge({ p, y }: { p: MotionValue<number>; y: number }) {
  const op = useTransform(p, [0.24, 0.32, 0.56, 0.64], [0, 1, 1, 0])
  const don = useTransform(p, [0.2, 0.66], [0, 300])
  return (
    <motion.div className="pointer-events-none absolute left-1/2 top-1/2 z-10 size-[min(80vw,560px)] -translate-x-1/2 -translate-y-1/2" style={{ opacity: op, rotate: don, marginTop: y }} aria-hidden>
      <div className="absolute inset-0 rounded-full border border-dashed border-glacier-300" />
      <div className="absolute inset-[12%] rounded-full border border-glacier-200" />
      {[0, 60, 120, 180, 240, 300].map((a, k) => (
        <span
          key={a}
          className={`absolute left-1/2 top-1/2 rounded-full ${k % 2 ? 'size-3 bg-racing-500' : 'size-4 bg-glacier-700'}`}
          style={{ transform: `rotate(${a}deg) translateY(calc(-1 * min(40vw, 280px)))` }}
        />
      ))}
    </motion.div>
  )
}

const ADIM_HEDEF = [0.1, 0.45, 0.96] // scroll positions shown when a step is clicked
const ADIM_AD = ['Seçilen laboratuvar', 'İçinde neler var?', 'Tüm laboratuvarlar']

/** Scroll the page so the journey is at progress `v` (0–1); v > 1 skips past it */
function git(dis: RefObject<HTMLElement | null>, v: number) {
  const el = dis.current
  if (!el) return
  const ust = el.getBoundingClientRect().top + window.scrollY
  const yol = el.offsetHeight - window.innerHeight
  window.scrollTo({ top: v > 1 ? ust + el.offsetHeight : ust + yol * v, behavior: 'smooth' })
}

function AdimCubugu({ p, dis, lab, secili, n, setSecili, dar }: {
  p: MotionValue<number>
  dis: RefObject<HTMLElement | null>
  lab: Laboratuvar
  secili: number
  n: number
  setSecili?: (i: number) => void
  dar: boolean
}) {
  return (
    <div className="absolute inset-x-0 top-[76px] z-30 px-3">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-2 rounded-2xl bg-white/90 p-1.5 shadow-lg ring-1 ring-mist-200 backdrop-blur sm:flex-nowrap sm:rounded-full">
        <ol className="flex flex-1 items-center gap-1">
          {ADIM_AD.map((ad, k) => (
            <AdimDugme key={ad} p={p} k={k} ad={ad} dar={dar} onClick={() => git(dis, ADIM_HEDEF[k])} />
          ))}
        </ol>
        {setSecili && (
          <div className="flex items-center gap-0.5 rounded-full bg-polar-100 p-0.5">
            <button type="button" onClick={() => setSecili((secili - 1 + n) % n)} className="grid size-8 place-items-center rounded-full text-glacier-800 hover:bg-white" aria-label="Önceki laboratuvar"><ChevronLeft className="size-4" /></button>
            <span className="max-w-[9rem] truncate px-1 text-xs font-semibold text-glacier-900 sm:max-w-[12rem]" aria-live="polite">{lab.ad}</span>
            <button type="button" onClick={() => setSecili((secili + 1) % n)} className="grid size-8 place-items-center rounded-full text-glacier-800 hover:bg-white" aria-label="Sonraki laboratuvar"><ChevronRight className="size-4" /></button>
          </div>
        )}
        <button type="button" onClick={() => git(dis, 2)} className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-semibold text-mist-600 hover:bg-polar-100 hover:text-glacier-900">
          Atla <ChevronDown className="size-3.5" aria-hidden />
        </button>
      </div>
    </div>
  )
}

function AdimDugme({ p, k, ad, dar, onClick }: { p: MotionValue<number>; k: number; ad: string; dar: boolean; onClick: () => void }) {
  // Fill shows progress through this step's part of the scroll
  const bas = [0, 0.2, 0.68][k]
  const son = [0.2, 0.68, 0.95][k]
  const dolu = useTransform(p, [bas, son], ['0%', '100%'])
  return (
    <li className="flex-1">
      <button type="button" onClick={onClick} className="group relative w-full overflow-hidden rounded-full bg-polar-100 px-3 py-2 text-left text-xs font-semibold text-glacier-900 transition hover:bg-glacier-100">
        <motion.span className="absolute inset-y-0 left-0 bg-racing-100" style={{ width: dolu }} aria-hidden />
        <span className="relative flex items-center gap-1.5">
          <span className="grid size-5 shrink-0 place-items-center rounded-full bg-glacier-900 text-[10px] text-white group-hover:bg-racing-500">{k + 1}</span>
          <span className="truncate">{dar ? ad.split(' ')[0] : ad}</span>
        </span>
      </button>
    </li>
  )
}
