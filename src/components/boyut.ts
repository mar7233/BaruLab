import { useEffect, useState } from 'react'

/** Current viewport size (updates on resize) */
export function useEkran() {
  const oku = () => ({ w: typeof window === 'undefined' ? 1280 : window.innerWidth, h: typeof window === 'undefined' ? 800 : window.innerHeight })
  const [b, setB] = useState(oku)
  useEffect(() => {
    const f = () => setB(oku())
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [])
  return b
}

/** True when the user asked the OS for less motion */
export function useAzHareket() {
  const [az, setAz] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const m = window.matchMedia('(prefers-reduced-motion: reduce)')
    const f = () => setAz(m.matches)
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [])
  return az
}

/** Small deterministic pseudo-random generator (same values on every render) */
export function tohum(n: number) {
  let s = (n * 9301 + 49297) % 233280
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}
