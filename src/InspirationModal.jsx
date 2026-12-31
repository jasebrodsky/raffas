import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { prints } from './stepperData'
import { beachPrints, beachByPrintId } from './content'
import BeachCoords from './BeachCoords'
import { storyPhotos } from './content'
import { useI18n } from './i18n'
import { useVersion, isBeachVersion, isDVersion } from './version'
import { dx } from './d4x'
import { InspirationStrip } from './DSocial'

// "See the inspiration" control + modal.
// The control never selects a pattern: clicks and keys are stopped before they
// reach the tile link or the customizer radio card.

export function InspirationButton({ printId, onOpen, className = '' }) {
  const { t } = useI18n()
  const print = [...prints, ...beachPrints].find((p) => p.id === printId)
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


// Version C · Beaches uses generated concept photos. Copacabana, Arpoador and Ipanema share
// their prints (calcadao, arpoador, praia) with versions A/B, so C keeps its own photo files
// (c-<printId>) and A/B keep the original photographs.
const C_SHARED_PRINTS = new Set(['calcadao', 'arpoador', 'praia'])
function inspirationStem(printId, version) {
  return isBeachVersion(version) && C_SHARED_PRINTS.has(printId) ? 'c-' + printId : printId
}

// Story photos per print come from src/content/prints.json (inspirationStory.photos).
const STORY_PHOTOS = storyPhotos

const STORY_CREDITS = {
  calcadao: [
    { who: 'Ludwik Boehm', license: 'CC BY 2.0', href: 'https://www.flickr.com/photos/14189293@N08/2339791138' },
    { who: 'Mteixeira62', license: 'CC BY-SA 3.0', href: 'https://commons.wikimedia.org/wiki/File:Cal%C3%A7ad%C3%A3o_de_Copacabana.JPG' },
  ],
  praia: [{ who: 'Lorena Vasconcelos Viana', license: 'CC BY-SA 3.0', href: 'https://commons.wikimedia.org/wiki/File:Posto_9-RJ.jpg' }],
  floresta: [{ who: 'Jose Paschenda', license: 'CC BY-SA 3.0', href: 'https://commons.wikimedia.org/wiki/File:8M_D7K-4851.jpg' }],
  tucano: [{ who: 'Lidia Oliveira', license: 'CC BY-SA 4.0', href: 'https://commons.wikimedia.org/wiki/File:Tucano_Jardim_Botanico.jpg' }],
  samba: [
    { who: 'Matt Spurr', license: 'CC BY 2.0', href: 'https://www.flickr.com/photos/50548240@N06/15166967581' },
    { who: 'Donatas Dabravolskas', license: 'CC BY-SA 4.0', href: 'https://commons.wikimedia.org/wiki/File:Pedra_do_Sal_3.jpg' },
  ],
  caipirinha: [
    { who: 'Márcia Cristina Machado', license: 'CC BY-SA 4.0', href: 'https://commons.wikimedia.org/wiki/File:Caipirinha_de_lim%C3%A3o.jpg' },
    { who: 'Jenna Post', license: 'CC BY-SA 4.0', href: 'https://commons.wikimedia.org/wiki/File:Avenida_Vieira_Souto.jpg' },
  ],
  arpoador: [{ who: 'DiegoL569', license: 'CC BY-SA 4.0', href: 'https://commons.wikimedia.org/wiki/File:Banhistas_assistindo_o_P%C3%B4r_do_Sol.jpg' }],
  lapa: [
    { who: 'Rodrigo Soldon', license: 'CC BY 2.0', href: 'https://commons.wikimedia.org/wiki/File:Arcos_da_Lapa_in_Rio_de_Janeiro.jpg' },
    { who: 'Henrique Franco', license: 'CC BY-SA 4.0', href: 'https://commons.wikimedia.org/wiki/File:Escada_Selar%C3%B3n_-_Lapa_RJ.jpg' },
  ],
  flamengo: [{ who: 'VinnyWiki', license: 'CC BY-SA 4.0', href: 'https://commons.wikimedia.org/wiki/File:Praia_do_Flamengo_-_Rio.jpg' }],
  botafogo: [{ who: 'Cornelius Kibelka', license: 'CC BY-SA 2.0', href: 'https://commons.wikimedia.org/wiki/File:20_Botafogo_%26_P%C3%A3o_de_A%C3%A7%C3%BAcar_(50700568102).jpg' }],
  leme: [{ who: 'Tânia Rêgo / Agência Brasil', license: 'CC BY 3.0 BR', href: 'https://commons.wikimedia.org/wiki/File:Pescador_na_Praia_do_Leme.jpg' }],
  leblon: [{ who: 'Letsshootaround', license: 'CC BY-SA 4.0', href: 'https://commons.wikimedia.org/wiki/File:Praialeblon.jpg' }],
}

export function InspirationCorner({ printId, onOpen }) {
  const { t } = useI18n()
  const version = useVersion()
  const print = [...prints, ...beachPrints].find((p) => p.id === printId)
  const open = (e) => {
    e.preventDefault()
    e.stopPropagation()
    onOpen?.(printId, e.currentTarget)
  }
  return (
    <button
      type="button"
      className="inspiration-corner"
      aria-haspopup="dialog"
      aria-label={`${t.inspiration.see}: ${print ? print.pt : ''}`}
      onClick={open}
      onMouseDown={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') e.stopPropagation()
      }}
      onKeyUp={(e) => e.stopPropagation()}
    >
      <img src={`./inspiration/${inspirationStem(printId, version)}-800.webp`} alt="" loading="lazy" />
    </button>
  )
}

export default function InspirationModal({ printId, onClose, returnFocusRef, onChoose, onBookDay }) {
  const { t, lang } = useI18n()
  const closeRef = useRef(null)
  const dialogRef = useRef(null)
  const print = [...prints, ...beachPrints].find((p) => p.id === printId)
  const meta = print ? t.home.prints.printMeta[print.id] : null
  const story = print ? t.inspiration.stories?.[print.id] : null
  const photos = print ? STORY_PHOTOS[print.id] || [] : []
  const version = useVersion()
  const isC = isBeachVersion(version)
  const credits = print && !isC ? STORY_CREDITS[print.id] || [] : []
  const stem = print ? inspirationStem(print.id, version) : ''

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
        const focusables = dialogRef.current.querySelectorAll('button, [href], summary, [tabindex]:not([tabindex="-1"])')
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
                src={`./inspiration/${stem}-1400.webp`}
                srcSet={`./inspiration/${stem}-800.webp 800w, ./inspiration/${stem}-1400.webp 1152w`}
                sizes="(min-width: 760px) 40vw, 90vw"
                alt={meta.inspiration}
              />
            </div>
            <figcaption>{t.inspiration.sceneLabel}</figcaption>
          </figure>
        </div>
        <p className="inspiration-modal-line">{meta.inspiration}</p>
        {story && (
          <section className="inspiration-story" aria-labelledby="inspiration-story-title">
            <p className="eyebrow" id="inspiration-story-title">
              {t.inspiration.storyLabel}
            </p>
            <p className="inspiration-story-place" lang="pt-BR">
              {story.place}
            </p>
            {isC && !isDVersion(version) && beachByPrintId[print.id] && <BeachCoords printId={print.id} className="inspiration-coords" />}
            {isC && beachByPrintId[print.id] && t.home.beaches.items[beachByPrintId[print.id].id]?.local && (
              <p className="inspiration-local">{t.home.beaches.items[beachByPrintId[print.id].id].local}</p>
            )}
            <p className="inspiration-story-text">{story.text}</p>
            {photos.length > 0 && !isC && (
              <div className={`inspiration-story-photos${photos.length === 1 ? ' is-single' : ''}`}>
                {photos.map((name, i) => (
                  <figure key={name}>
                    <img src={`./inspiration/stories/${name}.webp`} alt={story.captions?.[i] || story.place} loading="lazy" />
                    {story.captions?.[i] && <figcaption>{story.captions[i]}</figcaption>}
                  </figure>
                ))}
              </div>
            )}
            {credits.length > 0 && (
              <details className="inspiration-credits">
                <summary>{t.inspiration.creditsLabel}</summary>
                <ul>
                  {credits.map((c) => (
                    <li key={c.href}>
                      <a href={c.href} target="_blank" rel="noreferrer">
                        {c.who}
                      </a>
                      {', '}{c.license}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>
        )}
        {isDVersion(version) && <InspirationStrip printId={print.id} />}
        {isC && (onChoose || (isDVersion(version) && onBookDay)) && beachByPrintId[print.id] && (
          <div className="inspiration-choose-row">
            {isDVersion(version) && onBookDay && (
              <button type="button" className="btn btn-outline inspiration-book-day" onClick={() => onBookDay(print.id)}>
                {dx(lang).bookDay}
              </button>
            )}
            {onChoose && <button type="button" className="btn btn-terracotta inspiration-choose" onClick={() => onChoose(print.id)}>
              {(t.home.beaches.choose.chooseCta || 'Choose {beach} →').replace('{beach}', beachByPrintId[print.id].name)}
            </button>}
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
