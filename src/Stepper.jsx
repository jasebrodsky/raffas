import { useEffect, useMemo, useRef, useState } from 'react'
import { Pt } from './ui'
import {
  cangaFitOptions,
  cutGroups,
  detailGroups,
  fabrics,
  fitOptions,
  fittingSlots,
  measurementFields,
  patternScales,
  pieces,
  prints,
  receiveOptions,
  stepperColors,
} from './stepperData'
import { chartFor, cutSummary, detailSummary, fabricSummary, find, fitSummary, pieceName } from './stepperShared'
import PhotoCustomizer from './customizer/PhotoCustomizer'

const STORAGE_KEY = 'raffas.design.v2'

const STEPS = [
  { id: 'piece', pt: 'Peça', en: 'Piece' },
  { id: 'vibe', pt: 'Rio & Cor', en: 'Rio Vibe' },
  { id: 'cut', pt: 'Corte', en: 'Cut' },
  { id: 'details', pt: 'Detalhes', en: 'Details' },
  { id: 'fit', pt: 'Ajuste', en: 'Fit' },
  { id: 'review', pt: 'Revisão', en: 'Review' },
]

const empty = () => ({
  step: 0,
  piece: null,
  print: 'calcadao',
  color: 'original',
  patternScale: 'classic',
  fabric: 'matte',
  cut: {},
  details: {},
  initials: '',
  fit: null,
  size: null,
  unit: 'cm',
  measurements: {},
  fittingDate: '',
  fittingSlot: '',
  receive: null,
  departure: '',
  note: '',
  requested: false,
})

function loadDraft() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return empty()
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return empty()
    return { ...empty(), ...parsed, requested: false }
  } catch {
    return empty()
  }
}

export default function Stepper() {
  const [d, setD] = useState(loadDraft)
  const [missing, setMissing] = useState('')
  const headingRef = useRef(null)
  const firstRender = useRef(true)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(d))
    } catch {
      /* storage unavailable */
    }
  }, [d])

  useEffect(() => {
    document.title = "Desenhe o seu · Raffa's"
    return () => {
      document.title = "Raffa's — Design your own bikini or sunga with a Rio local"
    }
  }, [])

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      window.scrollTo(0, 0)
      return
    }
    window.scrollTo({ top: 0, behavior: 'auto' })
    headingRef.current?.focus({ preventScroll: true })
  }, [d.step])

  const set = (patch) => {
    setMissing('')
    setD((prev) => ({ ...prev, ...(typeof patch === 'function' ? patch(prev) : patch) }))
  }

  const step = STEPS[d.step]?.id || 'piece'
  const piece = d.piece
  const isCanga = piece === 'canga'

  const problem = useMemo(() => {
    if (step === 'piece' && !piece) return 'Choose a piece to continue. · Escolha uma peça para continuar.'
    if (step === 'vibe') {
      if (!d.print) return 'Choose a Rio pattern or solid. · Escolha uma estampa ou cor lisa.'
      if (d.print === 'solid' && (!d.color || d.color === 'original')) {
        return 'Pick a Rio color for your solid piece. · Escolha uma cor para sua peça lisa.'
      }
    }
    if (step === 'cut' && cutGroups[piece]?.some((g) => !d.cut[g.key])) {
      return 'Choose one option in each group. · Escolha uma opção em cada grupo.'
    }
    if (step === 'details' && detailGroups[piece]?.some((g) => !d.details[g.key])) {
      return 'Choose one option in each group. · Escolha uma opção em cada grupo.'
    }
    if (step === 'fit') {
      if (!d.fit) return 'Choose how you want to get the fit. · Escolha como prefere definir o ajuste.'
      if (!isCanga && d.fit === 'size' && !d.size) {
        return 'Pick a size from the chart. · Escolha um tamanho na tabela.'
      }
      if (!isCanga && d.fit === 'measurements') {
        const fields = measurementFields[piece === 'bikini' ? 'bikini' : 'men']
        if (fields.some((m) => !m.optional && !d.measurements[m.key])) {
          return 'Add your measurements, or choose another fit option. · Informe suas medidas ou escolha outra opção.'
        }
      }
    }
    return ''
  }, [step, piece, isCanga, d])

  const go = (i) => {
    setMissing('')
    set({ step: Math.max(0, Math.min(STEPS.length - 1, i)) })
  }

  const next = () => {
    if (problem) {
      setMissing(problem)
      return
    }
    go(d.step + 1)
  }

  const choosePiece = (id) => {
    if (id === d.piece) return
    set({ piece: id, cut: {}, details: {}, fit: null, size: null, measurements: {} })
  }

  const choosePrint = (printId) => {
    set((prev) => {
      if (printId === 'solid') {
        const nextColor = prev.color && prev.color !== 'original' ? prev.color : 'oceano'
        return { print: 'solid', color: nextColor }
      }
      return { print: printId, color: 'original' }
    })
  }

  const reset = () => {
    setD(empty())
    setMissing('')
  }

  const request = () => {
    if (!d.receive) {
      setMissing('Choose how you would like to receive your piece. · Escolha como quer receber sua peça.')
      return
    }
    set({ requested: true })
  }

  const canJump = (i) => i < d.step || (i > 0 && !!piece && i <= d.step)

  const selectedSolidHex =
    (d.color && d.color !== 'original' && find(stepperColors, d.color)?.hex) || '#2F7F95'

  return (
    <main className="stepper" id="design-stepper">
      <div className="stepper-top">
        <div className="stepper-heading">
          <p className="eyebrow">
            <Pt>Desenhe o seu</Pt> · Design yours
          </p>
          <p className="stepper-concept">
            Concept preview — requests aren&#8217;t sent yet.{' '}
            <span lang="pt-BR">Prévia conceito: os pedidos ainda não são enviados.</span>
          </p>
        </div>
        <ol className="progress" aria-label="Design steps">
          {STEPS.map((s, i) => {
            const state = i === d.step ? 'current' : i < d.step ? 'done' : 'todo'
            return (
              <li key={s.id} className={`progress-item is-${state}`}>
                <button
                  type="button"
                  onClick={() => go(i)}
                  disabled={i > d.step && !canJump(i)}
                  aria-current={i === d.step ? 'step' : undefined}
                >
                  <span className="progress-n" aria-hidden="true">
                    {i < d.step ? '✓' : i + 1}
                  </span>
                  <span className="progress-label">
                    <span lang="pt-BR">{s.pt}</span>
                    <span className="progress-en">{s.en}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
        <p className="progress-mobile" aria-live="polite">
          <span>
            Step {d.step + 1} of {STEPS.length}
          </span>
          <strong>
            <span lang="pt-BR">{STEPS[d.step].pt}</span> · {STEPS[d.step].en}
          </strong>
        </p>
      </div>

      <div className={`stepper-body${step === 'review' ? ' is-review' : ''}`}>
        <div className="stepper-main">
          {step === 'piece' && (
            <section className="step" aria-labelledby="step-title">
              <header className="step-head">
                <h1 id="step-title" ref={headingRef} tabIndex={-1}>
                  <Pt>Qual peça você quer criar?</Pt>
                  <span>Which piece are you designing?</span>
                </h1>
                <p>
                  Choose your silhouette first — next, bring it to life with iconic Rio de Janeiro
                  prints and coastal colors.
                </p>
              </header>
              <div className="piece-grid piece-grid-four" role="radiogroup" aria-labelledby="step-title">
                {pieces.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    role="radio"
                    aria-checked={d.piece === p.id}
                    className={`piece-card${d.piece === p.id ? ' is-selected' : ''}`}
                    onClick={() => choosePiece(p.id)}
                  >
                    <div className="piece-card-media">
                      <img src={p.thumb} alt="" loading="eager" />
                    </div>
                    <div className="piece-card-body">
                      <span className="piece-card-who">{p.who}</span>
                      <strong lang="pt-BR">{p.pt}</strong>
                      <span className="piece-card-en">{p.en}</span>
                      <p>{p.text}</p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {step === 'vibe' && (
            <section className="step" aria-labelledby="step-title">
              <header className="step-head">
                <h1 id="step-title" ref={headingRef} tabIndex={-1}>
                  <Pt>Escolha a alma do Rio</Pt>
                  <span>Rio vibe, pattern &amp; color</span>
                </h1>
                <p>
                  Start with the Rio mood that speaks to you — sidewalks, tide, rainforest, samba,
                  or a fresh caipirinha. Then fine-tune color, scale, and fabric finish below.
                </p>
              </header>

              <div className="rio-vibe-grid" role="radiogroup" aria-label="Rio pattern vibe">
                {prints.map((pr) => {
                  const selected = d.print === pr.id
                  return (
                    <button
                      key={pr.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      className={`rio-vibe-card${selected ? ' is-selected' : ''}`}
                      onClick={() => choosePrint(pr.id)}
                    >
                      <div className="rio-vibe-art">
                        {pr.image ? (
                          <img src={pr.image} alt="" loading="eager" />
                        ) : (
                          <div
                            className="rio-vibe-solid-art"
                            style={{ background: selectedSolidHex }}
                            aria-hidden="true"
                          >
                            <div className="rio-vibe-solid-stripes">
                              <span style={{ background: '#2F7F95' }} />
                              <span style={{ background: '#B86F55' }} />
                              <span style={{ background: '#265C42' }} />
                              <span style={{ background: '#D96B52' }} />
                              <span style={{ background: '#DECBA8' }} />
                            </div>
                          </div>
                        )}
                        {selected && (
                          <span className="rio-vibe-badge" aria-hidden="true">
                            ✓
                          </span>
                        )}
                      </div>
                      <div className="rio-vibe-copy">
                        <div className="rio-vibe-titles">
                          <strong lang="pt-BR">{pr.pt}</strong>
                          <span className="rio-vibe-en">{pr.en}</span>
                        </div>
                        <p className="rio-vibe-story">{pr.story}</p>
                      </div>
                    </button>
                  )
                })}
              </div>

              <div className="rio-refine-panel">
                <div className="opt-group">
                  <div className="opt-group-head">
                    <h2>
                      <Pt>Cor do Rio</Pt> · Rio color
                    </h2>
                    <p className="opt-group-hint">
                      {d.print === 'solid'
                        ? 'Select the signature coastal shade for your solid fabric.'
                        : 'Keep the original print palette, or wash it with a Rio accent tone.'}
                    </p>
                  </div>
                  <div className="rio-swatch-grid" role="radiogroup" aria-label="Rio color">
                    {d.print !== 'solid' && (
                      <button
                        type="button"
                        role="radio"
                        aria-checked={!d.color || d.color === 'original'}
                        className={`rio-swatch${!d.color || d.color === 'original' ? ' is-selected' : ''}`}
                        onClick={() => set({ color: 'original' })}
                      >
                        <span className="rio-swatch-chip is-original" aria-hidden="true" />
                        <span className="rio-swatch-text">
                          <strong lang="pt-BR">Original</strong>
                          <span>Print palette</span>
                        </span>
                      </button>
                    )}
                    {stepperColors.map((c) => {
                      const active = d.color === c.id
                      return (
                        <button
                          key={c.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          className={`rio-swatch${active ? ' is-selected' : ''}`}
                          onClick={() => set({ color: c.id })}
                        >
                          <span
                            className="rio-swatch-chip"
                            style={{ background: c.hex }}
                            aria-hidden="true"
                          />
                          <span className="rio-swatch-text">
                            <strong lang="pt-BR">{c.name}</strong>
                            <span>{c.en}</span>
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="rio-controls-row">
                  {d.print !== 'solid' && (
                    <div className="opt-group">
                      <h2>
                        <Pt>Escala da estampa</Pt> · Pattern scale
                      </h2>
                      <div className="opt-grid opt-grid-compact" role="radiogroup" aria-label="Pattern scale">
                        {patternScales.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            role="radio"
                            aria-checked={d.patternScale === s.id}
                            className={`opt-btn${d.patternScale === s.id ? ' is-selected' : ''}`}
                            onClick={() => set({ patternScale: s.id })}
                          >
                            <strong lang="pt-BR">{s.pt}</strong>
                            <span>{s.en}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="opt-group">
                    <h2>
                      <Pt>Acabamento do tecido</Pt> · Fabric finish
                    </h2>
                    <div className="opt-grid opt-grid-compact" role="radiogroup" aria-label="Fabric finish">
                      {fabrics.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          role="radio"
                          aria-checked={d.fabric === f.id}
                          className={`opt-btn${d.fabric === f.id ? ' is-selected' : ''}`}
                          onClick={() => set({ fabric: f.id })}
                        >
                          <strong lang="pt-BR">{f.pt}</strong>
                          <span>{f.en}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {step === 'cut' && piece && (
            <section className="step" aria-labelledby="step-title">
              <header className="step-head">
                <h1 id="step-title" ref={headingRef} tabIndex={-1}>
                  <Pt>{isCanga ? 'Escolha o formato' : 'Escolha o corte'}</Pt>
                  <span>{isCanga ? 'Choose the size & drape' : 'Choose the cut'}</span>
                </h1>
                <p>
                  {isCanga
                    ? 'Pick the dimensions and woven drape for your custom Rio canga.'
                    : `For your ${find(pieces, piece)?.en.toLowerCase()}. Pick one option in each group.`}
                </p>
              </header>
              {cutGroups[piece].map((g) => (
                <div key={g.key} className="opt-group">
                  <h2>
                    <Pt>{g.pt}</Pt> · {g.en}
                  </h2>
                  <div className="opt-grid" role="radiogroup" aria-label={g.en}>
                    {g.options.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        role="radio"
                        aria-checked={d.cut[g.key] === o.id}
                        className={`opt-btn${d.cut[g.key] === o.id ? ' is-selected' : ''}`}
                        onClick={() => set((prev) => ({ cut: { ...prev.cut, [g.key]: o.id } }))}
                      >
                        <strong lang="pt-BR">{o.pt}</strong>
                        <span>{o.en}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </section>
          )}

          {step === 'details' && piece && (
            <section className="step" aria-labelledby="step-title">
              <header className="step-head">
                <h1 id="step-title" ref={headingRef} tabIndex={-1}>
                  <Pt>Os detalhes</Pt>
                  <span>Details &amp; finishing</span>
                </h1>
                <p>
                  {isCanga
                    ? 'Choose the edge trim, optional hidden pocket, and embroidered initials.'
                    : 'Hardware, ties, coverage — and optional monogram initials.'}
                </p>
              </header>
              {detailGroups[piece].map((g) => (
                <div key={g.key} className="opt-group">
                  <h2>
                    <Pt>{g.pt}</Pt> · {g.en}
                  </h2>
                  <div className="opt-grid" role="radiogroup" aria-label={g.en}>
                    {g.options.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        role="radio"
                        aria-checked={d.details[g.key] === o.id}
                        className={`opt-btn${d.details[g.key] === o.id ? ' is-selected' : ''}`}
                        onClick={() =>
                          set((prev) => ({ details: { ...prev.details, [g.key]: o.id } }))
                        }
                      >
                        <strong lang="pt-BR">{o.pt}</strong>
                        <span>{o.en}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <div className="opt-group">
                <h2>
                  <Pt>Iniciais (opcional)</Pt> · Initials (optional)
                </h2>
                <p className="opt-note">A small embroidered touch, up to three letters.</p>
                <input
                  type="text"
                  className="field-input field-initials"
                  maxLength={3}
                  value={d.initials}
                  placeholder="R.S."
                  aria-label="Optional initials, up to 3 letters"
                  onChange={(e) =>
                    set({
                      initials: e.target.value.replace(/[^a-zA-ZÀ-ÿ]/g, '').toUpperCase().slice(0, 3),
                    })
                  }
                />
              </div>
            </section>
          )}

          {step === 'fit' && piece && (
            <section className="step" aria-labelledby="step-title">
              <header className="step-head">
                <h1 id="step-title" ref={headingRef} tabIndex={-1}>
                  <Pt>{isCanga ? 'Tamanho único · Entrega' : 'Como quer definir o ajuste?'}</Pt>
                  <span>{isCanga ? 'One-size · How to get it' : 'How would you like to get the fit?'}</span>
                </h1>
                <p>
                  {isCanga
                    ? 'Cangas are one-size — no fitting needed. Choose how you want to receive yours in Rio or back home.'
                    : 'An in-person fitting in Rio is always best — we recommend it whenever you are in town.'}
                </p>
              </header>

              {isCanga ? (
                <div className="fit-grid" role="radiogroup" aria-labelledby="step-title">
                  {cangaFitOptions.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      role="radio"
                      aria-checked={d.fit === o.id}
                      className={`fit-card${d.fit === o.id ? ' is-selected' : ''}${o.recommended ? ' is-rec' : ''}`}
                      onClick={() => set({ fit: o.id })}
                    >
                      {o.recommended && (
                        <span className="fit-badge">
                          <span lang="pt-BR">Recomendado</span> · Recommended
                        </span>
                      )}
                      <strong lang="pt-BR">{o.pt}</strong>
                      <span className="fit-en">{o.en}</span>
                      <p>{o.text}</p>
                    </button>
                  ))}
                </div>
              ) : (
                <>
                  <div className="fit-grid" role="radiogroup" aria-labelledby="step-title">
                    {fitOptions.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        role="radio"
                        aria-checked={d.fit === o.id}
                        className={`fit-card${d.fit === o.id ? ' is-selected' : ''}${o.recommended ? ' is-rec' : ''}`}
                        onClick={() => set({ fit: o.id })}
                      >
                        {o.recommended && (
                          <span className="fit-badge">
                            <span lang="pt-BR">Recomendado</span> · Recommended
                          </span>
                        )}
                        <strong lang="pt-BR">{o.pt}</strong>
                        <span className="fit-en">{o.en}</span>
                        <p>{o.text}</p>
                      </button>
                    ))}
                  </div>

                  {d.fit === 'fitting' && (
                    <div className="fit-panel">
                      <p className="fit-panel-note">
                        Optional — pick a rough day and time in Rio. Everything you chose stays
                        saved for the visit.
                      </p>
                      <div className="field-row">
                        <label className="field">
                          <span>
                            <Pt>Data preferida</Pt> · Preferred date
                          </span>
                          <input
                            type="date"
                            className="field-input"
                            value={d.fittingDate}
                            onChange={(e) => set({ fittingDate: e.target.value })}
                          />
                        </label>
                        <div className="field">
                          <span>
                            <Pt>Período</Pt> · Time of day
                          </span>
                          <div className="slot-row" role="radiogroup" aria-label="Time of day">
                            {fittingSlots.map((s) => (
                              <button
                                key={s.id}
                                type="button"
                                role="radio"
                                aria-checked={d.fittingSlot === s.id}
                                className={`slot-btn${d.fittingSlot === s.id ? ' is-selected' : ''}`}
                                onClick={() => set({ fittingSlot: s.id })}
                              >
                                <span lang="pt-BR">{s.pt}</span> · {s.en}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {d.fit === 'size' && (
                    <div className="fit-panel">
                      <p className="fit-panel-note">
                        Measurements are shown in <strong>cm · inches</strong>. Pick a row.
                      </p>
                      <div className="size-table-wrap">
                        <table className="size-table">
                          <thead>
                            <tr>
                              <th scope="col">
                                <span lang="pt-BR">Tam.</span> · Size
                              </th>
                              {chartFor(piece).columns.map((c) => (
                                <th key={c} scope="col">
                                  {c}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {chartFor(piece).rows.map((row) => {
                              const [sz, ...cols] = row
                              const selected = d.size === sz
                              return (
                                <tr
                                  key={sz}
                                  className={selected ? 'is-selected' : ''}
                                  onClick={() => set({ size: sz })}
                                >
                                  <td>
                                    <button
                                      type="button"
                                      className="size-pick"
                                      aria-pressed={selected}
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        set({ size: sz })
                                      }}
                                    >
                                      {sz}
                                    </button>
                                  </td>
                                  {cols.map((v, i) => (
                                    <td key={i}>{v}</td>
                                  ))}
                                </tr>
                              )
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {d.fit === 'measurements' && (
                    <div className="fit-panel">
                      <div className="unit-row">
                        <p className="fit-panel-note">
                          Use a soft measuring tape, snug but not tight.
                        </p>
                        <div className="unit-toggle" role="radiogroup" aria-label="Unit">
                          {['cm', 'in'].map((u) => (
                            <button
                              key={u}
                              type="button"
                              role="radio"
                              aria-checked={d.unit === u}
                              className={d.unit === u ? 'is-selected' : ''}
                              onClick={() => set({ unit: u })}
                            >
                              {u}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="measure-grid">
                        {measurementFields[piece === 'bikini' ? 'bikini' : 'men'].map((m) => (
                          <label key={m.key} className="field">
                            <span>
                              <Pt>{m.pt}</Pt> · {m.en}
                            </span>
                            <div className="measure-input-wrap">
                              <input
                                type="number"
                                inputMode="decimal"
                                min="0"
                                step="0.5"
                                className="field-input"
                                value={d.measurements[m.key] || ''}
                                onChange={(e) =>
                                  set((prev) => ({
                                    measurements: { ...prev.measurements, [m.key]: e.target.value },
                                  }))
                                }
                              />
                              <span className="measure-unit">{d.unit}</span>
                            </div>
                            <small className="field-guide">{m.guide}</small>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>
          )}

          {step === 'review' && (
            <section className="step" aria-labelledby="step-title">
              <header className="step-head">
                <h1 id="step-title" ref={headingRef} tabIndex={-1}>
                  <Pt>Sua peça</Pt>
                  <span>Your design</span>
                </h1>
                <p>
                  Everything you picked, ready to share with the studio. Change any step below
                  before requesting.
                </p>
              </header>

              <div className="review-preview-mobile">
                <PhotoCustomizer d={d} />
              </div>

              <div className="review-list">
                <ReviewBlock title="Peça · Piece" stepIndex={0} go={go}>
                  <p>{pieceName(d.piece)}</p>
                </ReviewBlock>
                <ReviewBlock title="Rio Vibe & Cor · Pattern & Color" stepIndex={1} go={go}>
                  <dl className="review-dl">
                    {fabricSummary(d).map((r) => (
                      <div key={r.title}>
                        <dt>{r.title}</dt>
                        <dd>{r.value}</dd>
                      </div>
                    ))}
                  </dl>
                </ReviewBlock>
                <ReviewBlock title={isCanga ? 'Formato · Format' : 'Corte · Cut'} stepIndex={2} go={go}>
                  <dl className="review-dl">
                    {cutSummary(d).map((r) => (
                      <div key={r.title}>
                        <dt>{r.title}</dt>
                        <dd>{r.value}</dd>
                      </div>
                    ))}
                  </dl>
                </ReviewBlock>
                <ReviewBlock title="Detalhes · Details" stepIndex={3} go={go}>
                  <dl className="review-dl">
                    {detailSummary(d).map((r) => (
                      <div key={r.title}>
                        <dt>{r.title}</dt>
                        <dd>{r.value}</dd>
                      </div>
                    ))}
                    {d.initials && (
                      <div>
                        <dt>Iniciais · Initials</dt>
                        <dd>{d.initials}</dd>
                      </div>
                    )}
                  </dl>
                </ReviewBlock>
                <ReviewBlock title="Ajuste · Fit" stepIndex={4} go={go}>
                  <p>{fitSummary(d)}</p>
                </ReviewBlock>
              </div>

              <div className="opt-group">
                <h2>
                  <Pt>Como prefere receber?</Pt> · How would you like to receive it?
                </h2>
                <div className="opt-grid" role="radiogroup" aria-label="Receive option">
                  {receiveOptions.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      role="radio"
                      aria-checked={d.receive === o.id}
                      className={`opt-btn${d.receive === o.id ? ' is-selected' : ''}`}
                      onClick={() => set({ receive: o.id })}
                    >
                      <strong lang="pt-BR">{o.pt}</strong>
                      <span>{o.en}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="field-row">
                <label className="field">
                  <span>
                    <Pt>Quando você sai do Rio?</Pt> · Leaving Rio (optional)
                  </span>
                  <input
                    type="date"
                    className="field-input"
                    value={d.departure}
                    onChange={(e) => set({ departure: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>
                    <Pt>Alguma observação?</Pt> · Note for the designer (optional)
                  </span>
                  <input
                    type="text"
                    className="field-input"
                    value={d.note}
                    placeholder="e.g. slightly higher leg, softer tie"
                    onChange={(e) => set({ note: e.target.value })}
                  />
                </label>
              </div>

              {d.requested ? (
                <div className="concept-confirm" role="status" aria-live="polite">
                  <p className="eyebrow">
                    <Pt>Prévia conceito</Pt> · Concept preview
                  </p>
                  <h2>
                    <Pt>Seu desenho está salvo neste navegador.</Pt>
                  </h2>
                  <p>
                    This is an early preview of the design flow — requests aren&#8217;t sent to the
                    studio yet, and nothing has been charged.
                  </p>
                  <button type="button" className="btn btn-outline" onClick={reset}>
                    <Pt>Começar outro</Pt> · Start another
                  </button>
                </div>
              ) : (
                <div className="review-actions">
                  <button type="button" className="btn btn-primary" onClick={request}>
                    <Pt>Solicitar esta peça</Pt> · Request this piece
                  </button>
                  <button type="button" className="review-reset" onClick={reset}>
                    <Pt>Recomeçar</Pt> · Start over
                  </button>
                </div>
              )}
            </section>
          )}

          {missing && (
            <p className="step-missing" role="alert">
              {missing}
            </p>
          )}

          <nav className="step-nav" aria-label="Step navigation">
            {d.step > 0 ? (
              <button type="button" className="btn btn-outline" onClick={() => go(d.step - 1)}>
                ← <Pt>Voltar</Pt> · Back
              </button>
            ) : (
              <a className="step-back-home" href="#/">
                ← <Pt>Início</Pt> · Home
              </a>
            )}
            {step !== 'review' && (
              <button type="button" className="btn btn-primary" onClick={next}>
                <Pt>Continuar</Pt> · Continue →
              </button>
            )}
          </nav>
        </div>

        <aside className="stepper-preview" aria-label="Live piece preview">
          <div className="preview-card">
            <div className="preview-card-head">
              <span className="eyebrow">
                <Pt>Sua peça ao vivo</Pt> · Live preview
              </span>
              {piece && <span className="preview-piece-tag">{find(pieces, piece)?.pt}</span>}
            </div>
            <PhotoCustomizer d={d} />
            <div className="preview-summary">
              <DesignChips d={d} />
            </div>
          </div>
        </aside>
      </div>
    </main>
  )
}

function DesignChips({ d }) {
  const chips = []
  const piece = d.piece
  if (piece) chips.push({ k: 'piece', label: 'Peça', value: find(pieces, piece)?.pt })
  if (d.print) {
    const pr = find(prints, d.print)
    if (pr) chips.push({ k: 'print', label: 'Rio', value: pr.pt })
  }
  if (d.color && d.color !== 'original') {
    const c = find(stepperColors, d.color)
    if (c) chips.push({ k: 'color', label: 'Cor', value: c.name, hex: c.hex })
  }
  if (d.fabric) chips.push({ k: 'fabric', label: 'Tecido', value: find(fabrics, d.fabric)?.pt })
  if (piece) {
    cutSummary(d).forEach((r, i) => {
      if (r.value !== '—') {
        chips.push({ k: 'cut' + i, label: r.title.split(' · ')[0], value: r.value.split(' · ')[0] })
      }
    })
    detailSummary(d).forEach((r, i) => {
      if (r.value !== '—') {
        chips.push({ k: 'det' + i, label: r.title.split(' · ')[0], value: r.value.split(' · ')[0] })
      }
    })
  }
  if (d.initials) chips.push({ k: 'ini', label: 'Iniciais', value: d.initials })
  if (d.fit) chips.push({ k: 'fit', label: 'Ajuste', value: fitSummary(d).split(' · ')[0] })

  if (!chips.length) {
    return (
      <p className="chip-empty">
        <span lang="pt-BR">Escolha uma peça para começar.</span> · Choose a piece to begin.
      </p>
    )
  }
  return (
    <ul className="design-chips">
      {chips.map((c) => (
        <li key={c.k} className="design-chip">
          {c.hex && <span className="chip-dot" style={{ background: c.hex }} aria-hidden="true" />}
          <span className="chip-label" lang="pt-BR">
            {c.label}
          </span>
          <span className="chip-value" lang="pt-BR">
            {c.value}
          </span>
        </li>
      ))}
    </ul>
  )
}

function ReviewBlock({ title, stepIndex, go, children }) {
  return (
    <section className="review-block">
      <div className="review-block-head">
        <h2>{title}</h2>
        <button type="button" className="review-edit" onClick={() => go(stepIndex)}>
          <Pt>Alterar</Pt> · Change
        </button>
      </div>
      {children}
    </section>
  )
}
