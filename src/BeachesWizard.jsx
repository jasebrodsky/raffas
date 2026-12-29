import { useCallback, useEffect, useRef, useState } from 'react'
import { useI18n, format } from './i18n'
import { piecePrices, formatPrice } from './pricing'
import { beaches, beachByPrintId } from './content'
import { accessoryGroups, pieces, standardSizes } from './stepperData'
import { computeMood, find, pieceName } from './stepperShared'
import PhotoCustomizer from './customizer/PhotoCustomizer'
import InspirationModal, { InspirationButton, InspirationCorner } from './InspirationModal'
import PiecePatternThumb from './PiecePatternThumb'
import { moments } from './content'
import './beaches.css'

// Version C · Beaches wizard: 1 Beach (pattern) -> 2 Piece (swimwear + canga) -> 3 Accessories,
// with an optional hosted beach-day add-on and a running total.
// Deep links: #/design?print=<beach print> preselects that beach and opens the piece step;
//             #/design?piece=<beachwear> preselects the piece.
const BEACH_DAY_BRL = (moments.find((m) => m.id === 'beach') || {}).experiencePerPersonBrl || 520
const STORAGE_KEY = 'raffas.beaches.design.v1'
const STEPS = ['beach', 'piece', 'accessories']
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
    if (print && beachByPrintId[print]) intent.print = print
    if (piece && BEACH_PIECES.includes(piece)) intent.piece = piece
  } catch {
    /* ignore */
  }
  return intent
}

function loadDraft() {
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
    beachDay: false,
    ...(saved && typeof saved === 'object' ? saved : {}),
  }
  if (draft.print && !beachByPrintId[draft.print]) draft.print = null
  if (draft.piece && !BEACH_PIECES.includes(draft.piece)) draft.piece = null
  const intent = readIntent()
  if (intent.print) draft.print = intent.print
  if (intent.piece) {
    if (draft.piece !== intent.piece) draft.details = defaultAccessories(intent.piece)
    draft.piece = intent.piece
  }
  if (intent.print) draft.step = draft.piece && intent.piece ? 2 : 1
  else if (intent.piece) draft.step = draft.print ? 2 : 0
  draft.step = Number.isInteger(draft.step) ? Math.max(0, Math.min(2, draft.step)) : 0
  if (draft.step >= 1 && !draft.print) draft.step = 0
  if (draft.step === 2 && !draft.piece) draft.step = 1
  return { draft }
}

export default function BeachesWizard() {
  const { t, lang } = useI18n()
  const w = t.beachesWizard
  const s = t.stepper
  const [{ draft: initial }] = useState(loadDraft)
  const [d, setD] = useState(initial)
  const [inspirationId, setInspirationId] = useState(null)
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
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    window.scrollTo({ top: 0, behavior: 'auto' })
    headingRef.current?.focus({ preventScroll: true })
  }, [step])

  const go = (n) => {
    let target = Math.max(0, Math.min(2, n))
    if (target >= 1 && !d.print) target = 0
    if (target === 2 && !d.piece) target = 1
    set({ step: target, requested: false })
  }

  const chooseBeach = (printId) => set({ print: printId, step: 1 })
  const choosePiece = (pieceId) =>
    setD((prev) => ({
      ...prev,
      piece: pieceId,
      details: prev.piece === pieceId ? prev.details : defaultAccessories(pieceId),
      step: 2,
    }))

  const beach = d.print ? beachByPrintId[d.print] : null
  const beachName = beach ? beach.name : ''
  const previewPiece = d.piece || 'bikini'
  const previewPrint = d.print || 'calcadao'
  const mood = computeMood({ print: d.print || 'calcadao' })
  const price = (v) => formatPrice(v, lang)
  const pieceBrl = d.piece ? piecePrices[d.piece] || 0 : 0
  const totalBrl = pieceBrl + (d.beachDay ? BEACH_DAY_BRL : 0)
  const isCanga = previewPiece === 'canga'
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
            <dt>{w.total.beachDay}</dt>
            <dd>{price(BEACH_DAY_BRL)}</dd>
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

  return (
    <div
      id="design-stepper"
      className={'stepper beaches-wizard stepper-mood-carry' + (d.print ? ' has-chosen-pattern' : ' is-neutral-backdrop')}
      style={{ '--mood-a': mood.washA, '--mood-b': mood.washB, '--mood-accent': mood.accent }}
    >
      <div className="stepper-backdrop" aria-hidden="true">
        <div className="stepper-backdrop-wash" />
        {d.print && (
          <div className="stepper-backdrop-patterns">
            <div className="bw-backdrop-pattern" style={{ backgroundImage: 'url(' + beach.image + ')' }} />
          </div>
        )}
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
            <p className="stepper-concept">{s.conceptNotice}</p>
          </div>

          <nav className="progress-wrap" aria-label={s.stepsAria}>
            <ol className="progress progress-4 bw-progress">
              {STEPS.map((stepId, i) => {
                const done = i < d.step
                const current = i === d.step
                const canJump = i === 0 || (i === 1 && !!d.print) || (i === 2 && !!d.print && !!d.piece)
                return (
                  <li key={stepId} className={'progress-item' + (current ? ' is-current' : '') + (done ? ' is-done' : '')}>
                    <button type="button" disabled={!canJump} aria-current={current ? 'step' : undefined} onClick={() => canJump && go(i)}>
                      <span className="progress-n" aria-hidden="true">{done ? '✓' : i + 1}</span>
                      <span className="progress-label">
                        <span>{w.steps[stepId]}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
            <div className="progress-bar" aria-hidden="true">
              <span style={{ width: (d.step / 2) * 100 + '%' }} />
            </div>
            <div className="progress-mobile" aria-live="polite">
              <span className="progress-mobile-count">{d.step + 1} / 3</span>
              <span className="progress-mobile-name">{w.steps[step]}</span>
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

            {step === 'accessories' && (
              <section className="step">
                <header className="step-head">
                  <h1 ref={headingRef} tabIndex={-1}>{w.accessoriesStep.title}</h1>
                  <p className="step-lede">{w.accessoriesStep.lede}</p>
                </header>

                {d.requested ? (
                  <div className="requested-box" role="status">
                    <h2>{w.total.requestedTitle}</h2>
                    <p>{w.total.requestedBody}</p>
                    {totalBlock}
                    <div className="requested-actions">
                      <button type="button" className="btn btn-outline" onClick={() => set({ requested: false })}>{w.total.edit}</button>
                    </div>
                  </div>
                ) : (
                  <div className="step-stack">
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
                                  <span>{s.size.primaryIsBr ? sz.en : 'BR ' + sz.pt}</span>
                                </button>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={d.beachDay}
                      className={'bw-addon-toggle' + (d.beachDay ? ' is-on' : '')}
                      onClick={() => set({ beachDay: !d.beachDay })}
                    >
                      <span className="bw-addon-switch" aria-hidden="true"><span /></span>
                      <span className="bw-addon-copy">
                        <strong>{beach ? format(w.addon.title, { beach: beachName }) : w.addon.titleNoBeach}</strong>
                        <span>{w.addon.text}</span>
                      </span>
                      <span className="bw-addon-price">{format(w.addon.perPerson, { price: price(BEACH_DAY_BRL) })}</span>
                    </button>

                    <div className="bw-total-card">
                      {totalBlock}
                      <p className="review-disclaimer">{w.total.concept}</p>
                      <button type="button" className="btn btn-terracotta bw-request" onClick={() => set({ requested: true })} disabled={!d.piece}>
                        {w.total.request}
                      </button>
                    </div>
                  </div>
                )}
              </section>
            )}

            <div className="step-actions">
              {d.step > 0 ? (
                <button type="button" className="btn btn-outline" onClick={() => go(d.step - 1)}>{w.back}</button>
              ) : (
                <span className="step-actions-spacer" aria-hidden="true" />
              )}
              {d.step < 2 && (
                <button
                  type="button"
                  className="btn btn-terracotta"
                  onClick={() => go(d.step + 1)}
                  disabled={(step === 'beach' && !d.print) || (step === 'piece' && !d.piece)}
                >
                  {w.continue}
                </button>
              )}
            </div>
          </div>

          <aside className="stepper-preview" aria-label={s.preview.asideAria}>
            <div className="preview-card">
              <div className="preview-card-head">
                <span className="eyebrow">{s.preview.liveEyebrow}</span>
                <span className="preview-piece-tag">{d.piece ? pieceName(d.piece) : s.preview.choosePieceTag}</span>
              </div>
              <PhotoCustomizer d={{ piece: previewPiece, print: previewPrint, details: d.details, embroidery: '', embroideryThread: 'offwhite' }} />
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

      {step === 'accessories' && !d.requested && (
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
