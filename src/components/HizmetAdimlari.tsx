import { useEffect, useState, type MouseEvent } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useSpring } from 'motion/react'
import { ArrowRight, CalendarCheck, CheckCircle2, ClipboardCheck, FlaskConical, UserPlus } from './ikon'
import { useAzHareket } from './boyut'

/**
 * "How BaruLab works" — four interactive frames:
 *  - the active step has a light beam running around its frame and the
 *    progress line fills up to it; steps advance on their own;
 *  - hovering/clicking a step selects it, cards tilt in 3D under the
 *    cursor with a soft spotlight;
 *  - a detail panel below flips in with the selected step's details.
 */
const ADIMLAR = [
  {
    ikon: UserPlus,
    b: 'Hesap oluşturun',
    a: 'Öğrenciler yalnızca öğrenci numarası@ogrenci.bartin.edu.tr adresiyle kayıt olur ve e-postasını doğrular.',
    detay: ['Öğrenci numarası e-postadan otomatik alınır', 'Güçlü şifre kuralları ve KVKK onayı', 'Doğrulama bağlantısı e-postanıza gelir'],
    link: { to: '/kayit', ad: 'Kayıt ol' },
  },
  {
    ikon: FlaskConical,
    b: 'Laboratuvarı inceleyin',
    a: 'Tanıtım, cihaz listesi, kapasite ve gerçek laboratuvar fotoğrafları tek sayfada.',
    detay: ['14 laboratuvar, 2 fakülte', 'Arızalı cihazlar ayrıca işaretli', 'Üniversitenin gerçek fotoğrafları kapsülde'],
    link: { to: '/laboratuvarlar', ad: 'Laboratuvarlara göz at' },
  },
  {
    ikon: CalendarCheck,
    b: 'Talep gönderin',
    a: 'Tarih ve saat seçin, amacınızı yazın; gerekirse PDF belge ekleyin (hafta içi 08:30–17:00, en fazla 4 saat).',
    detay: ['Cihaz, kişi sayısı ve danışman seçimi', 'Yalnızca PDF, en fazla 5 MB, içerik denetimli', 'Aynı saate çakışan talepler engellenir'],
    link: { to: '/talep', ad: 'Talep oluştur' },
  },
  {
    ikon: ClipboardCheck,
    b: 'Onayı takip edin',
    a: 'Laboratuvar sorumlusu talebi onaylar veya reddeder; durumu panelinizden anlık izlersiniz.',
    detay: ['Sorumlu yalnızca kendi laboratuvarını görür', 'Her karar denetim kaydına yazılır', 'Beklemedeki talebi iptal edebilirsiniz'],
    link: { to: '/panel', ad: 'Taleplerim' },
  },
]

export default function HizmetAdimlari() {
  const [aktif, setAktif] = useState(0)
  const [durdu, setDurdu] = useState(false)
  const az = useAzHareket()

  useEffect(() => {
    if (durdu || az) return
    const t = window.setTimeout(() => setAktif((x) => (x + 1) % ADIMLAR.length), 4000)
    return () => window.clearTimeout(t)
  }, [aktif, durdu, az])

  const s = ADIMLAR[aktif]

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6" onMouseLeave={() => setDurdu(false)}>
      <div className="max-w-2xl">
        <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-accent">
          <span className="h-px w-6 bg-racing-500" aria-hidden /> Hizmetler
        </p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-glacier-900 sm:text-4xl">BaruLab nasıl hizmet verir?</h2>
        <p className="mt-3 text-mist-600">Kayıttan onaya kadar her adım tek sistemde, şeffaf ve güvenli şekilde ilerler.</p>
      </div>

      <ol className="relative mt-12 grid gap-5 md:grid-cols-4" role="tablist" aria-label="Hizmet adımları">
        {/* Progress line: grey track + red fill up to the active step */}
        {/* Track runs from the first icon to the last one (columns are 1.25rem apart) */}
        <span className="absolute left-8 top-8 hidden h-1 overflow-hidden rounded-full bg-mist-200 md:block" style={{ width: 'calc(3 * (100% + 1.25rem) / 4)' }} aria-hidden>
          <motion.span
            className="block h-full origin-left rounded-full bg-gradient-to-r from-racing-500 to-racing-400"
            initial={false}
            animate={{ scaleX: aktif / (ADIMLAR.length - 1) }}
            transition={{ type: 'spring', stiffness: 90, damping: 20 }}
          />
        </span>
        {ADIMLAR.map((adim, i) => (
          <AdimKart
            key={adim.b}
            no={i}
            adim={adim}
            aktif={i === aktif}
            gecti={i < aktif}
            sec={() => {
              setAktif(i)
              setDurdu(true)
            }}
            az={az}
            durdu={durdu}
          />
        ))}
      </ol>

      {/* Detail panel for the selected step */}
      <div className="mt-6">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={aktif}
            role="tabpanel"
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: az ? 0 : 0.28, ease: 'easeOut' }}
            className="cerceve relative overflow-hidden rounded-3xl bg-glacier-900 p-6 text-white sm:p-8"
          >
            <div className="grid-bg absolute inset-0 opacity-70" aria-hidden />
            <div className="absolute -right-16 -top-16 size-56 rounded-full bg-racing-500/25 blur-3xl" aria-hidden />
            <div className="relative grid gap-6 md:grid-cols-[auto_1fr_auto] md:items-center">
              <span className="font-display text-6xl font-extrabold text-white/15">0{aktif + 1}</span>
              <div>
                <p className="font-display text-xl font-bold">{s.b}</p>
                <ul className="mt-3 grid gap-2 sm:grid-cols-3">
                  {s.detay.map((d, k) => (
                    <motion.li
                      key={d}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.15 + k * 0.08 }}
                      className="flex items-start gap-2 rounded-xl bg-white/10 px-3 py-2 text-sm ring-1 ring-white/15"
                    >
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-racing-300" aria-hidden /> {d}
                    </motion.li>
                  ))}
                </ul>
              </div>
              <Link to={s.link.to} className="inline-flex items-center justify-center gap-2 rounded-xl bg-racing-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-racing-500/30 transition hover:bg-racing-600">
                {s.link.ad} <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  )
}

function AdimKart({ no, adim, aktif, gecti, sec, az, durdu }: {
  no: number
  adim: (typeof ADIMLAR)[number]
  aktif: boolean
  gecti: boolean
  sec: () => void
  az: boolean
  /** Auto-advance paused (user picked a step): show a full bar */
  durdu: boolean
}) {
  const I = adim.ikon
  // 3D tilt + spotlight that follow the cursor
  const rx = useSpring(useMotionValue(0), { stiffness: 200, damping: 18 })
  const ry = useSpring(useMotionValue(0), { stiffness: 200, damping: 18 })
  const mx = useMotionValue(50)
  const my = useMotionValue(50)
  const isik = useMotionTemplate`radial-gradient(240px circle at ${mx}% ${my}%, rgb(228 0 43 / 0.10), transparent 70%)`

  const hareket = (e: MouseEvent<HTMLButtonElement>) => {
    if (az) return
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    ry.set((x - 0.5) * 14)
    rx.set((0.5 - y) * 12)
    mx.set(x * 100)
    my.set(y * 100)
  }
  const birak = () => {
    rx.set(0)
    ry.set(0)
  }

  return (
    <motion.li
      // Flies in from a slightly different direction for each card
      initial={{ opacity: 0, y: 70, x: (no - 1.5) * 30, rotate: no % 2 ? 5 : -5 }}
      whileInView={{ opacity: 1, y: 0, x: 0, rotate: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ delay: 0.1 + no * 0.12, type: 'spring', stiffness: 80, damping: 14 }}
      className="relative"
      style={{ perspective: 900 }}
    >
      {/* Icon on the progress line */}
      <motion.span
        animate={{ scale: aktif ? 1.12 : 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 16 }}
        className={`relative z-10 grid size-16 place-items-center rounded-2xl text-white shadow-lg ring-4 ring-paper transition-colors duration-500 ${aktif ? 'bg-racing-500 shadow-racing-500/40' : gecti ? 'bg-glacier-700' : 'bg-glacier-900 shadow-glacier-900/20'}`}
      >
        {aktif && !az && <span className="absolute inset-0 animate-ping rounded-2xl bg-racing-500/20 [animation-duration:2s]" aria-hidden />}
        <I className="relative size-7" aria-hidden />
        <span className={`font-display absolute -right-2 -top-2 grid size-7 place-items-center rounded-full text-xs font-bold ${aktif ? 'bg-white text-racing-600' : 'bg-racing-500 text-white'}`}>
          {gecti ? <CheckCircle2 className="size-4" aria-hidden /> : no + 1}
        </span>
      </motion.span>

      {/* Gentle, never-ending float (each card on its own rhythm) */}
      <motion.div
        animate={az ? undefined : { y: [0, -9, 0], rotate: [0, no % 2 ? 0.6 : -0.6, 0] }}
        transition={{ duration: 4.2 + no * 0.6, delay: no * 0.4, repeat: Infinity, ease: 'easeInOut' }}
      >
      <motion.button
        type="button"
        role="tab"
        aria-selected={aktif}
        onClick={sec}
        onMouseEnter={sec}
        onMouseMove={hareket}
        onMouseLeave={birak}
        style={{ rotateX: rx, rotateY: ry, transformStyle: 'preserve-3d' }}
        animate={{ y: aktif ? -6 : 0 }}
        className={`group cerceve mt-5 block w-full rounded-3xl bg-white p-6 text-left transition-shadow duration-300 ${aktif ? 'shadow-2xl shadow-racing-500/15' : 'cerceve-hover shadow-sm ring-1 ring-mist-200 hover:shadow-xl hover:shadow-glacier-950/10'}`}
      >
        <motion.span className="pointer-events-none absolute inset-0 rounded-3xl opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={{ background: isik }} aria-hidden />
        <h3 className={`relative text-lg font-bold transition-colors ${aktif ? 'text-racing-600' : 'text-glacier-900'}`}>{adim.b}</h3>
        <p className="relative mt-2 text-sm text-mist-600">{adim.a}</p>
        {/* Per-card timer bar while it is the active step */}
        <span className="relative mt-4 block h-1 overflow-hidden rounded-full bg-mist-100" aria-hidden>
          {aktif && durdu && <span className="block h-full w-full bg-racing-500" />}
          {aktif && !durdu && <motion.span key={`t${no}`} className="block h-full bg-racing-500" initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: az ? 0 : 4, ease: 'linear' }} />}
          {gecti && <span className="block h-full w-full bg-glacier-300" />}
        </span>
      </motion.button>
      </motion.div>
    </motion.li>
  )
}
