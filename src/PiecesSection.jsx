import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useI18n } from './i18n'
import { formatPrice, piecePrices } from './pricing'
import { pieceName } from './stepperShared'
import { composePiece } from './PiecePatternThumb'
import { d4 } from './d4copy'
import { TOWEL_BRL, HAT_BRL, BOTTLE_BRL, CANGA_BRL } from './d4Store'
import PreviewLightbox from './PreviewLightbox'

const CYCLE = ['praia', 'calcadao', 'leme', 'arpoador']
const MAIN = ['bikini', 'sunga', 'shorts']
const SET = ['canga', 'towel', 'hat', 'bottle']

function PrintImage({ piece, print }) {
  const [u, setU] = useState(null)
  useEffect(() => {
    let alive = true
    if (['towel', 'hat', 'bottle'].includes(piece)) setU('./' + piece + '/' + print + '.webp')
    else composePiece(piece, './patterns/' + print + '.webp').then((x) => { if (alive) setU(x) }).catch(() => {})
    return () => { alive = false }
  }, [piece, print])
  return <span className="d4-pieces-media is-static">{u && <img src={u} alt="" className="is-on" />}</span>
}

function CycleImage({ piece, onIndex }) {
  const [urls, setUrls] = useState([])
  const [i, setI] = useState(0)
  useEffect(() => {
    let alive = true
    if (piece === 'bikini' || piece === 'sunga' || piece === 'shorts' || piece === 'canga') {
      Promise.all(CYCLE.map((p) => composePiece(piece, './patterns/' + p + '.webp').catch(() => null))).then((u) => { if (alive) setUrls(u) })
    } else {
      setUrls(CYCLE.map((p) => './' + piece + '/cut/' + p + '.webp'))
    }
    return () => { alive = false }
  }, [piece])
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const t = setInterval(() => setI((x) => { const n = (x + 1) % CYCLE.length; onIndex?.(n); return n }), 3200)
    return () => clearInterval(t)
  }, [])
  return (
    <span className="d4-pieces-media">
      {urls.map((u, k) => u && <img key={k} src={u} alt="" aria-hidden="true" className={k === i ? 'is-on' : ''} loading="lazy" />)}
    </span>
  )
}

const SIZE_LABEL = { en: 'Sizes', pt: 'Tamanhos', es: 'Tallas', fr: 'Tailles', it: 'Taglie', de: 'Größen' }
const SIZE_INFO = {
  bikini: { en: 'PP · P · M · G · GG, with a size guide on the piece step.', pt: 'PP · P · M · G · GG, com guia de medidas na etapa da peça.' },
  sunga: { en: 'PP · P · M · G · GG, with a size guide on the piece step.', pt: 'PP · P · M · G · GG, com guia de medidas na etapa da peça.' },
  shorts: { en: 'PP · P · M · G · GG, with a size guide on the piece step.', pt: 'PP · P · M · G · GG, com guia de medidas na etapa da peça.' },
  canga: { en: 'One size.', pt: 'Tamanho único.' },
  towel: { en: 'One size, about 90 × 170 cm.', pt: 'Tamanho único, cerca de 90 × 170 cm.' },
  hat: { en: 'S/M · L.', pt: 'P/M · G.' },
  bottle: { en: 'One size, 750 ml.', pt: 'Tamanho único, 750 ml.' },
}

export function PieceDetails({ info, onClose, lang }) {
  const P = d4(lang).piecesHome || d4('en').piecesHome
  const L = d4(lang).set
  const ref = useRef(null)
  const [zoom, setZoom] = useState(false)
  const zoomRef = useRef(false)
  zoomRef.current = zoom
  useEffect(() => {
    const prev = document.activeElement
    ref.current?.querySelector('.d4-piece-modal-close')?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') { if (zoomRef.current) return; e.preventDefault(); onClose() }
      if (e.key === 'Tab' && ref.current) {
        const f = [...ref.current.querySelectorAll('button, a[href]')]
        if (!f.length) return
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus() }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus() }
      }
    }
    document.addEventListener('keydown', onKey, true)
    return () => { document.removeEventListener('keydown', onKey, true); prev?.focus?.({ preventScroll: true }) }
  }, [onClose])
  const k = info.piece
  const light = info.light
  const price = (v) => formatPrice(v, lang)
  const from = k === 'towel' ? TOWEL_BRL : k === 'hat' ? HAT_BRL : k === 'bottle' ? BOTTLE_BRL : k === 'canga' ? CANGA_BRL : piecePrices[k]
  const nm = ['towel', 'hat'].includes(k) ? d4(lang).setNames[k] : k === 'bottle' ? d4(lang).bottle : pieceName(k)
  const care = k === 'towel' ? L.towelCare : k === 'hat' ? L.hatCare : k === 'bottle' ? L.bottleCare : k === 'canga' ? L.cangaCare : L.care
  const pr = info.print || 'praia'
  const img = ['towel', 'hat', 'bottle'].includes(k) ? './' + k + '/' + pr + '.webp' : null
  const media = info.print ? <PrintImage piece={k} print={pr} /> : img ? <img src={img} alt="" /> : <CycleImage piece={k} />
  const pt = lang === 'pt'
  const zoomText = pt ? 'Ampliar' : 'Zoom'
  const zoomLabel = (pt ? 'Ampliar foto · ' : 'Zoom photo · ') + nm
  const sizeInfo = SIZE_INFO[k]?.[pt ? 'pt' : 'en'] || SIZE_INFO[k]?.en || ''
  return createPortal(
    <div className="d4-piece-modal-backdrop" onClick={onClose}>
      <div className={'d4-piece-modal' + (light ? ' is-light' : '')} role="dialog" aria-modal="true" aria-label={nm} ref={ref} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="d4-piece-modal-close" onClick={onClose} aria-label={L.close}>×</button>
        <div className="d4-piece-modal-media">
          <button type="button" className="d4-piece-modal-zoom" onClick={() => setZoom(true)} aria-label={zoomLabel}>
            {media}
            <span className="d4-piece-modal-zoomhint" aria-hidden="true"><svg viewBox="0 0 24 24" width="15" height="15"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M15.5 15.5 21 21M10.5 7.5v6M7.5 10.5h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>{zoomText}</span>
          </button>
        </div>
        <div className="d4-piece-modal-copy">
          <h2 lang={['bikini','sunga','shorts','canga'].includes(k) ? 'pt-BR' : undefined}>{light && d4(lang).setNames[k] ? d4(lang).setNames[k] : nm}</h2>
          <p className="d4-piece-modal-price">{P.from.replace('{price}', price(from))}</p>
          <p className="d4-piece-modal-desc">{P.lines[k]}</p>
          {light && d4(lang).setNames[k + 'Custom'] && d4(lang).setNames[k + 'Custom'].replace(/[.\s]+$/, '') !== String(P.lines[k] || '').replace(/[.\s]+$/, '') && <p className="d4-piece-modal-desc">{d4(lang).setNames[k + 'Custom']}</p>}
          <dl className="d4-piece-modal-specs">
            {!light && <><dt>{L.makeYours}</dt><dd>{L.mkMain}</dd></>}
            <dt>{SIZE_LABEL[lang] || SIZE_LABEL.en}</dt><dd>{sizeInfo}</dd>
            <dt>{L.fabricCare}</dt><dd>{care}</dd>
          </dl>
          <div className="d4-piece-modal-cta">
            {info.onChoose ? <button type="button" className="btn btn-terracotta" onClick={() => { info.onChoose(k); onClose() }}>{light ? L.addToSet : L.choosePiece} →</button> : <a className="btn btn-terracotta" href={'#/design?start=' + k} onClick={onClose}>{light ? L.addToSet : L.choosePiece} →</a>}
          </div>
        </div>
      </div>
      <PreviewLightbox open={zoom} onClose={() => setZoom(false)} lang={lang}>
        <div className="d4-piece-modal-media d4-piece-zoom-media">{media}</div>
      </PreviewLightbox>
    </div>,
    document.body,
  )
}

export default function PiecesSection() {
  const [details, setDetails] = useState(null)
  useEffect(() => {
    const on = (e) => setDetails(e.detail)
    window.addEventListener('raffas-piece-details', on)
    return () => window.removeEventListener('raffas-piece-details', on)
  }, [])
  const { lang } = useI18n()
  const P = d4(lang).piecesHome || d4('en').piecesHome
  const price = (v) => formatPrice(v, lang)
  const from = (k) => (k === 'towel' ? TOWEL_BRL : k === 'hat' ? HAT_BRL : k === 'bottle' ? BOTTLE_BRL : k === 'canga' ? CANGA_BRL : piecePrices[k])
  const name = (k) => (k === 'towel' ? d4(lang).setNames?.towel || 'Beach towel' : k === 'hat' ? d4(lang).setNames?.hat || 'Trucker hat' : k === 'bottle' ? d4(lang).bottle : k === 'canga' ? pieceName('canga') : pieceName(k))
  const [selected, setSelected] = useState(null)
  const shown = useRef({})
  const chooseLabel = P.choosePiece || d4('en').piecesHome.choosePiece || 'Choose {piece} →'
  const detailsLabel = d4(lang).set?.details || P.details
  const card = (k, small) => {
    const on = selected === k
    const go = () => { window.location.hash = '#/design?start=' + k + '&print=' + CYCLE[shown.current[k] || 0] }
    return (
    <article key={k} className={'d4-pieces-card' + (small ? ' is-small' : '') + (on ? ' is-selected' : '')}>
      <div className="d4-pieces-media-wrap">
        <button type="button" className="d4-pieces-link" aria-pressed={on} aria-label={name(k)} onClick={() => setSelected(on ? null : k)}>
          <CycleImage piece={k} onIndex={(n) => { shown.current[k] = n }} />
        </button>
        <button type="button" className="d4-pieces-info" aria-haspopup="dialog" aria-label={detailsLabel + ' · ' + name(k)} title={detailsLabel} onClick={(e) => { e.stopPropagation(); window.dispatchEvent(new CustomEvent('raffas-piece-details', { detail: { piece: k, light: SET.includes(k), trigger: e.currentTarget } })) }}>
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
  }
  return (
    <section className="d4-pieces" id="pecas" aria-labelledby="d4-pieces-title">
      <div className="d4-pieces-inner">
        <p className="eyebrow">{P.eyebrow}</p>
        <h2 id="d4-pieces-title" className="headline-pair">{P.title}</h2>
        <h3 className="d4-pieces-row-title">{P.mainRow}</h3>
        <div className="d4-pieces-row is-main">{MAIN.map((k) => card(k, false))}</div>
        <h3 className="d4-pieces-row-title">{P.setRow}</h3>
        <div className="d4-pieces-row is-set">{SET.map((k) => card(k, true))}</div>
      </div>
      {details && <PieceDetails info={details} lang={lang} onClose={() => setDetails(null)} />}
    </section>
  )
}
