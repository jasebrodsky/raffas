// Version D: "the calçadão thread" — pattern strips between homepage sections and tinted section backgrounds.
// Strips move with transform only, driven by one rAF-throttled scroll listener that reads layout once per frame.
import { useEffect } from 'react'
import { useVersion, isDVersion } from './version'

export function PatternStrip({ print = 'calcadao', dir = 1 }) {
  return (
    <div className="d4-strip" data-dir={dir} aria-hidden="true">
      <div className="d4-strip-track">{Array.from({ length: 110 }, (_, i) => <img key={i} src={'./patterns/' + print + '.webp'} alt="" loading="lazy" decoding="async" />)}</div>
    </div>
  )
}

export function useDPatternSystem() {
  const version = useVersion()
  useEffect(() => {
    if (!isDVersion(version)) return undefined
    const root = document.documentElement
    root.classList.add('d-pattern')
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let raf = 0
    const update = () => {
      raf = 0
      const strips = document.querySelectorAll('.d4-strip')
      const vh = window.innerHeight
      const reads = []
      strips.forEach((s) => reads.push([s, s.getBoundingClientRect()]))
      const y = window.scrollY
      reads.forEach(([s, r]) => {
        if (r.bottom < -200 || r.top > vh + 200) return
        const dir = Number(s.dataset.dir) || 1
        const progress = (vh - r.top) / (vh + r.height)
        const shift = reduced.matches ? 0 : (progress - 0.5) * 160 * dir
        s.style.setProperty('--d4-strip-x', shift.toFixed(1) + 'px')
      })
      document.querySelectorAll('.d4-tint').forEach((el) => {
        if (reduced.matches) { el.style.setProperty('--d4-par', '0px'); return }
        const r = el.getBoundingClientRect()
        if (r.bottom < 0 || r.top > vh) return
        el.style.setProperty('--d4-par', (((r.top + r.height / 2) - vh / 2) * -0.06).toFixed(1) + 'px')
      })
      void y
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update) }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    const mo = new MutationObserver(onScroll)
    mo.observe(document.body, { childList: true, subtree: true })
    update()
    return () => {
      root.classList.remove('d-pattern')
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      mo.disconnect()
      if (raf) cancelAnimationFrame(raf)
    }
  }, [version])
}
