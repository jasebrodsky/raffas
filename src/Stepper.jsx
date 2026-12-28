import { useEffect, useMemo, useRef, useState } from 'react'
import { cutGroups, detailGroups, fabrics, fitOptions, fittingSlots, measurementFields, pieces, prints, receiveOptions, stepperColors } from './stepperData'
import { GarmentPreview, chartFor, cutSummary, detailSummary, fabricSummary, find, fitSummary, label, pieceName, reviewSummary } from './stepperShared'
import { Pt } from './ui'
import Preview3D from './preview3d/Preview3D'
import { drawPrint } from './preview3d/materials'

const STORAGE_KEY = 'raffas-design-v1'

const STEPS = [
  { id: 'piece', pt: 'Peça', en: 'Piece' },
  { id: 'cut', pt: 'Corte', en: 'Cut' },
  { id: 'fabric', pt: 'Tecido', en: 'Fabric' },
  { id: 'details', pt: 'Detalhes', en: 'Details' },
  { id: 'fit', pt: 'Ajuste', en: 'Fit' },
  { id: 'review', pt: 'Revisão', en: 'Review' },
]

const empty = () => ({
  step: 0,
  piece: null,
  cut: {},
  fabric: null,
  print: 'solid',
  color: null,
  details: {},
  initials: '',
  fit: null,
  size: null,
  measurements: {},
  unit: 'cm',
  fittingDate: '',
  fittingSlot: null,
  departure: '',
  receive: null,
  requested: false,
})

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return empty()
    const saved = JSON.parse(raw)
    // A saved step past the start only makes sense with a piece chosen.
    if (!saved.piece) saved.step = 0
    saved.step = Math.max(0, Math.min(STEPS.length - 1, Number(saved.step) || 0))
    return { ...empty(), ...saved, cut: { ...(saved.cut || {}) }, details: { ...(saved.details || {}) }, measurements: { ...(saved.measurements || {}) } }
  } catch {
    return empty()
  }
}

function Group({ group, value, onChange, name }) {
  return (
    <fieldset className="opt-group">
      <legend>
        <Pt>{group.pt}</Pt> <span className="opt-legend-en">· {group.en}</span>
      </legend>
      <div className="opt-list">
        {group.options.map((o) => {
          const checked = value === o.id
          return (
            <label key={o.id} className={`opt${checked ? ' is-selected' : ''}`}>
              <input type="radio" name={name} value={o.id} checked={checked} onChange={() => onChange(o.id)} />
              <span className="opt-pt" lang="pt-BR">{o.pt}</span>
              {o.en !== o.pt && <span className="opt-en">{o.en}</span>}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

function SummaryRows({ rows }) {
  return (
    <dl className="sum-rows">
      {rows.map((r) => (
        <div key={r.title}>
          <dt>{r.title}</dt>
          <dd>{r.value}</dd>
        </div>
      ))}
    </dl>
  )
}

export default function Stepper() {
  const [d, setD] = useState(load)
  const [missing, setMissing] = useState('')
  const headingRef = useRef(null)
  const firstRender = useRef(true)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(d))
    } catch {
      /* storage unavailable: the draft simply isn't kept */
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

  const problem = useMemo(() => {
    if (step === 'piece' && !piece) return 'Choose a piece to continue. · Escolha uma peça para continuar.'
    if (step === 'cut' && cutGroups[piece]?.some((g) => !d.cut[g.key])) return 'Choose one option in each group. · Escolha uma opção em cada grupo.'
    if (step === 'fabric' && (!d.fabric || !d.color)) return 'Choose a fabric and a color. · Escolha um tecido e uma cor.'
    if (step === 'details' && detailGroups[piece]?.some((g) => !d.details[g.key])) return 'Choose one option in each group. · Escolha uma opção em cada grupo.'
    if (step === 'fit') {
      if (!d.fit) return 'Choose how you want to get the fit. · Escolha como prefere definir o ajuste.'
      if (d.fit === 'size' && !d.size) return 'Pick a size from the chart. · Escolha um tamanho na tabela.'
      if (d.fit === 'measurements') {
        const fields = measurementFields[piece === 'bikini' ? 'bikini' : 'men']
        if (fields.some((m) => !m.optional && !d.measurements[m.key])) return 'Add your measurements, or choose another fit option. · Informe suas medidas ou escolha outra opção.'
      }
    }
    return ''
  }, [step, piece, d])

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
    set({ piece: id, cut: {}, details: {}, size: null, measurements: {} })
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

  // Which earlier steps are reachable: only those before the furthest completed point.
  const canJump = (i) => i < d.step || (i > 0 && !!piece && i <= d.step)

  return (
    <main className="stepper" id="design-stepper">
      <div className="stepper-top">
        <div className="stepper-heading">
          <p className="eyebrow"><Pt>Desenhe o seu</Pt> · Design yours</p>
          <p className="stepper-concept">Concept preview — requests aren&#8217;t sent yet. <span lang="pt-BR">Prévia conceito: os pedidos ainda não são enviados.</span></p>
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
                  <span className="progress-n" aria-hidden="true">{i < d.step ? '✓' : i + 1}</span>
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
          <span style={{ width: `${((d.step + 1) / STEPS.length) * 100}%` }} />
        </div>
        <p className="progress-mobile">
          <span className="progress-mobile-step">Step {d.step + 1} of {STEPS.length}</span>
          <span aria-hidden="true"> · </span>
          <span lang="pt-BR">{STEPS[d.step].pt}</span> · {STEPS[d.step].en}
        </p>
      </div>

      <div className="stepper-body">
        <section className="stepper-main" aria-labelledby="step-title">
          {step === 'piece' && (
            <>
              <h1 id="step-title" tabIndex={-1} ref={headingRef}>
                What will you design?
                <span className="step-pt" lang="pt-BR">O que você vai desenhar?</span>
              </h1>
              <p className="step-lede">
                Start online, wherever you are, then come in for a fitting in Rio or choose your size. Walk-ins can still do it all in person.
                <span class="step-lede-pt" lang="pt-BR">Comece online, de onde estiver.</span>
              </p>
              <div className="piece-grid" role="radiogroup" aria-label="Piece">
                {pieces.map((p) => (
                  <label key={p.id} className={`piece-card${piece === p.id ? ' is-selected' : ''}`}>
                    <input type="radio" name="piece" value={p.id} checked={piece === p.id} onChange={() => choosePiece(p.id)} />
                    <span className="piece-art" aria-hidden="true">
                      <GarmentPreview compact d={{ ...empty(), piece: p.id, color: p.id === 'bikini' ? 'terracota' : p.id === 'sunga' ? 'cacau' : 'oceano', print: 'solid' }} />
                    </span>
                    <span className="piece-who">{p.who}</span>
                    <span className="piece-name" lang="pt-BR">{p.pt}</span>
                    <span className="piece-en">{p.en}</span>
                    <span className="piece-text">{p.text}</span>
                  </label>
                ))}
              </div>
            </>
          )}

          {step === 'cut' && piece && (
            <>
              <h1 id="step-title" tabIndex={-1} ref={headingRef}>
                Choose the cut.
                <span className="step-pt" lang="pt-BR">Escolha o corte. · {pieceName(piece).split(' · ')[0]}</span>
              </h1>
              {cutGroups[piece].map((g) => (
                <Group key={g.key} group={g} name={`cut-${g.key}`} value={d.cut[g.key]} onChange={(v) => set((p) => ({ cut: { ...p.cut, [g.key]: v } }))} />
              ))}
            </>
          )}

          {step === 'fabric' && (
            <>
              <h1 id="step-title" tabIndex={-1} ref={headingRef}>
                Fabric, print and color.
                <span className="step-pt" lang="pt-BR">Tecido, estampa e cor.</span>
              </h1>
              <Group group={{ pt: 'O tecido', en: 'Fabric', options: fabrics }} name="fabric" value={d.fabric} onChange={(v) => set({ fabric: v })} />
              <fieldset className="opt-group">
                <legend><Pt>A estampa</Pt> <span className="opt-legend-en">· Print</span></legend>
                <div className="opt-list">
                  {prints.map((p) => (
                    <label key={p.id} className={`opt opt-print${d.print === p.id ? ' is-selected' : ''}`}>
                      <input type="radio" name="print" value={p.id} checked={d.print === p.id} onChange={() => set({ print: p.id })} />
                      <PrintSwatch print={p.id} />
                      <span className="opt-pt" lang="pt-BR">{p.pt}</span>
                      <span className="opt-en">{p.en}</span>
                    </label>
                  ))}
                </div>
                <p className="opt-note">Prints are a starting point for the concept. <span lang="pt-BR">As estampas são um ponto de partida para o conceito.</span></p>
              </fieldset>
              <fieldset className="opt-group">
                <legend><Pt>A cor</Pt> <span className="opt-legend-en">· Color</span></legend>
                <div className="color-grid">
                  {stepperColors.map((c) => (
                    <label key={c.id} className={`color-opt${d.color === c.id ? ' is-selected' : ''}`}>
                      <input type="radio" name="color" value={c.id} checked={d.color === c.id} onChange={() => set({ color: c.id })} />
                      <span className="color-dot" style={{ background: c.hex }} aria-hidden="true" />
                      <span lang="pt-BR">{c.name}</span>
                      {c.en && c.en !== c.name && <span className="color-en">{c.en}</span>}
                    </label>
                  ))}
                </div>
              </fieldset>
            </>
          )}

          {step === 'details' && piece && (
            <>
              <h1 id="step-title" tabIndex={-1} ref={headingRef}>
                The finishing details.
                <span className="step-pt" lang="pt-BR">Os detalhes finais.</span>
              </h1>
              {detailGroups[piece].map((g) => (
                <Group key={g.key} group={g} name={`detail-${g.key}`} value={d.details[g.key]} onChange={(v) => set((p) => ({ details: { ...p.details, [g.key]: v } }))} />
              ))}
              <div className="opt-group">
                <label className="field-label" htmlFor="initials">
                  <Pt>Suas iniciais</Pt> <span className="opt-legend-en">· Your initials, optional</span>
                </label>
                <input
                  id="initials"
                  className="text-input initials-input"
                  type="text"
                  maxLength={3}
                  autoComplete="off"
                  placeholder="RS"
                  value={d.initials}
                  onChange={(e) => set({ initials: e.target.value.replace(/[^\p{L}]/gu, '').toUpperCase() })}
                />
                <p className="opt-note">A small embroidered touch, up to three letters.</p>
              </div>
            </>
          )}

          {step === 'fit' && piece && (
            <>
              <h1 id="step-title" tabIndex={-1} ref={headingRef}>
                How should we get the fit?
                <span className="step-pt" lang="pt-BR">Como vamos acertar o caimento?</span>
              </h1>
              <p className="step-lede">
                A fitting in Rio gives the best result, because the designer adjusts the piece on you. If you can&#8217;t come in, your size or measurements work too.
              </p>
              <div className="fit-grid" role="radiogroup" aria-label="Fit option">
                {fitOptions.map((f) => (
                  <label key={f.id} className={`fit-card${d.fit === f.id ? ' is-selected' : ''}${f.recommended ? ' is-recommended' : ''}`}>
                    <input type="radio" name="fit" value={f.id} checked={d.fit === f.id} onChange={() => set({ fit: f.id })} />
                    {f.recommended && <span className="fit-badge"><Pt>Recomendado</Pt> · Best result</span>}
                    <span className="fit-name" lang="pt-BR">{f.pt}</span>
                    <span className="fit-en">{f.en}</span>
                    <span className="fit-text">{f.text}</span>
                  </label>
                ))}
              </div>

              {d.fit === 'fitting' && (
                <div className="fit-panel">
                  <p className="fit-panel-title"><Pt>Sua prova</Pt> · Your fitting</p>
                  <p>Your choices so far stay saved on this device, so you can pick up from your design when you arrive. Times are a preference only; nothing is booked yet.</p>
                  <div className="field-row">
                    <div>
                      <label className="field-label" htmlFor="fitting-date"><Pt>Dia preferido</Pt> · Preferred day</label>
                      <input id="fitting-date" className="text-input" type="date" value={d.fittingDate} onChange={(e) => set({ fittingDate: e.target.value })} />
                    </div>
                  </div>
                  <fieldset className="opt-group opt-group-tight">
                    <legend><Pt>Horário</Pt> <span className="opt-legend-en">· Time of day</span></legend>
                    <div className="opt-list">
                      {fittingSlots.map((s) => (
                        <label key={s.id} className={`opt${d.fittingSlot === s.id ? ' is-selected' : ''}`}>
                          <input type="radio" name="slot" checked={d.fittingSlot === s.id} onChange={() => set({ fittingSlot: s.id })} />
                          <span className="opt-pt" lang="pt-BR">{s.pt}</span>
                          <span className="opt-en">{s.en}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <p className="opt-note">Ipanema, Rio de Janeiro <span className="soft">(location to be confirmed)</span></p>
                </div>
              )}

              {d.fit === 'size' && (
                <div className="fit-panel">
                  <p className="fit-panel-title"><Pt>Tabela de medidas</Pt> · Size chart <span className="soft">(concept chart, cm · in)</span></p>
                  <div className="table-scroll">
                    <table className="size-table">
                      <thead>
                        <tr>
                          <th scope="col"><Pt>Tamanho</Pt></th>
                          {chartFor(piece).columns.map((c) => <th scope="col" key={c}>{c}</th>)}
                        </tr>
                      </thead>
                      <tbody>
                        {chartFor(piece).rows.map((r) => (
                          <tr key={r[0]} className={d.size === r[0] ? 'is-selected' : ''}>
                            <th scope="row">
                              <label className="size-pick">
                                <input type="radio" name="size" checked={d.size === r[0]} onChange={() => set({ size: r[0] })} />
                                {r[0]}
                              </label>
                            </th>
                            {r.slice(1).map((c, i) => <td key={i}>{c}</td>)}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="opt-note">Between sizes? Choose the larger one, or send your measurements.</p>
                </div>
              )}

              {d.fit === 'measurements' && (
                <div className="fit-panel">
                  <div className="fit-panel-head">
                    <p className="fit-panel-title"><Pt>Suas medidas</Pt> · Your measurements</p>
                    <div className="unit-toggle" role="group" aria-label="Unit">
                      {['cm', 'in'].map((u) => (
                        <button key={u} type="button" className={d.unit === u ? 'is-active' : ''} aria-pressed={d.unit === u} onClick={() => set({ unit: u })}>
                          {u}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="measure-grid">
                    {measurementFields[piece === 'bikini' ? 'bikini' : 'men'].map((m) => (
                      <div key={m.key}>
                        <label className="field-label" htmlFor={`m-${m.key}`}>
                          <Pt>{m.pt}</Pt> · {m.en} ({d.unit}){m.optional ? ', optional' : ''}
                        </label>
                        <input
                          id={`m-${m.key}`}
                          className="text-input"
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="0.5"
                          value={d.measurements[m.key] || ''}
                          onChange={(e) => set((p) => ({ measurements: { ...p.measurements, [m.key]: e.target.value } }))}
                        />
                      </div>
                    ))}
                  </div>
                  <details className="measure-guide">
                    <summary><Pt>Como medir</Pt> · How to measure</summary>
                    <ul>
                      {measurementFields[piece === 'bikini' ? 'bikini' : 'men'].map((m) => (
                        <li key={m.key}><strong>{m.en}:</strong> {m.how}</li>
                      ))}
                      <li>Use a soft tape, keep it snug but not tight, and measure over light clothing or underwear.</li>
                    </ul>
                  </details>
                </div>
              )}
            </>
          )}

          {step === 'review' && (
            <>
              <h1 id="step-title" tabIndex={-1} ref={headingRef}>
                Review your design.
                <span className="step-pt" lang="pt-BR">Revise o seu desenho.</span>
              </h1>

              {d.requested ? (
                <div className="requested" role="status">
                  <p className="fit-badge">Concept preview</p>
                  <h2>Your design is saved on this device.</h2>
                  <p>
                    Concept preview — requests aren&#8217;t sent yet. Nothing was sent, booked or charged.
                    <span lang="pt-BR"> Prévia conceito: seu pedido não foi enviado.</span>
                  </p>
                  <div className="requested-actions">
                    <button type="button" className="btn btn-outline" onClick={() => set({ requested: false })}>Edit my design</button>
                    <button type="button" className="btn btn-outline" onClick={reset}>Start a new design</button>
                    <a className="btn btn-primary" href="#top">Back to Raffa&#8217;s</a>
                  </div>
                </div>
              ) : (
                <>
                  <div className="review-blocks">
                    <ReviewBlock title="Peça · Piece" stepIndex={0} go={go}>
                      <SummaryRows rows={[{ title: 'Peça · Piece', value: pieceName(piece) }]} />
                    </ReviewBlock>
                    <ReviewBlock title="Corte · Cut" stepIndex={1} go={go}>
                      <SummaryRows rows={cutSummary(d)} />
                    </ReviewBlock>
                    <ReviewBlock title="Tecido · Fabric" stepIndex={2} go={go}>
                      <SummaryRows rows={fabricSummary(d)} />
                    </ReviewBlock>
                    <ReviewBlock title="Detalhes · Details" stepIndex={3} go={go}>
                      <SummaryRows rows={[...detailSummary(d), { title: 'Iniciais · Initials', value: d.initials || '—' }]} />
                    </ReviewBlock>
                    <ReviewBlock title="Ajuste · Fit" stepIndex={4} go={go}>
                      <SummaryRows rows={[{ title: 'Ajuste · Fit', value: fitSummary(d) }]} />
                    </ReviewBlock>
                  </div>

                  <div className="review-extra">
                    <div>
                      <label className="field-label" htmlFor="departure"><Pt>Data de partida</Pt> · Departure date from Rio</label>
                      <input id="departure" className="text-input" type="date" value={d.departure} onChange={(e) => set({ departure: e.target.value })} />
                      <p className="opt-note">So there is time to make your piece before you fly.</p>
                    </div>
                    <fieldset className="opt-group opt-group-tight">
                      <legend><Pt>Como receber</Pt> <span className="opt-legend-en">· How you&#8217;ll receive it</span></legend>
                      <div className="opt-list opt-list-stack">
                        {receiveOptions.map((r) => (
                          <label key={r.id} className={`opt${d.receive === r.id ? ' is-selected' : ''}`}>
                            <input type="radio" name="receive" checked={d.receive === r.id} onChange={() => set({ receive: r.id })} />
                            <span className="opt-pt" lang="pt-BR">{r.pt}</span>
                            <span className="opt-en">{r.en}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  </div>
                </>
              )}
            </>
          )}

          {missing && <p className="step-missing" role="alert">{missing}</p>}
        </section>

        <aside className="stepper-side" aria-label="Your design so far">
          <div className="side-stage">
            <p className="side-step">
              <span>Step {d.step + 1} of {STEPS.length}</span>
              <span lang="pt-BR">{STEPS[d.step].pt}</span>
              <span>{STEPS[d.step].en}</span>
            </p>
            <Preview3D d={d} />
          </div>
          <div className="side-summary">
            <p className="side-title"><Pt>Seu desenho</Pt> · Your design</p>
            <DesignChips d={d} piece={piece} />
          </div>
        </aside>
      </div>

      {!(step === 'review' && d.requested) && (
        <div className="stepper-nav">
          <div className="stepper-nav-inner">
            {d.step > 0 ? (
              <button type="button" className="btn btn-outline" onClick={() => go(d.step - 1)}>
                ← <Pt>Voltar</Pt> · Back
              </button>
            ) : (
              <a className="btn btn-outline" href="#top">← Raffa&#8217;s</a>
            )}
            <p className="stepper-saved"><Pt>Salvo neste aparelho</Pt> · Saved on this device</p>
            {step === 'review' ? (
              <button type="button" className="btn btn-primary" onClick={request}>
                <span className="btn-label-long"><Pt>Pedir este desenho</Pt> · Request this design</span>
                <span className="btn-label-short">Request this design</span>
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={next}>
                <Pt>Continuar</Pt> · Next →
              </button>
            )}
          </div>
        </div>
      )}
    </main>
  )
}


function DesignChips({ d, piece }) {
  const chips = []
  if (piece) chips.push({ k: 'piece', label: 'Peça', value: pieceName(piece).split(' · ')[0] })
  if (piece) {
    cutSummary(d).forEach((r, i) => {
      if (r.value !== '—') chips.push({ k: 'cut' + i, label: r.title.split(' · ')[0], value: r.value.split(' · ')[0] })
    })
  }
  if (d.fabric) chips.push({ k: 'fabric', label: 'Tecido', value: find(fabrics, d.fabric)?.pt })
  if (d.print && d.print !== 'solid' || d.color) {
    const pr = find(prints, d.print)
    if (pr) chips.push({ k: 'print', label: 'Estampa', value: pr.pt })
  }
  if (d.color) {
    const c = find(stepperColors, d.color)
    chips.push({ k: 'color', label: 'Cor', value: c?.name, hex: c?.hex })
  }
  if (piece) {
    detailSummary(d).forEach((r, i) => {
      if (r.value !== '—') chips.push({ k: 'det' + i, label: r.title.split(' · ')[0], value: r.value.split(' · ')[0] })
    })
  }
  if (d.initials) chips.push({ k: 'ini', label: 'Iniciais', value: d.initials })
  if (d.fit) chips.push({ k: 'fit', label: 'Ajuste', value: fitSummary(d).split(' · ')[0] })
  if (!chips.length) {
    return <p className="chip-empty"><span lang="pt-BR">Escolha uma peça para começar.</span> · Choose a piece to begin.</p>
  }
  return (
    <ul className="design-chips">
      {chips.map((c) => (
        <li key={c.k} className="design-chip">
          {c.hex && <span className="chip-dot" style={{ background: c.hex }} aria-hidden="true" />}
          <span className="chip-label" lang="pt-BR">{c.label}</span>
          <span className="chip-value" lang="pt-BR">{c.value}</span>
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

function PrintSwatch({ print }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const x = c.getContext('2d')
    drawPrint(x, c.width, print, '#D8C8B4')
  }, [print])
  return <canvas ref={ref} className="print-chip" width="64" height="64" aria-hidden="true" />
}
