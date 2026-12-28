import { useEffect, useMemo, useRef, useState } from 'react'
import { Pt } from './ui'
import {
  accessoryGroups,
  cangaFitOptions,
  embroideryPresets,
  embroideryThreads,
  fabrics,
  fitOptions,
  fittingSlots,
  patternScales,
  pieces,
  prints,
  receiveOptions,
  standardSizes,
  stepperColors,
} from './stepperData'
import {
  accessorySummary,
  chartFor,
  computeMood,
  embroiderySummary,
  fabricSummary,
  find,
  fitSummary,
  pieceName,
} from './stepperShared'
import PhotoCustomizer from './customizer/PhotoCustomizer'

const STORAGE_KEY = 'raffas.design.v3'

const STEPS = [
  { id: 'piece', pt: 'Peça', en: 'Piece' },
  { id: 'vibe', pt: 'Rio & Tecido', en: 'Rio & Fabric' },
  { id: 'details', pt: 'Acessórios', en: 'Accessories' },
  { id: 'fit', pt: 'Tamanho', en: 'Size' },
  { id: 'review', pt: 'Revisão', en: 'Review' },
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
  color: 'original',
  patternScale: 'classic',
  fabric: 'matte',
  details: {},
  embroidery: '',
  embroideryThread: 'offwhite',
  fit: 'size',
  size: null,
  fittingDate: '',
  fittingSlot: '',
  receive: 'pickup',
  departure: '',
  note: '',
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
      return urlPrint ? { ...base, print: urlPrint, color: 'original', step: 1, piece: 'bikini' } : base
    }
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return base
    const step = Number.isInteger(parsed.step)
      ? Math.max(0, Math.min(STEPS.length - 1, parsed.step))
      : 0
    if (urlPrint) {
      return {
        ...base,
        ...parsed,
        piece: parsed.piece || 'bikini',
        print: urlPrint,
        color: 'original',
        step: 1,
        requested: false,
      }
    }
    return { ...base, ...parsed, step, requested: false }
  } catch {
    return urlPrint ? { ...empty(), print: urlPrint, color: 'original', step: 1, piece: 'bikini' } : empty()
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
  const mood = useMemo(() => computeMood({ print: d.print, color: d.color }), [d.print, d.color])

  const problem = useMemo(() => {
    if (step === 'piece' && !piece) return 'Choose a piece to continue. · Escolha uma peça para continuar.'
    if (step === 'vibe') {
      if (!d.print) return 'Choose a Rio pattern or solid. · Escolha uma estampa ou cor lisa.'
      if (d.print === 'solid' && (!d.color || d.color === 'original')) {
        return 'Pick a Rio color for your solid piece. · Escolha uma cor para sua peça lisa.'
      }
    }
    if (step === 'details' && accessoryGroups[piece]?.some((g) => !d.details?.[g.key])) {
      return 'Choose one option in each group. · Escolha uma opção em cada grupo.'
    }
    if (step === 'fit') {
      if (isCanga) {
        if (!d.fit) return 'Choose how you want to receive your canga. · Escolha como prefere receber sua canga.'
      } else {
        if (!d.fit) return 'Choose your standard size or an in-person try-on. · Escolha um tamanho padrão ou prova em Ipanema.'
        if (d.fit === 'size' && !d.size) {
          return 'Pick a standard size (PP–GG) to continue. · Escolha um tamanho padrão (PP–GG) para continuar.'
        }
      }
    }
    return ''
  }, [step, piece, isCanga, d])

  const choosePiece = (id) => {
    set((prev) => {
      if (prev.piece === id) return {}
      const nextFit = id === 'canga' ? 'pickup_ipanema' : 'size'
      return {
        piece: id,
        details: defaultAccessories(id),
        fit: nextFit,
        size: id === 'canga' ? null : prev.size,
      }
    })
  }

  const choosePrint = (printId) => {
    set((prev) => ({
      print: printId,
      color: printId === 'solid' && (!prev.color || prev.color === 'original') ? 'oceano' : prev.color,
    }))
  }

  const go = (n) => {
    setMissing('')
    setD((prev) => ({ ...prev, step: Math.max(0, Math.min(STEPS.length - 1, n)) }))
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
  }

  const previewPiece = piece || 'bikini'
  const activePrint = find(prints, d.print) || prints[0]
  const activeColor = d.color && d.color !== 'original' ? find(stepperColors, d.color) : null
  const activeFabric = find(fabrics, d.fabric)
  const activePieceObj = find(pieces, previewPiece) || pieces[0]
  const activeThread = find(embroideryThreads, d.embroideryThread) || embroideryThreads[0]

  // Immersive mood intensity: subtle on Step 1, richest on Step 2, gracefully persistent on Steps 3–5.
  const moodIntensity = step === 'piece' ? 'soft' : step === 'vibe' ? 'full' : 'carry'
  const stepperStyle = {
    '--mood-a': mood.washA,
    '--mood-b': mood.washB,
    '--mood-accent': mood.accent,
  }

  return (
    <div
      className={`stepper stepper-mood-${moodIntensity}${mood.isTinted ? ' is-tinted' : ''}`}
      style={stepperStyle}
    >
      {/* Immersive atmospheric backdrop that shifts smoothly with Rio pattern & color */}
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
            <ol className="progress">
              {STEPS.map((s, i) => {
                const done = i < d.step
                const current = i === d.step
                const canJump = i <= d.step || (i === 1 && !!piece)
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

        <div className={`stepper-body${step === 'review' ? ' is-review' : ''}`}>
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
                    Every piece starts from our signature Rio cut — next, make it yours with iconic prints,
                    coastal colors, fabric, accessories, and optional embroidery.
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

            {/* STEP 2 — RIO VIBE, COLOR & FABRIC */}
            {step === 'vibe' && (
              <section className="step">
                <header className="step-head">
                  <h1 ref={headingRef} tabIndex={-1}>
                    <Pt>Escolha a alma do Rio</Pt>
                    <span className="step-en">Rio print, color &amp; fabric</span>
                  </h1>
                  <p className="step-lede">
                    Tap a Rio print or coastal color to feel the mood come alive — then choose the pattern
                    scale and fabric finish.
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
                        onClick={() => choosePrint(p.id)}
                      >
                        <div className="rio-vibe-art">
                          {p.image ? (
                            <img src={p.image} alt={`${p.pt} — ${p.en}`} loading="eager" />
                          ) : (
                            <div
                              className="rio-vibe-solid-art"
                              style={{ background: activeColor ? activeColor.hex : p.accent }}
                            >
                              <div className="rio-vibe-solid-stripes" aria-hidden="true">
                                {stepperColors.slice(0, 6).map((c) => (
                                  <span key={c.id} style={{ background: c.hex }} />
                                ))}
                              </div>
                            </div>
                          )}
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

                <div className="rio-refine-panel">
                  <div className="opt-group">
                    <div className="opt-group-head">
                      <h2>
                        <Pt>Cor do Rio</Pt>
                        <span className="h2-en">Rio color</span>
                      </h2>
                      <p className="opt-group-hint">
                        {d.print === 'solid'
                          ? 'Pick the solid shade for your piece.'
                          : 'Keep the artwork in its original palette, or tint it with a coastal color.'}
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
                        const selected = d.color === c.id
                        return (
                          <button
                            key={c.id}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            className={`rio-swatch${selected ? ' is-selected' : ''}`}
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
                        <div className="opt-group-head">
                          <h2>
                            <Pt>Escala da estampa</Pt>
                            <span className="h2-en">Pattern scale</span>
                          </h2>
                        </div>
                        <div className="opt-grid opt-grid-3" role="radiogroup" aria-label="Pattern scale">
                          {patternScales.map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              role="radio"
                              aria-checked={d.patternScale === s.id}
                              className={`opt-btn is-centered${d.patternScale === s.id ? ' is-selected' : ''}`}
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
                      <div className="opt-group-head">
                        <h2>
                          <Pt>Tecido</Pt>
                          <span className="h2-en">Fabric finish</span>
                        </h2>
                      </div>
                      <div className="opt-grid opt-grid-3" role="radiogroup" aria-label="Fabric finish">
                        {fabrics.map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            role="radio"
                            aria-checked={d.fabric === f.id}
                            className={`opt-btn is-centered${d.fabric === f.id ? ' is-selected' : ''}`}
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

            {/* STEP 3 — ACCESSORIES & CUSTOM EMBROIDERY */}
            {step === 'details' && (
              <section className="step">
                <header className="step-head">
                  <h1 ref={headingRef} tabIndex={-1}>
                    <Pt>Acessórios &amp; bordado</Pt>
                    <span className="step-en">Accessories &amp; custom embroidery</span>
                  </h1>
                  <p className="step-lede">
                    Add your finishing hardware and an optional stitched personal touch — initials, a name,
                    a trip date, or &ldquo;Made in Rio&rdquo;.
                  </p>
                </header>

                <div className="step-stack">
                  {(accessoryGroups[piece] || []).map((g) => (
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
                              onClick={() =>
                                set((prev) => ({
                                  details: { ...prev.details, [g.key]: o.id },
                                }))
                              }
                            >
                              <strong lang="pt-BR">{o.pt}</strong>
                              <span>{o.en}</span>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  ))}

                  {/* Custom Embroidery Card */}
                  <div className="embroidery-card">
                    <div className="opt-group-head">
                      <h2>
                        <Pt>Bordado personalizado</Pt>
                        <span className="h2-en">Custom embroidery · Optional</span>
                      </h2>
                      <p className="opt-group-hint">
                        Discreetly stitched on the hem or hip — a name, initials, date, or short phrase.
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
                            onClick={() => set({ embroidery: active ? '' : p.text })}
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
                          placeholder='e.g. Made in Rio, RS, Ana, 12.28.26'
                          onChange={(e) => set({ embroidery: e.target.value })}
                        />
                      </label>

                      {d.embroidery.trim() && (
                        <div className="embroidery-preview" aria-label="Embroidery preview">
                          <span className="embroidery-preview-eyebrow">Prévia · Stitch preview</span>
                          <span
                            className="embroidery-stitch"
                            style={{
                              color:
                                activeThread.id === 'offwhite' ? '#30231F' : activeThread.hex,
                              background:
                                activeThread.id === 'offwhite' ? '#30231F' : 'rgba(244, 239, 230, 0.92)',
                              ...(activeThread.id === 'offwhite' ? { color: '#F4EFE6' } : {}),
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
                                onClick={() => set({ embroideryThread: t.id })}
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
                </div>
              </section>
            )}

            {/* STEP 4 — STANDARD SIZE (OR ONE-SIZE CANGA) */}
            {step === 'fit' && (
              <section className="step">
                {isCanga ? (
                  <>
                    <header className="step-head">
                      <h1 ref={headingRef} tabIndex={-1}>
                        <Pt>Tamanho único</Pt>
                        <span className="step-en">One size · How to get it</span>
                      </h1>
                      <p className="step-lede">
                        Every canga is generously cut to 1.15 × 1.75 m — no sizing needed. Pick how you
                        want to receive yours.
                      </p>
                    </header>

                    <div className="canga-size-banner">
                      <span className="canga-size-badge">Tamanho único · One size</span>
                      <p>1,15 × 1,75 m · Classic Rio beach wrap &amp; towel</p>
                    </div>

                    <div className="fit-grid fit-grid-3" role="radiogroup" aria-label="Canga delivery">
                      {cangaFitOptions.map((o) => {
                        const selected = d.fit === o.id
                        return (
                          <button
                            key={o.id}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            className={`fit-card${selected ? ' is-selected' : ''}`}
                            onClick={() => set({ fit: o.id })}
                          >
                            <div className="fit-card-top">
                              <strong lang="pt-BR">{o.pt}</strong>
                              {o.recommended && <span className="fit-tag">Recomendado</span>}
                            </div>
                            <span className="fit-en">{o.en}</span>
                            <p>{o.text}</p>
                          </button>
                        )
                      })}
                    </div>
                  </>
                ) : (
                  <>
                    <header className="step-head">
                      <h1 ref={headingRef} tabIndex={-1}>
                        <Pt>Escolha seu tamanho</Pt>
                        <span className="step-en">Choose your standard size</span>
                      </h1>
                      <p className="step-lede">
                        We make every piece in five common standard sizes (PP–GG / XS–XL). Pick yours now,
                        or try standard sizes in person at our Ipanema studio.
                      </p>
                    </header>

                    <div className="fit-grid fit-grid-2" role="radiogroup" aria-label="Size method">
                      {fitOptions.map((o) => {
                        const selected = d.fit === o.id
                        return (
                          <button
                            key={o.id}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            className={`fit-card${selected ? ' is-selected' : ''}`}
                            onClick={() => set({ fit: o.id })}
                          >
                            <div className="fit-card-top">
                              <strong lang="pt-BR">{o.pt}</strong>
                              {o.recommended && <span className="fit-tag">Mais rápido · Fast</span>}
                            </div>
                            <span className="fit-en">{o.en}</span>
                            <p>{o.text}</p>
                          </button>
                        )
                      })}
                    </div>

                    {d.fit === 'size' && (
                      <div className="fit-panel">
                        <div className="opt-group-head">
                          <h2>
                            <Pt>Tamanhos padrão</Pt>
                            <span className="h2-en">Standard sizes</span>
                          </h2>
                          <p className="opt-group-hint">Tap your size — or click any row in the guide below.</p>
                        </div>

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

                        <div className="size-table-wrap">
                          <table className="size-table">
                            <thead>
                              <tr>
                                <th>Tam. · Size</th>
                                {chartFor(piece).columns.map((c) => (
                                  <th key={c}>{c}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {chartFor(piece).rows.map((row) => {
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
                      </div>
                    )}

                    {d.fit === 'fitting' && (
                      <div className="fit-panel">
                        <div className="opt-group-head">
                          <h2>
                            <Pt>Quando prefere passar em Ipanema?</Pt>
                            <span className="h2-en">Preferred studio visit · Optional</span>
                          </h2>
                          <p className="opt-group-hint">
                            Try our standard PP–GG samples in person so you know your exact size before we
                            finish your piece.
                          </p>
                        </div>

                        <div className="field-row">
                          <label className="field">
                            <span className="field-label">
                              <Pt>Data preferida</Pt> · Preferred date
                            </span>
                            <input
                              type="date"
                              value={d.fittingDate}
                              onChange={(e) => set({ fittingDate: e.target.value })}
                            />
                          </label>

                          <div className="field">
                            <span className="field-label">
                              <Pt>Período</Pt> · Time of day
                            </span>
                            <div className="opt-grid opt-grid-3" role="radiogroup" aria-label="Time of day">
                              {fittingSlots.map((s) => (
                                <button
                                  key={s.id}
                                  type="button"
                                  role="radio"
                                  aria-checked={d.fittingSlot === s.id}
                                  className={`opt-btn is-centered${d.fittingSlot === s.id ? ' is-selected' : ''}`}
                                  onClick={() => set({ fittingSlot: s.id })}
                                >
                                  <strong lang="pt-BR">{s.pt}</strong>
                                  <span>{s.en}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </section>
            )}

            {/* STEP 5 — REVIEW */}
            {step === 'review' && (
              <section className="step">
                <header className="step-head">
                  <h1 ref={headingRef} tabIndex={-1}>
                    <Pt>Sua peça</Pt>
                    <span className="step-en">Review your design</span>
                  </h1>
                  <p className="step-lede">
                    Everything you picked, ready to share with the Rio studio. Change any step below before
                    requesting.
                  </p>
                </header>

                <div className="review-preview-mobile">
                  <div className="preview-card preview-card-full">
                    <PhotoCustomizer d={{ ...d, piece: previewPiece }} />
                  </div>
                </div>

                {d.requested ? (
                  <div className="requested-box" role="status">
                    <span className="eyebrow">Prévia conceito · Concept preview</span>
                    <h2>
                      <Pt>Desenho pronto para enviar</Pt> · Your design is ready
                    </h2>
                    <p>
                      This is a concept preview, so no request was sent and nothing was charged. Your choices
                      stay saved in this browser if you want to keep tweaking.
                    </p>
                    <div className="requested-actions">
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => set({ requested: false })}
                      >
                        Voltar à revisão · Back to review
                      </button>
                      <button type="button" className="btn btn-terracotta" onClick={reset}>
                        Criar outra peça · Start another piece
                      </button>
                    </div>
                  </div>
                ) : (
                  <form className="review-form" onSubmit={submit}>
                    <div className="review-list">
                      <ReviewBlock title="Peça · Piece" stepIndex={0} go={go}>
                        <p className="review-lead">
                          {pieceName(piece)}
                          {activePieceObj && (
                            <span className="review-sub"> — {activePieceObj.cutNoteEn}</span>
                          )}
                        </p>
                      </ReviewBlock>

                      <ReviewBlock title="Rio &amp; Tecido · Print, Color &amp; Fabric" stepIndex={1} go={go}>
                        <dl className="review-dl">
                          {fabricSummary(d).map((r) => (
                            <div key={r.title}>
                              <dt>{r.title}</dt>
                              <dd>{r.value}</dd>
                            </div>
                          ))}
                        </dl>
                      </ReviewBlock>

                      <ReviewBlock title="Acessórios &amp; Bordado · Accessories &amp; Embroidery" stepIndex={2} go={go}>
                        <dl className="review-dl">
                          {accessorySummary(d).map((r) => (
                            <div key={r.title}>
                              <dt>{r.title}</dt>
                              <dd>{r.value}</dd>
                            </div>
                          ))}
                          <div>
                            <dt>Bordado · Embroidery</dt>
                            <dd>{embroiderySummary(d) || 'Sem bordado · None'}</dd>
                          </div>
                        </dl>
                      </ReviewBlock>

                      <ReviewBlock title="Tamanho · Size" stepIndex={3} go={go}>
                        <p className="review-lead">{fitSummary(d)}</p>
                      </ReviewBlock>
                    </div>

                    {!isCanga && (
                      <div className="opt-group">
                        <div className="opt-group-head">
                          <h2>
                            <Pt>Como prefere receber?</Pt>
                            <span className="h2-en">How would you like to receive it?</span>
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
                    )}

                    <div className="field-row">
                      <label className="field">
                        <span className="field-label">
                          <Pt>Quando você vai embora do Rio?</Pt> · Leaving Rio (optional)
                        </span>
                        <input
                          type="date"
                          value={d.departure}
                          onChange={(e) => set({ departure: e.target.value })}
                        />
                      </label>
                      <label className="field">
                        <span className="field-label">
                          <Pt>Alguma observação?</Pt> · Note for the studio (optional)
                        </span>
                        <input
                          type="text"
                          value={d.note}
                          placeholder="Hotel name, gift note, or timing"
                          onChange={(e) => set({ note: e.target.value })}
                        />
                      </label>
                    </div>

                    <div className="review-cta">
                      <p className="review-disclaimer">
                        Concept preview — no payment or message is sent yet.{' '}
                        <Pt>Prévia conceito — nenhum pagamento ou pedido é enviado ainda.</Pt>
                      </p>
                      <div className="step-actions">
                        <button type="button" className="btn btn-outline" onClick={back}>
                          ← Voltar · Back
                        </button>
                        <button type="submit" className="btn btn-terracotta">
                          Finalizar prévia · Finish preview →
                        </button>
                      </div>
                    </div>
                  </form>
                )}
              </section>
            )}

            {missing && (
              <p className="step-error" role="alert">
                {missing}
              </p>
            )}

            {step !== 'review' && (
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

          {/* LIVE PHOTO PREVIEW SIDEBAR (sticky desktop / pinned mobile bar) */}
          <aside className="stepper-preview" aria-label="Live piece preview">
            <div className="preview-card">
              <div className="preview-card-head">
                <span className="eyebrow">Sua peça ao vivo · Live preview</span>
                <span className="preview-piece-tag">{activePieceObj.pt}</span>
              </div>

              <PhotoCustomizer d={{ ...d, piece: previewPiece }} />

              <div className="preview-summary">
                <ul className="design-chips">
                  {piece && (
                    <li className="design-chip">
                      <span className="chip-label">Peça</span>
                      <span className="chip-value">{activePieceObj.pt}</span>
                    </li>
                  )}
                  <li className="design-chip">
                    <span className="chip-label">Rio</span>
                    <span className="chip-value">{activePrint.pt}</span>
                  </li>
                  {activeColor && (
                    <li className="design-chip">
                      <span
                        className="chip-dot"
                        style={{ background: activeColor.hex }}
                        aria-hidden="true"
                      />
                      <span className="chip-value">{activeColor.name}</span>
                    </li>
                  )}
                  {activeFabric && (
                    <li className="design-chip">
                      <span className="chip-label">Tecido</span>
                      <span className="chip-value">{activeFabric.pt}</span>
                    </li>
                  )}
                  {d.details?.hardware && (
                    <li className="design-chip">
                      <span className="chip-label">Metal</span>
                      <span className="chip-value">
                        {find(
                          (accessoryGroups[piece] || []).find((g) => g.key === 'hardware')?.options || [],
                          d.details.hardware,
                        )?.pt || d.details.hardware}
                      </span>
                    </li>
                  )}
                  {d.embroidery.trim() && (
                    <li className="design-chip">
                      <span className="chip-label">Bordado</span>
                      <span className="chip-value">&ldquo;{d.embroidery.trim()}&rdquo;</span>
                    </li>
                  )}
                  {!isCanga && d.fit === 'size' && d.size && (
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

function ReviewBlock({ title, stepIndex, go, children }) {
  return (
    <div className="review-block">
      <div className="review-block-head">
        <h3>{title}</h3>
        <button type="button" className="review-edit" onClick={() => go(stepIndex)}>
          Alterar · Change
        </button>
      </div>
      <div className="review-block-body">{children}</div>
    </div>
  )
}
