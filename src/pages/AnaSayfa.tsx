import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { FileLock2, KeyRound, ScrollText, Search, ShieldCheck, Timer } from '../components/ikon'
import { LABORATUVARLAR, labBul } from '../data/labs'
import LabVitrin from '../components/LabVitrin'
import { useAzHareket } from '../components/boyut'
import { BolumRayi, Imza, K, Kaligrafi, KaydirIpucu, Muhur, Rezerv, Sis, Kum, useBolumler } from '../components/sinema'

// Showcase order: every lab, the computer lab first
const SIRALI = [labBul('bilgisayar')!, ...LABORATUVARLAR.filter((l) => l.id !== 'bilgisayar')]

/** Background scenes: Bartın University's own footage */
const SAHNELER = [
  { src: '/video/kampus.mp4', poster: '/video/kampus-poster.jpg', ad: 'Kutlubey Yerleşkesi', alt: 'Bartın Üniversitesi · havadan' },
  { src: '/video/bilgisayar.mp4', poster: '/video/bilgisayar-poster.jpg', ad: 'Bilgisayar laboratuvarı', alt: 'Sessiz, düzenli, hazır' },
  { src: '/video/kimya.mp4', poster: '/video/kimya-poster.jpg', ad: 'Kimya laboratuvarı', alt: 'Mikroskop başında bir deney', konum: '35% 50%' },
]

const BOLUMLER = [
  { id: 'varis', ad: 'Varış' },
  { id: 'kesif', ad: 'Keşif' },
  { id: 'inceleme', ad: 'İnceleme' },
  { id: 'talep-kurallari', ad: 'Talep' },
  { id: 'vitrin', ad: 'Vitrin' },
  { id: 'gecit', ad: 'Üç adım' },
  { id: 'guvenlik', ad: 'Güvenlik' },
]
/** Which scene each chapter brings (arrival plays all of them in a row) */
const BOLUM_SAHNE: Record<number, number> = { 1: 1, 2: 2, 3: 0, 5: 1, 6: 0 }
/** Tint over the footage per chapter */
const YIKAMA = ['#FBFDFE', '#CFE6F3', '#E9D6C2', '#FBFDFE', '#E9D6C2', '#CFE6F3', '#CFE6F3']

export default function AnaSayfa() {
  const az = useAzHareket()
  const refs = useRef(BOLUMLER.map(() => ({ current: null as HTMLElement | null }))).current
  const aktif = useBolumler(refs)
  const [secili, setSecili] = useState(0)
  const [sahne, setSahne] = useState(0)
  const [yakin, setYakin] = useState(false)
  const [kaydi, setKaydi] = useState(false)
  const videolar = useRef<(HTMLVideoElement | null)[]>([])
  const cubuklar = useRef<(HTMLSpanElement | null)[]>([])
  const kayan = useRef<HTMLDivElement>(null)
  const [muhur, setMuhur] = useState(false)

  // Loading seal: once per session, finishes when the first video can play
  const [yuzde, setYuzde] = useState(() => (sessionStorageOku() ? 100 : 0))
  const [yuklendi, setYuklendi] = useState(() => sessionStorageOku())
  useEffect(() => {
    if (yuklendi) return
    let hazir = false
    const v = videolar.current[0]
    const bitir = () => { hazir = true }
    v?.addEventListener('canplay', bitir, { once: true })
    if (v && v.readyState >= 3) bitir()
    const t = setTimeout(bitir, 3500)
    const t0 = performance.now()
    let raf = 0
    let son = 0
    const say = (now: number) => {
      son = hazir ? Math.min(100, son + 3) : Math.max(son, Math.min(90, Math.floor((now - t0) / 25)))
      setYuzde(son)
      if (son >= 100) {
        setTimeout(() => setYuklendi(true), 250)
        try { sessionStorage.setItem('baru-yuklendi', '1') } catch { /* private mode */ }
        return
      }
      raf = requestAnimationFrame(say)
    }
    raf = requestAnimationFrame(say)
    return () => { cancelAnimationFrame(raf); clearTimeout(t) }
  }, [yuklendi])

  // Play the active scene from the start, pause the others
  const oynat = useCallback((i: number) => {
    videolar.current.forEach((v, k) => {
      if (!v) return
      if (k === i) {
        try { v.currentTime = 0 } catch { /* not ready */ }
        if (!az) void v.play().catch(() => {})
      } else {
        v.pause()
        const c = cubuklar.current[k]
        if (c) c.style.width = '0%'
      }
    })
    setYakin(false)
    requestAnimationFrame(() => setYakin(true))
  }, [az])
  const sahneSec = useCallback((i: number) => { setSahne(i); oynat(i) }, [oynat])
  useEffect(() => { oynat(0) }, [oynat])

  // Each chapter brings its own scene
  useEffect(() => {
    const h = BOLUM_SAHNE[aktif]
    if (h !== undefined && h !== sahne) sahneSec(h)
    if (aktif >= 5) setMuhur(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aktif])

  // Arrival: scenes in a row; elsewhere the chapter's scene loops
  const aktifRef = useRef(aktif)
  aktifRef.current = aktif
  const bitti = (i: number) => {
    if (i !== sahne) return
    if (aktifRef.current === 0) sahneSec((i + 1) % SAHNELER.length)
    else oynat(i)
  }
  const ilerle = (i: number) => {
    const v = videolar.current[i]
    const c = cubuklar.current[i]
    if (v && c && v.duration) c.style.width = `${((v.currentTime / v.duration) * 100).toFixed(1)}%`
  }

  // Header cue + drifting outline words
  useEffect(() => {
    const f = () => {
      setKaydi(window.scrollY > 40)
      const el = kayan.current
      if (el && !az) el.style.transform = `translate3d(${(-(window.innerHeight - el.getBoundingClientRect().top) * 0.6).toFixed(1)}px,0,0)`
    }
    f()
    window.addEventListener('scroll', f, { passive: true })
    return () => window.removeEventListener('scroll', f)
  }, [az])

  const pencere = aktif === 0 || aktif === 3

  return (
    <div className="relative isolate overflow-x-clip">
      {/* LOADING */}
      {!yuklendi || yuzde < 100 ? (
        <div className={`fixed inset-0 z-[80] grid place-items-center bg-glacier-100 transition-opacity duration-1000 ${yuklendi ? 'pointer-events-none opacity-0' : ''}`} aria-hidden>
          <div className="flex flex-col items-center gap-5">
            <span className="grid size-24 place-items-center rounded-full font-display text-4xl italic text-accent" style={{ boxShadow: 'inset 0 0 0 2px #C9A27E, inset 0 0 0 8px #E3F0F8, inset 0 0 0 9px #C9A27E' }}>B</span>
            <span className="block h-0.5 w-44 bg-glacier-900/10"><span className="block h-full bg-accent" style={{ width: `${yuzde}%` }} /></span>
            <span className="text-[13px] font-medium tracking-[0.2em] text-mist-600 tabular-nums">{String(yuzde).padStart(2, '0')}</span>
          </div>
        </div>
      ) : null}

      {/* STAGE: scene stack · colour wash · mist · vignette */}
      <div className="fixed inset-0 -z-10 overflow-hidden bg-glacier-100" aria-hidden>
        {SAHNELER.map((s, i) => (
          <video
            key={s.src}
            ref={(el) => { videolar.current[i] = el }}
            src={s.src}
            poster={s.poster}
            muted
            playsInline
            preload={i === 0 ? 'auto' : 'metadata'}
            onEnded={() => bitti(i)}
            onTimeUpdate={() => ilerle(i)}
            className="absolute inset-0 size-full object-cover will-change-[transform,opacity] [backface-visibility:hidden]"
            style={{
              objectPosition: s.konum,
              opacity: sahne === i ? 1 : 0,
              transform: `scale(${sahne === i && yakin ? 1 : 1.08})`,
              transition: 'opacity 1.8s cubic-bezier(.2,.78,.22,1), transform 14s linear',
            }}
          />
        ))}
        <div className="absolute inset-0 mix-blend-multiply transition-colors duration-[1400ms]" style={{ background: YIKAMA[aktif], opacity: 0.22 }} />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(251_253_254/0.88)_0%,rgb(251_253_254/0.5)_34%,rgb(238_246_251/0.05)_66%,transparent_100%)] transition-opacity duration-1000" style={{ opacity: pencere && aktif === 3 ? 0.55 : 1 }} />
        <Sis />
        <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_30%_40%,transparent_55%,rgb(207_230_243/0.5)_100%)]" />
      </div>
      <Kum />

      <BolumRayi bolumler={BOLUMLER} aktif={aktif} />

      {/* Scene caption */}
      <div className="cam fixed bottom-6 left-[clamp(18px,4vw,56px)] z-[18] flex items-center gap-3.5 rounded-full py-2.5 pl-2.5 pr-4">
        <span className="flex gap-1.5">
          {SAHNELER.map((s, i) => (
            <button key={s.src} type="button" onClick={() => sahneSec(i)} aria-label={s.ad}
              className="relative block h-1.5 overflow-hidden rounded-full transition-all duration-500"
              style={{ width: i === sahne ? 44 : 14, background: i === sahne ? 'rgb(140 101 68 / 0.25)' : 'rgb(23 52 71 / 0.22)' }}>
              <span ref={(el) => { cubuklar.current[i] = el }} className="absolute inset-y-0 left-0 w-0 bg-accent" />
            </button>
          ))}
        </span>
        <span className="flex flex-col gap-0.5 leading-none">
          <span className="text-xs font-semibold text-ink">{SAHNELER[sahne].ad}</span>
          <span className="text-[11px] font-medium text-mist-600">{SAHNELER[sahne].alt}</span>
        </span>
      </div>

      {/* 1 · ARRIVAL */}
      <section id="varis" ref={(el) => { refs[0].current = el }} className="relative h-dvh min-h-[42rem]">
        <div className="mx-auto flex h-full max-w-[1240px] flex-col justify-center gap-6 px-[clamp(20px,5vw,64px)]">
          <p className="ust-baslik yukselen">Bartın Üniversitesi · Kutlubey Yerleşkesi</p>
          <h1 className="max-w-[820px] text-[clamp(44px,6.4vw,92px)] leading-[1.02] tracking-tight text-ink">
            Laboratuvarı keşfet,
            <br />
            talebini{' '}
            <span className="relative inline-block whitespace-nowrap">
              <Kaligrafi metin="güvenle" className="font-display italic text-accent" />
              <Imza className="absolute -bottom-[0.32em] left-[-4%] h-[0.62em] w-[108%]" />
            </span>{' '}
            ilet.
          </h1>
          <p className="max-w-[520px] text-lg leading-relaxed text-mist-700" style={{ animation: 'glifGir 1.2s .6s both' }}>
            Mühendislik ve Fen fakültelerinin {LABORATUVARLAR.length} laboratuvarı tek yerde: cihazları inceleyin, uygun saati seçin, sorumlu onayını anlık takip edin.
          </p>
          <div className="flex flex-wrap items-center gap-3.5" style={{ animation: 'glifGir 1.2s .8s both' }}>
            <Rezerv to="/talep" buyuk>Kullanım talebi oluştur</Rezerv>
            <a href="#vitrin" className="hayalet bg-polar-50/50">Laboratuvarları gör</a>
          </div>
        </div>
        <KaydirIpucu href="#kesif" gizli={kaydi} />
      </section>

      {/* drifting outline words */}
      <div aria-hidden className="pointer-events-none overflow-hidden py-5">
        <div ref={kayan} className="whitespace-nowrap font-display text-[clamp(64px,9vw,140px)] italic leading-none text-transparent will-change-transform" style={{ WebkitTextStroke: '1.2px rgb(23 52 71 / 0.35)' }}>
          Bartın · Kutlubey · Laboratuvar · Güven · Bilim · Bartın · Kutlubey · Laboratuvar · Güven · Bilim
        </div>
      </div>

      {/* 2 · DISCOVERY */}
      <Bolum id="kesif" r={(el) => { refs[1].current = el }} yukseklik="170vh">
        <div className="cam max-w-[540px] rounded-[28px] p-[clamp(26px,3vw,40px)]">
          <p className="ust-baslik ac" style={{ '--i': 0 } as CSSProperties}>Bölüm I — Keşif</p>
          <h2 className="mt-4 text-[clamp(36px,4.2vw,58px)] leading-[1.06]" style={{ '--n': 4 } as CSSProperties}>
            <K i={0}>Her</K> <K i={1}>laboratuvar,</K>
            <br />
            <K i={2} em>kendi</K> <K i={3} em>sayfasında.</K>
          </h2>
          <p className="ac mt-4 text-[17px] leading-relaxed text-mist-700" style={{ '--i': 2 } as CSSProperties}>
            Bilgisayardan mikrobiyolojiye, imalattan zemin mekaniğine kadar her laboratuvarın açıklaması, kapasitesi ve cihazları tek sayfada.
          </p>
          <div className="ac mt-4 flex flex-wrap gap-2" style={{ '--i': 3 } as CSSProperties}>
            <span className="rounded-full bg-polar-50/80 px-3.5 py-2 text-[13px] font-medium">Mühendislik, Mimarlık ve Tasarım</span>
            <span className="rounded-full bg-polar-50/80 px-3.5 py-2 text-[13px] font-medium">Fen Fakültesi</span>
          </div>
        </div>
      </Bolum>

      {/* 3 · INSPECTION */}
      <Bolum id="inceleme" r={(el) => { refs[2].current = el }} yukseklik="170vh">
        <div className="cam max-w-[560px] rounded-[28px] p-[clamp(26px,3vw,40px)]">
          <p className="ust-baslik ac" style={{ '--i': 0 } as CSSProperties}>Bölüm II — İnceleme</p>
          <h2 className="mt-4 text-[clamp(36px,4.2vw,58px)] leading-[1.06]" style={{ '--n': 5 } as CSSProperties}>
            <K i={0}>Cihazdan</K> <K i={1}>cihaza</K>
            <br />
            <K i={2} em>sakin</K> <K i={3} em>bir</K> <K i={4} em>rota.</K>
          </h2>
          <Rota acik={aktif >= 2} />
          <div className="ac mt-2 grid grid-cols-3 gap-3" style={{ '--i': 3 } as CSSProperties}>
            {[['6', 'bölüm'], [String(LABORATUVARLAR.length), 'laboratuvar'], ['217', 'cihaz ve deney seti']].map(([a, b], i) => (
              <div key={b} className="flex flex-col gap-1">
                <span className={`font-display text-[40px] leading-none ${i === 2 ? 'text-accent' : ''}`}>{a}</span>
                <span className="text-[13px] font-medium text-mist-700">{b}</span>
              </div>
            ))}
          </div>
          <p className="ac mt-4 text-base leading-relaxed text-mist-700" style={{ '--i': 4 } as CSSProperties}>
            Arızalı cihazlar ayrıca işaretlenir; talep yalnızca kullanılabilir cihazlar için açılır.
          </p>
        </div>
      </Bolum>

      {/* 4 · REQUEST RULES (window onto the campus) */}
      <Bolum id="talep-kurallari" r={(el) => { refs[3].current = el }} yukseklik="150vh">
        <div className="flex flex-col gap-6">
          <p className="ust-baslik ac" style={{ '--i': 0 } as CSSProperties}>Bölüm III — Talep</p>
          <h2 className="max-w-[680px] text-[clamp(36px,4.6vw,64px)] leading-[1.05] [text-shadow:0_1px_24px_rgb(251_253_254/0.8)]" style={{ '--n': 5 } as CSSProperties}>
            <K i={0}>Saati</K> <K i={1}>seçin,</K>
            <br />
            <K i={2} em>gerisini</K> <K i={3} em>sistem</K> <K i={4} em>hatırlar.</K>
          </h2>
          <div className="flex max-w-[680px] flex-wrap gap-3">
            {['Hafta içi 08:30–17:00', 'En fazla 4 saat', 'PDF belge · en fazla 5 MB'].map((t, i) => (
              <span key={t} className="cam ac rounded-full px-[18px] py-3 text-sm font-medium" style={{ '--i': 2 + i * 0.5 } as CSSProperties}>{t}</span>
            ))}
            <span className="ac rounded-full bg-ink px-[18px] py-3 text-sm font-medium text-polar-50" style={{ '--i': 3.5 } as CSSProperties}>Sorumlu onayı</span>
          </div>
        </div>
      </Bolum>

      {/* 5 · SHOWCASE (unchanged) */}
      <div id="vitrin" ref={(el) => { refs[4].current = el }}>
        <LabVitrin labs={SIRALI} secili={secili} setSecili={setSecili} />
      </div>

      {/* 6 · THREE STEPS, each with a small picture of the real screen */}
      <section id="gecit" ref={(el) => { refs[5].current = el }} className="relative py-[140px]">
        <div className="relative mx-auto max-w-[1240px] px-[clamp(20px,5vw,64px)]">
          <Muhur acik={muhur} className="absolute -top-16 right-[clamp(20px,5vw,64px)]" />
          <div className="cam mb-9 inline-flex flex-col gap-3.5 rounded-3xl px-7 py-5">
            <p className="ust-baslik ac" style={{ '--i': 0 } as CSSProperties}>Bölüm V — Üç adım</p>
            <h2 className="text-[clamp(36px,4.4vw,60px)] leading-[1.05]" style={{ '--n': 4 } as CSSProperties}>
              <K i={0}>Kayıttan</K> <K i={1}>onaya</K> <K i={2} em>üç</K> <K i={3} em>adım.</K>
            </h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            <Adim i={1} no="01" baslik="Hesabınızı açın" aciklama="Öğrenci numaranız@ogrenci.bartin.edu.tr adresiyle kayıt olun ve e-postanızı doğrulayın." to="/kayit"><EkranKayit /></Adim>
            <Adim i={1.6} no="02" baslik="Laboratuvarı seçin" aciklama="Cihazı, tarihi ve saati seçin; amacınızı yazın, gerekirse PDF ekleyin." to="/talep"><EkranTalep /></Adim>
            <Adim i={2.2} no="03" baslik="Onayı takip edin" aciklama="Laboratuvar sorumlusu onaylar veya reddeder; durumu panelinizden izlersiniz." to="/panel"><EkranTakip /></Adim>
          </div>
          <p className="mt-4 inline-block rounded-lg bg-polar-50/70 px-3 py-1.5 text-xs text-mist-700">Adımlardaki ekranlar örnek verilerle çizilmiştir.</p>
        </div>
      </section>

      {/* 7 · SECURITY (course requirement) */}
      <section id="guvenlik" ref={(el) => { refs[6].current = el }} className="relative pb-[140px]">
        <div className="mx-auto max-w-[1240px] px-[clamp(20px,5vw,64px)]">
          <div className="grid gap-10 rounded-[32px] bg-ink/90 p-[clamp(28px,5vw,64px)] text-polar-50 backdrop-blur-md lg:grid-cols-[1fr_1.3fr] lg:items-center">
            <div className="flex flex-col gap-5">
              <p className="ust-baslik text-racing-200">Güvenlik</p>
              <h2 className="text-[clamp(32px,3.8vw,50px)] leading-[1.08]" style={{ '--n': 5 } as CSSProperties}>
                <K i={0}>Verileriniz</K> <K i={1}>katmanlı</K> <K i={2} em>güvenlikle</K> <K i={3} em>korunur.</K>
              </h2>
              <p className="text-polar-200">Sistem OWASP Top 10 risklerine karşı tasarlandı; kişisel verileriniz 6698 sayılı KVKK kapsamında işlenir.</p>
              <Rezerv to="/talep" className="self-start">Talep oluştur</Rezerv>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { i: KeyRound, b: 'Güçlü kimlik doğrulama', a: 'Argon2id şifre özeti, 2FA, 5 hatalı denemede geçici kilit.' },
                { i: ShieldCheck, b: 'Rol tabanlı yetki', a: 'Sorumlular yalnızca kendi laboratuvarlarının taleplerini görür.' },
                { i: FileLock2, b: 'Güvenli dosya yükleme', a: 'Yalnızca PDF, 5 MB sınırı ve dosya imzası kontrolü.' },
                { i: ScrollText, b: 'Zincirli denetim kaydı', a: 'Giriş, yetki ve veri değişiklikleri değiştirilemez kayda yazılır.' },
                { i: Timer, b: 'Oturum yönetimi', a: '15 dk hareketsizlikte otomatik çıkış, HttpOnly çerez.' },
                { i: Search, b: 'Girdi doğrulama', a: 'Tüm alanlar istemci ve sunucuda şema ile doğrulanır.' },
              ].map(({ i: I, b, a }) => (
                <div key={b} className="flex gap-3 rounded-2xl bg-white/5 p-4 ring-1 ring-white/10 transition hover:bg-white/10">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-racing-400/15 ring-1 ring-racing-300/30"><I className="size-4 text-racing-200" aria-hidden /></span>
                  <div>
                    <p className="text-sm font-semibold">{b}</p>
                    <p className="mt-0.5 text-xs text-polar-300">{a}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

function sessionStorageOku() {
  try { return sessionStorage.getItem('baru-yuklendi') === '1' } catch { return false }
}

/** A tall chapter: its copy stays in the middle of the screen while the video plays behind */
function Bolum({ id, r, yukseklik, children }: { id: string; r: (el: HTMLElement | null) => void; yukseklik: string; children: ReactNode }) {
  return (
    <section id={id} ref={r} className="relative" style={{ height: yukseklik }}>
      <div className="sticky top-0 mx-auto flex h-dvh max-w-[1240px] items-center px-[clamp(20px,5vw,64px)]">{children}</div>
    </section>
  )
}

/** The "route" line with three stops */
function Rota({ acik }: { acik: boolean }) {
  const yumusak = 'cubic-bezier(.2,.78,.22,1)'
  return (
    <svg viewBox="0 0 420 100" role="img" aria-label="6 bölüm, 14 laboratuvar, 217 cihaz" className="mt-4 w-full max-w-[460px] overflow-visible">
      <path d="M7 87C74 78 108 91 158 66c48-24 86-14 123-34 36-19 72-18 132-25" fill="none" stroke="#4E6D88" strokeWidth="2.4" strokeLinecap="round"
        style={{ strokeDasharray: 900, strokeDashoffset: acik ? 0 : 900, transition: `stroke-dashoffset 2.2s ${yumusak}` }} />
      {[[158, 66, 0.2], [281, 32, 0.7], [413, 7, 1.3]].map(([x, y, d], i) => (
        <circle key={i} cx={x} cy={y} r="7" fill={i === 2 ? '#8C6544' : '#FBFDFE'} stroke="#8C6544" strokeWidth="2"
          style={{ transformBox: 'fill-box', transformOrigin: 'center', opacity: acik ? 1 : 0, transform: acik ? 'scale(1)' : 'scale(.3)', transition: `all .7s ${yumusak} ${d}s` }} />
      ))}
    </svg>
  )
}

function Adim({ i, no, baslik, aciklama, to, children }: { i: number; no: string; baslik: string; aciklama: string; to: string; children: ReactNode }) {
  return (
    <Link to={to} className="gecit cam ac flex flex-col gap-4 rounded-[26px] px-4 pb-6 pt-4 text-ink transition duration-500 hover:-translate-y-1.5" style={{ '--i': i } as CSSProperties}>
      <div className="ekran h-[280px] rounded-[18px] p-5 shadow-[inset_0_0_0_1px_rgb(23_52_71/0.08)]">{children}</div>
      <span className="px-1 font-display text-lg italic text-accent">{no}</span>
      <span className="px-1 font-display text-[28px] leading-tight">{baslik}</span>
      <span className="px-1 text-[15px] leading-relaxed text-mist-700">{aciklama}</span>
    </Link>
  )
}

function Tik() {
  return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden><path d="M5 12l5 5L20 7" /></svg>
}

function EkranKayit() {
  return (
    <div className="flex h-full flex-col gap-3 bg-gradient-to-br from-polar-50 to-glacier-100 -m-5 p-5 rounded-[18px]">
      <span className="text-[11px] font-semibold tracking-[0.06em] text-accent">ÖĞRENCİ HESABI OLUŞTUR</span>
      <span className="text-xs font-medium text-mist-600">Öğrenci e-postası</span>
      <span className="flex h-10 items-center rounded-[10px] bg-polar-50 px-3 text-[13px] font-medium shadow-[inset_0_0_0_1.5px_#C9A27E]">
        <span className="yazan">23010101005@ogrenci.bartin.edu.tr</span><span className="imlec" />
      </span>
      <span className="flex items-center gap-2 text-xs font-medium text-mist-600">
        <span className="grid size-[18px] place-items-center rounded-full bg-glacier-100 text-[11px] font-bold text-glacier-600">i</span>
        Öğrenci no: 23010101005 · e-postadan alınır
      </span>
      <span className="mt-auto flex items-center gap-2.5 rounded-[10px] bg-glacier-600 px-3 py-2.5 text-[13px] font-semibold text-polar-50"><Tik /> E-posta doğrulandı</span>
    </div>
  )
}

function EkranTalep() {
  return (
    <div className="-m-5 flex h-full flex-col gap-3 rounded-[18px] bg-gradient-to-br from-polar-50 to-racing-100 p-5">
      <span className="self-start rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-polar-50">Bilgisayar Laboratuvarı</span>
      <span className="flex justify-between text-xs font-semibold text-mist-600"><span>Kasım 2026</span><span>Hafta içi</span></span>
      <span className="grid grid-cols-5 gap-1.5 text-center text-[13px] font-semibold">
        {['23', '24', '25', '26', '27'].map((g) => (
          <span key={g} className={`rounded-lg py-2 ${g === '26' ? 'nabiz-kum bg-racing-400 text-ink' : g === '23' ? 'bg-polar-50 text-mist-400' : 'bg-polar-50'}`}>{g}</span>
        ))}
      </span>
      <span className="flex flex-wrap gap-1.5 text-xs font-semibold">
        <span className="rounded-lg bg-polar-50 px-2.5 py-2 text-mist-600">09:00–10:30</span>
        <span className="rounded-lg bg-glacier-600 px-2.5 py-2 text-polar-50">13:30–15:00</span>
        <span className="rounded-lg bg-polar-50 px-2.5 py-2 text-mist-600">15:30–17:00</span>
      </span>
      <span className="mt-auto flex items-center justify-between text-xs font-medium text-mist-600">
        <span>3 kişi · Ders uygulaması</span>
        <span className="rounded-md bg-polar-50 px-2 py-1.5 shadow-[inset_0_0_0_1px_rgb(23_52_71/0.12)]">PDF · 1</span>
      </span>
    </div>
  )
}

function EkranTakip() {
  return (
    <div className="-m-5 flex h-full flex-col gap-1.5 rounded-[18px] bg-gradient-to-br from-polar-50 to-glacier-100 p-5">
      <span className="text-[11px] font-semibold tracking-[0.06em] text-accent">TALEP #1 · BİLGİSAYAR LAB.</span>
      <span className="mt-2.5 grid grid-cols-[26px_1fr] gap-x-3">
        <span className="grid size-[26px] place-items-center rounded-full bg-glacier-600 text-polar-50"><Tik /></span>
        <span className="flex flex-col gap-0.5"><span className="text-sm font-semibold">Gönderildi</span><span className="text-xs font-medium text-mist-600">23 Kas · 23:49</span></span>
        <span className="mx-auto my-1 block h-[26px] w-0.5 bg-glacier-600" /><span />
        <span className="nabiz-kum grid size-[26px] place-items-center rounded-full bg-racing-400 text-xs font-bold text-ink">•</span>
        <span className="flex flex-col gap-0.5"><span className="text-sm font-semibold">Değerlendirmede</span><span className="text-xs font-medium text-mist-600">Laboratuvar sorumlusu inceliyor</span></span>
        <span className="mx-auto my-1 block h-[26px] w-0.5 overflow-hidden bg-[#C7D6E0]"><span className="onay-cizgi block size-full bg-glacier-600" /></span><span />
        <span className="onay-nokta grid size-[26px] place-items-center rounded-full"><Tik /></span>
        <span className="onay-yazi flex flex-col gap-0.5"><span className="text-sm font-semibold">Onaylandı</span><span className="text-xs font-medium text-mist-600">26 Kas · 13:30–15:00</span></span>
      </span>
    </div>
  )
}
