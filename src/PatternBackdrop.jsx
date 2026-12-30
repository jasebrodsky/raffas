import { useEffect, useRef, useState } from 'react'

// Crossfading pattern layers for the wizard backdrop (all versions).
// `image` is the chosen pattern's image, or null while no pattern is chosen (plain cream).
// When it changes, the next image is preloaded first, then the incoming layer fades in over
// ~800ms while easing from a slight scale (1.04) and a small drift to rest; the old layer fades out.
// Rapid successive changes: a pending preload is superseded by the newest request, and at most
// one outgoing + one incoming layer are kept, so layers never stack up.
// prefers-reduced-motion: a plain short fade.
export const BACKDROP_FADE_MS = 800
const REDUCED_FADE_MS = 220

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

const preloaded = new Set()
function preload(src) {
  if (!src || preloaded.has(src)) return Promise.resolve()
  return new Promise((resolve) => {
    const img = new Image()
    const done = () => {
      preloaded.add(src)
      resolve()
    }
    img.onload = () => (img.decode ? img.decode().then(done, done) : done())
    img.onerror = done
    img.src = src
    if (img.complete && img.naturalWidth) img.onload()
  })
}

export default function PatternBackdrop({ image, photo = false }) {
  const idRef = useRef(0)
  const [layers, setLayers] = useState(() =>
    image ? [{ id: 0, image, phase: 'in' }] : [],
  )
  const shownRef = useRef(image)
  const requestRef = useRef(0)

  useEffect(() => {
    if (shownRef.current === image) return
    const req = ++requestRef.current
    const apply = () => {
      if (req !== requestRef.current) return
      shownRef.current = image
      const reduce = prefersReducedMotion()
      setLayers((prev) => {
        // Drop anything already fading out; keep only the currently visible layer as outgoing.
        const visible = prev.filter((l) => l.phase !== 'out')
        const outgoing = visible.slice(-1).map((l) => ({ ...l, phase: 'out', reduce }))
        if (!image) return outgoing
        idRef.current += 1
        return [...outgoing, { id: idRef.current, image, phase: 'in', reduce }]
      })
    }
    if (!image) apply()
    else preload(image).then(apply)
  }, [image])

  const animating = layers.some((l) => l.phase === 'in' || l.phase === 'out')
  useEffect(() => {
    if (!animating) return
    const ms = layers.some((l) => l.reduce) ? REDUCED_FADE_MS : BACKDROP_FADE_MS
    const t = setTimeout(() => {
      setLayers((prev) =>
        prev
          .filter((l) => l.phase !== 'out')
          .map((l) => (l.phase === 'in' ? { ...l, phase: 'settled' } : l)),
      )
    }, ms + 80)
    return () => clearTimeout(t)
  }, [animating, layers])

  return (
    <div className={'stepper-backdrop-patterns' + (photo ? ' is-photo' : '') + (layers.length ? ' is-visible' : '')}>
      {layers.map((l) => (
        <div
          key={l.id}
          className={'stepper-backdrop-pattern has-pattern is-' + l.phase}
          style={{ backgroundImage: 'url(' + l.image + ')' }}
        />
      ))}
    </div>
  )
}
