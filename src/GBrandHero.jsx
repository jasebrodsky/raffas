import { useEffect, useState } from 'react'
import { useI18n } from './i18n'
import { g } from './gCopy'
import './lookbook.css'

// Ambient brand montage: five lookbook photos, cross-fading with a slow Ken Burns move.
const SLIDES = ['leme', 'arpoador', 'praia', 'calcadao', 'recreio']
const HOLD = 5600

export default function GBrandHero() {
  const { lang } = useI18n()
  const L = g(lang)
  const [reduced] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [idx, setIdx] = useState(0)
  useEffect(() => {
    if (reduced) return undefined
    const id = window.setInterval(() => setIdx((i) => (i + 1) % SLIDES.length), HOLD)
    return () => window.clearInterval(id)
  }, [reduced])
  const slides = reduced ? SLIDES.slice(0, 1) : SLIDES
  const toGrid = (e) => {
    const el = document.getElementById('momentos')
    if (!el) return
    e.preventDefault()
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
  }
  return (
    <section className={'gb-hero' + (reduced ? ' is-still' : '')} id="top" aria-label={L.heroAria}>
      <div className="gb-photos" aria-hidden="true">
        {slides.map((p, i) => (
          <div key={p} data-print={p} className={'gb-layer' + (i === idx ? ' is-current' : '')}>
            <picture>
              <source media="(max-width: 767px)" srcSet={'./lookbook/' + p + '-m-780.webp'} />
              <img src={'./lookbook/' + p + '-d-1800.webp'} srcSet={'./lookbook/' + p + '-d-1100.webp 1100w, ./lookbook/' + p + '-d-1800.webp 1800w'} sizes="100vw" alt="" decoding="async" loading={i === 0 ? 'eager' : 'lazy'} fetchPriority={i === 0 ? 'high' : 'auto'} />
            </picture>
          </div>
        ))}
      </div>
      <div className="gb-shade" aria-hidden="true" />
      <div className="gb-copy">
        <p className="gb-kicker">{L.heroKicker}</p>
        <h1 className="gb-title"><span className="gb-title-line">{L.heroTitle}</span><em>{L.heroTitleEm}</em></h1>
        <p className="gb-lede">{L.heroLede}</p>
        <div className="gb-actions">
          <a className="lb-cta" href="#momentos" onClick={toGrid}>{L.heroCta} <span aria-hidden="true">↓</span></a>
          <a className="lb-see gb-how" href="#como-funciona">{L.heroHow}</a>
        </div>
      </div>
      {!reduced && (
        <div className="gb-swatches" aria-hidden="true">
          {SLIDES.map((p, i) => <span key={p} className={'gb-swatch' + (i === idx ? ' is-current' : '')} style={{ backgroundImage: 'url(./fabric-seamless/' + p + '.webp)' }} />)}
        </div>
      )}
    </section>
  )
}
