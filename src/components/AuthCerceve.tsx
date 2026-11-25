import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { CheckCircle2, ShieldCheck } from '../components/ikon'
import { ARKA_FOTOLAR, kaynaklar } from '../data/medya'
import { labBul } from '../data/labs'
import { ArkaPlanSlayt } from './Gorsel'
import { KATEGORI_IKON } from './ui'

const YUZEN = ['bilgisayar', 'elektronik', 'mikrobiyoloji']

/**
 * Giriş / kayıt sayfaları için tam ekran çerçeve:
 * hareketli, gölgeli laboratuvar fotoğrafları + cam efektli form kartı.
 */
export default function AuthCerceve({ baslik, alt, maddeler, children, genis = false }: {
  baslik: string
  alt: string
  maddeler: string[]
  children: ReactNode
  genis?: boolean
}) {
  return (
    <div className="relative isolate min-h-dvh overflow-hidden">
      <ArkaPlanSlayt fotolar={ARKA_FOTOLAR.map(kaynaklar)} sure={5500} ortu="bg-gradient-to-r from-glacier-950/80 via-glacier-950/45 to-glacier-950/15" />

      <div className={`relative mx-auto grid min-h-dvh max-w-7xl items-center gap-10 px-4 pb-12 pt-24 sm:px-6 ${genis ? 'lg:grid-cols-[0.85fr_1.15fr]' : 'lg:grid-cols-2'}`}>
        {/* Sol: tanıtım + yüzen laboratuvar fotoğrafları */}
        <div className="hidden text-white lg:block">
          <motion.div initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
            <span className="glass inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium text-white">
              <ShieldCheck className="size-3.5 text-racing-300" aria-hidden /> Güvenli erişim
            </span>
            <h2 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight xl:text-5xl">{baslik}</h2>
            <p className="mt-3 max-w-md text-white/85">{alt}</p>
            <ul className="mt-6 space-y-2.5 text-sm text-white">
              {maddeler.map((m, i) => (
                <motion.li key={m} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.08 }} className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 shrink-0 text-racing-400" aria-hidden /> {m}
                </motion.li>
              ))}
            </ul>
          </motion.div>

          <div className="relative mt-10 h-40">
            {YUZEN.map((id, i) => {
              const lab = labBul(id)!
              const Ikon = KATEGORI_IKON[lab.kategori]
              return (
                <motion.div
                  key={id}
                  initial={{ opacity: 0, y: 30, rotate: 0 }}
                  animate={{ opacity: 1, y: 0, rotate: [-5, 3, -2][i] }}
                  transition={{ delay: 0.5 + i * 0.15, type: 'spring', stiffness: 120, damping: 16 }}
                  className="absolute top-0 w-44"
                  style={{ left: `${i * 9.5}rem` }}
                >
                  <div className="animate-float" style={{ animationDelay: `${i * 1.3}s` }}>
                    <div className={`glass rounded-2xl p-4 shadow-2xl shadow-black/30 ${['bg-polar-100/85 text-glacier-900', 'bg-glacier-300/85 text-glacier-950', 'bg-racing-500/90 text-white'][i]}`}>
                      <Ikon className="size-8" aria-hidden />
                      <p className="mt-3 text-sm font-bold leading-tight">{lab.ad}</p>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>

        {/* Sağ: form kartı */}
        <motion.div
          initial={{ opacity: 0, y: 30, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className={`mx-auto w-full ${genis ? 'max-w-2xl' : 'max-w-md'}`}
        >
          <div className="rounded-[2rem] bg-white/95 p-7 shadow-[0_40px_80px_-20px_rgb(0_0_0/0.55)] ring-1 ring-white/60 backdrop-blur-xl sm:p-9">
            {children}
          </div>
        </motion.div>
      </div>
    </div>
  )
}
