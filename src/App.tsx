import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom'
import { lazy, Suspense, useEffect, type ReactNode } from 'react'
import { MotionConfig } from 'motion/react'
import { AppProvider } from './lib/store'
import Layout from './components/Layout'
import Korumali from './components/Korumali'
import AnaSayfa from './pages/AnaSayfa'
import Laboratuvarlar from './pages/Laboratuvarlar'
import LabDetay from './pages/LabDetay'
const Talep = lazy(() => import('./pages/Talep'))
const Giris = lazy(() => import('./pages/Giris'))
const Kayit = lazy(() => import('./pages/Kayit'))
const Panel = lazy(() => import('./pages/Panel'))
const Yonetim = lazy(() => import('./pages/Yonetim'))
const Kvkk = lazy(() => import('./pages/Kvkk'))
const GuvenlikRehberi = lazy(() => import('./pages/GuvenlikRehberi'))
const EpostaDogrula = lazy(() => import('./pages/HesapIslemleri').then((m) => ({ default: m.EpostaDogrula })))
const SifreSifirla = lazy(() => import('./pages/HesapIslemleri').then((m) => ({ default: m.SifreSifirla })))
const SifremiUnuttum = lazy(() => import('./pages/HesapIslemleri').then((m) => ({ default: m.SifremiUnuttum })))
import { btn } from './components/ui'

function YukariKaydir() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function Bulunamadi() {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <p className="text-6xl font-bold text-mist-200">404</p>
      <h1 className="mt-2 text-2xl font-bold">Sayfa bulunamadı</h1>
      <Link to="/" className={`${btn.primary} mt-6`}>Ana sayfaya dön</Link>
    </div>
  )
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
    <AppProvider>
      <BrowserRouter>
        <YukariKaydir />
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<AnaSayfa />} />
            <Route path="laboratuvarlar" element={<Laboratuvarlar />} />
            <Route path="laboratuvarlar/:id" element={<LabDetay />} />
            <Route path="talep" element={<Korumali roller={['STUDENT']}><Y><Talep /></Y></Korumali>} />
            <Route path="giris" element={<Y><Giris /></Y>} />
            <Route path="kayit" element={<Y><Kayit /></Y>} />
            <Route path="panel" element={<Korumali roller={['STUDENT']}><Y><Panel /></Y></Korumali>} />
            <Route path="yonetim" element={<Korumali roller={['SUPERVISOR', 'ADMIN', 'AUDITOR']}><Y><Yonetim /></Y></Korumali>} />
            <Route path="dogrula" element={<Y><EpostaDogrula /></Y>} />
            <Route path="sifremi-unuttum" element={<Y><SifremiUnuttum /></Y>} />
            <Route path="sifre-sifirla" element={<Y><SifreSifirla /></Y>} />
            <Route path="kvkk" element={<Y><Kvkk /></Y>} />
            <Route path="guvenlik" element={<Y><GuvenlikRehberi /></Y>} />
            <Route path="*" element={<Bulunamadi />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppProvider>
    </MotionConfig>
  )
}

/** Loading wrapper for pages that are downloaded on demand (smaller first load) */
function Y({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="grid min-h-[60vh] place-items-center"><span className="size-8 animate-spin rounded-full border-2 border-glacier-200 border-t-racing-500" aria-label="Yükleniyor" /></div>}>
      {children}
    </Suspense>
  )
}
