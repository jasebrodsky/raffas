import { useEffect, useMemo, useRef, useState } from 'react'
import { useI18n } from './i18n'
import { beaches, beachByPrintId } from './content'
import { formatPrice, piecePrices } from './pricing'
import { d4 } from './d4copy'
import { dx } from './d4x'
import {
  useBag, updateBag, loadBag, standardDetails, itemPrice, uid,
  TOWEL_BRL, HAT_BRL, BOTTLE_BRL, CANGA_BRL, CANGA_SET_BRL, BEACH_DAY_BRL, SET_INITIALS_BRL, ENGRAVE_BRL, EMBROIDERY_BRL, FITTING_BRL, PREMIUM_BRL, PREMIUM_OPTIONS, SET_KINDS, setLines,
} from './d4Store'
import { accessoryGroups, embroideryPresets, embroideryThreads, standardSizes } from './stepperData'
import { pieceName } from './stepperShared'
import { shortCoords } from './beachMemory'
import LookbookHero, { CollectionCards, shortName, ACCENT } from './LookbookHero'
import { PieceDetails } from './PiecesSection'
import PhotoCustomizer from './customizer/PhotoCustomizer'
import { BookedElsewhere } from './DPlatform'
import { WornGallery } from './DSocial'
import { SizeGuide } from './DChrome'
import { Reveal } from './ui'
import { g, fill } from './gCopy'
import GPrintStory from './GPrintStory'
import './g.css'

const freshDraft = (print) => ({ id: uid(), print, piece: null, size: 'M', details: {}, embroidery: '', embroideryThread: 'offwhite', fitting: false, fittingDate: '', fittingSlot: '', fittingArea: '', matchCanga: false, bottleQty: 0, gift: false, giftName: '', giftEmail: '', giftMessage: '', hidePrices: false, setStage: false, justSet: false, set: { canga: { qty: 0, initials: '' }, towel: { qty: 0, initials: '' }, hat: { qty: 0, size: 'M', initials: '' }, bottle: { qty: 0, name: '' } } })
export const MAIN = ['bikini', 'sunga', 'shorts']
export const SET = ['canga', 'towel', 'hat', 'bottle']
const dayStem = (id) => (['arpoador', 'calcadao', 'praia'].includes(id) ? 'c-' + id : id)
export const beachBySlug = (slug) => beaches.find((b) => b.id === slug || b.printId === slug) || null
const pieceLabel = (k, lang) => (k === 'towel' ? d4(lang).setNames?.towel || 'Beach towel' : k === 'hat' ? d4(lang).setNames?.hat || 'Trucker hat' : k === 'bottle' ? d4(lang).bottle : pieceName(k))
const fromPrice = (k) => (k === 'towel' ? TOWEL_BRL : k === 'hat' ? HAT_BRL : k === 'bottle' ? BOTTLE_BRL : k === 'canga' ? CANGA_BRL : piecePrices[k])
const go = (hash) => { window.location.hash = hash }

const G_EDIT = 'raffas.g.edit'
export function gEditTarget(item, kind) {
  const beach = beachByPrintId[item.print]
  const slug = beach ? beach.id : item.print
  let piece = kind
  if (!piece) {
    if (item.piece === 'set') piece = setLines(item)[0]?.kind || 'canga'
    else piece = item.piece
  }
  try { sessionStorage.setItem(G_EDIT, JSON.stringify({ id: item.id, kind: piece })) } catch { /* ignore */ }
  return '#/beach/' + slug + '/' + piece
}
function readGEdit() {
  try { return JSON.parse(sessionStorage.getItem(G_EDIT) || 'null') } catch { return null }
}
function clearGEdit() {
  try { sessionStorage.removeItem(G_EDIT) } catch { /* ignore */ }
}

// Add a G item to the bag, keeping set items grouped per beach so the set discount
// and the canga set price apply in the bag.
export function addGItem(item) {
  updateBag((b) => {
    let items = [...b.items]
    const same = (it) => it.kind !== 'gift' && it.print === item.print
    if (item.piece === 'set') {
      const idx = items.findIndex((it) => same(it) && (MAIN.includes(it.piece) || it.piece === 'set'))
      if (idx >= 0) {
        const host = items[idx]
        const set = { ...freshDraft(item.print).set, ...(host.set || {}) }
        for (const k of SET_KINDS) {
          const add = item.set?.[k]
          if (add && add.qty > 0) set[k] = { ...set[k], ...add, qty: Math.min(4, (set[k]?.qty || 0) + add.qty) }
        }
        items[idx] = { ...host, set }
      } else items.push(item)
    } else {
      const idx = items.findIndex((it) => same(it) && it.piece === 'set')
      if (idx >= 0 && MAIN.includes(item.piece)) {
        item = { ...item, set: { ...freshDraft(item.print).set, ...(items[idx].set || {}) } }
        items.splice(idx, 1)
      }
      items.push(item)
    }
    return { ...b, items, print: b.print || item.print, requested: false }
  })
}

function useDetails() {
  const [details, setDetails] = useState(null)
  useEffect(() => {
    const on = (e) => setDetails(e.detail)
    window.addEventListener('raffas-piece-details', on)
    return () => window.removeEventListener('raffas-piece-details', on)
  }, [])
  return [details, setDetails]
}

// ---------- Homepage sections ----------
const cardBand = (() => { try { const q = new URLSearchParams(window.location.search); const h = new URLSearchParams((window.location.hash.split('?')[1] || '')); return q.get('cards') === 'band' || h.get('cards') === 'band' } catch { return false } })()
const flipOn = (() => { try { const q = new URLSearchParams(window.location.search); const h = new URLSearchParams((window.location.hash.split('?')[1] || '')); return q.get('flip') === '1' || h.get('flip') === '1' } catch { return false } })()

export function GHomeSections() {
  const { t, lang } = useI18n()
  const [flipped, setFlipped] = useState(null)
  const L = g(lang)
  const price = (v) => formatPrice(v, lang)
  const minMain = Math.min(...MAIN.map((k) => piecePrices[k]))
  return (
    <>
      <section className={"g-collections" + (cardBand ? " is-band" : "") + (flipOn ? " is-flip" : "")} id="momentos" aria-labelledby="g-collections-title">
        <div className="g-inner">
          <div className="g-head">
            <Reveal as="p" className="eyebrow">{L.collectionsEyebrow}</Reveal>
            <Reveal as="h2" id="g-collections-title" delay={60}>{L.findTitle}</Reveal>
            <Reveal as="p" className="g-lede" delay={110}>{L.collectionsLede}</Reveal>
          </div>
          <ul className="g-grid">
            {beaches.map((b, i) => {
              const meta = t.home.prints.printMeta[b.printId] || {}
              return (
                <Reveal as="li" key={b.id} delay={(i % 3) * 80} className={'g-card' + (flipped === b.id ? ' is-flipped' : '')} style={{ '--delay': (i % 3) * 80 + 'ms', '--g-accent': ACCENT[b.printId] }}>
                  <div className="g-flip">
                    <div className="g-flip-face g-flip-front" aria-hidden={flipped === b.id}>
                      <div className="g-card-media">
                      <a href={'#/beach/' + b.id} style={{ '--g-accent': ACCENT[b.printId] }} tabIndex={flipped === b.id ? -1 : undefined}>
                        <span className="g-card-photo">
                          <img src={'./lookbook/' + b.printId + '-m-780.webp'} srcSet={'./lookbook/' + b.printId + '-m-780.webp 780w, ./lookbook/' + b.printId + '-d-1100.webp 1100w'} sizes="(max-width: 767px) 92vw, 30vw" alt={shortName(b)} loading="lazy" />
                          <span className="g-card-cut" aria-hidden="true" style={{ backgroundImage: 'url(./fabric-seamless/' + b.printId + '.webp)' }} />
                          <svg className="g-card-seam" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                            <line x1="0" y1="100" x2="100" y2="0" stroke="#F5EFE4" strokeWidth="9" vectorEffect="non-scaling-stroke" />
                            <line x1="0" y1="100" x2="100" y2="0" stroke="#B08D57" strokeWidth="2.4" strokeDasharray="7 5" vectorEffect="non-scaling-stroke" />
                          </svg>
                        </span>
                      </a>
                      {flipOn && !cardBand && (
                        <button type="button" className="g-card-corner" aria-label={fill(L.seePrintAria, { beach: shortName(b) })} onClick={() => setFlipped(b.id)} tabIndex={flipped === b.id ? -1 : undefined}>
                          <span className="g-card-corner-label" aria-hidden="true"><svg viewBox="0 0 24 24" width="13" height="13"><path d="M4 9a8 8 0 0 1 14-3l2 2M20 15a8 8 0 0 1-14 3l-2-2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><path d="M20 3v5h-5M4 21v-5h5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>{L.seePrint}</span>
                        </button>
                      )}
                      </div>
                      <a className="g-card-bodylink" href={'#/beach/' + b.id} tabIndex={flipped === b.id ? -1 : undefined}>
                        <span className="g-card-band" aria-hidden="true" style={{ backgroundImage: 'url(./fabric-seamless/' + b.printId + '.webp)' }} />
                        <span className="g-card-body">
                          <span className="g-card-top">
                            <strong className="g-card-name" lang="pt-BR">{shortName(b)}</strong>
                          </span>
                          <span className="g-card-line">{(L.personality || {})[b.id]}</span>
                          <span className="g-card-print">{meta.subtitle}</span>
                          <span className="g-card-foot"><span className="g-card-link">{fill(L.shopBeach, { beach: shortName(b) })} →</span></span>
                        </span>
                      </a>
                    </div>
                    {flipOn && !cardBand && (
                      <div className="g-flip-face g-flip-back" aria-hidden={flipped !== b.id} style={{ '--g-accent': ACCENT[b.printId], backgroundImage: 'url(./fabric-seamless/' + b.printId + '.webp)' }}>
                        <div className="g-flip-back-inner">
                          <p className="g-flip-print">{meta.subtitle}</p>
                          <strong className="g-flip-beach" lang="pt-BR">{shortName(b)}</strong>
                          <a className="btn btn-terracotta g-flip-shop" href={'#/beach/' + b.id} tabIndex={flipped === b.id ? undefined : -1}>{fill(L.shopBeach, { beach: shortName(b) })} →</a>
                          <button type="button" className="g-flip-back-btn" onClick={() => setFlipped(null)} aria-label={fill(L.flipBackAria, { beach: shortName(b) })} tabIndex={flipped === b.id ? undefined : -1}>↩ {L.flipBack}</button>
                        </div>
                      </div>
                    )}
                  </div>
                </Reveal>
              )
            })}
          </ul>
        </div>
      </section>

      <section className="g-how" id="como-funciona" aria-labelledby="g-how-title">
        <div className="g-inner">
          <div className="g-head">
            <Reveal as="p" className="eyebrow">{L.howEyebrow}</Reveal>
            <Reveal as="h2" id="g-how-title" delay={60}>{L.howTitle}</Reveal>
          </div>
          <ol className="g-steps">
            {L.steps.map((s, i) => (
              <Reveal as="li" key={s.title} delay={i * 80}>
                <span className="g-step-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </Reveal>
            ))}
          </ol>
          <Reveal className="g-maker">
            <div>
              <p className="eyebrow">{L.makerEyebrow}</p>
              <h3>{L.makerTitle}</h3>
              <p>{L.makerText}</p>
            </div>
            <div className="g-maker-fit">
              <p className="eyebrow">{L.fitEyebrow}</p>
              <h3>{L.fitTitle}</h3>
              <p>{L.fitText}</p>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  )
}

export function GComingToRio() {
  const { lang } = useI18n()
  const L = g(lang)
  return (
    <section className="g-coming g-dayhome" aria-labelledby="g-coming-title">
      <div className="g-inner g-dayhome-inner">
        <div className="g-dayhome-photo">
          <img src="./images/beach-day-chairs-1400.webp" alt="" loading="lazy" />
        </div>
        <div className="g-dayhome-copy">
          <p className="eyebrow">{L.comingEyebrow}</p>
          <h2 id="g-coming-title">{L.dayHomeTitle}</h2>
          <p>{L.dayHomeText}</p>
          <ul className="g-dayhome-facts">
            <li>{L.dayDuration}</li>
            <li>{fill(L.dayFrom, { price: formatPrice(BEACH_DAY_BRL, lang) })}</li>
            <li>{L.dayIncludedPieceShort}</li>
          </ul>
          <div className="g-dayhome-actions">
            <a className="btn btn-terracotta" href="#/beach-day">{L.dayBook} →</a>
            <a className="g-quiet-link" href="#momentos">{L.dayPair} →</a>
          </div>
        </div>
      </div>
    </section>
  )
}

// ---------- Beach page ----------
export function GBeachPage({ slug }) {
  const { t, lang } = useI18n()
  const L = g(lang)
  const beach = beachBySlug(slug)
  const [selected, setSelected] = useState(null)
  const [details, setDetails] = useDetails()
  const [toast, setToast] = useState(null)
  const [printStory, setPrintStory] = useState(false)
  const printTrigger = useRef(null)
  useEffect(() => { window.scrollTo(0, 0); setSelected(null) }, [slug])
  useEffect(() => {
    let pending = null
    try { pending = sessionStorage.getItem('raffas.g.added'); sessionStorage.removeItem('raffas.g.added') } catch { /* ignore */ }
    if (pending) { setToast(pending); const id = setTimeout(() => setToast(null), 9000); return () => clearTimeout(id) }
    return undefined
  }, [slug])
  if (!beach) return <GNotFound />
  const meta = t.home.prints.printMeta[beach.printId] || {}
  const item = t.home.beaches.items[beach.id] || {}
  const price = (v) => formatPrice(v, lang)
  const openPiece = (k) => go('#/beach/' + beach.id + '/' + k)
  return (
    <main className="g-beach" style={{ '--g-accent': ACCENT[beach.printId] }}>
      <LookbookHero fixedBeachId={beach.id} hideCollection ctaToCollection onSeePrint={(printId, trigger) => { printTrigger.current = trigger || null; setPrintStory(true) }} />
      <section className="g-story">
        <div className="g-inner">
          <p className="eyebrow">{fill(L.storyEyebrow, { beach: shortName(beach) })} · {meta.subtitle}</p>
          <p className="g-story-line">{item.vibe}</p>
          {meta.story && <p className="g-story-sub">{meta.story}</p>}
        </div>
      </section>
      <section className="lb-collection g-beach-collection" id="pecas" aria-labelledby="g-coll-title" style={{ '--lb-accent': ACCENT[beach.printId] }}>
        <div className="lb-collection-inner">
          <div className="lb-collection-head">
            <div>
              <p className="eyebrow">{L.mainPieces}</p>
              <h2 id="g-coll-title">{fill(L.collectionTitle, { beach: shortName(beach) })}</h2>
              <p className="g-lede">{fill(L.collectionLede, { print: meta.subtitle || shortName(beach) })}</p>
            </div>
          </div>
          <div className="lb-collection-stage">
            <div className="lb-collection-layer is-current">
              <CollectionCards beach={beach} lang={lang} selected={selected} setSelected={setSelected} small={false} onChoose={openPiece} />
              <p className="eyebrow g-set-label">{L.setPieces}</p>
              <CollectionCards beach={beach} lang={lang} selected={selected} setSelected={setSelected} small onChoose={openPiece} />
            </div>
          </div>
        </div>
      </section>
      <section className="g-day-strip" aria-labelledby="g-day-strip-title">
        <div className="g-inner g-day-strip-inner">
          <div className="g-day-strip-photo">
            <img src={'./inspiration/' + dayStem(beach.printId) + '-800.webp'} srcSet={'./inspiration/' + dayStem(beach.printId) + '-800.webp 800w, ./inspiration/' + dayStem(beach.printId) + '-1400.webp 1400w'} sizes="(max-width: 767px) 92vw, 44vw" alt={beach.name} loading="lazy" />
          </div>
          <div className="g-day-strip-copy">
            <p className="eyebrow">{L.stripEyebrow}</p>
            <h2 id="g-day-strip-title">{fill(L.stripTitle, { beach: shortName(beach) })}</h2>
            <p>{fill(L.stripText, { beach: shortName(beach) })}</p>
            <p className="g-day-strip-price">{fill(L.from, { price: price(BEACH_DAY_BRL) })}</p>
            <a className="g-quiet-link" href={'#/beach-day?beach=' + beach.id}>{L.stripCta} →</a>
          </div>
        </div>
      </section>
      {toast && (
        <div className="g-toast" role="status">
          <span>{L.added}</span>
          <button type="button" className="btn btn-terracotta" onClick={() => { setToast(null); window.dispatchEvent(new Event('raffas-open-bag')) }}>{L.viewBag}</button>
          <button type="button" className="g-toast-x" aria-label={d4(lang).set.close} onClick={() => setToast(null)}>×</button>
        </div>
      )}
      {details && <PieceDetails info={details} lang={lang} onClose={() => setDetails(null)} />}
      {printStory && (
        <GPrintStory
          beach={beach}
          printName={meta.subtitle || shortName(beach)}
          photoSrc={'./lookbook/' + beach.printId + '-m-780.webp'}
          photoSrcSet={'./lookbook/' + beach.printId + '-m-780.webp 780w, ./lookbook/' + beach.printId + '-d-1100.webp 1100w'}
          lang={lang}
          onClose={() => { setPrintStory(false); printTrigger.current?.focus?.() }}
          onWear={() => {
            setPrintStory(false)
            const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
            requestAnimationFrame(() => document.getElementById('pecas')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }))
          }}
        />
      )}
    </main>
  )
}

function GNotFound() {
  useEffect(() => { window.location.hash = '#/' }, [])
  return null
}

// ---------- Piece customization (focused page) ----------
export function GPiecePage({ slug, piece }) {
  const { t, lang } = useI18n()
  const L = g(lang)
  const c = d4(lang)
  const s = t.stepper
  const beach = beachBySlug(slug)
  const bag = useBag()
  const price = (v) => formatPrice(v, lang)
  const light = SET.includes(piece)
  const editRef = useState(() => readGEdit())[0]
  const editItem = editRef && bag.items.find((it) => it.id === editRef.id)
  const editing = !!(editItem && editRef.kind === piece)
  const [draft, setDraftState] = useState(() => {
    const base = { ...freshDraft(beach ? beach.printId : 'leme'), piece: light ? 'set' : piece, details: light ? {} : standardDetails(piece), justSet: light, setStage: light }
    if (editing && !light) return { ...base, ...editItem, piece, setStage: false }
    return base
  })
  const [text, setText] = useState(() => {
    if (!editing || !light) return ''
    const entry = editItem.set?.[piece] || {}
    return piece === 'bottle' ? (entry.name || '') : (entry.initials || '')
  })
  const [hatSize, setHatSize] = useState(() => (editing && piece === 'hat' && editItem.set?.hat?.size) || 'M')
  const [qty, setQty] = useState(() => (editing && light && editItem.set?.[piece]?.qty) || 1)
  const [guide, setGuide] = useState(false)
  const [open, setOpen] = useState('size')
  useEffect(() => { window.scrollTo(0, 0) }, [slug, piece])
  if (!beach || ![...MAIN, ...SET].includes(piece)) return <GNotFound />
  const setDraft = (patch) => setDraftState((d) => ({ ...d, ...patch }))
  const name = pieceLabel(piece, lang)
  const G = d4(lang).guided || d4('en').guided
  const hasMain = bag.items.some((it) => it.kind !== 'gift' && it.print === beach.printId && MAIN.includes(it.piece))
  const coordsText = shortCoords(beach.coords)
  const embOn = !!(draft.embroidery || '').trim()

  const lightItem = () => {
    const base = freshDraft(beach.printId)
    const entry = piece === 'bottle' ? { qty, name: text.trim() } : piece === 'hat' ? { qty, size: hatSize, initials: text.trim() } : { qty, initials: text.trim() }
    return { ...base, print: beach.printId, piece: 'set', justSet: true, setStage: true, kind: 'piece', set: { ...base.set, [piece]: entry } }
  }
  const draftForPrice = light ? lightItem() : { ...draft, print: beach.printId, kind: 'piece' }
  const total = itemPrice(draftForPrice, piecePrices).total

  const add = () => {
    if (editing) {
      updateBag((b) => ({
        ...b,
        items: b.items.map((it) => {
          if (it.id !== editItem.id) return it
          if (light) {
            const entry = piece === 'bottle' ? { qty, name: text.trim() } : piece === 'hat' ? { qty, size: hatSize, initials: text.trim() } : { qty, initials: text.trim() }
            return { ...it, set: { ...freshDraft(beach.printId).set, ...(it.set || {}), [piece]: entry } }
          }
          return { ...it, ...draft, id: it.id, print: beach.printId, piece, kind: 'piece', set: it.set, setStage: false }
        }),
      }))
      clearGEdit()
      go('#/design')
      return
    }
    addGItem(light ? lightItem() : { ...draft, id: uid(), print: beach.printId, kind: 'piece', setStage: false })
    try { sessionStorage.setItem('raffas.g.added', piece) } catch { /* ignore */ }
    go('#/beach/' + beach.id)
  }

  const preview = light
    ? <div className="g-light-media">{['towel', 'hat', 'bottle'].includes(piece) ? <img src={'./' + piece + '/' + beach.printId + '.webp'} alt="" /> : <CangaPreview printId={beach.printId} />}</div>
    : <div className="g-preview"><PhotoCustomizer d={{ piece, print: beach.printId, details: draft.details, embroidery: draft.embroidery || '', embroideryThread: draft.embroideryThread || 'offwhite' }} /></div>

  return (
    <main className="g-piece" style={{ '--g-accent': ACCENT[beach.printId] }}>
      <div className="g-inner">
        <a className="g-back" href={'#/beach/' + beach.id}>← {fill(L.backToBeach, { beach: shortName(beach) })}</a>
        <div className="g-piece-grid">
          <div className="g-piece-media">{preview}<p className="g-piece-print"><span lang="pt-BR">{shortName(beach)}</span> · {(t.home.prints.printMeta[beach.printId] || {}).subtitle}</p></div>
          <div className="g-piece-form">
            <p className="eyebrow" lang="pt-BR">{shortName(beach)}</p>
            <h1>{fill(light ? L.lightTitle : L.customizeTitle, { piece: name })}</h1>
            <p className="g-piece-price">{price(light ? (piece === 'canga' && hasMain ? CANGA_SET_BRL : fromPrice(piece)) : fromPrice(piece))}</p>
            {piece === 'canga' && !hasMain && <p className="g-note">{fill(L.cangaSetNote, { price: price(CANGA_SET_BRL) })}</p>}

            {light ? (
              <div className="g-light">
                {piece === 'hat' && (
                  <div className="g-field">
                    <span className="field-label">{L.hatSize}</span>
                    <div className="size-pills" role="radiogroup" aria-label={L.hatSize}>
                      {['S', 'M', 'L'].map((z) => <button key={z} type="button" role="radio" aria-checked={hatSize === z} className={'size-pill' + (hatSize === z ? ' is-selected' : '')} onClick={() => setHatSize(z)}><strong>{z}</strong></button>)}
                    </div>
                  </div>
                )}
                <label className="g-field">
                  <span className="field-label">{piece === 'bottle' ? L.bottleName : L.initials} · <em>{L.optional}</em> · + {price(piece === 'bottle' ? ENGRAVE_BRL : SET_INITIALS_BRL)}</span>
                  <input type="text" maxLength={piece === 'bottle' ? 16 : 12} value={text} onChange={(e) => setText(e.target.value)} />
                </label>
                <div className="g-field">
                  <span className="field-label">{L.qty}</span>
                  <div className="bw-day-guests" role="group" aria-label={L.qty}>
                    <button type="button" className="bw-day-guest-btn" onClick={() => setQty(Math.max(1, qty - 1))} disabled={qty <= 1} aria-label="−">−</button>
                    <span className="bw-day-guest-count" aria-live="polite">{qty}</span>
                    <button type="button" className="bw-day-guest-btn" onClick={() => setQty(Math.min(4, qty + 1))} disabled={qty >= 4} aria-label="+">+</button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="d4-secs d4-guided g-secs">
                <GSection id="size" title={L.size} open={open === 'size'} onToggle={setOpen} summary={draft.size}>
                  <div className="d4-size-head"><span className="field-label">{s.size.standardTitle}</span><button type="button" className="bw-link-btn d4-guide-link" onClick={() => setGuide(true)}>{c.sizeGuide}</button></div>
                  <div className="size-pills" role="radiogroup" aria-label={s.size.radiogroupAria}>
                    {standardSizes.map((sz) => <button key={sz.id} type="button" role="radio" aria-checked={draft.size === sz.id} className={'size-pill' + (draft.size === sz.id ? ' is-selected' : '')} onClick={() => setDraft({ size: sz.id })}><strong>{s.size.primaryIsBr ? sz.pt : sz.en}</strong></button>)}
                  </div>
                  <button type="button" className="btn btn-outline d4-next" onClick={() => setOpen('details')}>{L.next}: {L.finish}</button>
                </GSection>
                <GSection id="details" title={L.finish} open={open === 'details'} onToggle={setOpen} summary={(accessoryGroups[piece] || []).map((gr) => { const o = gr.options.find((x) => x.id === draft.details?.[gr.key]); return o ? (s.accessoriesStep.options[o.id] || o.en) : null }).filter(Boolean).join(' · ')}>
                  <div className="bw-details-groups">
                    {(accessoryGroups[piece] || []).map((gr) => {
                      const gc = s.accessoriesStep.groups[piece + '_' + gr.key]
                      return (
                        <div className="opt-group" key={gr.key}>
                          <div className="opt-group-head"><h2>{gc ? gc.title : gr.en}</h2></div>
                          <div className={'opt-grid ' + (gr.options.length === 2 ? 'opt-grid-2' : 'opt-grid-3')} role="radiogroup" aria-label={gc ? gc.title : gr.en}>
                            {gr.options.map((o) => (
                              <button key={o.id} type="button" role="radio" aria-checked={draft.details?.[gr.key] === o.id} className={'opt-btn d4-opt' + (draft.details?.[gr.key] === o.id ? ' is-selected' : '')} onClick={() => setDraft({ details: { ...draft.details, [gr.key]: o.id } })}>
                                <strong>{s.accessoriesStep.options[o.id] || o.en}</strong>
                                <span className="d4-opt-price">{PREMIUM_OPTIONS.has(o.id) ? '+ ' + price(PREMIUM_BRL) : L.free}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                  <button type="button" className="btn btn-outline d4-next" onClick={() => setOpen('embroidery')}>{L.next}: {L.embroidery}</button>
                </GSection>
                <GSection id="embroidery" title={L.embroidery} open={open === 'embroidery'} onToggle={setOpen} summary={embOn ? '“' + draft.embroidery.trim() + '” · + ' + price(EMBROIDERY_BRL) : L.noEmbroidery}>
                  <p className="opt-group-hint">{s.embroidery.hint}</p>
                  <div className="preset-row" aria-label={s.embroidery.presetsAria}>
                    <button type="button" className={'preset-chip' + (!embOn ? ' is-selected' : '')} onClick={() => setDraft({ embroidery: '' })}>{G.noEmbroidery}</button>
                    <button type="button" className={'preset-chip preset-chip-coords' + (draft.embroidery.trim() === coordsText ? ' is-selected' : '')} onClick={() => setDraft({ embroidery: draft.embroidery.trim() === coordsText ? '' : coordsText })}>{t.home.beaches.coordsEmbroidery} · {coordsText} · + {price(EMBROIDERY_BRL)}</button>
                    {embroideryPresets.map((p) => { const active = draft.embroidery.trim().toLowerCase() === p.text.toLowerCase(); return <button key={p.id} type="button" className={'preset-chip' + (active ? ' is-selected' : '')} onClick={() => setDraft({ embroidery: active ? '' : p.text })}>{p.label} · + {price(EMBROIDERY_BRL)}</button> })}
                  </div>
                  <label className="field g-field"><span className="field-label">{s.embroidery.inputLabel} · + {price(EMBROIDERY_BRL)}</span><input type="text" maxLength={22} value={draft.embroidery || ''} placeholder={s.embroidery.inputPlaceholder} onChange={(e) => setDraft({ embroidery: e.target.value })} /></label>
                  {embOn && (
                    <div className="thread-row">
                      <span className="field-label">{s.embroidery.threadLabel}</span>
                      <div className="thread-pills" role="radiogroup" aria-label={s.embroidery.threadAria}>
                        {embroideryThreads.map((th) => <button key={th.id} type="button" role="radio" aria-checked={(draft.embroideryThread || 'offwhite') === th.id} className={'thread-pill' + ((draft.embroideryThread || 'offwhite') === th.id ? ' is-selected' : '')} onClick={() => setDraft({ embroideryThread: th.id })}><span className="thread-dot" style={{ background: th.hex }} aria-hidden="true" /><span>{s.embroidery.threads[th.id] || th.name}</span></button>)}
                      </div>
                    </div>
                  )}
                  <div className="d4-next-row is-guided"><button type="button" className="bw-link-btn d4-skip" onClick={() => { setDraft({ embroidery: '' }); setOpen(null) }}>{L.skipEmbroidery}</button></div>
                </GSection>
                <div className={'bw-addon-block bw-fit-inline d4-fit g-fit' + (draft.fitting ? ' is-selected' : '')}>
                  <label className="d4-fit-where">
                    <span>{(d4(lang).fit || d4('en').fit).where}</span>
                    <select value={draft.fittingHood || ''} onChange={(e) => { const v = e.target.value; setDraft({ fittingHood: v, fitting: v && v !== 'other' ? draft.fitting : false }) }}>
                      <option value="">{(d4(lang).fit || d4('en').fit).pick}</option>
                      {['Leme', 'Copacabana', 'Ipanema', 'Arpoador', 'Leblon', 'Botafogo', 'Flamengo', 'Barra'].map((z) => <option key={z} value={z}>{z}</option>)}
                      <option value="atelier">{(d4(lang).fit || d4('en').fit).atelier}</option>
                      <option value="other">{(d4(lang).fit || d4('en').fit).other}</option>
                    </select>
                  </label>
                  <button type="button" role="switch" aria-checked={!!draft.fitting} disabled={!draft.fittingHood || draft.fittingHood === 'other'} className={'bw-addon-card bw-fitting-card' + (draft.fitting ? ' is-selected' : '') + (!draft.fittingHood || draft.fittingHood === 'other' ? ' is-disabled' : '')} onClick={() => draft.fittingHood && draft.fittingHood !== 'other' && setDraft({ fitting: !draft.fitting })}>
                    <span className="bw-addon-check" aria-hidden="true">{draft.fitting ? '✓' : '+'}</span>
                    <span className="bw-addon-text">
                      <strong>{c.fittingTitle}</strong>
                      <span className="bw-fit-inline-meta">{c.fittingMeta} · + {price(FITTING_BRL)}</span>
                    </span>
                  </button>
                </div>
              </div>
            )}

            <div className="g-add-row">
              <span className="g-add-total"><span>{L.total}</span><strong>{price(total)}</strong></span>
              <button type="button" className="btn btn-terracotta" onClick={add}>{editing ? L.updateBag : L.addToBag} →</button>
            </div>
          </div>
        </div>
      </div>
      {guide && <SizeGuide onClose={() => setGuide(false)} />}
    </main>
  )
}

function GSection({ id, title, open, onToggle, summary, children }) {
  return (
    <section className={'d4-sec' + (open ? ' is-open' : '')} data-sec={id}>
      <button type="button" className="d4-sec-head" aria-expanded={open} onClick={() => onToggle(open ? null : id)}>
        <span className="d4-sec-title">{title}</span>
        {summary && <span className="d4-sec-summary">{summary}</span>}
      </button>
      {open && <div className="d4-sec-wrap"><div className="d4-sec-body">{children}</div></div>}
    </section>
  )
}

function CangaPreview({ printId }) {
  const [u, setU] = useState(null)
  useEffect(() => {
    let alive = true
    import('./PiecePatternThumb').then(({ composePiece }) => composePiece('canga', './patterns/' + printId + '.webp').then((x) => { if (alive) setU(x) }).catch(() => {}))
    return () => { alive = false }
  }, [printId])
  return u ? <img src={u} alt="" /> : null
}

// ---------- Bag add-on ----------
export function GBagAddon() {
  const { lang } = useI18n()
  const L = g(lang)
  const bag = useBag()
  const price = (v) => formatPrice(v, lang)
  const prints = useMemo(() => [...new Set(bag.items.filter((i) => i.kind !== 'gift' && i.print).map((i) => i.print))], [bag.items])
  if (!prints.length || bag.redeem || bag.dayEntry) return null
  const chosen = bag.gDayPrint && prints.includes(bag.gDayPrint) ? bag.gDayPrint : prints[0]
  const beach = beachByPrintId[chosen]
  const on = bag.beachDayChoice === 'add'
  return (
    <div className={'g-addon' + (on ? ' is-on' : '')}>
      <label className="g-addon-label">
        <input type="checkbox" checked={on} onChange={(e) => updateBag({ beachDayChoice: e.target.checked ? 'add' : null, gDayPrint: chosen, print: bag.print || chosen, guests: bag.guests || 1 })} />
        <span>{fill(L.addonLabel, { beach: beach ? shortName(beach) : '', price: price(BEACH_DAY_BRL) })}</span>
      </label>
      <p className="g-addon-note">{L.addonNote}</p>
      {prints.length > 1 && (
        <label className="g-addon-select"><span>{L.addonBeach}</span>
          <select value={chosen} onChange={(e) => updateBag({ gDayPrint: e.target.value })}>
            {prints.map((p) => <option key={p} value={p}>{shortName(beachByPrintId[p])}</option>)}
          </select>
        </label>
      )}
    </div>
  )
}

// ---------- Confirmation prompt ----------
export function GConfirmPrompt({ beach }) {
  const { lang } = useI18n()
  const L = g(lang)
  if (!beach) return null
  return (
    <div className="g-confirm">
      <p className="eyebrow">{L.comingEyebrow}</p>
      <h3>{fill(L.confirmTitle, { beach: shortName(beach) })}</h3>
      <p>{fill(L.confirmText, { beach: shortName(beach) })}</p>
      <a className="btn btn-outline" href={'#/beach-day?beach=' + beach.id}>{L.confirmCta} →</a>
    </div>
  )
}

// ---------- /beach-day landing ----------
export function GBeachDayPage() {
  const { t, lang } = useI18n()
  const L = g(lang)
  const x = dx(lang)
  const bag = useBag()
  const price = (v) => formatPrice(v, lang)
  const q = new URLSearchParams(window.location.hash.split('?')[1] || '')
  const qBeach = q.get('beach')
  const [print, setPrint] = useState(() => { const b = qBeach && beachBySlug(qBeach); return b ? b.printId : null })
  const [piece, setPiece] = useState('bikini')
  const [size, setSize] = useState(() => freshDraft('leme').size || 'M')
  const [details, setDetails] = useState(() => standardDetails('bikini'))
  const [embroidery, setEmbroidery] = useState('')
  const [thread, setThread] = useState('offwhite')
  const [open, setOpen] = useState('size')
  const [guide, setGuide] = useState(false)
  const [date, setDate] = useState(bag.beachDayDate || '')
  const [guests, setGuests] = useState(bag.guests || 2)
  const [err, setErr] = useState('')
  const [todayIso] = useState(() => new Date().toISOString().slice(0, 10))
  useEffect(() => { window.scrollTo(0, 0) }, [])
  const beach = print ? beachByPrintId[print] : null
  const cont = () => {
    if (!print) { setErr(L.dayNeedBeach); return }
    const base = freshDraft(print)
    const d = { ...base, piece, size, details: { ...standardDetails(piece), ...details }, embroidery: embroidery.trim(), embroideryThread: thread }
    updateBag((b) => ({ ...b, door: 'day', dayEntry: true, dayOnly: false, requested: false, print, step: 3, beachDayChoice: 'add', beachDayDate: date, guests, draft: null, revealed: true, items: b.items.some((i) => i.kind !== 'gift' && i.print === print && i.piece === piece) ? b.items : [...b.items.filter((i) => !i.gDayIncluded), { ...d, id: uid(), kind: 'piece', prepaid: true, gDayIncluded: true }] }))
    go('#/design')
  }
  return (
    <main className="g-day">
      <section className="g-day-hero">
        <div className="g-day-hero-media"><img src="./images/beach-day-chairs-1400.webp" alt="" /></div>
        <div className="g-inner g-day-hero-copy">
          <p className="eyebrow">{L.dayEyebrow}</p>
          <h1>{L.dayTitle}</h1>
          <p className="g-lede">{L.dayLede}</p>
          <p className="g-day-from">{L.dayDuration} · {fill(L.dayFrom, { price: price(BEACH_DAY_BRL) })}</p>
          <div className="g-dayhome-actions">
            <a className="btn btn-terracotta" href="#g-day-pick" onClick={(e) => { e.preventDefault(); document.getElementById('g-day-pick')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}>{L.dayBook} →</a>
            <a className="g-quiet-link g-day-collections" href="#momentos">{L.dayPair} →</a>
          </div>
          <p className="g-day-booked"><span>{L.dayBooked}</span> <BookedElsewhere className="d4-footer-booked" /></p>
        </div>
      </section>
      <section className="g-day-included" aria-labelledby="g-day-included-title">
        <div className="g-inner">
          <h2 id="g-day-included-title">{L.dayProductIncluded}</h2>
          <ul>{L.dayIncludes.map((it) => <li key={it}>{it}</li>)}</ul>
        </div>
      </section>
      <section className="g-day-step" aria-labelledby="g-day-pick">
        <div className="g-inner">
          <h2 id="g-day-pick"><span>01</span> {L.dayPickTitle}</h2>
          <ul className="g-day-beaches" role="radiogroup" aria-label={L.dayPickTitle}>
            {beaches.map((b) => (
              <li key={b.id}><button type="button" role="radio" aria-checked={print === b.printId} className={'g-day-beach' + (print === b.printId ? ' is-selected' : '')} onClick={() => { setPrint(b.printId); setErr('') }}>
                <img src={'./lookbook/' + b.printId + '-m-780.webp'} alt="" loading="lazy" /><span lang="pt-BR">{shortName(b)}</span>
              </button></li>
            ))}
          </ul>
        </div>
      </section>
      <section className="g-day-step" aria-labelledby="g-day-piece">
        <div className="g-inner">
          <h2 id="g-day-piece"><span>02</span> {L.dayPieceTitle}</h2>
          <p className="g-lede">{L.dayPieceLede}</p>
          <div className="g-day-pieces" role="radiogroup" aria-label={L.dayPieceTitle}>
            {MAIN.map((k) => (
              <button key={k} type="button" role="radio" aria-checked={piece === k} className={'g-day-piece' + (piece === k ? ' is-selected' : '')} onClick={() => { setPiece(k); setDetails(standardDetails(k)) }}>
                <strong lang="pt-BR">{pieceName(k)}</strong><span>{L.included}</span>
              </button>
            ))}
          </div>
          {beach && <p className="g-note">{L.dayIncludedPiece} · <span lang="pt-BR">{shortName(beach)}</span></p>}
          <GIncludedCustom piece={piece} beach={beach} size={size} setSize={setSize} details={details} setDetails={setDetails} embroidery={embroidery} setEmbroidery={setEmbroidery} thread={thread} setThread={setThread} open={open} setOpen={setOpen} onGuide={() => setGuide(true)} />
        </div>
      </section>
      <section className="g-day-step" aria-labelledby="g-day-when">
        <div className="g-inner">
          <h2 id="g-day-when"><span>03</span> {L.dayWhenTitle}</h2>
          <div className="g-day-when">
            <label><span>{L.dayDate}</span><input type="date" value={date} min={todayIso} onChange={(e) => setDate(e.target.value)} /></label>
            <div className="bw-day-guests" role="group" aria-label={L.dayGuests}>
              <span className="bw-day-guests-label">{L.dayGuests}</span>
              <button type="button" className="bw-day-guest-btn" onClick={() => setGuests(Math.max(1, guests - 1))} disabled={guests <= 1} aria-label="−">−</button>
              <span className="bw-day-guest-count" aria-live="polite">{guests}</span>
              <button type="button" className="bw-day-guest-btn" onClick={() => setGuests(Math.min(8, guests + 1))} disabled={guests >= 8} aria-label="+">+</button>
            </div>
          </div>
          {err && <p className="d4-error" role="alert">{err}</p>}
          <button type="button" className="btn btn-terracotta g-day-continue" onClick={cont}>{L.dayCheckout} →</button>
          <p className="g-day-redeem"><a className="bw-link-btn" href="#/redeem">{x.redeemLink} →</a></p>
        </div>
      </section>
      <WornGallery />
      {guide && <SizeGuide onClose={() => setGuide(false)} />}
    </main>
  )
}

function GIncludedCustom({ piece, beach, size, setSize, details, setDetails, embroidery, setEmbroidery, thread, setThread, open, setOpen, onGuide }) {
  const { t, lang } = useI18n()
  const L = g(lang)
  const c = d4(lang)
  const s = t.stepper
  const G = d4(lang).guided || d4('en').guided
  const embOn = !!embroidery.trim()
  const coordsText = beach ? shortCoords(beach.coords) : ''
  const pickPiece = (next) => {
    setDetails(standardDetails(next))
  }
  return (
    <div className="d4-secs d4-guided g-secs g-day-custom">
      <GSection id="size" title={L.size} open={open === 'size'} onToggle={setOpen} summary={size}>
        <div className="d4-size-head"><span className="field-label">{s.size.standardTitle}</span><button type="button" className="bw-link-btn d4-guide-link" onClick={onGuide}>{c.sizeGuide}</button></div>
        <div className="size-pills" role="radiogroup" aria-label={s.size.radiogroupAria}>
          {standardSizes.map((sz) => <button key={sz.id} type="button" role="radio" aria-checked={size === sz.id} className={'size-pill' + (size === sz.id ? ' is-selected' : '')} onClick={() => setSize(sz.id)}><strong>{s.size.primaryIsBr ? sz.pt : sz.en}</strong></button>)}
        </div>
        <button type="button" className="btn btn-outline d4-next" onClick={() => setOpen('details')}>{L.next}: {L.finish}</button>
      </GSection>
      <GSection id="details" title={L.finish} open={open === 'details'} onToggle={setOpen} summary={(accessoryGroups[piece] || []).map((gr) => { const o = gr.options.find((x) => x.id === details?.[gr.key]); return o ? (s.accessoriesStep.options[o.id] || o.en) : null }).filter(Boolean).join(' · ')}>
        <div className="bw-details-groups">
          {(accessoryGroups[piece] || []).map((gr) => {
            const gc = s.accessoriesStep.groups[piece + '_' + gr.key]
            return (
              <div className="opt-group" key={gr.key}>
                <div className="opt-group-head"><h2>{gc ? gc.title : gr.en}</h2></div>
                <div className={'opt-grid ' + (gr.options.length === 2 ? 'opt-grid-2' : 'opt-grid-3')} role="radiogroup" aria-label={gc ? gc.title : gr.en}>
                  {gr.options.map((o) => (
                    <button key={o.id} type="button" role="radio" aria-checked={details?.[gr.key] === o.id} className={'opt-btn d4-opt' + (details?.[gr.key] === o.id ? ' is-selected' : '')} onClick={() => setDetails({ ...details, [gr.key]: o.id })}>
                      <strong>{s.accessoriesStep.options[o.id] || o.en}</strong>
                      <span className="d4-opt-price">{L.included}</span>
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
        <button type="button" className="btn btn-outline d4-next" onClick={() => setOpen('embroidery')}>{L.next}: {L.embroidery}</button>
      </GSection>
      <GSection id="embroidery" title={L.embroidery} open={open === 'embroidery'} onToggle={setOpen} summary={embOn ? '“' + embroidery.trim() + '”' : L.noEmbroidery}>
        <div className="preset-row" aria-label={s.embroidery.presetsAria}>
          <button type="button" className={'preset-chip' + (!embOn ? ' is-selected' : '')} onClick={() => setEmbroidery('')}>{G.noEmbroidery}</button>
          {beach && <button type="button" className={'preset-chip preset-chip-coords' + (embroidery.trim() === coordsText ? ' is-selected' : '')} onClick={() => setEmbroidery(embroidery.trim() === coordsText ? '' : coordsText)}>{t.home.beaches.coordsEmbroidery} · {coordsText}</button>}
          {embroideryPresets.map((p) => { const active = embroidery.trim().toLowerCase() === p.text.toLowerCase(); return <button key={p.id} type="button" className={'preset-chip' + (active ? ' is-selected' : '')} onClick={() => setEmbroidery(active ? '' : p.text)}>{p.label}</button> })}
        </div>
        <label className="field g-field"><span className="field-label">{s.embroidery.inputLabel}</span><input type="text" maxLength={22} value={embroidery} placeholder={s.embroidery.inputPlaceholder} onChange={(e) => setEmbroidery(e.target.value)} /></label>
        {embOn && (
          <div className="thread-row">
            <span className="field-label">{s.embroidery.threadLabel}</span>
            <div className="thread-pills" role="radiogroup" aria-label={s.embroidery.threadAria}>
              {embroideryThreads.map((th) => <button key={th.id} type="button" role="radio" aria-checked={thread === th.id} className={'thread-pill' + (thread === th.id ? ' is-selected' : '')} onClick={() => setThread(th.id)}><span className="thread-dot" style={{ background: th.hex }} aria-hidden="true" /><span>{s.embroidery.threads[th.id] || th.name}</span></button>)}
            </div>
          </div>
        )}
        <div className="d4-next-row is-guided"><button type="button" className="bw-link-btn d4-skip" onClick={() => { setEmbroidery(''); setOpen(null) }}>{L.skipEmbroidery}</button></div>
      </GSection>
    </div>
  )
}
