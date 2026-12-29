import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { beaches } from './content'
import { useI18n } from './i18n'
import BeachCoords from './BeachCoords'

// "Not sure? Find your beach" — 3 quick questions mapped to a beach.
// Every one of the 9 beaches is reachable (see QUIZ_RESULTS).
const QUESTIONS = [
  { key: 'vibe', options: ['chill', 'glam', 'proud', 'sporty', 'local'] },
  { key: 'crowd', options: ['lively', 'calm'] },
  { key: 'time', options: ['morning', 'sunset'] },
]

// [vibe, crowd, time] -> beach id
const RULES = [
  [['proud'], null, null, 'leme'],
  [['sporty'], null, ['morning'], 'barra'],
  [['sporty'], null, ['sunset'], 'recreio'],
  [['glam'], ['calm'], null, 'leblon'],
  [['glam'], ['lively'], null, 'copacabana'],
  [['chill'], null, ['sunset'], 'arpoador'],
  [['chill'], ['calm'], ['morning'], 'ipanema'],
  [['chill'], ['lively'], ['morning'], 'botafogo'],
  [['local'], ['calm'], ['morning'], 'flamengo'],
  [['local'], ['lively'], ['morning'], 'copacabana'],
  [['local'], null, ['sunset'], 'arpoador'],
]

function matchBeach({ vibe, crowd, time }) {
  for (const [v, c, t, id] of RULES) {
    if (v && !v.includes(vibe)) continue
    if (c && !c.includes(crowd)) continue
    if (t && !t.includes(time)) continue
    return id
  }
  return 'ipanema'
}

export function BeachQuizLink({ onOpen, label }) {
  return (
    <button type="button" className="beach-quiz-link" onClick={onOpen}>
      {label}
    </button>
  )
}

export default function BeachQuiz({ open, onClose, onHighlight, designHref }) {
  const { t } = useI18n()
  const q = t.home.beaches.choose.quiz
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState({})
  const [alt, setAlt] = useState(0)
  const panelRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    requestAnimationFrame(() => panelRef.current?.focus())
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  if (!open || !q) return null

  const done = step >= QUESTIONS.length
  const primary = done ? matchBeach(answers) : null
  const primaryIdx = beaches.findIndex((b) => b.id === primary)
  const result = done ? beaches[(primaryIdx + alt) % beaches.length] : null

  const pick = (key, value) => {
    const next = { ...answers, [key]: value }
    setAnswers(next)
    const nextStep = step + 1
    setStep(nextStep)
    if (nextStep >= QUESTIONS.length) {
      setAlt(0)
      onHighlight?.(matchBeach(next))
    }
  }

  const another = () => {
    const n = alt + 1
    setAlt(n)
    const id = n === 0 ? primary : beaches[(primaryIdx + n) % beaches.length].id
    onHighlight?.(id)
  }

  const question = QUESTIONS[step]

  return createPortal(
    <div className="beach-quiz-backdrop" onClick={onClose}>
      <div
        className="beach-quiz"
        role="dialog"
        aria-modal="true"
        aria-labelledby="beach-quiz-title"
        tabIndex={-1}
        ref={panelRef}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="beach-quiz-close" onClick={onClose} aria-label={q.close}>
          ×
        </button>
        <p className="eyebrow beach-quiz-eyebrow">{q.eyebrow}</p>
        {!done ? (
          <>
            <p className="beach-quiz-progress">{q.progress.replace('{n}', String(step + 1)).replace('{total}', String(QUESTIONS.length))}</p>
            <h2 id="beach-quiz-title" className="beach-quiz-title">
              {q[question.key].title}
            </h2>
            <div className="beach-quiz-options">
              {question.options.map((opt) => (
                <button key={opt} type="button" className="beach-quiz-option" onClick={() => pick(question.key, opt)}>
                  {q[question.key][opt]}
                </button>
              ))}
            </div>
            {step > 0 && (
              <button type="button" className="beach-quiz-back" onClick={() => setStep(step - 1)}>
                {q.back}
              </button>
            )}
          </>
        ) : (
          <div className="beach-quiz-result">
            <p className="beach-quiz-progress">{alt === 0 ? q.resultLabel : q.anotherLabel}</p>
            <div className="beach-quiz-swatch">
              <img src={result.image} alt="" />
            </div>
            <h2 id="beach-quiz-title" className="beach-quiz-title" lang="pt-BR">
              {result.name}
            </h2>
            <BeachCoords id={result.id} />
            <p className="beach-quiz-reason">{alt === 0 ? q.reasons[primary] : t.home.beaches.items[result.id].vibe}</p>
            <div className="beach-quiz-actions">
              <a className="btn btn-primary" href={designHref(result.printId)} onClick={onClose}>
                {t.home.beaches.choose.cardCta}
              </a>
              <button type="button" className="beach-quiz-another" onClick={another}>
                {q.another}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
