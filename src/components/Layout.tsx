import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate, useOutlet } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { LogOut, Menu, ShieldCheck, UserRound, X } from './ikon'
import { ROL_ADI } from '../lib/api'
import { useApp } from '../lib/store'
import { btn } from './ui'

export function Logo({ acik = true }: { acik?: boolean }) {
  return (
    <Link to="/" className="group flex items-center gap-2.5" aria-label="BaruLab ana sayfa">
      <span className={`grid size-10 place-items-center rounded-full font-display text-[22px] italic transition group-hover:rotate-[-8deg] ${acik ? 'bg-white/10 text-racing-200' : 'bg-polar-50/60 text-accent'}`} style={{ boxShadow: 'inset 0 0 0 1.5px #C9A27E' }} aria-hidden>
        B
      </span>
      <span className="leading-tight">
        <span className={`block text-[17px] font-semibold tracking-tight ${acik ? 'text-white' : 'text-glacier-900'}`}>BaruLab</span>
        <span className={`block text-[11px] ${acik ? 'text-polar-200' : 'text-mist-500'}`}>Bartın Üniversitesi Laboratuvarları</span>
      </span>
    </Link>
  )
}

/** Page transition: content slides up slightly and comes into focus. */
function SayfaGecisi() {
  const yer = useLocation()
  const icerik = useOutlet()
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={yer.pathname}
        initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
        // transitionEnd clears filter/transform so `position: fixed` inside pages stays fixed to the screen
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)', transitionEnd: { filter: 'none', transform: 'none' } }}
        exit={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      >
        {icerik}
      </motion.div>
    </AnimatePresence>
  )
}

const TAM_EKRAN = ['/giris', '/kayit', '/dogrula', '/sifremi-unuttum', '/sifre-sifirla']

export default function Layout() {
  const { kullanici, cikis } = useApp()
  const [acik, setAcik] = useState(false)
  const [kaydi, setKaydi] = useState(false)
  const nav = useNavigate()
  const yer = useLocation()
  const tamEkran = TAM_EKRAN.includes(yer.pathname)
  /** Pages whose top is a full-bleed video/photo: the header floats over it */
  const sinema = yer.pathname === '/' || /^\/laboratuvarlar\/[^/]+$/.test(yer.pathname)
  const yuzen = tamEkran || sinema
  /** Transparent header with white text (over the media), white header once scrolled */
  const seffaf = yuzen && !kaydi && !acik
  /** White text only over the dark photos of the sign-in pages; the cinematic pages are light */
  const beyaz = seffaf && tamEkran

  useEffect(() => {
    const f = () => setKaydi(window.scrollY > 40)
    f()
    window.addEventListener('scroll', f, { passive: true })
    return () => window.removeEventListener('scroll', f)
  }, [yer.pathname])

  const linkler = [
    { to: '/', ad: 'Ana Sayfa', end: true },
    { to: '/laboratuvarlar', ad: 'Laboratuvarlar' },
    ...(!kullanici || kullanici.role === 'STUDENT' ? [{ to: '/talep', ad: 'Kullanım Talebi' }] : []),
    ...(kullanici?.role === 'STUDENT' ? [{ to: '/panel', ad: 'Taleplerim' }] : []),
    ...(kullanici && kullanici.role !== 'STUDENT' ? [{ to: '/yonetim', ad: 'Yönetim' }] : []),
  ]

  const navCls = ({ isActive }: { isActive: boolean }) =>
    `relative rounded-lg px-3 py-2 text-sm font-medium transition ${
      beyaz ? (isActive ? 'text-white' : 'text-white/80 hover:text-white') : isActive ? 'text-glacier-900' : 'text-mist-600 hover:text-glacier-900'
    }`

  const cikisYap = async () => {
    await cikis()
    setAcik(false)
    nav('/')
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#icerik" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">
        İçeriğe geç
      </a>
      <header
        className={`${yuzen ? 'fixed inset-x-0 top-0' : 'sticky top-0'} z-40 border-b transition-[background-color,border-color,box-shadow] duration-300 ${
          seffaf ? (beyaz ? 'border-transparent bg-gradient-to-b from-black/35 to-transparent' : 'border-transparent bg-transparent') : 'border-glacier-900/5 bg-polar-50/75 shadow-sm shadow-glacier-900/5 backdrop-blur-xl'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo acik={beyaz} />
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Ana menü">
            {linkler.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={navCls}>
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="nav-aktif"
                        className={`absolute inset-0 -z-10 rounded-lg ${beyaz ? 'bg-white/15 ring-1 ring-white/20' : 'bg-glacier-50 ring-1 ring-glacier-100'}`}
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      />
                    )}
                    {l.ad}
                    {isActive && <span className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full bg-racing-500" />}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
          <div className="hidden items-center gap-2 lg:flex">
            {kullanici ? (
              <>
                <div className={`flex items-center gap-2 rounded-xl px-3 py-1.5 ring-1 ${beyaz ? 'bg-white/10 ring-white/20' : 'bg-polar-100 ring-mist-200'}`}>
                  <UserRound className={`size-4 ${beyaz ? 'text-white' : 'text-racing-500'}`} aria-hidden />
                  <div className="leading-tight">
                    <p className={`text-xs font-semibold ${beyaz ? 'text-white' : 'text-glacier-900'}`}>{kullanici.fullName}</p>
                    <p className={`text-[10px] ${beyaz ? 'text-white/70' : 'text-mist-500'}`}>{ROL_ADI[kullanici.role]}</p>
                  </div>
                </div>
                <button className={`grid size-10 place-items-center rounded-lg ${beyaz ? 'text-white hover:bg-white/15' : 'text-mist-600 hover:bg-mist-100 hover:text-glacier-900'}`} onClick={cikisYap} aria-label="Çıkış yap" title="Çıkış yap">
                  <LogOut className="size-5" />
                </button>
              </>
            ) : (
              <>
                <Link to="/giris" className={`rounded-lg px-3 py-2 text-sm font-medium ${beyaz ? 'text-white hover:bg-white/10' : 'text-glacier-800 hover:bg-glacier-50'}`}>
                  Giriş Yap
                </Link>
                <Link to="/kayit" className={`${btn.accent} py-2`}>
                  Kayıt Ol
                </Link>
              </>
            )}
          </div>
          <button className={`grid size-10 place-items-center rounded-lg lg:hidden ${beyaz ? 'text-white' : 'text-glacier-900'}`} onClick={() => setAcik((a) => !a)} aria-label="Menüyü aç/kapat" aria-expanded={acik}>
            {acik ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
        <AnimatePresence>
          {acik && (
            <motion.nav
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-mist-200 bg-white px-4 lg:hidden"
              aria-label="Mobil menü"
            >
              <div className="flex flex-col gap-1 py-3">
                {linkler.map((l) => (
                  <NavLink key={l.to} to={l.to} end={l.end} className={navCls} onClick={() => setAcik(false)}>
                    {l.ad}
                  </NavLink>
                ))}
                {kullanici ? (
                  <button className="mt-2 min-h-11 text-left text-sm font-semibold text-racing-600" onClick={cikisYap}>
                    Çıkış yap
                  </button>
                ) : (
                  <div className="mt-2 flex gap-2">
                    <Link to="/giris" className={btn.outline} onClick={() => setAcik(false)}>Giriş Yap</Link>
                    <Link to="/kayit" className={btn.accent} onClick={() => setAcik(false)}>Kayıt Ol</Link>
                  </div>
                )}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <main id="icerik" className="flex-1">
        <SayfaGecisi />
      </main>

      {!tamEkran && (
        <footer className="relative overflow-hidden bg-glacier-950 text-polar-200">
          <div className="absolute -right-24 -top-24 size-72 rounded-full bg-racing-500/10 blur-3xl" aria-hidden />
          <div className="relative mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3">
            <div>
              <Logo />
              <p className="mt-3 text-sm text-polar-300">
                Mühendislik ve Fen fakültelerindeki öğrenci laboratuvarlarının tanıtımı ve güvenli kullanım talebi sistemi.
              </p>
            </div>
            <div className="text-sm">
              <p className="font-semibold text-white">Bağlantılar</p>
              <ul className="mt-3 space-y-2">
                <li><Link className="hover:text-racing-300" to="/laboratuvarlar">Laboratuvarlar</Link></li>
                <li><Link className="hover:text-racing-300" to="/talep">Kullanım Talebi Oluştur</Link></li>
                <li><Link className="hover:text-racing-300" to="/kvkk">KVKK Aydınlatma Metni</Link></li>
                <li><Link className="hover:text-racing-300" to="/guvenlik">Güvenlik rehberi</Link></li>
                <li><a className="hover:text-racing-300" href="https://www.bartin.edu.tr/" target="_blank" rel="noopener noreferrer">Bartın Üniversitesi</a></li>
              </ul>
            </div>
            <div className="text-sm">
              <p className="flex items-center gap-2 font-semibold text-white">
                <ShieldCheck className="size-4 text-racing-400" aria-hidden /> Güvenlik
              </p>
              <p className="mt-3 text-polar-300">
                Tüm bağlantılar HTTPS ile şifrelenir. Şüpheli bir durum fark ederseniz sistem yöneticisine bildiriniz.
              </p>
            </div>
          </div>
          <div className="relative border-t border-white/10">
            <p className="mx-auto max-w-7xl px-4 py-4 text-xs text-polar-400 sm:px-6">
              Bu sistem, Siber Güvenlik dersi kapsamında geliştirilen bir öğrenci projesidir; Bartın Üniversitesi'nin resmî web sitesi değildir.
              Laboratuvar bilgileri ve laboratuvar sayfalarındaki fotoğraflar üniversitenin kamuya açık kaynaklarından derlenmiştir.
              Ana sayfa videoları Bartın Üniversitesi görüntüleridir; diğer videolar <a className="underline hover:text-racing-300" href="https://www.pexels.com/license/" target="_blank" rel="noopener noreferrer">Pexels</a>,
              arka plan fotoğrafları <a className="underline hover:text-racing-300" href="https://unsplash.com/license" target="_blank" rel="noopener noreferrer">Unsplash</a> lisansıyla kullanılmıştır ve temsilîdir.
            </p>
          </div>
        </footer>
      )}
    </div>
  )
}
