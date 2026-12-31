import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useI18n } from './i18n'
import { formatPrice, piecePrices } from './pricing'
import { beaches } from './content'
import { pieceName } from './stepperShared'
import { composePiece } from './PiecePatternThumb'
import { d4 } from './d4copy'
import { TOWEL_BRL, HAT_BRL, BOTTLE_BRL, CANGA_BRL } from './d4Store'
import { PieceDetails } from './PiecesSection'
import { setChosenBeach } from './beachMemory'
import './lookbook.css'

const MAIN = ['bikini', 'sunga', 'shorts']
const SET = ['canga', 'towel', 'hat', 'bottle']

const COPY = {
  en: { kicker: 'Rio beachwear · The {beach} print', wear: 'Wear {beach}', see: 'See the {beach} print', rail: 'Choose a beach', original: 'Original Rio print', eyebrow: 'Wear your beach', collection: 'The {beach} collection', shopAll: 'Shop all {beach} pieces' },
  pt: { kicker: 'Moda praia do Rio · A estampa {beach}', wear: 'Vestir {beach}', see: 'Ver a estampa {beach}', rail: 'Escolha uma praia', original: 'Estampa original do Rio', eyebrow: 'Vista a sua praia', collection: 'A coleção {beach}', shopAll: 'Ver todas as peças {beach}' },
  es: { kicker: 'Moda de playa de Río · El estampado {beach}', wear: 'Llevar {beach}', see: 'Ver el estampado {beach}', rail: 'Elige una playa', original: 'Estampado original de Río', eyebrow: 'Viste tu playa', collection: 'La colección {beach}', shopAll: 'Ver todas las piezas {beach}' },
  fr: { kicker: 'Mode plage de Rio · L’imprimé {beach}', wear: 'Porter {beach}', see: 'Voir l’imprimé {beach}', rail: 'Choisissez une plage', original: 'Imprimé original de Rio', eyebrow: 'Portez votre plage', collection: 'La collection {beach}', shopAll: 'Voir toutes les pièces {beach}' },
  it: { kicker: 'Moda mare di Rio · La stampa {beach}', wear: 'Indossa {beach}', see: 'Vedi la stampa {beach}', rail: 'Scegli una spiaggia', original: 'Stampa originale di Rio', eyebrow: 'Indossa la tua spiaggia', collection: 'La collezione {beach}', shopAll: 'Vedi tutti i capi {beach}' },
  de: { kicker: 'Rio-Bademode · Der {beach}-Print', wear: '{beach} tragen', see: 'Den {beach}-Print ansehen', rail: 'Strand wählen', original: 'Original Rio Print', eyebrow: 'Trag deinen Strand', collection: 'Die {beach}-Kollektion', shopAll: 'Alle {beach}-Teile ansehen' },
}
const fill = (s, b) => (s || '').replace('{beach}', b)
const shortName = (b) => (b.id === 'ipanema' ? 'Ipanema' : b.id === 'barra' ? 'Barra' : b.name)
const railName = (b) => (b.id === 'ipanema' ? 'Ipanema · Posto 9' : b.id === 'barra' ? 'Barra' : b.name)

const look = (printId, mobile) => (mobile ? './lookbook/' + printId + '-m-780.webp' : './lookbook/' + printId + '-d-1800.webp')
const lookSrcSet = (printId) => './lookbook/' + printId + '-d-1100.webp 1100w, ./lookbook/' + printId + '-d-1800.webp 1800w'
const fabric = (printId) => './fabric/' + printId + '.webp'

function preload(printId) {
  const mobile = window.matchMedia('(max-width: 767px)').matches
  const img = new Image()
  if (!mobile) img.srcset = lookSrcSet(printId)
  img.src = look(printId, mobile)
  const f = new Image()
  f.src = fabric(printId)
}

function LookImage({ printId, eager }) {
  return (
    <picture>
      <source media="(max-width: 767px)" srcSet={look(printId, true)} />
      <img src={look(printId, false)} srcSet={lookSrcSet(printId)} sizes="(max-width: 767px) 100vw, 80vw" alt="" decoding="async" loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} />
    </picture>
  )
}

function PieceImg({ piece, print }) {
  const [u, setU] = useState(null)
  useEffect(() => {
    let alive = true
    if (['towel', 'hat', 'bottle'].includes(piece)) setU('./' + piece + '/' + print + '.webp')
    else composePiece(piece, './patterns/' + print + '.webp').then((x) => { if (alive) setU(x) }).catch(() => {})
    return () => { alive = false }
  }, [piece, print])
  return <span className="d4-pieces-media is-static">{u && <img src={u} alt="" className="is-on" loading="lazy" />}</span>
}

function CollectionCards({ beach, lang, selected, setSelected, small }) {
  const P = d4(lang).piecesHome || d4('en').piecesHome
  const price = (v) => formatPrice(v, lang)
  const from = (k) => (k === 'towel' ? TOWEL_BRL : k === 'hat' ? HAT_BRL : k === 'bottle' ? BOTTLE_BRL : k === 'canga' ? CANGA_BRL : piecePrices[k])
  const name = (k) => (k === 'towel' ? d4(lang).setNames?.towel || 'Beach towel' : k === 'hat' ? d4(lang).setNames?.hat || 'Trucker hat' : k === 'bottle' ? d4(lang).bottle : pieceName(k))
  const chooseLabel = P.choosePiece || 'Choose {piece} →'
  const detailsLabel = d4(lang).set?.details || P.details
  const list = small ? SET : MAIN
  return (
    <div className={'d4-pieces-row ' + (small ? 'is-set' : 'is-main')}>
      {list.map((k) => {
        const on = selected === k
        const go = () => { window.location.hash = '#/design?start=' + k + '&print=' + beach.printId }
        return (
          <article key={k} className={'d4-pieces-card' + (small ? ' is-small' : '') + (on ? ' is-selected' : '')}>
            <div className="d4-pieces-media-wrap">
              <button type="button" className="d4-pieces-link" aria-pressed={on} aria-label={name(k)} onClick={() => setSelected(on ? null : k)}>
                <PieceImg piece={k} print={beach.printId} />
              </button>
              <button type="button" className="d4-pieces-info" aria-haspopup="dialog" aria-label={detailsLabel + ' · ' + name(k)} title={detailsLabel} onClick={(e) => { e.stopPropagation(); window.dispatchEvent(new CustomEvent('raffas-piece-details', { detail: { piece: k, print: beach.printId, light: SET.includes(k), trigger: e.currentTarget } })) }}>
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" strokeWidth="1.6" /><circle cx="12" cy="7.8" r="1.2" fill="currentColor" /><path d="M12 11v6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
              </button>
              {on && <span className="card-check" aria-hidden="true">✓</span>}
              {on && (
                <div className="d4-tile-choose-wrap d4-pieces-choose-wrap">
                  <button type="button" className="btn btn-terracotta d4-tile-choose" onClick={(e) => { e.stopPropagation(); go() }}>{chooseLabel.replace('{piece}', name(k))}</button>
                </div>
              )}
            </div>
            <div className="d4-pieces-body">
              <div className="d4-pieces-title"><strong lang={MAIN.includes(k) || k === 'canga' ? 'pt-BR' : undefined}>{name(k)}</strong><span>{P.from.replace('{price}', price(from(k)))}</span></div>
              <p>{P.lines[k]}</p>
            </div>
          </article>
        )
      })}
    </div>
  )
}

export default function LookbookHero({ onSeePrint }) {
  const { t, lang } = useI18n()
  const L = COPY[lang] || COPY.en
  const list = beaches
  const startIdx = Math.max(0, list.findIndex((b) => b.id === 'leme'))
  const [idx, setIdx] = useState(startIdx)
  const [prev, setPrev] = useState(null)
  const [tick, setTick] = useState(0)
  const [paused, setPaused] = useState(false)
  const [selected, setSelected] = useState(null)
  const [details, setDetails] = useState(null)
  const touch = useRef(null)
  const beach = list[idx]
  const prevBeach = prev == null ? null : list[prev]
  const meta = (b) => t.home.prints.printMeta[b.printId] || {}
  const vibe = (b) => (t.home.beaches.items[b.id] || {}).vibe || ''

  const go = useCallback((next) => {
    setIdx((cur) => {
      const n = (next + list.length) % list.length
      if (n === cur) return cur
      setPrev(cur)
      setTick((x) => x + 1)
      return n
    })
    setSelected(null)
  }, [list.length])

  useEffect(() => {
    if (prev == null) return undefined
    const id = setTimeout(() => setPrev(null), 1500)
    return () => clearTimeout(id)
  }, [prev, tick])

  useEffect(() => {
    const n = list.length
    ;[idx + 1, idx - 1 + n, idx].forEach((i) => preload(list[i % n].printId))
  }, [idx, list])

  useEffect(() => {
    const on = (e) => setDetails(e.detail)
    window.addEventListener('raffas-piece-details', on)
    return () => window.removeEventListener('raffas-piece-details', on)
  }, [])

  useEffect(() => {
    if (paused) return undefined
    const id = setInterval(() => { if (!document.hidden) go(idx + 1) }, 6000)
    return () => clearInterval(id)
  }, [paused, idx, go])

  const onTouchStart = (e) => { const p = e.touches[0]; touch.current = { x: p.clientX, y: p.clientY }; setPaused(true) }
  const onTouchEnd = (e) => {
    if (!touch.current) return
    const p = e.changedTouches[0]
    const dx = p.clientX - touch.current.x
    const dy = p.clientY - touch.current.y
    touch.current = null
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) go(idx + (dx < 0 ? 1 : -1))
  }

  const wear = () => { setChosenBeach(beach.id); window.location.hash = '#/design?print=' + beach.printId }
  const layers = useMemo(() => (prevBeach ? [prevBeach, beach] : [beach]), [prevBeach, beach])
  const key = (b) => b.printId + '-' + tick

  return (
    <>
      <section
        className="lb-hero"
        id="top"
        aria-roledescription="carousel"
        aria-label={L.rail}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onPointerDown={() => setPaused(true)}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <div className="lb-photo">
          {layers.map((b) => (
            <div key={key(b)} className={'lb-photo-layer' + (b === beach ? ' is-current' : ' is-prev')} aria-hidden={b !== beach}>
              <LookImage printId={b.printId} eager={b.id === 'leme'} />
            </div>
          ))}
          <div className="lb-shade" aria-hidden="true" />
          <div className="lb-copy" aria-live="polite">
            <p className="lb-kicker" key={'k' + tick}><span>{fill(L.kicker, shortName(beach))}</span></p>
            <h1 className="lb-name" key={'n' + tick} lang="pt-BR"><span>{shortName(beach)}</span></h1>
            <p className="lb-line" key={'l' + tick}><span>{vibe(beach)}</span></p>
            <div className="lb-actions" key={'a' + tick}>
              <a className="lb-cta" href={'#/design?print=' + beach.printId} onClick={(e) => { e.preventDefault(); wear() }}>{fill(L.wear, shortName(beach))} <span aria-hidden="true">→</span></a>
              <button type="button" className="lb-see" onClick={(e) => onSeePrint && onSeePrint(beach.printId, e.currentTarget)}>{fill(L.see, shortName(beach))}</button>
            </div>
          </div>
          <nav className="lb-rail" aria-label={L.rail}>
            {list.map((b, i) => (
              <button key={b.id} type="button" className={'lb-rail-btn' + (i === idx ? ' is-active' : '')} aria-current={i === idx ? 'true' : undefined} onClick={() => go(i)} lang="pt-BR">{railName(b)}</button>
            ))}
          </nav>
        </div>
        <div className="lb-seam" aria-hidden="true" />
        <div className="lb-panel">
          {layers.map((b) => (
            <div key={key(b)} className={'lb-fabric' + (b === beach ? ' is-current' : ' is-prev')} style={{ backgroundImage: 'url(' + fabric(b.printId) + ')' }} aria-hidden="true" />
          ))}
          <p className="lb-selv" key={'s' + tick}><span lang="pt-BR">{shortName(beach)}</span> · <span>{meta(beach).subtitle}</span> · <span>{L.original}</span></p>
        </div>
      </section>

      <section className="lb-collection" id="pecas" aria-labelledby="lb-collection-title">
        <div className="lb-collection-inner">
          <div className="lb-collection-head">
            <div>
              <p className="eyebrow">{L.eyebrow}</p>
              <h2 id="lb-collection-title" key={'c' + tick}>{fill(L.collection, shortName(beach))}</h2>
            </div>
            <a className="lb-shopall" href={'#/design?print=' + beach.printId} onClick={() => setChosenBeach(beach.id)}>{fill(L.shopAll, shortName(beach))} →</a>
          </div>
          <div className="lb-collection-stage">
            {layers.map((b) => (
              <div key={key(b)} className={'lb-collection-layer' + (b === beach ? ' is-current' : ' is-prev')} aria-hidden={b !== beach} inert={b !== beach ? '' : undefined}>
                <CollectionCards beach={b} lang={lang} selected={b === beach ? selected : null} setSelected={setSelected} small={false} />
                <CollectionCards beach={b} lang={lang} selected={b === beach ? selected : null} setSelected={setSelected} small />
              </div>
            ))}
          </div>
        </div>
      </section>
      {details && <PieceDetails info={details} lang={lang} onClose={() => setDetails(null)} />}
    </>
  )
}
