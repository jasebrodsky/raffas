import { PatternStrip } from './DPattern'
import PiecesSection from './PiecesSection'
import { formatPrice } from './pricing'
import { BEACH_DAY_BRL } from './d4Store'
import { useEffect, useRef, useState } from 'react'
import { Reveal } from './ui'
import RioIcon from './RioIcons'
import { beaches } from './content'
import { useI18n } from './i18n'
import InspirationModal, { InspirationCorner } from './InspirationModal'
import { setChosenBeach, useChosenBeach } from './beachMemory'
import BeachCoords from './BeachCoords'
import PatternBackdrop from './PatternBackdrop'
import { useVersion, isDVersion } from './version'
import { dx } from './d4x'
import { d4 } from './d4copy'
import { WornGallery } from './DSocial'
import './beaches.css'



const dayStem = (id) => (['arpoador', 'calcadao', 'praia'].includes(id) ? 'c-' + id : id)
const beachDesignHref = (printId, piece) =>
  '#/design?print=' + printId + (piece ? '&piece=' + piece : '')

// Version C · Beaches — home sections: "Choose your beach" (11 print cards in coastal
// order), the four beachwear pieces, and the optional hosted beach-day add-on.
export default function BeachesHome() {
  const { t, lang } = useI18n()
  const b = t.home.beaches
  const version = useVersion()
  const x = dx(lang)
  const [inspirationId, setInspirationId] = useState(null)
  // Coast map: `selectedId` is set by tap/click only; `previewId` is a hover/focus/scroll highlight.
  const [selectedId, setSelectedId] = useState(null)
  const [previewId, setPreviewId] = useState(null)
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
                onClick={(e) => { if (e.target.closest('button, a')) return; setSelectedId(beach.id); setInspirationId(beach.printId) }}
              >
                <div className="beach-card-art">
                  <button type="button" onClick={() => { setSelectedId(beach.id); setInspirationId(beach.printId) }} className="beach-card-swatch" aria-haspopup="dialog" aria-label={beach.name + ' — ' + t.inspiration.see}>
                    <img src={isDVersion(version) ? './fabric/' + beach.printId + '.webp' : beach.image} alt={beach.name + ' — ' + meta.subtitle} loading="lazy" />
                  </button>
                  <InspirationCorner printId={beach.printId} onOpen={setInspirationId} />
                  <span className="beach-card-num" aria-hidden="true">{String(idx + 1).padStart(2, '0')}</span>
                </div>
                <div className="beach-card-body">
                  <h3 className="beach-card-name" lang="pt-BR">{beach.name}</h3>
                  <p className="beach-card-vibe">{item.vibe}</p>
                  {isDVersion(version) ? (
                    <a className="d4-textlink d4-choose-link" href={beachDesignHref(beach.printId)} onClick={(e) => { e.stopPropagation(); setChosenBeach(beach.id) }}>{d4(lang).chooseThisBeach}</a>
                  ) : <BeachCoords id={beach.id} />}
                </div>
              </Reveal>
            )
          })}
        </ol>

      </section>

      {isDVersion(version) && version !== 'f' && <PiecesSection />}

      {isDVersion(version) && (() => {
        const bd = d4(lang).beachDaysHome || d4('en').beachDaysHome
        const inc = d4(lang).dayIncluded || d4('en').dayIncluded
        return (
        <section className="d4-days" id="dia-de-praia" aria-labelledby="d4-days-title">
          <div className="d4-days-head">
            <p className="eyebrow">{bd.eyebrow}</p>
            <h2 id="d4-days-title">{bd.title}</h2>
            <p className="d4-days-intro">{bd.intro}</p>
          </div>
          <div className="d4-day-included d4-days-included">
            <ul>
              {inc.items.map((label, i) => (
                <li key={label}><span className="d4-day-included-icon" aria-hidden="true">{['⛱', '🥥', '☀', '☂'][i]}</span><span>{label}</span></li>
              ))}
            </ul>
          </div>
          <ul className="d4-days-row">
            {beaches.map((beach) => (
              <li key={beach.printId} className="d4-days-card">
                <a href={'#/design?day=1&print=' + beach.printId} onClick={() => setChosenBeach(beach.id)}>
                  <span className="d4-days-photo"><img src={'./inspiration/' + dayStem(beach.printId) + '-800.webp'} srcSet={'./inspiration/' + dayStem(beach.printId) + '-800.webp 800w, ./inspiration/' + dayStem(beach.printId) + '-1400.webp 1400w'} sizes="(max-width: 767px) 78vw, 300px" alt={beach.name} loading="lazy" /></span>
                  <span className="d4-days-name">{bd.dayAt.replace('{beach}', beach.name)}</span>
                  <span className="d4-days-price">{bd.from.replace('{price}', formatPrice(BEACH_DAY_BRL))}</span>
                  <span className="d4-textlink">{bd.book} →</span>
                </a>
              </li>
            ))}
          </ul>
          <p className="d4-days-redeem"><a className="bw-link-btn" href="#/redeem">{x.redeemLink} →</a></p>
        </section>
        )
      })()}

      {isDVersion(version) && <WornGallery />}

      <InspirationModal
        printId={inspirationId}
        onClose={() => setInspirationId(null)}
        onBookDay={isDVersion(version) ? (printId) => {
          const bb = beaches.find((y) => y.printId === printId)
          if (bb) setChosenBeach(bb.id)
          setInspirationId(null)
          window.location.hash = '#/design?day=1&print=' + printId
        } : undefined}
        onChoose={(printId) => {
          const bb = beaches.find((x) => x.printId === printId)
          if (bb) setChosenBeach(bb.id)
          setInspirationId(null)
          window.location.hash = beachDesignHref(printId)
        }}
      />
    </>
  )
}
