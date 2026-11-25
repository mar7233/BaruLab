import type { ReactNode } from 'react'
import { Atom, Building2, CircuitBoard, Cog, Flame, Layers, Microscope, Monitor, type LucideIcon } from '../components/ikon'
import type { Kategori } from '../data/labs'
import { DURUM_ADI, type TalepDurumu } from '../lib/api'

export const KATEGORI_IKON: Record<Kategori, LucideIcon> = {
  'Bilişim': Monitor,
  'Elektrik-Elektronik': CircuitBoard,
  'Temel Bilimler': Atom,
  'İmalat': Cog,
  'Enerji': Flame,
  'Malzeme': Layers,
  'Yapı ve Zemin': Building2,
  'Biyoloji': Microscope,
}

export const KATEGORI_RENK: Record<Kategori, string> = {
  'Bilişim': 'bg-glacier-900 text-polar-100 ring-glacier-700',
  'Elektrik-Elektronik': 'bg-racing-50 text-racing-800 ring-racing-200',
  'Temel Bilimler': 'bg-polar-100 text-glacier-800 ring-polar-300',
  'İmalat': 'bg-mist-100 text-mist-700 ring-mist-300',
  'Enerji': 'bg-racing-100 text-racing-800 ring-racing-200',
  'Malzeme': 'bg-polar-200 text-glacier-900 ring-polar-400/60',
  'Yapı ve Zemin': 'bg-mist-200 text-mist-800 ring-mist-300',
  'Biyoloji': 'bg-glacier-700 text-polar-50 ring-glacier-600',
}

const temel = 'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50'

export const btn = {
  primary: `${temel} bg-glacier-900 text-white shadow-sm shadow-glacier-950/20 hover:bg-glacier-800`,
  /** 10% vurgu rengi: koyu metin + mandalina zemin (yüksek kontrast) */
  accent: `${temel} bg-racing-500 text-white shadow-lg shadow-racing-500/25 hover:bg-racing-600 hover:shadow-racing-500/40`,
  ghost: `${temel} px-3 py-2 font-medium text-mist-700 hover:bg-mist-100`,
  outline: `${temel} border border-mist-300 bg-white/80 text-mist-800 hover:border-glacier-700 hover:bg-white`,
  glass: `${temel} glass text-white hover:bg-white/20`,
}

export const input =
  'w-full rounded-xl border border-mist-300 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-mist-400 transition focus:border-accent focus:outline-none focus:ring-4 focus:ring-racing-100 aria-[invalid=true]:border-rose-400 aria-[invalid=true]:ring-rose-100'

export function Alan({ etiket, hata, ipucu, children, id }: { etiket: string; hata?: string; ipucu?: string; children: ReactNode; id: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-mist-700">
        {etiket}
      </label>
      {children}
      {hata ? (
        <p id={`${id}-hata`} role="alert" className="text-xs font-medium text-rose-600">
          {hata}
        </p>
      ) : ipucu ? (
        <p className="text-xs text-mist-500">{ipucu}</p>
      ) : null}
    </div>
  )
}

const DURUM_STIL: Record<TalepDurumu, string> = {
  PENDING: 'bg-amber-50 text-amber-800 ring-amber-200',
  APPROVED: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  REJECTED: 'bg-rose-50 text-rose-800 ring-rose-200',
  CANCELLED: 'bg-mist-100 text-mist-600 ring-mist-200',
}

export function DurumRozeti({ durum }: { durum: TalepDurumu }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${DURUM_STIL[durum]}`}>
      <span className="size-1.5 rounded-full bg-current" />
      {DURUM_ADI[durum]}
    </span>
  )
}

export function Rozet({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${className}`}>{children}</span>
}

export function SayfaBaslik({ ust, baslik, aciklama, sag }: { ust?: string; baslik: string; aciklama?: string; sag?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 border-b border-mist-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {ust && (
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-accent">
            <span className="h-px w-6 bg-racing-500" aria-hidden />
            {ust}
          </p>
        )}
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">{baslik}</h1>
        {aciklama && <p className="mt-2 max-w-2xl text-sm text-mist-600">{aciklama}</p>}
      </div>
      {sag}
    </div>
  )
}

export const tarihTR = (s: string) => new Date(s.length === 10 ? s + 'T00:00:00' : s).toLocaleDateString('tr-TR', { day: '2-digit', month: 'long', year: 'numeric' })
export const zamanTR = (s: string) => new Date(s).toLocaleString('tr-TR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })

/** Shows a server error message (role="alert" so screen readers announce it) */
export function HataKutusu({ mesaj }: { mesaj?: string }) {
  if (!mesaj) return null
  return <p role="alert" className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700 ring-1 ring-rose-200">{mesaj}</p>
}

export function BasariKutusu({ mesaj }: { mesaj?: string }) {
  if (!mesaj) return null
  return <p role="status" className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-800 ring-1 ring-emerald-200">{mesaj}</p>
}

export function Yukleniyor({ metin = 'Yükleniyor…' }: { metin?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-mist-500" role="status">
      <span className="size-5 animate-spin rounded-full border-2 border-mist-200 border-t-racing-500" aria-hidden />
      {metin}
    </div>
  )
}
