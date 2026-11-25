/**
 * Shared pieces of the cinematic design (homepage, lab pages, request page):
 * mist, hand-drawn titles, the chapter rail, the reserve button that leans
 * toward the pointer, scroll progress per section, count-up numbers.
 */
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode, type RefObject } from 'react'
import { Link } from 'react-router-dom'
import { useAzHareket } from './boyut'

/** Two layers of drifting mist */
export function Sis({ className = '', opacity = 1 }: { className?: string; opacity?: number }) {
  return (
    <>
      <div className={`sis sis-a ${className}`} style={{ opacity }} aria-hidden />
      <div className={`sis sis-b ${className}`} style={{ opacity }} aria-hidden />
    </>
  )
}

/** Film grain over the page */
export function Kum() {
  return (
    <svg aria-hidden className="pointer-events-none fixed inset-0 z-[5] size-full opacity-[0.07] mix-blend-multiply">
      <filter id="baru-kum">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
        <feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.3  0 0 0 0 0.25  0 0 0 0.9 0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#baru-kum)" />
    </svg>
  )
}

/** Text written letter by letter (each glyph has its own delay) */
export function Kaligrafi({ metin, className = '', style }: { metin: string; className?: string; style?: CSSProperties }) {
  return (
    <span className={className} style={style} aria-label={metin} role="text">
      {[...metin].map((h, i) => (
        <span key={i} className="glif" style={{ '--glyph': i } as CSSProperties} aria-hidden>
          {h === ' ' ? ' ' : h}
        </span>
      ))}
    </span>
  )
}

/** The signature stroke drawn under a hand-written word */
export function Imza({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="440 80 220 70" aria-hidden className={`imza overflow-visible ${className}`}>
      <path d="M467 120 C502 135 534 129 551 112 C567 96 549 87 535 101 C520 117 552 137 592 123 C616 115 632 105 651 103" fill="none" stroke="#C9A27E" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  )
}

/** Words that come in with the scroll; `n` words, each wrapped by `<K i>` */
export function K({ i, children, em = false }: { i: number; children: ReactNode; em?: boolean }) {
  const Tag = em ? 'em' : 'span'
  return <Tag className={`k ${em ? 'text-accent' : ''}`} style={{ '--i': i } as CSSProperties}>{children}</Tag>
}

/** Splits a sentence into scroll-revealed words. Words after `vurguDan` are italic brown. */
export function Kelimeler({ metin, vurguDan, br }: { metin: string; vurguDan?: number; br?: number }) {
  const k = metin.split(' ')
  return (
    <>
      {k.map((w, i) => (
        <span key={i}>
          {i === br && <br />}
          <K i={i} em={vurguDan !== undefined && i >= vurguDan}>{w}</K>
          {i < k.length - 1 ? ' ' : ''}
        </span>
      ))}
    </>
  )
}

/**
 * Writes each section's scroll progress (0..1) into its `--p` CSS variable
 * and returns the index of the section in the middle of the screen.
 */
export function useBolumler(refs: RefObject<HTMLElement | null>[], olcek = 1.4) {
  const [aktif, setAktif] = useState(0)
  const az = useAzHareket()
  useEffect(() => {
    let raf = 0
    const f = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const h = window.innerHeight
        let a = 0
        refs.forEach((r, i) => {
          const el = r.current
          if (!el) return
          const b = el.getBoundingClientRect()
          if (b.top < h * 0.5) a = i
          const p = az ? 1 : Math.max(0, Math.min(1, (h - b.top) / Math.min(b.height + h * 0.3, h * olcek)))
          el.style.setProperty('--p', p.toFixed(3))
        })
        setAktif(a)
      })
    }
    f()
    window.addEventListener('scroll', f, { passive: true })
    window.addEventListener('resize', f)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', f)
      window.removeEventListener('resize', f)
    }
    // refs are stable objects
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [az, olcek])
  return aktif
}

/** Adds the `in` class once the element is on screen (for staggered cards) */
export function useGirince<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        el.classList.add('in')
        io.disconnect()
      }
    }, { threshold: 0.12 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return ref
}

/** Number that counts up when it comes into view */
export function Say({ hedef }: { hedef: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [v, setV] = useState(0)
  const az = useAzHareket()
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (az) return setV(hedef)
    let raf = 0
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      const t0 = performance.now()
      const adim = (t: number) => {
        const p = Math.min(1, (t - t0) / 1300)
        setV(Math.round(hedef * (1 - Math.pow(1 - p, 3))))
        if (p < 1) raf = requestAnimationFrame(adim)
      }
      raf = requestAnimationFrame(adim)
    }, { threshold: 0.5 })
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [hedef, az])
  return <span ref={ref} className="tabular-nums">{v}</span>
}

/** Fixed chapter rail on the right */
export function BolumRayi({ bolumler, aktif }: { bolumler: { id: string; ad: string }[]; aktif: number }) {
  return (
    <nav aria-label="Bölümler" className="group pointer-events-none fixed right-[clamp(14px,2.4vw,36px)] top-1/2 z-[19] hidden -translate-y-1/2 flex-col items-end gap-1.5 md:flex">
      {bolumler.map((b, i) => (
        <a key={b.id} href={`#${b.id}`} className="pointer-events-auto relative flex min-h-7 items-center justify-end text-xs font-medium text-mist-600" aria-current={i === aktif ? 'true' : undefined}>
          <span className="pointer-events-none absolute right-full mr-2.5 whitespace-nowrap translate-x-1.5 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100">{b.ad}</span>
          <span className="block h-0.5 rounded-full transition-all duration-500" style={{ width: i === aktif ? 34 : 14, background: i === aktif ? '#8C6544' : 'rgb(23 52 71 / 0.3)' }} />
        </a>
      ))}
    </nav>
  )
}

/** Moves an element a little toward the pointer */
function cek(e: MouseEvent<HTMLElement>) {
  const b = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.transform = `translate(${((e.clientX - b.left - b.width / 2) * 0.18).toFixed(1)}px, ${((e.clientY - b.top - b.height / 2) * 0.28).toFixed(1)}px)`
}
function birak(e: MouseEvent<HTMLElement>) {
  e.currentTarget.style.transform = ''
}

const Ok = ({ boy = 14 }: { boy?: number }) => (
  <svg width={boy} height={boy} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
    <path d="M7 17L17 7M9 7h8v8" />
  </svg>
)

/** The reserve button: conic border, ink orb that turns 45° on hover */
export function Rezerv({ to, href, children, buyuk = false, onClick, type, disabled, className = '' }: {
  to?: string
  href?: string
  children: ReactNode
  buyuk?: boolean
  onClick?: () => void
  type?: 'submit' | 'button'
  disabled?: boolean
  className?: string
}) {
  const ic = (
    <>
      {children}
      <span className="kure" style={buyuk ? { width: 40, height: 40 } : undefined}><Ok boy={buyuk ? 16 : 14} /></span>
    </>
  )
  const cls = `rezerv ${buyuk ? 'text-base' : ''} ${className}`
  if (to) return <Link to={to} className={cls} onMouseMove={cek} onMouseLeave={birak}>{ic}</Link>
  if (href) return <a href={href} className={cls} onMouseMove={cek} onMouseLeave={birak}>{ic}</a>
  return <button type={type ?? 'button'} onClick={onClick} disabled={disabled} className={cls} onMouseMove={cek} onMouseLeave={birak}>{ic}</button>
}

/** Small "scroll down" cue */
export function KaydirIpucu({ href, gizli }: { href: string; gizli?: boolean }) {
  return (
    <a href={href} aria-label="Aşağı kaydır" className="absolute bottom-7 left-1/2 z-[7] flex -translate-x-1/2 flex-col items-center gap-2.5 text-[11px] font-semibold tracking-[0.12em] text-ink transition-opacity duration-500" style={{ opacity: gizli ? 0 : 1 }}>
      KAYDIR
      <span className="block h-[46px] w-px overflow-hidden bg-glacier-900/20">
        <span className="block h-[46px] w-px bg-accent" style={{ animation: 'ipucu 2.4s cubic-bezier(.65,0,.35,1) infinite' }} />
      </span>
    </a>
  )
}

/** Round seal ("Baru") that stamps in */
export function Muhur({ acik, className = '' }: { acik: boolean; className?: string }) {
  return (
    <div aria-hidden className={`grid size-[120px] place-items-center rounded-full bg-polar-50/70 font-display text-[30px] italic text-accent ${acik ? 'muhur-acik' : 'opacity-0'} ${className}`}
      style={{ boxShadow: 'inset 0 0 0 2px #C9A27E, inset 0 0 0 8px #FBFDFE, inset 0 0 0 9px #C9A27E' }}>
      Baru
    </div>
  )
}
