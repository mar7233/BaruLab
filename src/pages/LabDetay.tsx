import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft, ChevronRight, ExternalLink, Search, X } from '../components/ikon'
import { BOLUMLER, bolumAdi, FAKULTELER, labBul, toplamCihaz, type Laboratuvar } from '../data/labs'
import { labGorselleri, MAKINE_GALERI, type Gorsel } from '../data/gorseller'
import { LAB_FOTO, labKapak } from '../data/medya'
import { cihazBilgi } from '../data/cihazBilgi'
import { LabFoto } from '../components/Gorsel'
import { useAzHareket } from '../components/boyut'
import { BolumRayi, Imza, K, Kaligrafi, KaydirIpucu, Kum, Muhur, Rezerv, Say, Sis, useBolumler, useGirince } from '../components/sinema'
import { btn } from '../components/ui'

type Filtre = 'tumu' | 'aktif' | 'arizali'

const BOLUM_LISTE = [
  { id: 'giris', ad: 'Giriş' },
  { id: 'ozet', ad: 'Özet' },
  { id: 'raf', ad: 'Cihazlar' },
  { id: 'kurallar', ad: 'Kurallar' },
  { id: 'iletisim', ad: 'İletişim' },
]

export default function LabDetay() {
  const { id } = useParams()
  const lab = labBul(id ?? '')
  if (!lab)
    return (
      <div className="mx-auto max-w-lg px-4 py-32 text-center">
        <h1 className="text-3xl">Laboratuvar bulunamadı</h1>
        <Link to="/laboratuvarlar" className={`${btn.primary} mt-6`}>Laboratuvarlara dön</Link>
      </div>
    )
  return <Sayfa key={lab.id} lab={lab} />
}

function Sayfa({ lab }: { lab: Laboratuvar }) {
  const az = useAzHareket()
  const refs = useRef(BOLUM_LISTE.map(() => ({ current: null as HTMLElement | null }))).current
  const aktif = useBolumler(refs)
  const [acik, setAcik] = useState(false)
  const kapat = useCallback(() => setAcik(false), [])
  const [kaydi, setKaydi] = useState(false)
  const [ara, setAra] = useState('')
  const [filtre, setFiltre] = useState<Filtre>('tumu')
  const base = useRef<HTMLDivElement>(null)
  const derin = useRef<HTMLDivElement>(null)
  const kBase = useRef<HTMLDivElement>(null)
  const ozet = useGirince<HTMLDivElement>()
  const raf = useGirince<HTMLUListElement>()
  const kural = useGirince<HTMLDivElement>()

  const gercek = useMemo(() => labGorselleri(lab.id), [lab.id])
  const tum: Gorsel[] = useMemo(() => [...gercek, ...(lab.bolumler.includes('MAK') && lab.id !== 'fizik' ? MAKINE_GALERI : [])], [gercek, lab])
  const kisa = lab.ad.replace(/ Laboratuvarı$/, '')
  const arizali = lab.cihazlar.filter((c) => c.durum === 'arizali').length
  const eposta = lab.eposta ?? BOLUMLER.find((b) => lab.bolumler.includes(b.kod) && b.eposta)?.eposta
  const kucuk = (s: string) => s.toLocaleLowerCase('tr-TR')
  const cihazlar = lab.cihazlar.filter((c) => (filtre === 'tumu' || c.durum === filtre) && kucuk(c.ad).includes(kucuk(ara)))

  // Parallax: the depth layer moves faster than the base layer
  useEffect(() => {
    const f = () => {
      setKaydi(window.scrollY > 40)
      if (az) return
      const y = window.scrollY
      if (base.current) base.current.style.transform = `translate3d(0,${(y * 0.18).toFixed(1)}px,0) scale(1.04)`
      if (derin.current) derin.current.style.transform = `translate3d(0,${(y * 0.34).toFixed(1)}px,0) scale(1.08)`
      const k = kBase.current?.parentElement
      if (kBase.current && k) {
        const r = k.getBoundingClientRect()
        kBase.current.style.transform = `translate3d(0,${(-(r.top + r.height / 2 - window.innerHeight / 2) * 0.16).toFixed(1)}px,0) scale(1.04)`
      }
    }
    f()
    window.addEventListener('scroll', f, { passive: true })
    return () => window.removeEventListener('scroll', f)
  }, [az])

  // Hand-written name: smaller for long names
  const isimBoy = kisa.length > 22 ? 'clamp(40px,5.2vw,74px)' : kisa.length > 14 ? 'clamp(48px,6.4vw,96px)' : 'clamp(56px,8vw,124px)'

  const ozetKartlar = [
    { k: 'Cihaz / set', v: toplamCihaz(lab) },
    { k: 'Cihaz türü', v: lab.cihazlar.length },
    { k: 'Arızalı', v: arizali, mavi: true },
    ...(lab.kapasite ? [{ k: 'Kapasite (kişi)', v: lab.kapasite }] : []),
    ...(lab.alan ? [{ k: 'Alan (m²)', v: lab.alan }] : []),
  ].slice(0, 4)

  return (
    <div className="relative isolate overflow-x-clip">
      {/* STAGE: soft sky/ivory field with mist */}
      <div className="fixed inset-0 -z-10 overflow-hidden bg-[linear-gradient(160deg,#FBFDFE_0%,#EEF6FB_45%,#F3EADF_100%)]" aria-hidden>
        <Sis opacity={0.85} />
      </div>
      <Kum />
      <BolumRayi bolumler={BOLUM_LISTE} aktif={aktif} />

      {/* 1 · ARRIVAL */}
      <section id="giris" ref={(el) => { refs[0].current = el }} className="relative isolate h-dvh min-h-[44rem] overflow-hidden">
        <div ref={base} className="absolute inset-x-0 -inset-y-[10%] -z-10 will-change-transform">
          <LabFoto src={labKapak(lab.id, lab.kategori, 1920)} alt="" kategori={lab.kategori} oncelikli className="absolute inset-0" imgClassName="animate-kenburns-hafif" />
        </div>
        {gercek[0] && (
          <div ref={derin} className="absolute inset-x-0 -inset-y-[14%] -z-10 will-change-transform [mask-image:linear-gradient(90deg,transparent_57%,#000_80%)]">
            <LabFoto src={gercek[0].src} alt="" kategori={lab.kategori} className="absolute inset-0" imgClassName="opacity-60" />
          </div>
        )}
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(251_253_254/0.95)_0%,rgb(251_253_254/0.8)_36%,rgb(238_246_251/0.2)_66%,transparent_100%)]" />
        <Sis className="-z-10" />
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(120%_90%_at_30%_40%,transparent_55%,rgb(207_230_243/0.55)_100%)]" />
        <span className="absolute right-4 top-20 rounded-full bg-polar-50/60 px-2.5 py-1 text-[11px] text-mist-700 backdrop-blur">Temsilî görsel · {LAB_FOTO[lab.id]?.kredi ?? 'Unsplash'}</span>

        <div className="mx-auto flex h-full max-w-[1240px] flex-col justify-center gap-5 px-[clamp(20px,5vw,64px)] pt-16">
          <nav aria-label="Konum" className="yukselen flex flex-wrap gap-2 text-[13px] font-medium text-mist-600">
            <Link to="/" className="hover:text-ink">Ana Sayfa</Link><span>/</span>
            <Link to="/laboratuvarlar" className="hover:text-ink">Laboratuvarlar</Link><span>/</span>
            <span className="text-ink" aria-current="page">{kisa}</span>
          </nav>
          <p className="ust-baslik yukselen d1">{FAKULTELER[lab.fakulte]} · {lab.kategori}</p>
          <h1 className="flex flex-col text-ink">
            <span className="relative inline-block self-start leading-[1.05]" style={{ fontSize: isimBoy }}>
              <Kaligrafi metin={kisa} className="font-display italic text-accent" />
              <Imza className="absolute -bottom-[0.28em] right-[-6%] h-[0.5em] w-[46%]" />
            </span>
            <span className="yukselen d2 mt-1 text-[clamp(30px,4vw,56px)] leading-none">Laboratuvarı</span>
          </h1>
          <p className="yukselen d3 max-w-[560px] text-lg leading-relaxed text-mist-700">{lab.aciklama}</p>
          <div className="yukselen d4 flex flex-wrap items-center gap-3.5">
            <Rezerv to={`/talep?lab=${lab.id}`} buyuk>Kullanım talebi oluştur</Rezerv>
            {tum.length > 0 ? (
              <button type="button" onClick={() => setAcik(true)} aria-haspopup="dialog" className="cam inline-flex min-h-12 items-center gap-3 rounded-full py-1.5 pl-1.5 pr-[18px] text-sm font-semibold text-ink transition hover:-translate-y-0.5 hover:shadow-[inset_0_0_0_1.5px_#C9A27E]">
                <span className="grid size-9 place-items-center rounded-full bg-ink text-polar-50"><KameraIkon /></span>
                Laboratuvar fotoğrafları
                <span className="rounded-full bg-racing-400 px-2 py-0.5 text-xs text-ink">{tum.length}</span>
              </button>
            ) : (
              <span className="cam inline-flex min-h-12 items-center gap-2 rounded-full px-4 text-sm text-mist-600"><KameraIkon /> Üniversite fotoğrafı yayımlanmamış</span>
            )}
          </div>
        </div>
        <KaydirIpucu href="#ozet" gizli={kaydi} />
      </section>

      {/* 2 · AT A GLANCE */}
      <section id="ozet" ref={(el) => { refs[1].current = el }} className="relative pb-8 pt-24">
        <div ref={ozet} className="raf mx-auto grid max-w-[1240px] grid-cols-2 gap-3.5 px-[clamp(20px,5vw,64px)] lg:grid-cols-5">
          {ozetKartlar.map((o, i) => (
            <div key={o.k} className="raf-kart cam flex flex-col gap-2 rounded-3xl p-6" style={{ '--d': `${i * 0.08}s` } as CSSProperties}>
              <span className="text-xs font-semibold text-mist-600">{o.k}</span>
              <span className={`font-display text-[58px] leading-none ${o.mavi && o.v === 0 ? 'text-glacier-600' : o.mavi ? 'text-racing-600' : ''}`}><Say hedef={o.v} /></span>
            </div>
          ))}
          <div className="raf-kart col-span-2 flex flex-col justify-between gap-2.5 rounded-3xl bg-ink p-6 text-polar-50 lg:col-span-1" style={{ '--d': '.32s' } as CSSProperties}>
            <span className="text-xs font-semibold text-racing-200">{lab.envanterAdi ? 'Envanter kaydı' : 'Kullanan bölümler'}</span>
            {lab.envanterAdi && <span className="font-display text-[26px] italic leading-tight">{lab.envanterAdi}</span>}
            <span className="text-xs leading-relaxed text-glacier-200">{lab.bolumler.map(bolumAdi).join(' · ')}</span>
            {lab.kisaAd && <span className="text-xs text-glacier-200">Diğer adı: {lab.kisaAd}</span>}
          </div>
        </div>
        {(lab.dersler || lab.deneyler) && (
          <div className="mx-auto mt-6 flex max-w-[1240px] flex-col gap-4 px-[clamp(20px,5vw,64px)]">
            {lab.dersler && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-1 text-xs font-semibold text-accent">İlgili dersler</span>
                {lab.dersler.map((d) => <span key={d} className="cam rounded-full px-3.5 py-2 text-[13px] font-medium">{d}</span>)}
              </div>
            )}
            {lab.deneyler && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-1 text-xs font-semibold text-accent">Yapılabilen deneyler</span>
                {lab.deneyler.map((d) => <span key={d} className="rounded-full bg-polar-50/70 px-3.5 py-2 text-[13px] text-mist-700 ring-1 ring-glacier-900/10">{d}</span>)}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 3 · THE LAB'S SHELF: device cards that flip */}
      <section id="raf" ref={(el) => { refs[2].current = el }} className="relative pb-24 pt-20">
        <div className="mx-auto max-w-[1240px] px-[clamp(20px,5vw,64px)]">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div className="flex flex-col gap-3.5">
              <p className="ust-baslik">Bölüm I — Raf</p>
              <h2 className="text-[clamp(38px,4.6vw,64px)] leading-[1.05]" style={{ '--n': 2 } as CSSProperties}>
                <K i={0}>Laboratuvarın</K> <K i={1} em>rafı</K>
              </h2>
              <p className="max-w-[460px] text-[15px] leading-relaxed text-mist-700">Bir cihazın üzerine gelin: kart döner, ne işe yaradığını söyler ve o cihazla doğrudan talep açabilirsiniz.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div role="group" aria-label="Duruma göre süz" className="flex gap-1.5">
                {([['tumu', `Tümü · ${lab.cihazlar.length}`], ['aktif', 'Kullanılabilir'], ['arizali', `Arızalı · ${arizali}`]] as [Filtre, string][]).map(([k, a]) => (
                  <button key={k} type="button" className="hap" aria-pressed={filtre === k} onClick={() => setFiltre(k)}>{a}</button>
                ))}
              </div>
              {lab.cihazlar.length > 6 && (
                <label className="cam flex min-h-[42px] items-center gap-2 rounded-full px-3.5">
                  <Search className="size-4 text-mist-500" aria-hidden />
                  <span className="sr-only">Cihaz ara</span>
                  <input value={ara} onChange={(e) => setAra(e.target.value.slice(0, 60))} placeholder="Cihaz ara…" maxLength={60} className="w-40 bg-transparent text-base text-ink placeholder:text-mist-400 focus:outline-none" />
                </label>
              )}
            </div>
          </div>

          <ul ref={raf} className="raf mt-9 grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-4">
            {cihazlar.map((c, i) => {
              const b = cihazBilgi(c.ad)
              const ariza = c.durum === 'arizali'
              return (
                <li key={c.ad} className="raf-kart h-[260px]" style={{ '--d': `${Math.min(i, 12) * 0.05}s` } as CSSProperties}>
                  <div className="raf-ic">
                    <div className="yz cam gap-2.5">
                      <div className="flex items-center justify-between">
                        <span className="grid size-[58px] place-items-center rounded-[18px] bg-polar-50/85 text-ink ring-1 ring-racing-400/50">
                          <svg className="ikon" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={b.ikon} /></svg>
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-polar-50/80 px-2.5 py-1.5 text-[11px] font-semibold text-mist-700">
                          <span className={`size-2 rounded-full ${ariza ? 'bg-racing-500' : 'nabiz bg-glacier-600'}`} />
                          {ariza ? 'Arızalı' : 'Kullanılabilir'}
                        </span>
                      </div>
                      <span className="mt-auto font-display text-[46px] italic leading-none text-accent">×{c.adet ?? 1}</span>
                      <span className="text-[17px] font-semibold leading-snug">{c.ad}</span>
                    </div>
                    <div className="yz yz-arka gap-3 bg-ink text-polar-50">
                      <span className="text-[11px] font-semibold tracking-[0.06em] text-racing-200">NE İŞE YARAR?</span>
                      <span className="font-display text-xl leading-tight">{c.ad}</span>
                      <span className="text-sm leading-relaxed text-glacier-200">{b.not ?? 'Ayrıntılı bilgi için laboratuvar sorumlusuyla iletişime geçebilirsiniz.'}</span>
                      {ariza ? (
                        <span className="mt-auto rounded-full bg-white/10 px-4 py-3 text-[13px] text-glacier-200">Arızalı olduğu için talep açılamaz</span>
                      ) : (
                        <Link to={`/talep?lab=${lab.id}&cihaz=${encodeURIComponent(c.ad)}`} className="group/t mt-auto inline-flex min-h-11 items-center justify-between gap-2.5 rounded-full bg-polar-50/10 pl-4 pr-1.5 text-[13px] font-semibold text-polar-50 ring-1 ring-white/20 hover:bg-polar-50/20 hover:text-polar-50">
                          Bu cihazla talep oluştur
                          <span className="grid size-8 place-items-center rounded-full bg-racing-400 text-ink transition group-hover/t:rotate-45"><OkIkon /></span>
                        </Link>
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
          {!cihazlar.length && (
            <p className="cam mt-6 rounded-[22px] p-7 text-center text-[15px] text-mist-700">
              {filtre === 'arizali' && !ara ? 'Bu laboratuvarda arızalı cihaz yok — tüm cihazlar kullanılabilir.' : 'Eşleşen cihaz yok.'}
            </p>
          )}
        </div>
      </section>

      {/* 4 · RULES: a window onto the lab's own photo */}
      <section id="kurallar" ref={(el) => { refs[3].current = el }} className="relative isolate overflow-hidden py-[140px]">
        <div ref={kBase} className="absolute inset-x-0 -inset-y-[12%] -z-20 will-change-transform">
          <LabFoto src={(gercek[1] ?? gercek[0])?.src ?? labKapak(lab.id, lab.kategori, 1920)} alt="" kategori={lab.kategori} className="absolute inset-0" />
        </div>
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(251_253_254/0.94),rgb(251_253_254/0.72)_45%,rgb(238_246_251/0.3))]" />
        <Sis className="-z-10" opacity={0.7} />
        <div className="mx-auto flex max-w-[1240px] flex-col gap-6 px-[clamp(20px,5vw,64px)]">
          <p className="ust-baslik">Bölüm II — Kurallar</p>
          <h2 className="max-w-[700px] text-[clamp(38px,4.6vw,64px)] leading-[1.05]" style={{ '--n': 5 } as CSSProperties}>
            <K i={0}>Saati</K> <K i={1}>seçin,</K>
            <br />
            <K i={2} em>gerisini</K> <K i={3} em>sistem</K> <K i={4} em>hatırlar.</K>
          </h2>
          <div ref={kural} className="raf flex max-w-[780px] flex-wrap gap-3">
            {[<>Hafta içi <b>08:30–17:00</b></>, <>Tek talepte en fazla <b>4 saat</b></>, <>Ek belge yalnızca <b>PDF · 5 MB</b></>, ...(lab.kapasite ? [<>En fazla <b>{lab.kapasite} kişi</b></>] : [])].map((t, i) => (
              <span key={i} className="raf-kart cam rounded-full px-5 py-4 text-[15px] font-medium" style={{ '--d': `${i * 0.1}s` } as CSSProperties}>{t}</span>
            ))}
            <span className="raf-kart rounded-full bg-ink px-5 py-4 text-[15px] font-medium text-polar-50" style={{ '--d': '.4s' } as CSSProperties}>Laboratuvar sorumlusu onaylar</span>
          </div>
        </div>
      </section>

      {/* 5 · CONTACT + CTA */}
      <section id="iletisim" ref={(el) => { refs[4].current = el }} className="relative pb-[120px] pt-[130px]">
        <div className="relative mx-auto max-w-[1240px] px-[clamp(20px,5vw,64px)]">
          <Muhur acik={aktif >= 4} className="absolute -top-[70px] right-[clamp(20px,5vw,64px)]" />
          <div className="grid gap-[clamp(24px,4vw,56px)] lg:grid-cols-[1.25fr_0.75fr]">
            <div className="flex flex-col justify-between gap-5 rounded-[32px] bg-ink/90 p-[clamp(32px,5vw,60px)] text-polar-50">
              <h2 className="text-[clamp(34px,4vw,54px)] leading-[1.08]" style={{ '--n': 3 } as CSSProperties}>
                <K i={0}>Laboratuvar</K> <K i={1}>sizi</K> <em className="k text-racing-200" style={{ '--i': 2 } as CSSProperties}>bekliyor.</em>
              </h2>
              <p className="max-w-[480px] text-base leading-relaxed text-glacier-200">Talebiniz laboratuvar sorumlusuna iletilir; onay durumunu panelinizden takip edersiniz.</p>
              <Rezerv to={`/talep?lab=${lab.id}`} className="self-start">Kullanım talebi oluştur</Rezerv>
            </div>
            <div className="cam flex flex-col justify-center gap-3 rounded-[32px] p-7">
              <span className="ust-baslik">{lab.sorumlu ? 'Laboratuvar sorumlusu' : 'İletişim'}</span>
              {lab.sorumlu && <span className="font-display text-[28px] leading-tight">{lab.sorumlu}</span>}
              {eposta && <a href={`mailto:${eposta}`} className="text-sm font-medium text-mist-700 hover:text-ink">{eposta}</a>}
              <span className="text-sm text-mist-700">{lab.bolumler.map(bolumAdi).join(' · ')}</span>
              <details className="group mt-1 text-[13px]">
                <summary className="cursor-pointer list-none font-medium text-accent">Kaynaklar ({lab.kaynaklar.length}) <span className="inline-block transition group-open:rotate-180">▾</span></summary>
                <ul className="mt-2 space-y-1.5">
                  {lab.kaynaklar.map((k) => (
                    <li key={k}><a href={k} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-1 break-all text-mist-700 hover:text-ink"><ExternalLink className="mt-0.5 size-3 shrink-0" aria-hidden />{new URL(k).hostname}{new URL(k).pathname.slice(0, 36)}</a></li>
                  ))}
                </ul>
              </details>
            </div>
          </div>
          <p className="mt-7 inline-block rounded-lg bg-polar-50/70 px-3 py-1.5 text-xs text-mist-700">
            Kapak görseli temsilîdir; kapsüldeki laboratuvar fotoğrafları Bartın Üniversitesi’nindir. Cihaz açıklamaları genel bilgidir.
          </p>
        </div>
      </section>

      <Galeri acik={acik} kapat={kapat} lab={lab} fotolar={tum} gercekSayi={gercek.length} />
    </div>
  )
}

const KameraIkon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M3 8h4l2-3h6l2 3h4v11H3z" /><circle cx="12" cy="13" r="4" /></svg>
)
const OkIkon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden><path d="M7 17L17 7M9 7h8v8" /></svg>
)

/** The photo capsule: the university's real photos, shown only when opened */
function Galeri({ acik, kapat, lab, fotolar, gercekSayi }: { acik: boolean; kapat: () => void; lab: Laboratuvar; fotolar: Gorsel[]; gercekSayi: number }) {
  const [i, setI] = useState(0)
  const kapatBtn = useRef<HTMLButtonElement>(null)
  const n = fotolar.length
  useEffect(() => {
    if (!acik) return
    setI(0)
    const eski = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    kapatBtn.current?.focus()
    const f = (e: KeyboardEvent) => {
      if (e.key === 'Escape') kapat()
      if (e.key === 'ArrowRight') setI((x) => (x + 1) % n)
      if (e.key === 'ArrowLeft') setI((x) => (x - 1 + n) % n)
    }
    window.addEventListener('keydown', f)
    return () => {
      document.body.style.overflow = eski
      window.removeEventListener('keydown', f)
    }
  }, [acik, n, kapat])
  const f = fotolar[i]
  return createPortal(
    <AnimatePresence>
      {acik && f && (
        <motion.div className="fixed inset-0 z-[70] grid place-items-center bg-ink/55 p-4 backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={kapat}>
          <motion.div role="dialog" aria-modal="true" aria-label={`${lab.ad} — fotoğraflar`} onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.92, y: 24 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 16 }} transition={{ type: 'spring', stiffness: 220, damping: 26 }}
            className="cam w-full max-w-5xl overflow-hidden rounded-[30px] bg-polar-50/90">
            <div className="flex items-center gap-3 px-5 py-4">
              <span className="flex flex-col gap-1">
                <span className="font-display text-[22px] leading-none">{lab.ad}</span>
                <span className="text-xs font-medium text-mist-600">Bartın Üniversitesi fotoğrafları · {i + 1} / {n}</span>
              </span>
              <button ref={kapatBtn} onClick={kapat} className="ml-auto grid size-11 place-items-center rounded-full bg-ink text-polar-50" aria-label="Kapat"><X className="size-5" /></button>
            </div>
            <div className="relative aspect-[4/3] max-h-[62dvh] w-full bg-glacier-100">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={f.src} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
                  <LabFoto src={f.src} alt={f.alt} kategori={lab.kategori} className="absolute inset-0" sigdir oncelikli />
                </motion.div>
              </AnimatePresence>
              {n > 1 && (
                <>
                  <button onClick={() => setI((x) => (x - 1 + n) % n)} className="absolute left-3.5 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-polar-50 text-ink ring-1 ring-racing-500/30" aria-label="Önceki fotoğraf"><ChevronLeft className="size-5" /></button>
                  <button onClick={() => setI((x) => (x + 1) % n)} className="absolute right-3.5 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-polar-50 text-ink ring-1 ring-racing-500/30" aria-label="Sonraki fotoğraf"><ChevronRight className="size-5" /></button>
                </>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-[13px]">
              <span className="text-mist-700">{f.alt}{i >= gercekSayi && ' · Makine Mühendisliği bölüm galerisi'}</span>
              <a href={f.kaynak} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1">Kaynak: {new URL(f.kaynak).hostname} <ExternalLink className="size-3" aria-hidden /></a>
            </div>
            {n > 1 && (
              <div className="flex gap-2 overflow-x-auto px-5 pb-5">
                {fotolar.map((g, k) => (
                  <button key={g.src} onClick={() => setI(k)} aria-label={`Fotoğraf ${k + 1}: ${g.alt}`} aria-current={k === i}
                    className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-xl ring-2 transition ${k === i ? 'ring-accent' : 'ring-transparent opacity-60 hover:opacity-100'}`}>
                    <LabFoto src={g.src} alt="" kategori={lab.kategori} className="absolute inset-0" />
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
