import { useCallback, useEffect, useRef, useState } from 'react'
import { useI18n, format } from './i18n'
import { useVersion } from './version'
import { piecePrices, formatPrice } from './pricing'
import { beaches, beachByPrintId } from './content'
import { RioCrestSeal } from './BrandMarks'
import BeachCoords from './BeachCoords'
import { accessoryGroups, embroideryPresets, embroideryThreads, pieces, sanitizeDetails, standardSizes } from './stepperData'
import { computeMood, find, pieceName } from './stepperShared'
import PhotoCustomizer from './customizer/PhotoCustomizer'
import InspirationModal, { InspirationButton, InspirationCorner } from './InspirationModal'
import PiecePatternThumb from './PiecePatternThumb'
import PatternBackdrop from './PatternBackdrop'
import Postcard from './Postcard'
import FlowAddons, { FlowDayStep, MatchingCangaCard } from './FlowAddons'
import { getChosenBeach, setChosenBeach, shortCoords } from './beachMemory'
import { moments } from './content'
import './beaches.css'

// Version C · Beaches wizard: 1 Beach (pattern) -> 2 Piece (swimwear + canga) -> 3 Accessories,
// with an optional hosted beach-day add-on and a running total.
// Deep links: #/design?print=<beach print> preselects that beach and opens the piece step;
//             #/design?piece=<beachwear> preselects the piece.
const FITTING_BRL = 180 // placeholder price for the optional private fitting (Rio only)
const BEACH_DAY_BRL = (moments.find((m) => m.id === 'beach') || {}).experiencePerPersonBrl || 520
const BASE_STORAGE_KEY = 'raffas.beaches.design.v1'
// Wizard flows. C keeps its 4 steps; D (5 steps: fitting on Make it yours, beach day as its own step, then review) and E (3 steps) move the add-ons.
const FLOWS = {
  c: ['beach', 'piece', 'accessories', 'beachday'],
  d: ['beach', 'piece', 'accessories', 'beachday', 'review'],
  e: ['beach', 'piece', 'make'],
}
// Version C inspiration photos: shared prints keep their own C files (see InspirationModal).
const cPhoto = (printId) => './inspiration/' + (['calcadao', 'arpoador', 'praia'].includes(printId) ? 'c-' : '') + printId + '-1400.webp'
const BEACH_PIECES = ['bikini', 'sunga', 'shorts', 'canga']

const defaultAccessories = (pieceId) => {
  const out = {}
  for (const g of accessoryGroups[pieceId] || []) {
    if (g.options[0]) out[g.key] = g.options[0].id
  }
  return out
}

function readIntent() {
  const intent = { print: null, piece: null }
  try {
    const hash = window.location.hash || ''
    const q = hash.indexOf('?')
    if (q === -1) return intent
    const params = new URLSearchParams(hash.slice(q + 1))
    const print = params.get('print')
    const piece = params.get('piece')
    const wanted = print === 'amoedo' ? 'leme' : print
    if (wanted && beachByPrintId[wanted]) intent.print = wanted
    if (piece && BEACH_PIECES.includes(piece)) intent.piece = piece
  } catch {
    /* ignore */
  }
  return intent
}

function loadDraft(flow) {
  const STEPS = FLOWS[flow]
  const LAST = STEPS.length - 1
  const STORAGE_KEY = flow === 'c' ? BASE_STORAGE_KEY : BASE_STORAGE_KEY + '.' + flow
  let saved = null
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
  } catch {
    saved = null
  }
  const draft = {
    step: 0,
    print: null,
    piece: null,
    details: defaultAccessories('bikini'),
    size: null,
    embroidery: '',
    embroideryThread: 'offwhite',
    beachDay: false,
    beachDayChoice: null,
    guests: 1,
    fitting: false,
    fittingDate: '',
    fittingSlot: '',
    fittingArea: '',
    beachDayDate: '',
    matchCanga: false,
    ...(saved && typeof saved === 'object' ? saved : {}),
  }
  // The former Farme de Amoedo print is now Leme's print; other retired beaches fall back to the beach step.
  if (draft.print === 'amoedo') draft.print = 'leme'
  if (draft.print && !beachByPrintId[draft.print]) draft.print = null
  if (draft.piece && !BEACH_PIECES.includes(draft.piece)) draft.piece = null
  if (typeof draft.embroidery !== 'string') draft.embroidery = ''
  if (!embroideryThreads.some((th) => th.id === draft.embroideryThread)) draft.embroideryThread = 'offwhite'
  const intent = readIntent()
  // No beach in the link or the saved draft: carry through the beach remembered from the home page.
  if (!intent.print && !draft.print) {
    const remembered = beachByPrintId[(beaches.find((b) => b.id === getChosenBeach()) || {}).printId]
    if (remembered) {
      draft.print = remembered.printId
      draft.step = Math.max(draft.step, 1)
    }
  }
  if (intent.print) draft.print = intent.print
  if (intent.piece) {
    if (draft.piece !== intent.piece) draft.details = defaultAccessories(intent.piece)
    draft.piece = intent.piece
  }
  if (intent.print) draft.step = draft.piece && intent.piece ? 2 : 1
  else if (intent.piece) draft.step = draft.print ? 2 : 0
  draft.step = Number.isInteger(draft.step) ? Math.max(0, Math.min(LAST, draft.step)) : 0
  if (draft.step >= 1 && !draft.print) draft.step = 0
  if (draft.step >= 2 && !draft.piece) draft.step = 1
  draft.guests = Number.isInteger(draft.guests) ? Math.max(1, Math.min(8, draft.guests)) : 1
  if (draft.beachDayChoice !== 'add' && draft.beachDayChoice !== 'skip') draft.beachDayChoice = draft.beachDay ? 'add' : null
  draft.beachDay = draft.beachDayChoice === 'add'
  draft.details = sanitizeDetails(draft.piece || 'bikini', draft.details)
  return { draft }
}

export default function BeachesWizard() {
  const { t, lang } = useI18n()
  const w = t.beachesWizard
  const fx = t.home.beaches.fittingAddon || {}
  const s = t.stepper
  const version = useVersion()
  const flow = version === 'd' || version === 'e' ? version : 'c'
  const STEPS = FLOWS[flow]
  const LAST = STEPS.length - 1
  const STORAGE_KEY = flow === 'c' ? BASE_STORAGE_KEY : BASE_STORAGE_KEY + '.' + flow
  const fl = w.flow || {}
  const [{ draft: initial }] = useState(() => loadDraft(flow))
  const [d, setD] = useState(initial)
  const [inspirationId, setInspirationId] = useState(null)
  const [todayIso] = useState(() => new Date().toISOString().slice(0, 10))
  const headingRef = useRef(null)
  const firstRender = useRef(true)

  const set = useCallback((patch) => setD((prev) => ({ ...prev, ...patch })), [])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...d, requested: false }))
    } catch {
      /* ignore */
    }
  }, [d])

  useEffect(() => {
    document.title = t.meta.designTitle
  }, [t.meta.designTitle])

  const step = STEPS[d.step] || 'beach'
  const isFinal = d.step === LAST
  const isMake = step === 'accessories' || step === 'make'
  const stepLabel = (id) => (flow !== 'c' && (id === 'accessories' || id === 'make') ? fl.make : id === 'review' ? fl.review : flow === 'd' && id === 'beachday' ? fl.dayStep : w.steps[id]) || w.steps[id]
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    window.scrollTo({ top: 0, behavior: 'auto' })
    headingRef.current?.focus({ preventScroll: true })
  }, [step])

  const go = (n) => {
    let target = Math.max(0, Math.min(LAST, n))
    if (target >= 1 && !d.print) target = 0
    if (target >= 2 && !d.piece) target = 1
    set({ step: target, requested: false })
  }

  const chooseBeach = (printId) => { const bb = beachByPrintId[printId]; if (bb) setChosenBeach(bb.id); set({ print: printId }) }
  const choosePiece = (pieceId) =>
    setD((prev) => ({
      ...prev,
      piece: pieceId,
      details: prev.piece === pieceId ? prev.details : defaultAccessories(pieceId),
    }))

  const beach = d.print ? beachByPrintId[d.print] : null
  const beachName = beach ? beach.name : ''
  const previewPiece = d.piece || 'bikini'
  const previewPrint = d.print || 'calcadao'
  const mood = computeMood({ print: d.print || 'calcadao' })
  const price = (v) => formatPrice(v, lang)
  const pieceBrl = d.piece ? piecePrices[d.piece] || 0 : 0
  const guests = d.guests || 1
  const beachDayBrl = d.beachDay ? BEACH_DAY_BRL * guests : 0
  const fittingBrl = d.fitting ? FITTING_BRL : 0
  const cangaBrl = piecePrices.canga || 240
  const matchCanga = flow !== 'c' && !!d.matchCanga && !!d.piece && d.piece !== 'canga'
  const matchCangaBrl = matchCanga ? cangaBrl : 0
  const totalBrl = pieceBrl + beachDayBrl + fittingBrl + matchCangaBrl
  const isCanga = previewPiece === 'canga'
  const activeThread = embroideryThreads.find((th) => th.id === d.embroideryThread) || embroideryThreads[0]
  const beachPieces = BEACH_PIECES.map((id) => find(pieces, id)).filter(Boolean)

  const totalBlock = (
    <div className="bw-total" aria-live="polite">
      <dl className="bw-total-lines">
        {d.piece && (
          <div>
            <dt>
              {w.total.piece} · <span lang="pt-BR">{pieceName(d.piece)}</span>
            </dt>
            <dd>{price(pieceBrl)}</dd>
          </div>
        )}
        {d.beachDay && (
          <div>
            <dt>{w.total.beachDay}{guests > 1 ? ' · ' + format(w.beachDayStep.guestCount, { count: guests }) : ''}</dt>
            <dd>{price(beachDayBrl)}</dd>
          </div>
        )}
        {matchCanga && (
          <div>
            <dt>{fl.cangaTitle}</dt>
            <dd>{price(matchCangaBrl)}</dd>
          </div>
        )}
        {d.fitting && (
          <div>
            <dt>{fx.line}</dt>
            <dd>{price(fittingBrl)}</dd>
          </div>
        )}
        <div className="bw-total-sum">
          <dt>{w.total.label}</dt>
          <dd>{d.piece || d.beachDay ? price(totalBrl) : '—'}</dd>
        </div>
      </dl>
      {!d.piece && !d.beachDay && <p className="bw-total-hint">{w.total.choosePiece}</p>}
    </div>
  )

  const sizeLabel = (() => {
    if (!d.piece) return ''
    if (d.piece === 'canga') return s.size.oneSizeBadge
    const sz = standardSizes.find((x) => x.id === d.size)
    return sz ? (s.size.primaryIsBr ? sz.pt : sz.en) : ''
  })()
  const detailLabels = (accessoryGroups[previewPiece] || [])
    .map((g) => {
      const o = g.options.find((x) => x.id === d.details?.[g.key])
      return o ? s.accessoriesStep.options[o.id] || o.en : null
    })
    .filter(Boolean)
  const summaryRow = (label, value, jump) => (
    <div className="bw-summary-row" key={label}>
      <dt>{label}</dt>
      <dd>{value}</dd>
      {jump != null && (
        <button type="button" className="bw-link-btn" onClick={() => go(jump)}>
          {fl.edit}
        </button>
      )}
    </div>
  )
  const summaryBlock = (
    <div className="bw-summary">
      <h2>{fl.summary}</h2>
      <dl>
        {summaryRow(w.steps.beach, beach ? <span lang="pt-BR">{beach.name}</span> : '—', 0)}
        {summaryRow(w.total.piece, d.piece ? <span lang="pt-BR">{pieceName(d.piece)}</span> : '—', 1)}
        {summaryRow(fl.size, sizeLabel || '—', 2)}
        {summaryRow(fl.details, detailLabels.length ? detailLabels.join(' · ') : '—', 2)}
        {summaryRow(t.home.beaches.postcard.embroidery, (d.embroidery || '').trim() || fl.none, 2)}
        {d.fitting &&
          summaryRow(
            fx.line,
            [price(fittingBrl), d.fittingDate, d.fittingSlot ? fx.slots?.[d.fittingSlot] || d.fittingSlot : '', d.fittingArea].filter(Boolean).join(' · '),
            flow === 'd' ? 2 : 2,
          )}
        {matchCanga && summaryRow(fl.cangaTitle, price(matchCangaBrl), 2)}
        {flow !== 'c' && d.beachDay && summaryRow(fl.dayTitle, [price(beachDayBrl), guests > 1 ? format(w.beachDayStep.guestCount, { count: guests }) : '', d.beachDayDate].filter(Boolean).join(' · '), flow === 'd' ? 3 : 2)}
      </dl>
    </div>
  )
  const postcardBlock = (
                    <div className="requested-box requested-postcard" role="status">
                      {beach && (
                        <Postcard
                          labels={t.home.beaches.postcard}
                          card={{
                            beachId: beach.id,
                            beachName: beach.name,
                            coords: beach.coords,
                            photo: cPhoto(beach.printId),
                            swatch: beach.image,
                            pieceImage: d.piece ? './panorama/piece-' + beach.printId + '.webp' : null,
                            stamp: t.home.beaches.postcard.stamp,
                            printName: (t.home.prints.printMeta[beach.printId] || {}).subtitle || '',
                            title: w.total.requestedTitle,
                            body: d.beachDay || d.fitting ? w.total.requestedBodyDay : w.total.requestedBody,
                            piece: d.piece ? pieceName(d.piece) : '',
                            size: d.size && d.piece !== 'canga' ? d.size : '',
                            embroidery: (d.embroidery || '').trim(),
                            addons: [
                              d.beachDay ? t.home.beaches.postcard.beachDay + ' · ' + beach.name + (guests > 1 ? ' · ' + format(w.beachDayStep.guestCount, { count: guests }) : '') : null,
                              d.fitting ? fx.line + (d.fittingDate ? ' · ' + d.fittingDate : '') + (d.fittingSlot ? ' · ' + (fx.slots?.[d.fittingSlot] || d.fittingSlot) : '') : null,
                              matchCanga ? fl.cangaTitle : null,
                            ].filter(Boolean),
                            total: price(totalBrl),
                            lines: [
                              d.piece ? t.home.beaches.postcard.piece + ' · ' + pieceName(d.piece) + (d.size && d.piece !== 'canga' ? ' · ' + d.size : '') : null,
                              (d.embroidery || '').trim() ? t.home.beaches.postcard.embroidery + ' · ' + d.embroidery.trim() : null,
                              d.beachDay ? t.home.beaches.postcard.beachDay + ' · ' + beach.name + (guests > 1 ? ' · ' + format(w.beachDayStep.guestCount, { count: guests }) : '') : null,
                            ].filter(Boolean),
                          }}
                        />
                      )}
                      {!beach && <RioCrestSeal className="requested-seal" />}
                      {!beach && <h2>{w.total.requestedTitle}</h2>}
                      {!beach && <p>{d.beachDayChoice === 'add' && w.total.requestedBodyDay ? w.total.requestedBodyDay : w.total.requestedBody}</p>}
                      {totalBlock}
                      <div className="requested-actions">
                        <button type="button" className="btn btn-outline" onClick={() => set({ requested: false })}>{w.total.edit}</button>
                      </div>
                    </div>
  )

  return (
    <div
      id="design-stepper"
      className={'stepper beaches-wizard stepper-mood-carry has-photo-backdrop flow-' + flow + (d.print ? ' has-chosen-pattern' : ' is-neutral-backdrop')}
      style={{ '--mood-a': mood.washA, '--mood-b': mood.washB, '--mood-accent': mood.accent }}
    >
      <div className="stepper-backdrop" aria-hidden="true">
        <div className="stepper-backdrop-wash" />
        <PatternBackdrop image={d.print && beach ? cPhoto(beach.printId) : null} photo />
        <div className="stepper-backdrop-vignette" />
      </div>

      <div className="stepper-shell">
        <div className="stepper-top">
          <div className="stepper-heading">
            <div className="stepper-eyebrow-row">
              <span className="eyebrow">{t.home.beaches.hero.eyebrow}</span>
              {beach && step !== 'beach' && (
                <span className="mood-pill">
                  <span className="mood-pill-dot" style={{ background: beach.accent }} aria-hidden="true" />
                  <span lang="pt-BR">{beach.name}</span>
                </span>
              )}
            </div>
          </div>

          <nav className="progress-wrap" aria-label={s.stepsAria}>
            <ol className={'progress progress-' + STEPS.length + ' bw-progress'}>
              {STEPS.map((stepId, i) => {
                const done = i < d.step
                const current = i === d.step
                const canJump = i === 0 || (i === 1 && !!d.print) || (i >= 2 && !!d.print && !!d.piece)
                return (
                  <li key={stepId} className={'progress-item' + (current ? ' is-current' : '') + (done ? ' is-done' : '')}>
                    <button type="button" disabled={!canJump} aria-current={current ? 'step' : undefined} onClick={() => canJump && go(i)}>
                      <span className="progress-n" aria-hidden="true">{done ? '✓' : i + 1}</span>
                      <span className="progress-label">
                        <span>{stepLabel(stepId)}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
            <div className="progress-bar" aria-hidden="true">
              <span style={{ width: (d.step / LAST) * 100 + '%' }} />
            </div>
            <div className="progress-mobile" aria-live="polite">
              <span className="progress-mobile-count">{d.step + 1} / {STEPS.length}</span>
              <span className="progress-mobile-name">{stepLabel(step)}</span>
            </div>
          </nav>
        </div>

        <div className={'stepper-body' + (step === 'accessories' ? ' is-accessories' : '')}>
          <div className="stepper-main" key={step}>
            {step === 'beach' && (
              <section className="step">
                <header className="step-head">
                  <h1 ref={headingRef} tabIndex={-1}>{w.beachStep.title}</h1>
                  <p className="step-lede">{w.beachStep.lede}</p>
                </header>
                <div className="bw-beach-grid" role="radiogroup" aria-label={w.beachStep.radiogroupAria}>
                  {beaches.map((bch, idx) => {
                    const selected = d.print === bch.printId
                    const meta = t.home.prints.printMeta[bch.printId]
                    return (
                      <div
                        key={bch.id}
                        role="radio"
                        tabIndex={0}
                        aria-checked={selected}
                        className={'bw-beach-card' + (selected ? ' is-selected' : '')}
                        onClick={() => chooseBeach(bch.printId)}
                        onKeyDown={(e) => {
                          if (e.target !== e.currentTarget) return
                          if (e.key === ' ' || e.key === 'Enter') {
                            e.preventDefault()
                            chooseBeach(bch.printId)
                          }
                        }}
                      >
                        <div className="bw-beach-art">
                          <img src={bch.image} alt={bch.name + ' — ' + meta.subtitle} loading="eager" />
                          <InspirationCorner printId={bch.printId} onOpen={setInspirationId} />
                          <span className="beach-card-num" aria-hidden="true">{String(idx + 1).padStart(2, '0')}</span>
                          {selected && <span className="card-check" aria-hidden="true">✓</span>}
                        </div>
                        <div className="bw-beach-copy">
                          <strong lang="pt-BR">{bch.name}</strong>
                          <span>{t.home.beaches.items[bch.id].vibe}</span>
                          <BeachCoords id={bch.id} />
                          <InspirationButton printId={bch.printId} onOpen={setInspirationId} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>
            )}

            {step === 'piece' && (
              <section className="step">
                <header className="step-head">
                  <h1 ref={headingRef} tabIndex={-1}>{w.pieceStep.title}</h1>
                  <p className="step-lede">{w.pieceStep.lede}</p>
                  {beach && (
                    <p className="arrival-note" role="status">
                      <span className="arrival-note-dot" style={{ background: beach.accent }} aria-hidden="true" />
                      <span>{format(w.pieceStep.arrival, { beach: beachName })}</span>
                      <button type="button" className="bw-link-btn" onClick={() => go(0)}>{w.changeBeach}</button>
                    </p>
                  )}
                </header>
                <div className="piece-grid bw-piece-grid" role="radiogroup" aria-label={w.pieceStep.radiogroupAria}>
                  {beachPieces.map((p) => {
                    const selected = d.piece === p.id
                    const copy = s.pieceStep.pieces[p.id] || {}
                    return (
                      <button
                        key={p.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className={'piece-card' + (selected ? ' is-selected' : '')}
                        onClick={() => choosePiece(p.id)}
                      >
                        <div className="piece-card-media">
                          <PiecePatternThumb pieceId={p.id} patternSrc={beach ? beach.image : null} fallbackSrc={p.thumb} alt={p.pt} />
                          {selected && <span className="card-check" aria-hidden="true">✓</span>}
                        </div>
                        <div className="piece-card-body">
                          <span className="piece-card-who">{copy.who}</span>
                          <div className="piece-card-titles">
                            <strong lang="pt-BR">{p.pt}</strong>
                            <span className="bw-piece-price">{price(piecePrices[p.id])}</span>
                          </div>
                          <p>{copy.text}</p>
                          <span className="piece-card-cut">{copy.cutNote}</span>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </section>
            )}

            {isMake && (
              <section className="step">
                <header className="step-head">
                  <h1 ref={headingRef} tabIndex={-1}>{w.accessoriesStep.title}</h1>
                  <p className="step-lede">{flow === 'c' ? w.accessoriesStep.lede : flow === 'd' ? fl.makeLedeD : fl.makeLedeE}</p>
                </header>

                <div className="step-stack">
                  <div className="bw-details-groups">
                    {(accessoryGroups[previewPiece] || []).map((g) => {
                      const groupCopy = s.accessoriesStep.groups[previewPiece + '_' + g.key]
                      return (
                        <div className="opt-group" key={g.key}>
                          <div className="opt-group-head">
                            <h2>{groupCopy ? groupCopy.title : g.en}</h2>
                            {groupCopy?.hint && <p className="opt-group-hint">{groupCopy.hint}</p>}
                          </div>
                          <div
                            className={'opt-grid ' + (g.options.length === 2 ? 'opt-grid-2' : 'opt-grid-3')}
                            role="radiogroup"
                            aria-label={groupCopy ? groupCopy.title : g.en}
                          >
                            {g.options.map((o) => {
                              const selected = d.details?.[g.key] === o.id
                              return (
                                <button
                                  key={o.id}
                                  type="button"
                                  role="radio"
                                  aria-checked={selected}
                                  className={'opt-btn' + (selected ? ' is-selected' : '')}
                                  onClick={() => set({ details: { ...d.details, [g.key]: o.id } })}
                                >
                                  <strong>{s.accessoriesStep.options[o.id] || o.en}</strong>
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      )
                    })}

                  </div>

                    {/* Optional custom embroidery, available for every beachwear piece */}
                    <div className="embroidery-card">
                      <div className="opt-group-head">
                        <h2>
                          {s.embroidery.title}
                          <span className="h2-en">{s.embroidery.subtitle}</span>
                        </h2>
                        <p className="opt-group-hint">{s.embroidery.hint}</p>
                      </div>
                      <div className="preset-row" aria-label={s.embroidery.presetsAria}>
                        {beach && (() => {
                          const coordsText = shortCoords(beach.coords)
                          const active = (d.embroidery || '').trim() === coordsText
                          return (
                            <button
                              type="button"
                              className={'preset-chip preset-chip-coords' + (active ? ' is-selected' : '')}
                              onClick={() => set({ embroidery: active ? '' : coordsText })}
                            >
                              {t.home.beaches.coordsEmbroidery} · {coordsText}
                            </button>
                          )
                        })()}
                        {embroideryPresets.map((p) => {
                          const active = (d.embroidery || '').trim().toLowerCase() === p.text.toLowerCase()
                          return (
                            <button
                              key={p.id}
                              type="button"
                              className={'preset-chip' + (active ? ' is-selected' : '')}
                              onClick={() => set({ embroidery: active ? '' : p.text })}
                            >
                              {p.label}
                            </button>
                          )
                        })}
                        {d.embroidery && (
                          <button type="button" className="preset-chip is-clear" onClick={() => set({ embroidery: '' })}>
                            {s.embroidery.clear}
                          </button>
                        )}
                      </div>
                      <div className="embroidery-input-row">
                        <label className="field">
                          <span className="field-label">{s.embroidery.inputLabel}</span>
                          <input
                            type="text"
                            maxLength={22}
                            value={d.embroidery || ''}
                            placeholder={s.embroidery.inputPlaceholder}
                            onChange={(e) => set({ embroidery: e.target.value })}
                          />
                        </label>
                        {(d.embroidery || '').trim() && (
                          <div className="embroidery-preview" aria-label={s.embroidery.previewAria}>
                            <span className="embroidery-preview-eyebrow">{s.embroidery.previewLabel}</span>
                            <span
                              className="embroidery-stitch"
                              style={{
                                color: activeThread.id === 'offwhite' ? '#f5efe4' : activeThread.hex,
                                background: activeThread.id === 'offwhite' ? '#1e1a18' : 'rgba(245, 239, 228, 0.92)',
                              }}
                            >
                              {d.embroidery.trim()}
                            </span>
                          </div>
                        )}
                      </div>
                      {(d.embroidery || '').trim() && (
                        <div className="thread-row">
                          <span className="field-label">{s.embroidery.threadLabel}</span>
                          <div className="thread-pills" role="radiogroup" aria-label={s.embroidery.threadAria}>
                            {embroideryThreads.map((th) => {
                              const selected = d.embroideryThread === th.id
                              return (
                                <button
                                  key={th.id}
                                  type="button"
                                  role="radio"
                                  aria-checked={selected}
                                  className={'thread-pill' + (selected ? ' is-selected' : '')}
                                  onClick={() => set({ embroideryThread: th.id })}
                                >
                                  <span className="thread-dot" style={{ background: th.hex }} aria-hidden="true" />
                                  <span>{s.embroidery.threads[th.id] || th.name}</span>
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="finish-card">
                      <div className="finish-card-section">
                        <div className="opt-group-head">
                          <h2>
                            {isCanga ? s.size.oneSizeTitle : s.size.standardTitle}
                            <span className="h2-en">{isCanga ? s.size.oneSizeSubtitle : s.size.standardSubtitle}</span>
                          </h2>
                        </div>
                        {isCanga ? (
                          <div className="canga-size-inline">
                            <span className="canga-size-badge">{s.size.oneSizeBadge}</span>
                            <span>{s.size.oneSizeDetail}</span>
                          </div>
                        ) : (
                          <div className="size-pills" role="radiogroup" aria-label={s.size.radiogroupAria}>
                            {standardSizes.map((sz) => {
                              const selected = d.size === sz.id
                              return (
                                <button
                                  key={sz.id}
                                  type="button"
                                  role="radio"
                                  aria-checked={selected}
                                  className={'size-pill' + (selected ? ' is-selected' : '')}
                                  onClick={() => set({ size: sz.id })}
                                >
                                  <strong>{s.size.primaryIsBr ? sz.pt : sz.en}</strong>
                                </button>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    </div>


                    {flow === 'd' && (
                      <div className={'bw-addon-block bw-fit-inline' + (d.fitting ? ' is-selected' : '')}>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={!!d.fitting}
                          className={'bw-addon-card bw-fitting-card' + (d.fitting ? ' is-selected' : '')}
                          onClick={() => set({ fitting: !d.fitting })}
                        >
                          <span className="bw-addon-check" aria-hidden="true">{d.fitting ? '✓' : '+'}</span>
                          <span className="bw-addon-text">
                            <span className="eyebrow">{fl.fitAsk}</span>
                            <strong>{fx.title}</strong>
                            <span className="bw-fit-inline-meta">{fl.rioGuests} · {fx.price ? format(fx.price, { price: price(FITTING_BRL) }) : price(FITTING_BRL)}</span>
                          </span>
                        </button>
                        {d.fitting && (
                          <div className="bw-fitting-picker">
                            <p className="bw-fitting-note">{fx.requestedNote}</p>
                            <div className="bw-fitting-fields">
                              <label>
                                <span>{fx.dateLabel}</span>
                                <input type="date" value={d.fittingDate || ''} min={todayIso} onChange={(e) => set({ fittingDate: e.target.value })} />
                              </label>
                              <label>
                                <span>{fx.areaLabel}</span>
                                <input type="text" value={d.fittingArea || ''} placeholder={fx.areaPlaceholder} maxLength={60} onChange={(e) => set({ fittingArea: e.target.value })} />
                              </label>
                            </div>
                            <div className="bw-fitting-slots" role="radiogroup" aria-label={fx.slotLabel}>
                              <span className="bw-fitting-slots-label">{fx.slotLabel}</span>
                              {['morning', 'afternoon', 'evening'].map((slot) => (
                                <button
                                  key={slot}
                                  type="button"
                                  role="radio"
                                  aria-checked={d.fittingSlot === slot}
                                  className={'bw-slot' + (d.fittingSlot === slot ? ' is-selected' : '')}
                                  onClick={() => set({ fittingSlot: slot })}
                                >
                                  {fx.slots?.[slot] || slot}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {flow === 'd' && d.piece && d.piece !== 'canga' && (
                      <MatchingCangaCard
                        d={d}
                        set={set}
                        beach={beach}
                        price={price}
                        cangaBrl={cangaBrl}
                        className="bw-canga-inline"
                        thumb={<PiecePatternThumb pieceId="canga" patternSrc={beach ? beach.image : null} fallbackSrc={(find(pieces, 'canga') || {}).thumb} alt="" />}
                      />
                    )}

                  </div>

                {flow === 'e' && !d.requested && (
                  <FlowAddons
                    d={d}
                    set={set}
                    beach={beach}
                    beachName={beachName}
                    guests={guests}
                    todayIso={todayIso}
                    price={price}
                    cangaCard={
                      d.piece && d.piece !== 'canga' ? (
                        <MatchingCangaCard
                          d={d}
                          set={set}
                          beach={beach}
                          price={price}
                          cangaBrl={cangaBrl}
                          thumb={<PiecePatternThumb pieceId="canga" patternSrc={beach ? beach.image : null} fallbackSrc={(find(pieces, 'canga') || {}).thumb} alt="" />}
                        />
                      ) : null
                    }
                    fittingPicker={
                          <div className="bw-fitting-picker">
                                                  <p className="bw-fitting-note">{fx.requestedNote}</p>
                                                  <div className="bw-fitting-fields">
                                                    <label>
                                                      <span>{fx.dateLabel}</span>
                                                      <input type="date" value={d.fittingDate || ''} min={todayIso} onChange={(e) => set({ fittingDate: e.target.value })} />
                                                    </label>
                                                    <label>
                                                      <span>{fx.areaLabel}</span>
                                                      <input type="text" value={d.fittingArea || ''} placeholder={fx.areaPlaceholder} maxLength={60} onChange={(e) => set({ fittingArea: e.target.value })} />
                                                    </label>
                                                  </div>
                                                  <div className="bw-fitting-slots" role="radiogroup" aria-label={fx.slotLabel}>
                                                    <span className="bw-fitting-slots-label">{fx.slotLabel}</span>
                                                    {['morning', 'afternoon', 'evening'].map((slot) => (
                                                      <button
                                                        key={slot}
                                                        type="button"
                                                        role="radio"
                                                        aria-checked={d.fittingSlot === slot}
                                                        className={'bw-slot' + (d.fittingSlot === slot ? ' is-selected' : '')}
                                                        onClick={() => set({ fittingSlot: slot })}
                                                      >
                                                        {fx.slots?.[slot] || slot}
                                                      </button>
                                                    ))}
                                                  </div>
                                                </div>
                    }
                  />
                )}
                {flow === 'e' && (
                  d.requested ? (
                    postcardBlock
                  ) : (
                    <div className="bw-review-send">
                      {summaryBlock}
                      <div className="bw-total-card">
                        {totalBlock}
                        <button type="button" className="btn btn-terracotta bw-request" onClick={() => set({ requested: true })} disabled={!d.piece}>
                          {w.total.request}
                        </button>
                      </div>
                    </div>
                  )
                )}
              </section>
            )}

            {flow === 'd' && step === 'beachday' && (
              <section className="step bw-beachday-step bw-flow-daystep">
                <header className="step-head">
                  <h1 ref={headingRef} tabIndex={-1}>{fl.dayStep}</h1>
                  <p className="step-lede">{fl.dayStepLede}</p>
                </header>
                <div className="step-stack">
                  <FlowDayStep d={d} set={set} beach={beach} beachName={beachName} guests={guests} todayIso={todayIso} price={price} />
                </div>
              </section>
            )}

            {(step === 'review' || (flow === 'c' && step === 'beachday')) && (
              <section className="step bw-beachday-step">
                <header className="step-head">
                  <h1 ref={headingRef} tabIndex={-1}>{step === 'review' ? fl.reviewTitle : w.beachDayStep.title}</h1>
                  <p className="step-lede">{step === 'review' ? (flow === 'd' ? fl.reviewLedeD : fl.reviewLede) : w.beachDayStep.lede}</p>
                </header>

                {d.requested ? (
                  postcardBlock
                ) : step === 'review' ? (
                  <div className="step-stack bw-review">
                    {summaryBlock}
                    <div className="bw-total-card">
                      {totalBlock}
                      <button type="button" className="btn btn-terracotta bw-request" onClick={() => set({ requested: true })} disabled={!d.piece}>
                        {w.total.request}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="step-stack">
                    <div className="bw-day-card">
                      {beach && (
                        <div className="bw-day-photo">
                          <img src={cPhoto(beach.printId)} alt="" />
                          <span className="bw-day-photo-name" lang="pt-BR">{beach.name}</span>
                        </div>
                      )}
                      <div className="bw-day-copy">
                        <p className="eyebrow">{w.beachDayStep.eyebrow}</p>
                        <h2>{beach ? format(w.beachDayStep.cardTitle, { beach: beachName }) : w.beachDayStep.cardTitleNoBeach}</h2>
                        <p>{(beach && t.home.beaches.items[beach.id]?.day) || w.beachDayStep.text}</p>
                        {t.home.beaches.beachDayPriceNote && <p className="bw-day-price-note">{t.home.beaches.beachDayPriceNote}</p>}
                        <details className="beach-addon-details bw-day-included">
                          <summary>{t.home.beaches.addon.details}</summary>
                          <ul>
                            {t.home.beaches.addon.included.map((line) => (
                              <li key={line}>{line}</li>
                            ))}
                          </ul>
                        </details>
                        <div className="bw-day-meta">
                          <div className="bw-day-guests" role="group" aria-label={w.beachDayStep.guestsAria}>
                            <span className="bw-day-guests-label">{w.beachDayStep.guestsLabel}</span>
                            <button type="button" className="bw-day-guest-btn" onClick={() => set({ guests: Math.max(1, guests - 1) })} disabled={guests <= 1} aria-label={w.beachDayStep.fewerGuests}>−</button>
                            <span className="bw-day-guest-count" aria-live="polite">{guests}</span>
                            <button type="button" className="bw-day-guest-btn" onClick={() => set({ guests: Math.min(8, guests + 1) })} disabled={guests >= 8} aria-label={w.beachDayStep.moreGuests}>+</button>
                          </div>
                          <p className="bw-day-price">{format(w.addon.perPerson, { price: price(BEACH_DAY_BRL) })}</p>
                        </div>
                      </div>
                    </div>

                    <div className="bw-addons">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={!!d.beachDay}
                        className={'bw-addon-card' + (d.beachDay ? ' is-selected' : '')}
                        onClick={() => set({ beachDay: !d.beachDay, beachDayChoice: !d.beachDay ? 'add' : 'skip' })}
                      >
                        <span className="bw-addon-check" aria-hidden="true">{d.beachDay ? '✓' : '+'}</span>
                        <span className="bw-addon-text">
                          <strong>{w.beachDayStep.add}</strong>
                          <span>{format(w.addon.perPerson, { price: price(BEACH_DAY_BRL) })}</span>
                        </span>
                      </button>

                      <div className={'bw-addon-block' + (d.fitting ? ' is-selected' : '')}>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={!!d.fitting}
                          className={'bw-addon-card bw-fitting-card' + (d.fitting ? ' is-selected' : '')}
                          onClick={() => set({ fitting: !d.fitting })}
                        >
                          <span className="bw-addon-check" aria-hidden="true">{d.fitting ? '✓' : '+'}</span>
                          <span className="bw-addon-text">
                            <span className="eyebrow">{fx.eyebrow}</span>
                            <strong>{fx.title}</strong>
                            <span>{fx.text}</span>
                            <span className="bw-addon-price">{fx.price ? format(fx.price, { price: price(FITTING_BRL) }) : price(FITTING_BRL)}</span>
                          </span>
                        </button>
                        {d.fitting && (
                          <div className="bw-fitting-picker">
                            <p className="bw-fitting-note">{fx.requestedNote}</p>
                            <div className="bw-fitting-fields">
                              <label>
                                <span>{fx.dateLabel}</span>
                                <input type="date" value={d.fittingDate || ''} min={todayIso} onChange={(e) => set({ fittingDate: e.target.value })} />
                              </label>
                              <label>
                                <span>{fx.areaLabel}</span>
                                <input type="text" value={d.fittingArea || ''} placeholder={fx.areaPlaceholder} maxLength={60} onChange={(e) => set({ fittingArea: e.target.value })} />
                              </label>
                            </div>
                            <div className="bw-fitting-slots" role="radiogroup" aria-label={fx.slotLabel}>
                              <span className="bw-fitting-slots-label">{fx.slotLabel}</span>
                              {['morning', 'afternoon', 'evening'].map((slot) => (
                                <button
                                  key={slot}
                                  type="button"
                                  role="radio"
                                  aria-checked={d.fittingSlot === slot}
                                  className={'bw-slot' + (d.fittingSlot === slot ? ' is-selected' : '')}
                                  onClick={() => set({ fittingSlot: slot })}
                                >
                                  {fx.slots?.[slot] || slot}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="bw-total-card">
                      {totalBlock}
                      <button type="button" className="btn btn-terracotta bw-request" onClick={() => set({ requested: true })} disabled={!d.piece}>
                        {w.total.request}
                      </button>
                    </div>
                  </div>
                )}
              </section>
            )}

            {!(flow === 'e' && d.requested) && (
            <div className="step-actions">
              {flow !== 'c' && (
                <span className="bw-actions-total" aria-live="polite">
                  <span className="bw-mobile-bar-label">{w.total.label}</span>
                  <strong>{d.piece || d.beachDay ? price(totalBrl) : '—'}</strong>
                </span>
              )}
              {d.step > 0 ? (
                <button type="button" className="btn btn-outline" onClick={() => go(d.step - 1)}>{w.back}</button>
              ) : (
                <span className="step-actions-spacer" aria-hidden="true" />
              )}
              {d.step < LAST ? (
                <button
                  type="button"
                  className="btn btn-terracotta"
                  onClick={() => go(d.step + 1)}
                  disabled={(step === 'beach' && !d.print) || (step === 'piece' && !d.piece) || (flow === 'd' && step === 'beachday' && !d.beachDayChoice)}
                >
                  {w.continue}
                </button>
              ) : flow !== 'c' && !d.requested ? (
                <button type="button" className="btn btn-terracotta bw-actions-send" onClick={() => set({ requested: true })} disabled={!d.piece}>
                  {w.total.request}
                </button>
              ) : null}
            </div>
            )}
          </div>

          <aside className="stepper-preview" aria-label={s.preview.asideAria}>
            <div className="preview-card">
              <div className="preview-card-head">
                <span className="eyebrow">{s.preview.liveEyebrow}</span>
                <span className="preview-piece-tag">{d.piece ? pieceName(d.piece) : s.preview.choosePieceTag}</span>
              </div>
              <PhotoCustomizer d={{ piece: previewPiece, print: previewPrint, details: d.details, embroidery: d.embroidery || '', embroideryThread: d.embroideryThread || 'offwhite' }} />
              <div className="preview-summary">
                <ul className="design-chips">
                  {beach && (
                    <li className="design-chip">
                      <span className="chip-label">{w.steps.beach}</span>
                      <span className="chip-value" lang="pt-BR">{beach.name}</span>
                    </li>
                  )}
                  {d.piece && (
                    <li className="design-chip">
                      <span className="chip-label">{s.preview.chips.piece}</span>
                      <span className="chip-value" lang="pt-BR">{pieceName(d.piece)}</span>
                    </li>
                  )}
                </ul>
              </div>
              <div className="bw-preview-total">
                <span>{w.total.label}</span>
                <strong>{d.piece || d.beachDay ? price(totalBrl) : '—'}</strong>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {flow === 'c' && step === 'beachday' && !d.requested && (
        <div className="bw-mobile-bar" aria-live="polite">
          <span>
            <span className="bw-mobile-bar-label">{w.total.label}</span>
            <strong>{d.piece || d.beachDay ? price(totalBrl) : '—'}</strong>
          </span>
          <button type="button" className="btn btn-terracotta" onClick={() => set({ requested: true })} disabled={!d.piece}>
            {w.total.request}
          </button>
        </div>
      )}
      <InspirationModal printId={inspirationId} onClose={() => setInspirationId(null)} />
    </div>
  )
}
