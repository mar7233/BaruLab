import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { Kategori } from '../data/labs'
import { yerelVar, type Video } from '../data/medya'
import { Pause, Play } from './ikon'
import { KATEGORI_IKON } from './ui'

/* ------------------------------------------------------------------ */
/* Category illustration ("shape") for each lab                          */
/* ------------------------------------------------------------------ */

const SEKIL_TON: Record<Kategori, [string, string]> = {
  'Bilişim': ['#1f2c3b', '#4b6582'],
  'Elektrik-Elektronik': ['#2c3d50', '#5f7c9a'],
  'Temel Bilimler': ['#3b5169', '#7d98b4'],
  'İmalat': ['#2c3d50', '#7d98b4'],
  'Enerji': ['#1f2c3b', '#5f7c9a'],
  'Malzeme': ['#3b5169', '#9db4cb'],
  'Yapı ve Zemin': ['#2c3d50', '#9db4cb'],
  'Biyoloji': ['#1f2c3b', '#7d98b4'],
}

export function LabSekil({ kategori, className = '', buyuk = false }: { kategori: Kategori; className?: string; buyuk?: boolean }) {
  const Ikon = KATEGORI_IKON[kategori]
  const [a, b] = SEKIL_TON[kategori]
  const id = `nokta-${kategori.replace(/\W/g, '')}`
  return (
    <div className={`${/\b(absolute|fixed)\b/.test(className) ? '' : 'relative'} overflow-hidden ${className}`} style={{ background: `linear-gradient(135deg, ${a}, ${b})` }} aria-hidden>
      <svg className="absolute inset-0 size-full" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern id={id} width="18" height="18" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.1" fill="rgb(255 255 255 / 0.16)" />
          </pattern>
        </defs>
        <rect width="400" height="300" fill={`url(#${id})`} />
        <g fill="none" stroke="rgb(255 255 255 / 0.18)" strokeWidth="1.5">
          <circle cx="300" cy="150" r="72" />
          <circle cx="300" cy="150" r="112" />
          <circle cx="300" cy="150" r="152" strokeDasharray="4 8" />
        </g>
        <circle cx="300" cy="150" r="46" fill="#e4002b" />
        <rect x="-40" y="210" width="260" height="140" rx="70" fill="rgb(255 255 255 / 0.07)" transform="rotate(-12 90 280)" />
      </svg>
      <Ikon className={`absolute text-white ${buyuk ? 'right-[19%] top-1/2 size-16 -translate-y-1/2 translate-x-1/2' : 'right-[25%] top-1/2 size-9 -translate-y-1/2 translate-x-1/2'}`} />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Photo with graceful fallback to the illustration                    */
/* ------------------------------------------------------------------ */

export function LabFoto({ src, alt, kategori, className = '', imgClassName = '', sigdir = false, oncelikli = false }: {
  /** One URL, or several candidates tried in order (e.g. local copy, then online) */
  src?: string | string[]
  alt: string
  kategori: Kategori
  className?: string
  imgClassName?: string
  /** Show the whole picture (no cropping) over a blurred copy of itself */
  sigdir?: boolean
  /** Load eagerly (above-the-fold images) */
  oncelikli?: boolean
}) {
  const adaylar = (Array.isArray(src) ? src : src ? [src] : []).filter(Boolean)
  const anahtar = adaylar.join('|')
  // Failed-candidate count and the URL that finished loading, both tied to the
  // current list, so a new list starts clean without an effect (an effect
  // could run AFTER a cached image already fired onLoad and hide it again).
  const [hata, setHata] = useState({ anahtar, n: 0 })
  const [yuklenen, setYuklenen] = useState<string | null>(null)
  const sira = hata.anahtar === anahtar ? hata.n : 0
  const aktif = adaylar[sira]
  const yuklendi = !!aktif && yuklenen === aktif
  const imgRef = useRef<HTMLImageElement>(null)
  // An image served from cache can be complete before React attaches onLoad
  useEffect(() => {
    const im = imgRef.current
    if (im && im.complete && im.naturalWidth > 0) setYuklenen(aktif ?? null)
  }, [aktif])
  const konum = /\b(absolute|fixed)\b/.test(className) ? '' : 'relative'
  if (!aktif) return <LabSekil kategori={kategori} className={className} buyuk={sigdir} />
  return (
    <div className={`${konum} overflow-hidden bg-glacier-900 ${className}`}>
      {!yuklendi && <LabSekil kategori={kategori} className="absolute inset-0" />}
      {sigdir && yuklendi && <img src={aktif} alt="" aria-hidden referrerPolicy="no-referrer" className="absolute inset-0 size-full scale-110 object-cover opacity-60 blur-2xl" />}
      <img
        key={aktif}
        ref={imgRef}
        src={aktif}
        alt={alt}
        loading={oncelikli ? 'eager' : 'lazy'}
        fetchPriority={oncelikli ? 'high' : 'auto'}
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setYuklenen(aktif)}
        onError={() => setHata({ anahtar, n: sira + 1 })}
        className={`relative size-full transition duration-700 ${sigdir ? 'object-contain' : 'object-cover'} ${yuklendi ? 'opacity-100' : 'opacity-0'} ${imgClassName}`}
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Background slideshow: slow zoom + LIGHT shadow (photos stay visible) */
/* ------------------------------------------------------------------ */

/** Loads the first candidate that works (local file first, then online) */
function ilkCalisan(adaylar: string[]): Promise<string | null> {
  return new Promise((coz) => {
    const dene = (i: number) => {
      if (i >= adaylar.length) return coz(null)
      const im = new Image()
      im.referrerPolicy = 'no-referrer'
      im.onload = () => coz(adaylar[i])
      im.onerror = () => dene(i + 1)
      im.src = adaylar[i]
    }
    dene(0)
  })
}

export function ArkaPlanSlayt({
  fotolar,
  sure = 6500,
  ortu = 'bg-gradient-to-r from-glacier-950/75 via-glacier-950/40 to-transparent',
  className = '',
  hareket = 'animate-kenburns',
}: {
  /** Motion class for each photo (default: slow Ken Burns zoom) */
  hareket?: string
  /** Each item: candidate URLs (local first, then online) */
  fotolar: string[][]
  sure?: number
  ortu?: string
  className?: string
}) {
  const [hazir, setHazir] = useState<string[]>([])
  const [i, setI] = useState(0)
  const anahtar = JSON.stringify(fotolar)

  useEffect(() => {
    let iptal = false
    ;(JSON.parse(anahtar) as string[][]).forEach((adaylar) => {
      void ilkCalisan(adaylar).then((src) => {
        if (src && !iptal) setHazir((h) => (h.includes(src) ? h : [...h, src]))
      })
    })
    return () => {
      iptal = true
    }
  }, [anahtar])

  useEffect(() => {
    if (hazir.length < 2) return
    const t = window.setInterval(() => setI((x) => (x + 1) % hazir.length), sure)
    return () => window.clearInterval(t)
  }, [hazir.length, sure])

  const aktif = hazir[i % Math.max(1, hazir.length)]

  return (
    <div className={`absolute inset-0 overflow-hidden bg-gradient-to-br from-glacier-700 to-glacier-900 ${className}`} aria-hidden>
      <AnimatePresence initial={false}>
        {aktif && (
          <motion.img
            key={aktif}
            src={aktif}
            alt=""
            referrerPolicy="no-referrer"
            className={`absolute inset-0 size-full object-cover ${hareket}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.6, ease: 'easeInOut' }}
          />
        )}
      </AnimatePresence>
      {/* Light shadow: enough for white text, photo stays clearly visible */}
      <div className={`absolute inset-0 ${ortu}`} />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Full-screen video carousel (like the university homepage)            */
/* ------------------------------------------------------------------ */

export function VideoSlayt({ videolar, sure = 9000, onDegis, sade = false }: {
  videolar: Video[]
  sure?: number
  onDegis?: (i: number) => void
  /** Clean mode: almost no tint, the footage is shown as it is (no text on top) */
  sade?: boolean
}) {
  const [i, setI] = useState(0)
  const [durdu, setDurdu] = useState(false)
  const az = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const ref = useRef<HTMLVideoElement>(null)

  useEffect(() => onDegis?.(i), [i, onDegis])
  useEffect(() => {
    if (durdu || az) return
    const t = window.setTimeout(() => setI((x) => (x + 1) % videolar.length), sure)
    return () => window.clearTimeout(t)
  }, [i, durdu, az, sure, videolar.length])
  useEffect(() => {
    const v = ref.current
    if (!v) return
    if (durdu || az) v.pause()
    else void v.play().catch(() => {})
  }, [durdu, az, i])

  const v = videolar[i]
  return (
    <div className="absolute inset-0 overflow-hidden bg-glacier-900">
      <AnimatePresence initial={false}>
        <motion.video
          key={v.uzak}
          ref={ref}
          className="absolute inset-0 size-full object-cover"
          poster={v.poster}
          autoPlay={!az}
          muted
          loop
          playsInline
          preload="auto"
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.4, ease: 'easeInOut' }}
          aria-hidden
        >
          {/* Local copy only if it was downloaded (npm run media:download), then the online file */}
          {yerelVar(v.yerel) && <source src={v.yerel} type="video/mp4" />}
          <source src={v.uzak} type="video/mp4" />
        </motion.video>
      </AnimatePresence>
      {/* Light, readable overlay — darker only at the bottom-left where the text is */}
      {sade ? (
        <>
          {/* Only a thin shade at the top (menu) and bottom (controls) */}
          <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-glacier-950/55 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-glacier-950/60 to-transparent" />
        </>
      ) : (
        <>
          <div className="absolute inset-0 bg-gradient-to-t from-glacier-950/80 via-glacier-950/25 to-glacier-950/10" />
          <div className="absolute inset-0 bg-gradient-to-r from-glacier-950/55 via-transparent to-transparent" />
        </>
      )}

      {/* Controls */}
      <div className={`absolute left-1/2 z-10 flex -translate-x-1/2 items-center gap-3 ${sade ? 'bottom-24' : 'bottom-6'}`}>
        <div className="flex items-center gap-2" role="tablist" aria-label="Tanıtım videoları">
          {videolar.map((x, k) => (
            <button
              key={x.uzak}
              role="tab"
              aria-selected={k === i}
              aria-label={x.baslik}
              onClick={() => setI(k)}
              className="group relative grid h-6 place-items-center"
            >
              <span className={`block h-1.5 overflow-hidden rounded-full bg-white/40 transition-all ${k === i ? 'w-10' : 'w-4 group-hover:bg-white/70'}`}>
                {k === i && !durdu && !az && <motion.span key={`p${i}`} className="block h-full bg-racing-500" initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: sure / 1000, ease: 'linear' }} />}
                {k === i && (durdu || az) && <span className="block h-full w-full bg-racing-500" />}
              </span>
            </button>
          ))}
        </div>
        <button onClick={() => setDurdu((d) => !d)} className="grid size-9 place-items-center rounded-full bg-white/15 text-white ring-1 ring-white/30 backdrop-blur hover:bg-white/25" aria-label={durdu ? 'Videoyu oynat' : 'Videoyu durdur'}>
          {durdu ? <Play className="size-4" /> : <Pause className="size-4" />}
        </button>
      </div>
    </div>
  )
}
