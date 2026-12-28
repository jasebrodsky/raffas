import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { prints } from './stepperData'
import { useI18n } from './i18n'

// "See the inspiration" control + modal.
// The control never selects a pattern: clicks and keys are stopped before they
// reach the tile link or the customizer radio card.

export function InspirationButton({ printId, onOpen, className = '' }) {
  const { t } = useI18n()
  const print = prints.find((p) => p.id === printId)
  return (
    <button
      type="button"
      className={`inspiration-btn${className ? ` ${className}` : ''}`}
      aria-haspopup="dialog"
      aria-label={`${t.inspiration.see}: ${print ? print.pt : ''}`}
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        onOpen(printId, e.currentTarget)
      }}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') e.stopPropagation()
      }}
    >
      <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" focusable="false">
        <rect x="1.5" y="3" width="13" height="10" rx="1.6" fill="none" stroke="currentColor" strokeWidth="1.3" />
        <circle cx="5.4" cy="6.4" r="1.2" fill="currentColor" />
        <path d="M2.4 11.6 6 8.4l2.6 2.2 2.2-1.8 2.8 2.8" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
      <span>{t.inspiration.see}</span>
    </button>
  )
}

export function InspirationCorner({ printId, alt }) {
  return (
    <span className="inspiration-corner" aria-hidden="true">
      <img src={`./inspiration/${printId}-800.webp`} alt="" loading="lazy" />
    </span>
  )
}

export default function InspirationModal({ printId, onClose, returnFocusRef }) {
  const { t } = useI18n()
  const closeRef = useRef(null)
  const dialogRef = useRef(null)
  const print = prints.find((p) => p.id === printId)
  const meta = print ? t.home.prints.printMeta[print.id] : null

  useEffect(() => {
    if (!printId) return undefined
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        onClose()
      } else if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll('button, [href], [tabindex]:not([tabindex="-1"])')
        if (!focusables.length) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      document.body.style.overflow = prevOverflow
      const target = returnFocusRef?.current
      if (target && document.contains(target)) target.focus({ preventScroll: true })
    }
  }, [printId, onClose, returnFocusRef])

  if (!print || !meta) return null

  return createPortal(
    <div
      className="inspiration-modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={dialogRef}
        className="inspiration-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="inspiration-modal-title"
      >
        <div className="inspiration-modal-head">
          <div>
            <p className="eyebrow">{t.inspiration.modalEyebrow}</p>
            <h2 id="inspiration-modal-title" lang="pt-BR">
              {print.pt}
              <span className="inspiration-modal-sub">{meta.subtitle}</span>
            </h2>
          </div>
          <button ref={closeRef} type="button" className="inspiration-modal-close" onClick={onClose} aria-label={t.inspiration.close}>
            <span aria-hidden="true">×</span>
            <span className="inspiration-modal-close-label">{t.inspiration.close}</span>
          </button>
        </div>
        <div className="inspiration-modal-pair">
          <figure>
            <div className="inspiration-modal-media">
              <img src={print.image} alt={`${print.pt} — ${meta.subtitle}`} />
            </div>
            <figcaption>{t.inspiration.patternLabel}</figcaption>
          </figure>
          <figure>
            <div className="inspiration-modal-media">
              <img
                src={`./inspiration/${print.id}-1400.webp`}
                srcSet={`./inspiration/${print.id}-800.webp 800w, ./inspiration/${print.id}-1400.webp 1152w`}
                sizes="(min-width: 760px) 40vw, 90vw"
                alt={meta.inspiration}
              />
            </div>
            <figcaption>{t.inspiration.sceneLabel}</figcaption>
          </figure>
        </div>
        <p className="inspiration-modal-line">{meta.inspiration}</p>
      </div>
    </div>,
    document.body,
  )
}
