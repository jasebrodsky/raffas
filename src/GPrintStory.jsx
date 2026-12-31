import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { g } from './gCopy'
import { shortName } from './LookbookHero'

export default function GPrintStory({ beach, printName, photoSrc, photoSrcSet, lang, onClose, onWear }) {
  const L = g(lang)
  const closeRef = useRef(null)
  const sheetRef = useRef(null)
  const startY = useRef(null)
  const motifs = (L.printStories && L.printStories[beach.id]) || []

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  const onTouchStart = (e) => {
    const sheet = sheetRef.current
    if (!sheet || sheet.scrollTop > 2) { startY.current = null; return }
    startY.current = e.touches[0].clientY
  }
  const onTouchEnd = (e) => {
    if (startY.current == null) return
    const dy = e.changedTouches[0].clientY - startY.current
    startY.current = null
    if (dy > 80 && window.matchMedia('(max-width: 767px)').matches) onClose()
  }

  return createPortal(
    <div className="g-print-backdrop" onClick={onClose}>
      <div
        ref={sheetRef}
        className="g-print-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="g-print-title"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <div className="g-print-hero">
          <div className="g-print-hero-art" style={{ backgroundImage: 'url(./fabric-seamless/' + beach.printId + '.webp)' }} aria-hidden="true" />
          <div className="g-print-hero-scrim" aria-hidden="true" />
          <button ref={closeRef} type="button" className="g-print-x" onClick={onClose} aria-label={L.printStoryClose}>×</button>
          <div className="g-print-hero-copy">
            <p className="g-print-kicker" lang="pt-BR">{shortName(beach)}</p>
            <h2 id="g-print-title">{printName}</h2>
          </div>
        </div>
        <div className="g-print-body">
          <div className="g-print-pair">
            <figure>
              <img src={photoSrc} srcSet={photoSrcSet} sizes="(max-width: 767px) 92vw, 40vw" alt={beach.name} />
              <figcaption>{L.printStoryPhoto}</figcaption>
            </figure>
            <figure>
              <div className="g-print-detail" style={{ backgroundImage: 'url(./fabric-seamless/' + beach.printId + '.webp)' }} role="img" aria-label={printName} />
              <figcaption>{L.printStoryDetail}</figcaption>
            </figure>
          </div>
          <p className="eyebrow g-print-motifs-label">{L.printStoryMotifs}</p>
          <ul className="g-print-motifs">
            {motifs.map((m) => (
              <li key={m.title}>
                <strong>{m.title}</strong>
                <span>{m.text}</span>
              </li>
            ))}
          </ul>
          <div className="g-print-close">
            <p>{L.printStoryCloseLine}</p>
            <button type="button" className="btn btn-terracotta" onClick={onWear}>{L.printStoryCta}</button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
