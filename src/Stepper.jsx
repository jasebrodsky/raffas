import { useEffect, useMemo, useRef, useState } from 'react'
import { Pt } from './ui'
import {
  accessoryGroups,
  embroideryPresets,
  embroideryThreads,
  pieces,
  prints,
  receiveOptions,
  standardSizes,
} from './stepperData'
import {
  accessorySummary,
  chartFor,
  computeMood,
  embroiderySummary,
  find,
  pieceName,
  sizeSummary,
} from './stepperShared'
import PhotoCustomizer from './customizer/PhotoCustomizer'

const STORAGE_KEY = 'raffas.design.v4'

const STEPS = [
  { id: 'piece', pt: 'Peça', en: 'Piece' },
  { id: 'pattern', pt: 'Estampa', en: 'Pattern' },
  { id: 'accessories', pt: 'Acessórios', en: 'Accessories' },
]

const defaultAccessories = (pieceId) => {
  const groups = accessoryGroups[pieceId] || []
  const out = {}
  for (const g of groups) {
    if (g.options[0]) out[g.key] = g.options[0].id
  }
  return out
}

const empty = () => ({
  step: 0,
  piece: null,
  print: 'calcadao',
  details: defaultAccessories('bikini'),
  embroidery: '',
  embroideryThread: 'offwhite',
  size: null,
  receive: 'pickup',
  requested: false,
})

function readUrlPrint() {
  try {
    const hash = window.location.hash || ''
    const qIndex = hash.indexOf('?')
    if (qIndex === -1) return null
    const params = new URLSearchParams(hash.slice(qIndex + 1))
    const p = params.get('print')
    return p && prints.some((x) => x.id === p) ? p : null
  } catch {
    return null
  }
}

function loadDraft() {
  const urlPrint = readUrlPrint()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const base = empty()
    if (!raw) {
      return urlPrint
        ? { ...base, piece: 'bikini', details: defaultAccessories('bikini'), print: urlPrint, step: 1 }
        : base
    }
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return base
    const validPrint = prints.some((x) => x.id === parsed.print) ? parsed.print : 'calcadao'
    const step = Number.isInteger(parsed.step)
      ? Math.max(0, Math.min(STEPS.length - 1, parsed.step))
      : 0
    if (urlPrint) {
      const nextPiece = parsed.piece || 'bikini'
      return {
        ...base,
        ...parsed,
        piece: nextPiece,
        details: { ...defaultAccessories(nextPiece), ...(parsed.details || {}) },
        print: urlPrint,
        step: 1,
        requested: false,
      }
    }
    return {
      ...base,
      ...parsed,
      print: validPrint,
      step,
      requested: false,
    }
  } catch {
    return urlPrint
      ? { ...empty(), piece: 'bikini', details: defaultAccessories('bikini'), print: urlPrint, step: 1 }
      : empty()
  }
}

export default function Stepper() {
  const [d, setD] = useState(loadDraft)
  const [missing, setMissing] = useState('')
  const [fullView, setFullView] = useState(false)
  const [focusGroup, setFocusGroup] = useState(null)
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

  // Reset zoom focus cleanly when entering the Accessories step
  useEffect(() => {
    if (STEPS[d.step]?.id === 'accessories') {
      setFullView(false)
      setFocusGroup(null)
    }
  }, [d.step, d.piece])

  const set = (patch) => {
    setMissing('')
    setD((prev) => ({ ...prev, ...(typeof patch === 'function' ? patch(prev) : patch) }))
  }

  const step = STEPS[d.step]?.id || 'piece'
  const piece = d.piece
  const previewPiece = piece || 'bikini'
  const isCanga = previewPiece === 'canga'
  const mood = useMemo(() => computeMood({ print: d.print }), [d.print])

  const problem = useMemo(() => {
    if (step === 'piece' && !piece) {
      return 'Choose a piece to continue. · Escolha uma peça para continuar.'
    }
    if (step === 'pattern' && !d.print) {
      return 'Choose a Rio pattern to continue. · Escolha uma estampa do Rio para continuar.'
    }
    return ''
  }, [step, piece, d.print])

  const choosePiece = (id) => {
    set((prev) => {
      if (prev.piece === id) return {}
      return {
        piece: id,
        details: defaultAccessories(id),
        size: id === 'canga' ? null : prev.size,
        requested: false,
      }
    })
  }

  const chooseAccessory = (groupKey, optId) => {
    set((prev) => ({
      details: { ...prev.details, [groupKey]: optId },
      requested: false,
    }))
    setFocusGroup(groupKey)
    setFullView(false)
  }

  const go = (n) => {
    setMissing('')
    setD((prev) => ({
      ...prev,
      piece: n > 0 && !prev.piece ? 'bikini' : prev.piece,
      details: n > 0 && !prev.piece ? defaultAccessories('bikini') : prev.details,
      step: Math.max(0, Math.min(STEPS.length - 1, n)),
      requested: false,
    }))
  }

  const next = () => {
    if (problem) {
      setMissing(problem)
      return
    }
    go(d.step + 1)
  }

  const back = () => go(d.step - 1)

  const submit = (e) => {
    e.preventDefault()
    if (!isCanga && !d.size) {
      setMissing('Pick a standard size (PP–GG) to finish your preview. · Escolha um tamanho padrão (PP–GG) para finalizar.')
      return
    }
    set({ requested: true })
  }

  const reset = () => {
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* ignore */
    }
    setD(empty())
    setMissing('')
    setFullView(false)
    setFocusGroup(null)
  }

  const activePrint = find(prints, d.print) || prints[0]
  const activePieceObj = find(pieces, previewPiece) || pieces[0]
  const activeThread = find(embroideryThreads, d.embroideryThread) || embroideryThreads[0]
  const accRows = accessorySummary({ ...d, piece: previewPiece })

  const isAccessories = step === 'accessories'
  const isZoomed = isAccessories && !fullView && !d.requested

  // Immersive mood intensity: subtle on Step 1, richest on Step 2, gracefully persistent on Step 3.
  const moodIntensity = step === 'piece' ? 'soft' : step === 'pattern' ? 'full' : 'carry'
  const stepperStyle = {
    '--mood-a': mood.washA,
    '--mood-b': mood.washB,
    '--mood-accent': mood.accent,
  }

  return (
    <div className={`stepper stepper-mood-${moodIntensity}`} style={stepperStyle}>
      {/* Immersive atmospheric backdrop that shifts smoothly with the chosen Rio pattern */}
      <div className="stepper-backdrop" aria-hidden="true">
        <div className="stepper-backdrop-wash" />
        <div
          className={`stepper-backdrop-pattern${mood.patternImage ? ' has-pattern' : ''}`}
          style={mood.patternImage ? { backgroundImage: `url(${mood.patternImage})` } : undefined}
        />
        <div className="stepper-backdrop-vignette" />
      </div>

      <div className="stepper-shell">
        <div className="stepper-top">
          <div className="stepper-heading">
            <div className="stepper-eyebrow-row">
              <span className="eyebrow">Desenhe o seu · Design yours</span>
              {step !== 'piece' && (
                <span className="mood-pill">
                  <span className="mood-pill-dot" style={{ background: mood.accent }} aria-hidden="true" />
                  <span lang="pt-BR">{mood.label}</span>
                </span>
              )}
            </div>
            <p className="stepper-concept">
              Concept preview — requests aren&apos;t sent yet.{' '}
              <Pt>Prévia conceito: os pedidos ainda não são enviados.</Pt>
            </p>
          </div>

          <nav className="progress-wrap" aria-label="Design steps">
            <ol className="progress progress-3">
              {STEPS.map((s, i) => {
                const done = i < d.step
                const current = i === d.step
                const canJump = i <= d.step || (i === 1 && !!piece) || (i === 2 && !!piece && !!d.print)
                return (
                  <li
                    key={s.id}
                    className={`progress-item${current ? ' is-current' : ''}${done ? ' is-done' : ''}`}
                  >
                    <button
                      type="button"
                      disabled={!canJump}
                      aria-current={current ? 'step' : undefined}
                      onClick={() => canJump && go(i)}
                    >
                      <span className="progress-n" aria-hidden="true">
                        {done ? '✓' : i + 1}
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

            <div className="progress-bar" aria-hidden="true">
              <span style={{ width: `${(d.step / (STEPS.length - 1)) * 100}%` }} />
            </div>

            <div className="progress-mobile" aria-live="polite">
              <span className="progress-mobile-count">
                {d.step + 1} / {STEPS.length}
              </span>
              <span className="progress-mobile-name">
                <Pt>{STEPS[d.step].pt}</Pt> · {STEPS[d.step].en}
              </span>
            </div>
          </nav>
        </div>

        <div className={`stepper-body${isAccessories ? ' is-accessories' : ''}`}>
          <div className="stepper-main" key={step}>
            {/* STEP 1 — PIECE */}
            {step === 'piece' && (
              <section className="step">
                <header className="step-head">
                  <h1 ref={headingRef} tabIndex={-1}>
                    <Pt>Qual peça você quer criar?</Pt>
                    <span className="step-en">Which piece are you designing?</span>
                  </h1>
                  <p className="step-lede">
                    Three quick steps: pick your signature Rio piece, choose your Rio pattern, then
                    customize the accessories live.
                  </p>
                </header>

                <div className="piece-grid" role="radiogroup" aria-label="Piece">
                  {pieces.map((p) => {
                    const selected = piece === p.id
                    return (
                      <button
                        key={p.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className={`piece-card${selected ? ' is-selected' : ''}`}
                        onClick={() => choosePiece(p.id)}
                      >
                        <div className="piece-card-media">
                          <img src={p.thumb} alt={p.en} loading="eager" />
                          {selected && (
                            <span className="card-check" aria-hidden="true">
                              ✓
                            </span>
                          )}
                        </div>
                        <div className="piece-card-body">
                          <span className="piece-card-who">{p.who}</span>
                          <div className="piece-card-titles">
                            <strong lang="pt-BR">{p.pt}</strong>
                            <span className="piece-card-en">{p.en}</span>
                          </div>
                          <p>{p.text}</p>
                          <span className="piece-card-cut">{p.cutNoteEn}</span>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </section>
            )}

            {/* STEP 2 — RIO PATTERN */}
            {step === 'pattern' && (
              <section className="step">
                <header className="step-head">
                  <h1 ref={headingRef} tabIndex={-1}>
                    <Pt>Escolha sua estampa do Rio</Pt>
                    <span className="step-en">Pick your Rio pattern</span>
                  </h1>
                  <p className="step-lede">
                    Each original Rio print is produced in its signature palette and scale — tap any
                    pattern to see it live on your {activePieceObj.en.toLowerCase()}.
                  </p>
                </header>

                <div className="rio-vibe-grid" role="radiogroup" aria-label="Rio pattern">
                  {prints.map((p) => {
                    const selected = d.print === p.id
                    return (
                      <button
                        key={p.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className={`rio-vibe-card${selected ? ' is-selected' : ''}`}
                        onClick={() => set({ print: p.id })}
                      >
                        <div className="rio-vibe-art">
                          <img src={p.image} alt={`${p.pt} — ${p.en}`} loading="eager" />
                          {selected && (
                            <span className="card-check" aria-hidden="true">
                              ✓
                            </span>
                          )}
                        </div>
                        <div className="rio-vibe-copy">
                          <div className="rio-vibe-titles">
                            <strong lang="pt-BR">{p.pt}</strong>
                            <span className="rio-vibe-en">{p.en}</span>
                          </div>
                          <p className="rio-vibe-story">{p.story}</p>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </section>
            )}

            {/* STEP 3 — ACCESSORIES (+ OPTIONAL EMBROIDERY, COMPACT SIZE & FINISH) */}
            {step === 'accessories' && (
              <section className="step">
                <header className="step-head">
                  <h1 ref={headingRef} tabIndex={-1}>
                    <Pt>Acessórios &amp; acabamento</Pt>
                    <span className="step-en">Accessories &amp; finishing</span>
                  </h1>
                  <p className="step-lede">
                    Watch the zoomed preview update in real time as you pick your accessories, optional
                    embroidery, and standard size.
                  </p>
                </header>

                {d.requested ? (
                  <div className="requested-box" role="status">
                    <span className="eyebrow">Prévia conceito · Concept preview</span>
                    <h2>
                      <Pt>Desenho pronto para enviar</Pt> · Your design is ready
                    </h2>
                    <p>
                      This is a concept preview, so no request was sent and nothing was charged. Your
                      choices stay saved in this browser if you want to keep tweaking.
                    </p>
                    <dl className="finish-summary-dl is-confirmed">
                      <div>
                        <dt>Peça · Piece</dt>
                        <dd>{pieceName(previewPiece)}</dd>
                      </div>
                      <div>
                        <dt>Estampa · Pattern</dt>
                        <dd>{activePrint.pt} · {activePrint.en}</dd>
                      </div>
                      {accRows.map((r) => (
                        <div key={r.key}>
                          <dt>{r.title}</dt>
                          <dd>{r.value}</dd>
                        </div>
                      ))}
                      {embroiderySummary(d) && (
                        <div>
                          <dt>Bordado · Embroidery</dt>
                          <dd>{embroiderySummary(d)}</dd>
                        </div>
                      )}
                      <div>
                        <dt>Tamanho · Size</dt>
                        <dd>{sizeSummary({ ...d, piece: previewPiece })}</dd>
                      </div>
                    </dl>
                    <div className="requested-actions">
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => set({ requested: false })}
                      >
                        Alterar escolhas · Edit design
                      </button>
                      <button type="button" className="btn btn-terracotta" onClick={reset}>
                        Criar outra peça · Start another piece
                      </button>
                    </div>
                  </div>
                ) : (
                  <form className="step-stack" onSubmit={submit}>
                    {(accessoryGroups[previewPiece] || []).map((g) => (
                      <div className="opt-group" key={g.key}>
                        <div className="opt-group-head">
                          <h2>
                            <Pt>{g.pt}</Pt>
                            <span className="h2-en">{g.en}</span>
                          </h2>
                          {g.hint && <p className="opt-group-hint">{g.hint}</p>}
                        </div>
                        <div
                          className={`opt-grid ${g.options.length === 2 ? 'opt-grid-2' : 'opt-grid-3'}`}
                          role="radiogroup"
                          aria-label={g.en}
                        >
                          {g.options.map((o) => {
                            const selected = d.details?.[g.key] === o.id
                            return (
                              <button
                                key={o.id}
                                type="button"
                                role="radio"
                                aria-checked={selected}
                                className={`opt-btn${selected ? ' is-selected' : ''}`}
                                onClick={() => chooseAccessory(g.key, o.id)}
                              >
                                <strong lang="pt-BR">{o.pt}</strong>
                                <span>{o.en}</span>
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    ))}

                    {/* Optional Custom Embroidery (renders live on preview) */}
                    <div className="embroidery-card">
                      <div className="opt-group-head">
                        <h2>
                          <Pt>Bordado personalizado</Pt>
                          <span className="h2-en">Custom embroidery · Optional</span>
                        </h2>
                        <p className="opt-group-hint">
                          Discreetly stitched on your piece — initials, a name, a date, or &ldquo;Made in Rio&rdquo;.
                        </p>
                      </div>

                      <div className="preset-row" aria-label="Quick embroidery ideas">
                        {embroideryPresets.map((p) => {
                          const active = d.embroidery.trim().toLowerCase() === p.text.toLowerCase()
                          return (
                            <button
                              key={p.id}
                              type="button"
                              className={`preset-chip${active ? ' is-selected' : ''}`}
                              onClick={() => {
                                set({ embroidery: active ? '' : p.text })
                                if (!active) {
                                  setFocusGroup('embroidery')
                                  setFullView(false)
                                }
                              }}
                            >
                              {p.label}
                            </button>
                          )
                        })}
                        {d.embroidery && (
                          <button
                            type="button"
                            className="preset-chip is-clear"
                            onClick={() => set({ embroidery: '' })}
                          >
                            Limpar · Clear
                          </button>
                        )}
                      </div>

                      <div className="embroidery-input-row">
                        <label className="field">
                          <span className="field-label">
                            <Pt>Texto do bordado</Pt> · Embroidery text (up to 18 characters)
                          </span>
                          <input
                            type="text"
                            maxLength={18}
                            value={d.embroidery}
                            placeholder="e.g. Made in Rio, RS, Ana, 12.28.26"
                            onFocus={() => {
                              if (d.embroidery.trim()) {
                                setFocusGroup('embroidery')
                                setFullView(false)
                              }
                            }}
                            onChange={(e) => {
                              set({ embroidery: e.target.value })
                              if (e.target.value.trim()) {
                                setFocusGroup('embroidery')
                                setFullView(false)
                              }
                            }}
                          />
                        </label>

                        {d.embroidery.trim() && (
                          <div className="embroidery-preview" aria-label="Embroidery preview">
                            <span className="embroidery-preview-eyebrow">Prévia · Stitch preview</span>
                            <span
                              className="embroidery-stitch"
                              style={{
                                color: activeThread.id === 'offwhite' ? '#F4EFE6' : activeThread.hex,
                                background:
                                  activeThread.id === 'offwhite' ? '#30231F' : 'rgba(244, 239, 230, 0.92)',
                              }}
                            >
                              {d.embroidery.trim()}
                            </span>
                          </div>
                        )}
                      </div>

                      {d.embroidery.trim() && (
                        <div className="thread-row">
                          <span className="field-label">
                            <Pt>Cor da linha</Pt> · Thread color
                          </span>
                          <div className="thread-pills" role="radiogroup" aria-label="Thread color">
                            {embroideryThreads.map((t) => {
                              const selected = d.embroideryThread === t.id
                              return (
                                <button
                                  key={t.id}
                                  type="button"
                                  role="radio"
                                  aria-checked={selected}
                                  className={`thread-pill${selected ? ' is-selected' : ''}`}
                                  onClick={() => {
                                    set({ embroideryThread: t.id })
                                    setFocusGroup('embroidery')
                                    setFullView(false)
                                  }}
                                >
                                  <span
                                    className="thread-dot"
                                    style={{ background: t.hex }}
                                    aria-hidden="true"
                                  />
                                  <span>{t.name}</span>
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Compact Standard Size & Finish Summary folded into Step 3 */}
                    <div className="finish-card">
                      <div className="finish-card-section">
                        <div className="opt-group-head">
                          <h2>
                            <Pt>{isCanga ? 'Tamanho único' : 'Tamanho padrão'}</Pt>
                            <span className="h2-en">
                              {isCanga ? 'One size · 1.15 × 1.75 m' : 'Standard size · PP–GG'}
                            </span>
                          </h2>
                          {!isCanga && (
                            <p className="opt-group-hint">
                              Pick your standard size to finish — or try sizes in person at our Ipanema studio.
                            </p>
                          )}
                        </div>

                        {isCanga ? (
                          <div className="canga-size-inline">
                            <span className="canga-size-badge">Tamanho único · One size</span>
                            <span>1,15 × 1,75 m · Classic Rio beach wrap &amp; towel</span>
                          </div>
                        ) : (
                          <>
                            <div className="size-pills" role="radiogroup" aria-label="Standard size">
                              {standardSizes.map((sz) => {
                                const selected = d.size === sz.id
                                return (
                                  <button
                                    key={sz.id}
                                    type="button"
                                    role="radio"
                                    aria-checked={selected}
                                    className={`size-pill${selected ? ' is-selected' : ''}`}
                                    onClick={() => set({ size: sz.id })}
                                  >
                                    <strong>{sz.pt}</strong>
                                    <span>{sz.en}</span>
                                  </button>
                                )
                              })}
                            </div>

                            <details className="size-guide-disclosure">
                              <summary>Guia de medidas · View size chart (PP–GG)</summary>
                              <div className="size-table-wrap">
                                <table className="size-table">
                                  <thead>
                                    <tr>
                                      <th>Tam. · Size</th>
                                      {chartFor(previewPiece).columns.map((c) => (
                                        <th key={c}>{c}</th>
                                      ))}
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {chartFor(previewPiece).rows.map((row) => {
                                      const [ptSize, enSize, ...vals] = row
                                      const selected = d.size === ptSize
                                      return (
                                        <tr
                                          key={ptSize}
                                          className={selected ? 'is-selected' : ''}
                                          onClick={() => set({ size: ptSize })}
                                        >
                                          <td>
                                            <button
                                              type="button"
                                              className="size-row-btn"
                                              onClick={() => set({ size: ptSize })}
                                              aria-pressed={selected}
                                            >
                                              <strong>{ptSize}</strong>
                                              <span>{enSize}</span>
                                            </button>
                                          </td>
                                          {vals.map((v, idx) => (
                                            <td key={idx}>{v}</td>
                                          ))}
                                        </tr>
                                      )
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            </details>
                          </>
                        )}
                      </div>

                      <div className="finish-card-section">
                        <div className="opt-group-head">
                          <h2>
                            <Pt>Como prefere receber?</Pt>
                            <span className="h2-en">Delivery or pickup</span>
                          </h2>
                        </div>
                        <div className="opt-grid opt-grid-3" role="radiogroup" aria-label="Receive option">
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

                      <div className="finish-card-section finish-summary">
                        <div className="finish-summary-head">
                          <span className="eyebrow">Resumo da sua peça · Your design</span>
                          <div className="finish-edit-links">
                            <button type="button" className="review-edit" onClick={() => go(0)}>
                              Peça
                            </button>
                            <button type="button" className="review-edit" onClick={() => go(1)}>
                              Estampa
                            </button>
                          </div>
                        </div>

                        <dl className="finish-summary-dl">
                          <div>
                            <dt>Peça</dt>
                            <dd>{pieceName(previewPiece)}</dd>
                          </div>
                          <div>
                            <dt>Estampa</dt>
                            <dd>{activePrint.pt} · {activePrint.en}</dd>
                          </div>
                          {accRows.map((r) => (
                            <div key={r.key}>
                              <dt>{r.shortTitle}</dt>
                              <dd>{r.value}</dd>
                            </div>
                          ))}
                          {embroiderySummary(d) && (
                            <div>
                              <dt>Bordado</dt>
                              <dd>{embroiderySummary(d)}</dd>
                            </div>
                          )}
                          <div>
                            <dt>Tamanho</dt>
                            <dd>{sizeSummary({ ...d, piece: previewPiece })}</dd>
                          </div>
                        </dl>

                        {missing && (
                          <p className="step-error" role="alert">
                            {missing}
                          </p>
                        )}

                        <p className="review-disclaimer">
                          Concept preview — no payment or message is sent yet.{' '}
                          <Pt>Prévia conceito — nenhum pagamento ou pedido é enviado ainda.</Pt>
                        </p>

                        <div className="step-actions finish-actions">
                          <button type="button" className="btn btn-outline" onClick={back}>
                            ← Voltar · Back
                          </button>
                          <button type="submit" className="btn btn-terracotta">
                            Finalizar prévia · Finish preview →
                          </button>
                        </div>
                      </div>
                    </div>
                  </form>
                )}
              </section>
            )}

            {missing && !isAccessories && (
              <p className="step-error" role="alert">
                {missing}
              </p>
            )}

            {!isAccessories && (
              <div className="step-actions">
                {d.step > 0 ? (
                  <button type="button" className="btn btn-outline" onClick={back}>
                    ← Voltar · Back
                  </button>
                ) : (
                  <span className="step-actions-spacer" aria-hidden="true" />
                )}
                <button type="button" className="btn btn-terracotta" onClick={next}>
                  Continuar · Continue →
                </button>
              </div>
            )}
          </div>

          {/* LIVE PHOTO PREVIEW SIDEBAR (sticky desktop / in-flow mobile card) */}
          <aside className="stepper-preview" aria-label="Live piece preview">
            <div className="preview-card">
              <div className="preview-card-head">
                <span className="eyebrow">
                  {isZoomed ? 'Detalhe ao vivo · Zoomed preview' : 'Sua peça ao vivo · Live preview'}
                </span>
                <span className="preview-piece-tag">{activePieceObj.pt}</span>
              </div>

              <PhotoCustomizer
                d={{ ...d, piece: previewPiece }}
                zoomed={isZoomed}
                focusGroup={focusGroup}
                showZoomToggle={isAccessories && !d.requested}
                onToggleZoom={() => setFullView((v) => !v)}
              />

              <div className="preview-summary">
                <ul className="design-chips">
                  {piece && (
                    <li className="design-chip">
                      <span className="chip-label">Peça</span>
                      <span className="chip-value">{activePieceObj.pt}</span>
                    </li>
                  )}
                  <li className="design-chip">
                    <span className="chip-label">Estampa</span>
                    <span className="chip-value">{activePrint.pt}</span>
                  </li>
                  {accRows.map((r) => (
                    <li className="design-chip" key={r.key}>
                      <span className="chip-label">{r.shortTitle}</span>
                      <span className="chip-value">{r.shortValue}</span>
                    </li>
                  ))}
                  {d.embroidery.trim() && (
                    <li className="design-chip">
                      <span className="chip-label">Bordado</span>
                      <span className="chip-value">&ldquo;{d.embroidery.trim()}&rdquo;</span>
                    </li>
                  )}
                  {!isCanga && d.size && (
                    <li className="design-chip">
                      <span className="chip-label">Tam.</span>
                      <span className="chip-value">{d.size}</span>
                    </li>
                  )}
                  {isCanga && (
                    <li className="design-chip">
                      <span className="chip-label">Tam.</span>
                      <span className="chip-value">Único</span>
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
