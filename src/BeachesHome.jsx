import { useEffect, useRef, useState } from 'react'
import { Reveal } from './ui'
import RioIcon from './RioIcons'
import { beaches } from './content'
import { useI18n } from './i18n'
import InspirationModal, { InspirationButton, InspirationCorner } from './InspirationModal'
import { setChosenBeach, useChosenBeach } from './beachMemory'
import BeachCoords from './BeachCoords'
import PatternBackdrop from './PatternBackdrop'
import BeachQuiz, { BeachQuizLink } from './BeachQuiz'
import './beaches.css'



const beachDesignHref = (printId, piece) =>
  '#/design?print=' + printId + (piece ? '&piece=' + piece : '')

// Version C · Beaches — home sections: "Choose your beach" (11 print cards in coastal
// order), the four beachwear pieces, and the optional hosted beach-day add-on.
export default function BeachesHome() {
  const { t } = useI18n()
  const b = t.home.beaches
  const [inspirationId, setInspirationId] = useState(null)
  // Coast map: `selectedId` is set by tap/click only; `previewId` is a hover/focus/scroll highlight.
  const [selectedId, setSelectedId] = useState(null)
  const [previewId, setPreviewId] = useState(null)
  const [quizOpen, setQuizOpen] = useState(false)
  const gridRef = useRef(null)
  const chosenId = useChosenBeach()
  const activeId = previewId || selectedId || chosenId
  const activeBeach = beaches.find((x) => x.id === activeId) || null
  // Mobile: the card nearest the middle of the viewport highlights its pin.
  useEffect(() => {
    if (!gridRef.current) return
    const cards = [...gridRef.current.querySelectorAll('.beach-card')]
    let raf = 0
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const mid = window.innerHeight * 0.55
        let best = null
        let bestDist = Infinity
        cards.forEach((el, i) => {
          const r = el.getBoundingClientRect()
          if (r.bottom < 80 || r.top > window.innerHeight) return
          const dist = Math.abs(r.top + r.height / 2 - mid)
          if (dist < bestDist) {
            bestDist = dist
            best = i
          }
        })
        if (best !== null) setPreviewId(beaches[best].id)
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [])


  return (
    <>
      <section
        className={'beaches' + (activeBeach ? ' has-beach-bg' : '')}
        id="momentos"
        aria-labelledby="beaches-title"
      >
        <div className="beaches-bg" aria-hidden="true">
          <PatternBackdrop image={activeBeach ? activeBeach.image : null} />
        </div>
        <div className="beaches-header">
          <Reveal as="p" className="eyebrow">
            <RioIcon name="calcadao" className="rio-icon-eyebrow" />
            {b.choose.eyebrow}
          </Reveal>
          <Reveal as="h2" className="headline-pair" delay={60} id="beaches-title">
            {b.choose.titleLine1}
            <em>{b.choose.titleLine2}</em>
          </Reveal>
          <Reveal as="p" className="beaches-lede" delay={110}>
            {b.choose.lede}
          </Reveal>
        </div>

        <ol className="beach-grid" ref={gridRef}>
          {beaches.map((beach, idx) => {
            const item = b.items[beach.id]
            const meta = t.home.prints.printMeta[beach.printId]
            return (
              <Reveal
                as="li"
                className={'beach-card' + (activeId === beach.id ? ' is-map-active' : '') + ((selectedId || chosenId) === beach.id ? ' is-map-selected' : '')}
                delay={(idx % 3) * 90}
                key={beach.id}
                data-beach={beach.id}
                onMouseEnter={() => setPreviewId(beach.id)}
                onMouseLeave={() => setPreviewId(null)}
                onFocus={() => setPreviewId(beach.id)}
                onBlur={() => setPreviewId(null)}
                onClick={() => { setSelectedId(beach.id); setChosenBeach(beach.id) }}
              >
                <div className="beach-card-art">
                  <a href={beachDesignHref(beach.printId)} onClick={() => setChosenBeach(beach.id)} className="beach-card-swatch" aria-label={beach.name + ' — ' + b.choose.cardCta}>
                    <img src={beach.image} alt={beach.name + ' — ' + meta.subtitle} loading="lazy" />
                  </a>
                  <InspirationCorner printId={beach.printId} onOpen={setInspirationId} />
                  <span className="beach-card-num" aria-hidden="true">{String(idx + 1).padStart(2, '0')}</span>
                </div>
                <div className="beach-card-body">
                  <h3 className="beach-card-name" lang="pt-BR">{beach.name}</h3>
                  <p className="beach-card-vibe">{item.vibe}</p>
                  {item.local && <p className="beach-card-local">{item.local}</p>}
                  <BeachCoords id={beach.id} />
                  <div className="beach-card-foot">
                    <InspirationButton printId={beach.printId} onOpen={setInspirationId} />
                    <a className="beach-card-cta" href={beachDesignHref(beach.printId)} onClick={() => setChosenBeach(beach.id)}>{b.choose.cardCta}</a>
                  </div>
                </div>
              </Reveal>
            )
          })}
        </ol>

        <div className="beach-quiz-cta-row">
          <BeachQuizLink onOpen={() => setQuizOpen(true)} label={b.choose.quiz?.link || ''} />
        </div>
      </section>

      <InspirationModal printId={inspirationId} onClose={() => setInspirationId(null)} />
      <BeachQuiz
        key={quizOpen ? 'open' : 'closed'}
        open={quizOpen}
        onClose={() => setQuizOpen(false)}
        onHighlight={(id) => {
          setSelectedId(id)
          setPreviewId(null)
        }}
        designHref={beachDesignHref}
      />
    </>
  )
}
