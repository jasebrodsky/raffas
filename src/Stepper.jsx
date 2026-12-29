import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useI18n, format } from './i18n'
import { piecePrices, formatPrice } from './pricing'
import RioIcon from './RioIcons'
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
import InspirationModal, { InspirationButton, InspirationCorner } from './InspirationModal'
import VibeLookbook from './VibeLookbook'
import PiecePatternThumb from './PiecePatternThumb'
import './vibe-lookbook.css'

const STORAGE_KEY = 'raffas.design.v4'

const STEP_IDS = ['vibe', 'piece', 'pattern', 'accessories']
const HAS_LIVE_PREVIEW = new Set(['bikini', 'sunga', 'shorts', 'canga'])

// Rio moments decide the piece FORM: swimwear (+ canga) for the beach day, a dress or shirt
// for the Samba and Lapa nights. Any Rio print can still go on any piece.
const MOMENT_IDS = ['beach', 'samba', 'lapa']
const MOMENT_PIECES = {
  beach: ['bikini', 'sunga', 'shorts', 'canga'],
  samba: ['dress', 'shirt'],
  lapa: ['dress', 'shirt'],
}
// Generic entry (no moment in the link): the chosen Rio vibe suggests a moment.
// Prints without a home moment (Floresta, Tucano, Caipirinha) suggest nothing.
const VIBE_MOMENT = {
  calcadao: 'beach',
  praia: 'beach',
  arpoador: 'beach',
  samba: 'samba',
  lapa: 'lapa',
}
const isNightMoment = (m) => m === 'samba' || m === 'lapa'
const momentAllows = (moment, pieceId) => !!moment && (MOMENT_PIECES[moment] || []).includes(pieceId)
const momentForPiece = (pieceId, print) => {
  if (!pieceId) return null
  if (MOMENT_PIECES.beach.includes(pieceId)) return 'beach'
  return print === 'lapa' ? 'lapa' : 'samba'
}
const PIECE_INDEX = STEP_IDS.indexOf('piece')
// Bumped when the Rio vibe step was added in front, so older saved step numbers shift by one.
const FLOW_VERSION = 4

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
  flowVersion: FLOW_VERSION,
  vibeChosen: false,
  // Rio moment that sets the piece form: 'beach' | 'samba' | 'lapa' | null (not chosen yet).
  moment: null,
  // True when the user picked the moment on the piece step (keeps it when the vibe changes).
  momentManual: false,
  // True when the wizard was opened from a moment card; the moment is then fixed.
  momentLocked: false,
  piece: null,
  print: 'calcadao',
  // True only after the user picks a pattern (or arrives from a print link).
  // The garment preview still falls back to Calçadão; the backdrop stays neutral until then.
  printChosen: false,
  details: defaultAccessories('bikini'),
  embroidery: '',
  embroideryThread: 'offwhite',
  size: null,
  receive: 'pickup',
  sizingInterest: false,
  requested: false,
})

// Deep links from the homepage, read from the hash query:
//   #/design?piece=bikini        -> piece preselected, stay on the piece step
//   #/design?print=arpoador      -> print (and its Rio vibe) kept, land on the piece step (no piece assumed)
//   #/design?step=pattern        -> that step, or the piece step if no piece is chosen yet
//   #/design?step=vibe           -> the Rio vibe step
//   #/design (no query)          -> the Rio vibe step, the new first step
export function readUrlIntent(hash = typeof window !== 'undefined' ? window.location.hash : '') {
  const intent = { piece: null, print: null, step: null, moment: null }
  try {
    const qIndex = (hash || '').indexOf('?')
    if (qIndex === -1) return intent
    const params = new URLSearchParams(hash.slice(qIndex + 1))
    const piece = params.get('piece')
    const print = params.get('print')
    const step = params.get('step')
    const moment = params.get('moment')
    if (moment && MOMENT_IDS.includes(moment)) intent.moment = moment
    if (piece && pieces.some((x) => x.id === piece)) intent.piece = piece
    if (print && prints.some((x) => x.id === print)) intent.print = print
    if (step && STEP_IDS.includes(step)) intent.step = step
  } catch {
    /* ignore malformed links */
  }
  return intent
}

function readSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

function loadDraft() {
  const intent = readUrlIntent()
  const base = empty()
  const saved = readSaved()
  const draft = { ...base, ...(saved || {}) }

  if (!pieces.some((x) => x.id === draft.piece)) draft.piece = null
  if (!prints.some((x) => x.id === draft.print)) draft.print = base.print
  if (saved && saved.flowVersion !== FLOW_VERSION && Number.isInteger(draft.step)) {
    // Draft saved before the vibe step existed: piece 0, pattern 1, accessories 2.
    draft.step += 1
  }
  draft.flowVersion = FLOW_VERSION
  draft.step = Number.isInteger(draft.step) ? Math.max(0, Math.min(STEP_IDS.length - 1, draft.step)) : 0
  draft.details = { ...defaultAccessories(draft.piece || 'bikini'), ...(saved?.details || {}) }
  draft.requested = false

  if (intent.piece) {
    if (draft.piece !== intent.piece) {
      draft.details = defaultAccessories(intent.piece)
      if (intent.piece === 'canga') draft.size = null
    }
    draft.piece = intent.piece
  }
  draft.printChosen = saved?.printChosen === true && prints.some((x) => x.id === draft.print)
  if (intent.print) {
    draft.print = intent.print
    draft.printChosen = true
  }
  // Moment: an explicit ?moment= fixes it. Otherwise a linked piece implies its form
  // (swimwear -> beach, dress/shirt -> Samba or Lapa by print). Otherwise keep the saved
  // moment, or suggest one from the saved vibe.
  draft.momentManual = saved?.momentManual === true
  if (intent.moment) {
    draft.moment = intent.moment
    draft.momentLocked = true
    draft.momentManual = false
  } else {
    draft.momentLocked = false
    const savedMoment = MOMENT_IDS.includes(draft.moment) ? draft.moment : null
    if (intent.piece) {
      draft.moment = momentForPiece(intent.piece, intent.print || draft.print)
      draft.momentManual = false
    } else if (intent.print) {
      // A print link suggests the moment of that print's scene.
      draft.moment = VIBE_MOMENT[intent.print] || savedMoment
      draft.momentManual = false
    } else if (savedMoment) {
      draft.moment = savedMoment
    } else {
      draft.moment = draft.vibeChosen ? VIBE_MOMENT[draft.print] || null : null
      draft.momentManual = false
    }
  }
  // Drop a piece that doesn't belong to the moment's form.
  if (draft.piece && draft.moment && !momentAllows(draft.moment, draft.piece)) {
    draft.piece = null
    draft.details = defaultAccessories(isNightMoment(draft.moment) ? 'dress' : 'bikini')
  }
  if (draft.piece && !draft.moment) draft.moment = momentForPiece(draft.piece, draft.print)

  // A vibe is chosen once the user taps a scene, or when a print is already chosen
  // (a print link, or a draft saved before the vibe step existed).
  draft.vibeChosen = draft.printChosen || (saved?.vibeChosen === true && prints.some((x) => x.id === draft.print))

  if (intent.step) {
    draft.step = STEP_IDS.indexOf(intent.step)
  } else if (intent.piece || intent.print) {
    // Arriving from a piece card or a print tile starts at the piece step,
    // with the choice carried over, so the piece is always chosen deliberately.
    draft.step = PIECE_INDEX
  }

  // Pattern and accessories need a piece. Without one, land on the piece step.
  if (draft.step > PIECE_INDEX && !draft.piece) draft.step = PIECE_INDEX

  return draft
}

const BACKDROP_FADE_MS = 650

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Crossfading pattern layers for the wizard backdrop.
// `image` is the chosen pattern's image, or null while no pattern is chosen (plain cream).
// When it changes, the outgoing layer fades out while the incoming one fades in.
// The fades are CSS animations that start as soon as a layer is inserted or marked leaving,
// so both run together even if the main thread is busy.
// Layers live inside .stepper-backdrop-patterns, which carries the settled opacity and
// multiply blend, so the two patterns dissolve into each other instead of stacking darker.
function PatternBackdrop({ image }) {
  const idRef = useRef(0)
  const [layers, setLayers] = useState(() =>
    image ? [{ id: 0, image, phase: prefersReducedMotion() ? 'settled' : 'in' }] : [],
  )
  const currentRef = useRef(image)

  useEffect(() => {
    if (currentRef.current === image) return
    currentRef.current = image
    const reduce = prefersReducedMotion()
    setLayers((prev) => {
      const outgoing = reduce
        ? []
        : prev.filter((l) => l.phase !== 'out').map((l) => ({ ...l, phase: 'out' }))
      if (!image) return outgoing
      idRef.current += 1
      return [...outgoing, { id: idRef.current, image, phase: reduce ? 'settled' : 'in' }]
    })
  }, [image])

  // Once a fade-in ends, settle the layer; once a fade-out ends, drop the layer.
  const animating = layers.some((l) => l.phase === 'in' || l.phase === 'out')
  useEffect(() => {
    if (!animating) return
    const t = setTimeout(() => {
      setLayers((prev) =>
        prev
          .filter((l) => l.phase !== 'out')
          .map((l) => (l.phase === 'in' ? { ...l, phase: 'settled' } : l)),
      )
    }, BACKDROP_FADE_MS + 80)
    return () => clearTimeout(t)
  }, [animating, layers])

  return (
    <div className={`stepper-backdrop-patterns${layers.length ? ' is-visible' : ''}`}>
      {layers.map((l) => (
        <div
          key={l.id}
          className={`stepper-backdrop-pattern has-pattern is-${l.phase}`}
          style={{ backgroundImage: `url(${l.image})` }}
        />
      ))}
    </div>
  )
}

export default function Stepper() {
  const { t, lang } = useI18n()
  const s = t.stepper
  const [d, setD] = useState(loadDraft)
  const [arrival] = useState(readUrlIntent)
  const [resumeStep, setResumeStep] = useState(() => {
    const intent = readUrlIntent()
    return intent.step && intent.step !== 'piece' ? intent.step : null
  })
  const [missing, setMissing] = useState('')
  const [fullView, setFullView] = useState(false)
  const [focusGroup, setFocusGroup] = useState(null)
  const [inspirationId, setInspirationId] = useState(null)
  const inspirationReturnRef = useRef(null)
  const openInspiration = useCallback((id, trigger) => {
    inspirationReturnRef.current = trigger
    setInspirationId(id)
  }, [])
  const closeInspiration = useCallback(() => setInspirationId(null), [])
  const headingRef = useRef(null)
  const firstRender = useRef(true)
  // After a vibe is chosen, its photo stays as the backdrop and eases into the matching
  // pattern as the user moves on to the piece step. 'held' = photo showing, 'leaving' = crossfading.
  const [scenePhase, setScenePhase] = useState(null)
  const sceneFromVibeRef = useRef(false)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(d))
    } catch {
      /* storage unavailable */
    }
  }, [d])

  useEffect(() => {
    document.title = t.meta.designTitle
  }, [t.meta.designTitle])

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
    if (STEP_IDS[d.step] === 'accessories') {
      setFullView(false)
      setFocusGroup(null)
    }
  }, [d.step, d.piece])

  const set = (patch) => {
    setMissing('')
    setD((prev) => ({ ...prev, ...(typeof patch === 'function' ? patch(prev) : patch) }))
  }

  const step = STEP_IDS[d.step] || 'vibe'

  useEffect(() => {
    if (step === 'vibe' && d.vibeChosen) {
      setScenePhase('held')
      return
    }
    if (step === 'piece' && sceneFromVibeRef.current && d.vibeChosen) {
      if (prefersReducedMotion()) {
        setScenePhase(null)
        return
      }
      setScenePhase('held')
      const hold = setTimeout(() => setScenePhase('leaving'), 260)
      const done = setTimeout(() => {
        sceneFromVibeRef.current = false
        setScenePhase(null)
      }, 260 + BACKDROP_FADE_MS + 60)
      // StrictMode runs effects twice on mount; keep the flag until the crossfade finishes
      // so the second run still sees that we arrived from the vibe step.
      return () => {
        clearTimeout(hold)
        clearTimeout(done)
      }
    }
    sceneFromVibeRef.current = false
    setScenePhase(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, d.vibeChosen])
  const piece = d.piece
  const moment = MOMENT_IDS.includes(d.moment) ? d.moment : null
  const nightPiece = isNightMoment(moment)
  const visiblePieces = moment ? pieces.filter((p) => momentAllows(moment, p.id)) : []
  const previewPiece = piece || (nightPiece ? 'dress' : 'bikini')
  const isCanga = previewPiece === 'canga'
  const mood = useMemo(() => computeMood({ print: d.print }), [d.print])

  const problem = useMemo(() => {
    if (step === 'vibe' && !d.vibeChosen) {
      return s.errors.chooseVibe
    }
    if (step === 'piece' && !d.moment) {
      return s.errors.chooseMoment
    }
    if (step === 'piece' && !piece) {
      return s.errors.choosePiece
    }
    if (step === 'pattern' && !d.print) {
      return s.errors.choosePattern
    }
    return ''
  }, [step, piece, d.print, d.vibeChosen, s.errors])

  const chooseMoment = (id) => {
    set((prev) => {
      const keepPiece = prev.piece && momentAllows(id, prev.piece)
      return {
        moment: id,
        momentManual: true,
        piece: keepPiece ? prev.piece : null,
        details: keepPiece ? prev.details : defaultAccessories(isNightMoment(id) ? 'dress' : 'bikini'),
        requested: false,
      }
    })
  }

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

  // Choosing a Rio vibe sets the matching print. The print stays changeable on the pattern step.
  const chooseVibe = (id) => {
    set((prev) => {
      const patch = { print: id, printChosen: true, vibeChosen: true, requested: false }
      // Generic entry: the vibe suggests the moment unless the user picked one themselves.
      if (!prev.momentLocked && !prev.momentManual) {
        const suggested = VIBE_MOMENT[id] || null
        patch.moment = suggested
        if (prev.piece && !momentAllows(suggested, prev.piece)) {
          patch.piece = null
          patch.details = defaultAccessories(isNightMoment(suggested) ? 'dress' : 'bikini')
        }
      }
      return patch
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
      // Never assume a piece: later steps need one, so stay on the piece step without it.
      step: n > PIECE_INDEX && !prev.piece ? PIECE_INDEX : Math.max(0, Math.min(STEP_IDS.length - 1, n)),
      requested: false,
    }))
  }

  const next = () => {
    if (problem) {
      setMissing(problem)
      return
    }
    if (step === 'vibe') sceneFromVibeRef.current = true
    // Came from a "Como funciona" step before a piece was chosen: once the piece
    // is picked, continue on to the step they asked for.
    if (step === 'piece' && resumeStep && piece) {
      const target = STEP_IDS.indexOf(resumeStep)
      setResumeStep(null)
      go(target)
      return
    }
    go(d.step + 1)
  }

  const back = () => go(d.step - 1)

  const submit = (e) => {
    e.preventDefault()
    if (!isCanga && !d.size) {
      setMissing(s.errors.chooseSize)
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
  const accRows = accessorySummary({ ...d, piece: previewPiece }, t)
  const embText = embroiderySummary(d, t)
  const receiveText = s.receive.options[d.receive] || s.receive.options.pickup

  const isAccessories = step === 'accessories'
  const isZoomed = isAccessories && !fullView && !d.requested

  const chartColumns =
    previewPiece === 'bikini'
      ? [s.size.columns.bust, s.size.columns.waist, s.size.columns.hip]
      : [s.size.columns.waist, s.size.columns.hip]

  // Immersive mood intensity: subtle on Step 1, richest on Step 2, gracefully persistent on Step 3.
  const moodIntensity = step === 'piece' ? 'soft' : step === 'pattern' ? 'full' : 'carry'
  const stepperStyle = {
    '--mood-a': mood.washA,
    '--mood-b': mood.washB,
    '--mood-accent': mood.accent,
  }

  const formatSizeChip = (sizeId) => {
    const sz = find(standardSizes, sizeId)
    if (!sz) return sizeId
    return s.size.primaryIsBr ? sz.pt : sz.en
  }

  return (
    <div
      id="design-stepper"
      className={`stepper stepper-mood-${moodIntensity}${d.printChosen ? ' has-chosen-pattern' : ' is-neutral-backdrop'}${
        scenePhase === 'held' ? ' is-scene-backdrop' : scenePhase === 'leaving' ? ' is-scene-leaving' : ''
      }`}
      style={stepperStyle}
    >
      {/* Immersive atmospheric backdrop that shifts smoothly with the chosen Rio pattern */}
      <div className="stepper-backdrop" aria-hidden="true">
        <div className="stepper-backdrop-wash" />
        <PatternBackdrop image={d.printChosen && mood.patternImage ? mood.patternImage : null} />
        {scenePhase && d.vibeChosen && (
          <div className={`stepper-backdrop-scene is-${scenePhase}`}>
            <img src={`./inspiration/${d.print}-1400.webp`} alt="" />
          </div>
        )}
        <div className="stepper-backdrop-vignette" />
      </div>

      <div className="stepper-shell">
        <div className="stepper-top">
          <div className="stepper-heading">
            <div className="stepper-eyebrow-row">
              <span className="eyebrow">{s.eyebrow}</span>
              {step !== 'piece' && step !== 'vibe' && (
                <span className="mood-pill">
                  <span className="mood-pill-dot" style={{ background: mood.accent }} aria-hidden="true" />
                  <span lang="pt-BR">{mood.label}</span>
                </span>
              )}
            </div>
            <p className="stepper-concept">{s.conceptNotice}</p>
          </div>

          <nav className="progress-wrap" aria-label={s.stepsAria}>
            <ol className="progress progress-4">
              {STEP_IDS.map((stepId, i) => {
                const done = i < d.step
                const current = i === d.step
                const canJump =
                  i <= d.step ||
                  (stepId === 'piece' && d.vibeChosen) ||
                  (stepId === 'pattern' && !!piece) ||
                  (stepId === 'accessories' && !!piece && !!d.print)
                return (
                  <li
                    key={stepId}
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
                      <RioIcon name={{ vibe: 'doisirmaos', piece: 'canga', pattern: 'calcadao', accessories: 'umbrella' }[stepId]} className="rio-icon-progress" />
                      <span className="progress-label">
                        <span>{s.steps[stepId]}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>

            <div className="progress-bar" aria-hidden="true">
              <span style={{ width: `${(d.step / (STEP_IDS.length - 1)) * 100}%` }} />
            </div>

            <div className="progress-mobile" aria-live="polite">
              <span className="progress-mobile-count">
                {d.step + 1} / {STEP_IDS.length}
              </span>
              <span className="progress-mobile-name">{s.steps[step]}</span>
            </div>
          </nav>
        </div>

        <div className={`stepper-body${isAccessories ? ' is-accessories' : ''}${step === 'vibe' ? ' is-vibe' : ''}`}>
          <div className="stepper-main" key={step}>
            {/* STEP 1 — RIO VIBE (full-width lookbook of the scenes behind the patterns) */}
            {step === 'vibe' && (
              <section className="step vibe-step">
                <header className="step-head">
                  <h1 ref={headingRef} tabIndex={-1}>
                    {s.vibeStep.title}
                  </h1>
                </header>
                <VibeLookbook
                  chosenId={d.vibeChosen ? d.print : null}
                  onChoose={chooseVibe}
                  onOpenInspiration={openInspiration}
                />
              </section>
            )}

            {/* STEP 2 — PIECE */}
            {step === 'piece' && (
              <section className="step">
                <header className="step-head">
                  <h1 ref={headingRef} tabIndex={-1}>
                    {s.pieceStep.title}
                  </h1>
                  <p className="step-lede">{s.pieceStep.lede}</p>
                  {arrival.print && (
                    <p className="arrival-note" role="status">
                      <span
                        className="arrival-note-dot"
                        style={{ background: (find(prints, arrival.print) || prints[0]).accent }}
                        aria-hidden="true"
                      />
                      <span>
                        {format(s.pieceStep.arrivalPrint, {
                          print: (find(prints, arrival.print) || prints[0]).pt,
                        })}
                      </span>
                    </p>
                  )}
                  {!arrival.print && arrival.piece && piece === arrival.piece && (
                    <p className="arrival-note" role="status">
                      <span>
                        {format(s.pieceStep.arrivalPiece, {
                          piece: (find(pieces, arrival.piece) || pieces[0]).pt,
                        })}
                      </span>
                    </p>
                  )}
                  {arrival.step && arrival.step !== 'piece' && !piece && (
                    <p className="arrival-note" role="status">
                      <span>
                        {format(s.pieceStep.arrivalStep, {
                          target: s.pieceStep.stepNames[arrival.step] || arrival.step,
                        })}
                      </span>
                    </p>
                  )}
                  {nightPiece && s.pieceStep.nightTailoredNote && (
                    <p className="moment-tailored-note" role="status">
                      {format(s.pieceStep.nightTailoredNote, {
                        print: (find(prints, d.print) || prints[0]).pt,
                      })}
                    </p>
                  )}
                </header>

                {/* Moment sets the piece form. Fixed when arriving from a moment card;
                    otherwise the user picks (or switches) it here, suggested by their Rio vibe. */}
                <div className={`moment-picker${d.momentLocked ? ' is-locked' : ''}`}>
                  <div className="moment-picker-head">
                    <span className="moment-picker-label" id="moment-picker-label">
                      {d.momentLocked ? s.pieceStep.momentLockedLabel : s.pieceStep.momentPickLabel}
                    </span>
                    {!d.momentLocked && (
                      <span className="moment-picker-hint">
                        {moment ? s.pieceStep.momentPickHint : s.pieceStep.momentPickNone}
                      </span>
                    )}
                  </div>
                  {d.momentLocked ? (
                    <p className="moment-picker-fixed">
                      <strong>{s.pieceStep.momentNames[moment]}</strong>
                      <span>{nightPiece ? s.pieceStep.momentFormNight : s.pieceStep.momentFormBeach}</span>
                    </p>
                  ) : (
                    <div className="moment-picker-options" role="radiogroup" aria-labelledby="moment-picker-label">
                      {MOMENT_IDS.map((id) => (
                        <button
                          key={id}
                          type="button"
                          role="radio"
                          aria-checked={moment === id}
                          className={`moment-pill${moment === id ? ' is-selected' : ''}`}
                          onClick={() => chooseMoment(id)}
                        >
                          <strong>{s.pieceStep.momentNames[id]}</strong>
                          <span>{isNightMoment(id) ? s.pieceStep.momentFormNight : s.pieceStep.momentFormBeach}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {moment && (
                <div className="piece-grid" role="radiogroup" aria-label={s.pieceStep.radiogroupAria}>
                  {visiblePieces.map((p) => {
                    const selected = piece === p.id
                    const copy = s.pieceStep.pieces[p.id]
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
                          {HAS_LIVE_PREVIEW.has(p.id) ? (
                            <PiecePatternThumb
                              pieceId={p.id}
                              patternSrc={d.vibeChosen ? activePrint.image : null}
                              fallbackSrc={p.thumb}
                              alt={p.pt}
                            />
                          ) : (
                            <div className="piece-flatlay">
                              <img
                                src={d.print === 'lapa' ? './images/rio-nights-lapa-capsule-1400.webp' : p.thumb}
                                alt={p.pt}
                                loading="eager"
                              />
                              <span className="piece-flatlay-swatch" title={activePrint.pt}>
                                <img src={activePrint.image} alt="" />
                                <span>{activePrint.pt}</span>
                              </span>
                            </div>
                          )}
                          {selected && (
                            <span className="card-check" aria-hidden="true">
                              ✓
                            </span>
                          )}
                        </div>
                        <div className="piece-card-body">
                          <span className="piece-card-who">{copy.who}</span>
                          <div className="piece-card-titles">
                            <strong lang="pt-BR">{p.pt}</strong>
                          </div>
                          <p>{copy.text}</p>
                          <span className="piece-card-cut">{copy.cutNote}</span>
                        </div>
                      </button>
                    )
                  })}
                </div>
                )}
              </section>
            )}

            {/* STEP 2 — RIO PATTERN */}
            {step === 'pattern' && (
              <section className="step">
                <header className="step-head">
                  <h1 ref={headingRef} tabIndex={-1}>
                    {s.patternStep.title}
                  </h1>
                  <p className="step-lede">
                    {format(s.patternStep.lede, { piece: activePieceObj.pt })}
                  </p>
                </header>

                <div className="pattern-origin">
                  <figure>
                    <div className="pattern-origin-media">
                      <img src={activePrint.image} alt={`${activePrint.pt} — ${t.home.prints.printMeta[activePrint.id].subtitle}`} />
                    </div>
                    <figcaption>
                      {s.patternStep.originPrint}: <span lang="pt-BR">{activePrint.pt}</span>
                    </figcaption>
                  </figure>
                  <span className="pattern-origin-link" aria-hidden="true">
                    ↔
                  </span>
                  <figure>
                    <div className="pattern-origin-media">
                      <img
                        src={`./inspiration/${activePrint.id}-800.webp`}
                        alt={t.home.prints.printMeta[activePrint.id].inspiration}
                      />
                      <InspirationCorner printId={activePrint.id} onOpen={openInspiration} />
                    </div>
                    <figcaption>
                      {s.patternStep.originScene}:{' '}
                      <span className="pattern-origin-place" lang="pt-BR">
                        {t.inspiration.stories[activePrint.id]?.place}
                      </span>
                    </figcaption>
                  </figure>
                </div>

                <div className="rio-vibe-grid" role="radiogroup" aria-label={s.patternStep.radiogroupAria}>
                  {prints.map((p) => {
                    const selected = d.print === p.id
                    const meta = t.home.prints.printMeta[p.id]
                    return (
                      <div
                        key={p.id}
                        role="radio"
                        tabIndex={0}
                        aria-checked={selected}
                        className={`rio-vibe-card${selected ? ' is-selected' : ''}`}
                        onClick={() => set({ print: p.id, printChosen: true })}
                        onKeyDown={(e) => {
                          if (e.target !== e.currentTarget) return
                          if (e.key === ' ' || e.key === 'Enter') {
                            e.preventDefault()
                            set({ print: p.id, printChosen: true })
                          }
                        }}
                      >
                        <div className="rio-vibe-art">
                          <img src={p.image} alt={`${p.pt} — ${meta.subtitle}`} loading="eager" />
                          <InspirationCorner printId={p.id} onOpen={openInspiration} />
                          {selected && (
                            <span className="card-check" aria-hidden="true">
                              ✓
                            </span>
                          )}
                        </div>
                        <div className="rio-vibe-copy">
                          <div className="rio-vibe-titles">
                            <strong lang="pt-BR">{p.pt}</strong>
                            <span className="rio-vibe-en">{meta.subtitle}</span>
                          </div>
                          <p className="rio-vibe-story">{meta.story}</p>
                          <InspirationButton printId={p.id} onOpen={openInspiration} />
                        </div>
                      </div>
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
                    {s.accessoriesStep.title}
                  </h1>
                  <p className="step-lede">
                    {nightPiece && s.accessoriesStep.ledeTailored
                      ? s.accessoriesStep.ledeTailored
                      : s.accessoriesStep.lede}
                  </p>
                </header>

                {d.requested ? (
                  <div className="requested-box" role="status">
                    <span className="eyebrow">{s.confirmed.eyebrow}</span>
                    <h2>{s.confirmed.title}</h2>
                    <p>{s.confirmed.body}</p>
                    <dl className="finish-summary-dl is-confirmed">
                      <div>
                        <dt>{s.summary.labels.piece}</dt>
                        <dd lang="pt-BR">{pieceName(previewPiece)}</dd>
                      </div>
                      <div>
                        <dt>{s.summary.labels.pattern}</dt>
                        <dd lang="pt-BR">{activePrint.pt}</dd>
                      </div>
                      {accRows.map((r) => (
                        <div key={r.key}>
                          <dt>{r.title}</dt>
                          <dd>{r.value}</dd>
                        </div>
                      ))}
                      {embText && (
                        <div>
                          <dt>{s.summary.labels.embroidery}</dt>
                          <dd>{embText}</dd>
                        </div>
                      )}
                      <div>
                        <dt>{s.summary.labels.size}</dt>
                        <dd>{sizeSummary({ ...d, piece: previewPiece }, t)}</dd>
                      </div>
                      {piece && piecePrices[piece] && (
                        <div className="finish-summary-price">
                          <dt>{s.summary.labels.conceptPrice}</dt>
                          <dd>{formatPrice(piecePrices[piece], lang)}</dd>
                        </div>
                      )}
                      <div>
                        <dt>{s.summary.labels.receive}</dt>
                        <dd>{receiveText}</dd>
                      </div>
                    </dl>
                    <div className="finish-next">
                      <p className="eyebrow">{s.confirmed.nextEyebrow}</p>
                      <p>
                        {s.confirmed.nextBase}{' '}
                        {d.sizingInterest ? s.confirmed.nextFittingYes : s.confirmed.nextFittingNo}
                      </p>
                    </div>
                    <div className="requested-actions">
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => set({ requested: false })}
                      >
                        {s.confirmed.editBtn}
                      </button>
                      <button type="button" className="btn btn-terracotta" onClick={reset}>
                        {s.confirmed.startAnotherBtn}
                      </button>
                    </div>
                  </div>
                ) : (
                  <form className="step-stack" onSubmit={submit}>
                    {(accessoryGroups[previewPiece] || []).map((g) => {
                      const groupCopy = s.accessoriesStep.groups[`${previewPiece}_${g.key}`]
                      return (
                        <div className="opt-group" key={g.key}>
                          <div className="opt-group-head">
                            <h2>{groupCopy ? groupCopy.title : g.en}</h2>
                            {groupCopy?.hint && <p className="opt-group-hint">{groupCopy.hint}</p>}
                          </div>
                          <div
                            className={`opt-grid ${g.options.length === 2 ? 'opt-grid-2' : 'opt-grid-3'}`}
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
                                  className={`opt-btn${selected ? ' is-selected' : ''}`}
                                  onClick={() => chooseAccessory(g.key, o.id)}
                                >
                                  <strong>{s.accessoriesStep.options[o.id] || o.en}</strong>
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      )
                    })}

                    {/* Optional Custom Embroidery (renders live on preview) */}
                    <div className="embroidery-card">
                      <div className="opt-group-head">
                        <h2>
                          {s.embroidery.title}
                          <span className="h2-en">{s.embroidery.subtitle}</span>
                        </h2>
                        <p className="opt-group-hint">{s.embroidery.hint}</p>
                      </div>

                      <div className="preset-row" aria-label={s.embroidery.presetsAria}>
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
                            {s.embroidery.clear}
                          </button>
                        )}
                      </div>

                      <div className="embroidery-input-row">
                        <label className="field">
                          <span className="field-label">{s.embroidery.inputLabel}</span>
                          <input
                            type="text"
                            maxLength={18}
                            value={d.embroidery}
                            placeholder={s.embroidery.inputPlaceholder}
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
                          <div className="embroidery-preview" aria-label={s.embroidery.previewAria}>
                            <span className="embroidery-preview-eyebrow">{s.embroidery.previewLabel}</span>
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
                                  className={`thread-pill${selected ? ' is-selected' : ''}`}
                                  onClick={() => {
                                    set({ embroideryThread: th.id })
                                    setFocusGroup('embroidery')
                                    setFullView(false)
                                  }}
                                >
                                  <span
                                    className="thread-dot"
                                    style={{ background: th.hex }}
                                    aria-hidden="true"
                                  />
                                  <span>{s.embroidery.threads[th.id] || th.name}</span>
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
                            {isCanga ? s.size.oneSizeTitle : s.size.standardTitle}
                            <span className="h2-en">
                              {isCanga ? s.size.oneSizeSubtitle : s.size.standardSubtitle}
                            </span>
                          </h2>
                          {!isCanga && (
                            <p className="opt-group-hint">{s.size.standardHint}</p>
                          )}
                        </div>

                        {isCanga ? (
                          <div className="canga-size-inline">
                            <span className="canga-size-badge">{s.size.oneSizeBadge}</span>
                            <span>{s.size.oneSizeDetail}</span>
                          </div>
                        ) : (
                          <>
                            <div className="size-pills" role="radiogroup" aria-label={s.size.radiogroupAria}>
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
                                    <strong>{s.size.primaryIsBr ? sz.pt : sz.en}</strong>
                                    <span>{s.size.primaryIsBr ? sz.en : `BR ${sz.pt}`}</span>
                                  </button>
                                )
                              })}
                            </div>

                            <details className="size-guide-disclosure">
                              <summary>{s.size.guideSummary}</summary>
                              <div className="size-table-wrap">
                                <table className="size-table">
                                  <thead>
                                    <tr>
                                      <th>{s.size.tableSizeCol}</th>
                                      {chartColumns.map((c) => (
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
                                              <strong>{s.size.primaryIsBr ? ptSize : enSize}</strong>
                                              <span>{s.size.primaryIsBr ? enSize : `BR ${ptSize}`}</span>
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
                          <h2>{s.receive.title}</h2>
                        </div>
                        <p className="opt-group-hint receive-hint">{s.receive.hint}</p>
                        <div className="opt-grid opt-grid-3" role="radiogroup" aria-label={s.receive.radiogroupAria}>
                          {receiveOptions.map((o) => (
                            <button
                              key={o.id}
                              type="button"
                              role="radio"
                              aria-checked={d.receive === o.id}
                              className={`opt-btn${d.receive === o.id ? ' is-selected' : ''}`}
                              onClick={() => set({ receive: o.id })}
                            >
                              <strong>{s.receive.options[o.id]}</strong>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="finish-card-section optional-sizing">
                        <div className="opt-group-head">
                          <h2>
                            {s.fitting.title}
                            <span className="h2-en">{s.fitting.subtitle}</span>
                          </h2>
                          <p className="opt-group-hint">{s.fitting.hint}</p>
                        </div>
                        <label className="optional-sizing-toggle">
                          <input
                            type="checkbox"
                            checked={!!d.sizingInterest}
                            onChange={(e) => set({ sizingInterest: e.target.checked })}
                          />
                          <span>{s.fitting.checkboxLabel}</span>
                        </label>
                      </div>

                      <div className="finish-card-section finish-summary">
                        <div className="finish-summary-head">
                          <span className="eyebrow">{s.summary.eyebrow}</span>
                          <div className="finish-edit-links">
                            <button type="button" className="review-edit" onClick={() => go(0)}>
                              {s.summary.editPiece}
                            </button>
                            <button type="button" className="review-edit" onClick={() => go(1)}>
                              {s.summary.editPattern}
                            </button>
                          </div>
                        </div>

                        <dl className="finish-summary-dl">
                          <div>
                            <dt>{s.summary.labels.piece}</dt>
                            <dd lang="pt-BR">{pieceName(previewPiece)}</dd>
                          </div>
                          <div>
                            <dt>{s.summary.labels.pattern}</dt>
                            <dd lang="pt-BR">{activePrint.pt}</dd>
                          </div>
                          {accRows.map((r) => (
                            <div key={r.key}>
                              <dt>{r.shortTitle}</dt>
                              <dd>{r.value}</dd>
                            </div>
                          ))}
                          {embText && (
                            <div>
                              <dt>{s.summary.labels.embroidery}</dt>
                              <dd>{embText}</dd>
                            </div>
                          )}
                          <div>
                            <dt>{s.summary.labels.size}</dt>
                            <dd>{sizeSummary({ ...d, piece: previewPiece }, t)}</dd>
                          </div>
                          {piece && piecePrices[piece] && (
                            <div className="finish-summary-price">
                              <dt>{s.summary.labels.conceptPrice}</dt>
                              <dd>{formatPrice(piecePrices[piece], lang)}</dd>
                            </div>
                          )}
                        </dl>

                        <p className="finish-made-in-rio">{s.summary.madeInRioNote}</p>

                        {missing && (
                          <p className="step-error" role="alert">
                            {missing}
                          </p>
                        )}

                        <p className="review-disclaimer">{s.summary.disclaimer}</p>

                      </div>
                    </div>
                    {/* Back + Finish sit after the summary card so the sticky footer can pin to the viewport. */}
                    <div className="step-actions finish-actions">
                      <button type="button" className="btn btn-outline" onClick={back}>
                        {s.summary.back}
                      </button>
                      <button type="submit" className="btn btn-terracotta">
                        {s.summary.finish}
                      </button>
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
                    {s.summary.back}
                  </button>
                ) : (
                  <span className="step-actions-spacer" aria-hidden="true" />
                )}
                <button type="button" className="btn btn-terracotta" onClick={next}>
                  {s.summary.continue}
                </button>
              </div>
            )}
          </div>

          {/* LIVE PHOTO PREVIEW SIDEBAR (sticky desktop / in-flow mobile card) */}
          <aside className="stepper-preview" aria-label={s.preview.asideAria}>
            <div className="preview-card">
              <div className="preview-card-head">
                <span className="eyebrow">
                  {isZoomed ? s.preview.zoomedEyebrow : s.preview.liveEyebrow}
                </span>
                <span className="preview-piece-tag">
                  {piece ? activePieceObj.pt : s.preview.choosePieceTag}
                </span>
              </div>

              {HAS_LIVE_PREVIEW.has(previewPiece) ? (
                <PhotoCustomizer
                  d={{ ...d, piece: previewPiece }}
                  zoomed={isZoomed}
                  focusGroup={focusGroup}
                  showZoomToggle={isAccessories && !d.requested}
                  onToggleZoom={() => setFullView((v) => !v)}
                />
              ) : (
                <div className="tailored-preview">
                  <img
                    className="tailored-preview-photo"
                    src={d.print === 'lapa' ? './images/rio-nights-lapa-capsule-1400.webp' : (find(pieces, previewPiece)?.thumb || './images/rio-nights-samba-capsule-1400.webp')}
                    alt={activePieceObj.pt}
                  />
                  <div className="tailored-preview-swatch">
                    <img src={activePrint.image} alt={activePrint.pt} />
                    <div>
                      <strong lang="pt-BR">{activePrint.pt}</strong>
                      <span>{s.pieceStep.tailoredPreviewNote || 'Tailored to measure in your chosen Rio print at Raffa’s fitting.'}</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="preview-summary">
                <ul className="design-chips">
                  {piece && (
                    <li className="design-chip">
                      <span className="chip-label">{s.preview.chips.piece}</span>
                      <span className="chip-value" lang="pt-BR">{activePieceObj.pt}</span>
                    </li>
                  )}
                  <li className="design-chip">
                    <span className="chip-label">{s.preview.chips.pattern}</span>
                    <span className="chip-value" lang="pt-BR">{activePrint.pt}</span>
                  </li>
                  {accRows.map((r) => (
                    <li className="design-chip" key={r.key}>
                      <span className="chip-label">{r.shortTitle}</span>
                      <span className="chip-value">{r.shortValue}</span>
                    </li>
                  ))}
                  {d.embroidery.trim() && (
                    <li className="design-chip">
                      <span className="chip-label">{s.preview.chips.embroidery}</span>
                      <span className="chip-value">&ldquo;{d.embroidery.trim()}&rdquo;</span>
                    </li>
                  )}
                  {!isCanga && d.size && (
                    <li className="design-chip">
                      <span className="chip-label">{s.preview.chips.size}</span>
                      <span className="chip-value">{formatSizeChip(d.size)}</span>
                    </li>
                  )}
                  {isCanga && (
                    <li className="design-chip">
                      <span className="chip-label">{s.preview.chips.size}</span>
                      <span className="chip-value">{s.preview.chips.oneSize}</span>
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </aside>
        </div>
      </div>
      <InspirationModal printId={inspirationId} onClose={closeInspiration} returnFocusRef={inspirationReturnRef} />
    </div>
  )
}
