import { useEffect, useRef, useState } from 'react'
import { Photo, Reveal } from './ui'
import RioIcon from './RioIcons'
import { beaches, products, moments } from './content'
import { formatPrice } from './pricing'
import { useI18n, format } from './i18n'
import InspirationModal, { InspirationButton, InspirationCorner } from './InspirationModal'
import CoastMap from './CoastMap'
import BeachCoords from './BeachCoords'
import PatternBackdrop from './PatternBackdrop'
import BeachQuiz, { BeachQuizLink } from './BeachQuiz'
import './beaches.css'

// The line-map coastline picker is hidden until a new design direction is chosen.
const SHOW_COAST_MAP = false

const BEACH_PIECES = ['bikini', 'sunga', 'shorts', 'canga']
const beachDay = moments.find((m) => m.id === 'beach')
const BEACH_DAY_BRL = beachDay ? beachDay.experiencePerPersonBrl : 520

const beachDesignHref = (printId, piece) =>
  '#/design?print=' + printId + (piece ? '&piece=' + piece : '')

// Version C · Beaches — home sections: "Choose your beach" (11 print cards in coastal
// order), the four beachwear pieces, and the optional hosted beach-day add-on.
export default function BeachesHome() {
  const { t, lang } = useI18n()
  const b = t.home.beaches
  const [inspirationId, setInspirationId] = useState(null)
  // Coast map: `selectedId` is set by tap/click only; `previewId` is a hover/focus/scroll highlight.
  const [selectedId, setSelectedId] = useState(null)
  const [previewId, setPreviewId] = useState(null)
  const [quizOpen, setQuizOpen] = useState(false)
  const gridRef = useRef(null)
  const activeId = previewId || selectedId
  const activeBeach = beaches.find((x) => x.id === activeId) || null
  const stripRef = useRef(null)
  useEffect(() => {
    const strip = stripRef.current
    if (!strip || !activeId || strip.scrollWidth <= strip.clientWidth) return
    const pin = strip.querySelector('.coast-pin.is-active')
    if (!pin) return
    const pr = pin.getBoundingClientRect()
    const sr = strip.getBoundingClientRect()
    strip.scrollTo({ left: strip.scrollLeft + pr.left + pr.width / 2 - sr.left - sr.width / 2, behavior: 'smooth' })
  }, [activeId])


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

  const selectBeach = (id) => {
    setSelectedId(id)
    setPreviewId(null)
    const idx = beaches.findIndex((x) => x.id === id)
    const card = gridRef.current?.querySelectorAll('.beach-card')[idx]
    if (card && window.matchMedia('(max-width: 760px)').matches) card.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
  const price = (v) => formatPrice(v, lang)
  const pieceList = BEACH_PIECES.map((id) => products.find((p) => p.id === id)).filter(Boolean)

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

        {SHOW_COAST_MAP && <div className="coast-map-wrap" ref={stripRef}>
          <CoastMap
            beaches={beaches}
            activeId={activeId}
            selectedId={selectedId}
            onSelect={selectBeach}
            onPreview={(id) => setPreviewId(id)}
            labelFor={(beach) => beach.name}
            ariaLabel={b.choose.map?.aria || b.choose.eyebrow}
            landmarkLabels={b.choose.map?.landmarks || {}}
            orientation="horizontal"
          />
        </div>}

        <div className="beach-quiz-cta-row">
          <BeachQuizLink onOpen={() => setQuizOpen(true)} label={b.choose.quiz?.link || ''} />
        </div>

        <ol className="beach-grid" ref={gridRef}>
          {beaches.map((beach, idx) => {
            const item = b.items[beach.id]
            const meta = t.home.prints.printMeta[beach.printId]
            return (
              <Reveal
                as="li"
                className={'beach-card' + (activeId === beach.id ? ' is-map-active' : '') + (selectedId === beach.id ? ' is-map-selected' : '')}
                delay={(idx % 3) * 90}
                key={beach.id}
                data-beach={beach.id}
                onMouseEnter={() => setPreviewId(beach.id)}
                onMouseLeave={() => setPreviewId(null)}
                onFocus={() => setPreviewId(beach.id)}
                onBlur={() => setPreviewId(null)}
                onClick={() => setSelectedId(beach.id)}
              >
                <div className="beach-card-art">
                  <a href={beachDesignHref(beach.printId)} className="beach-card-swatch" aria-label={beach.name + ' — ' + b.choose.cardCta}>
                    <img src={beach.image} alt={beach.name + ' — ' + meta.subtitle} loading="lazy" />
                  </a>
                  <InspirationCorner printId={beach.printId} onOpen={setInspirationId} />
                  <span className="beach-card-num" aria-hidden="true">{String(idx + 1).padStart(2, '0')}</span>
                </div>
                <div className="beach-card-body">
                  <h3 className="beach-card-name" lang="pt-BR">{beach.name}</h3>
                  <p className="beach-card-vibe">{item.vibe}</p>
                  <BeachCoords id={beach.id} />
                  <div className="beach-card-foot">
                    <InspirationButton printId={beach.printId} onOpen={setInspirationId} />
                    <a className="beach-card-cta" href={beachDesignHref(beach.printId)}>{b.choose.cardCta}</a>
                  </div>
                </div>
              </Reveal>
            )
          })}
        </ol>
      </section>

      <section className="beach-pieces" id="pecas" aria-labelledby="beach-pieces-title">
        <div className="beaches-header beaches-header-center">
          <Reveal as="p" className="eyebrow">{b.pieces.eyebrow}</Reveal>
          <Reveal as="h2" className="headline-pair" delay={60} id="beach-pieces-title">
            {b.pieces.titleLine1}
            <em>{b.pieces.titleLine2}</em>
          </Reveal>
          <Reveal as="p" className="beaches-lede" delay={110}>{b.pieces.lede}</Reveal>
        </div>
        <ul className="beach-piece-grid">
          {pieceList.map((p, idx) => {
            const copy = t.stepper.pieceStep.pieces[p.id] || {}
            const img = p.homeImages && p.homeImages[0]
            return (
              <Reveal as="li" className="beach-piece-card" delay={idx * 60} key={p.id}>
                <a href={'#/design?piece=' + p.id} className="beach-piece-link">
                  <div className="beach-piece-media">
                    {img ? (
                      <img src={img.image.replace('/raffas/', './')} alt={img.alt} loading="lazy" />
                    ) : (
                      <img src={p.designerImage} alt={p.name} loading="lazy" />
                    )}
                  </div>
                  <div className="beach-piece-body">
                    <h3 lang="pt-BR">{p.name}</h3>
                    <p>{(b.pieces.items && b.pieces.items[p.id]) || copy.cutNote || copy.text}</p>
                    <p className="beach-piece-foot">
                      <strong>{price(p.priceBrl)}</strong>
                      <span>{b.pieces.cta}</span>
                    </p>
                  </div>
                </a>
              </Reveal>
            )
          })}
        </ul>
      </section>

      <section className="beach-addon" id="dia-de-praia" aria-labelledby="beach-addon-title">
        <Reveal className="beach-addon-inner">
          <div className="beach-addon-media">
            <Photo name="beach-day-chairs" alt={b.addon.title} sizes="(min-width: 900px) 32vw, 100vw" widths={[800, 1400]} />
          </div>
          <div className="beach-addon-copy">
            <p className="eyebrow">{b.addon.eyebrow}</p>
            <h2 id="beach-addon-title">{b.addon.title}</h2>
            <p>{b.addon.text}</p>
            <details className="beach-addon-details">
              <summary>{b.addon.details}</summary>
              <ul>
                {b.addon.included.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </details>
            <p className="beach-addon-foot">
              <strong>{format(b.addon.price, { price: price(BEACH_DAY_BRL) })}</strong>
              <a className="btn btn-outline" href="#/design">{b.addon.cta}</a>
            </p>
          </div>
        </Reveal>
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
