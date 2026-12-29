import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { prints } from './stepperData'
import { useI18n } from './i18n'
import { InspirationCorner } from './InspirationModal'
import './vibe-lookbook.css'

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Full-width Rio vibe lookbook: the first wizard step.
// Each vibe is the Rio scene behind one of the seven prints, shown with the real
// inspiration photograph from public/inspiration/.
// Phone: one scene fills the width, the next peeks in from the edge; swipe to browse.
// Desktop: a wide strip with one large scene centered and neighbors partly visible.
// Swiping only browses. A tap (or Enter/Space) on a scene chooses that vibe.
export default function VibeLookbook({ chosenId, onChoose, onOpenInspiration }) {
  const { t } = useI18n()
  const v = t.stepper.vibeStep
  const trackRef = useRef(null)
  const slideRefs = useRef([])
  const movedRef = useRef(false)
  const pointerRef = useRef(null)
  const initialIndex = Math.max(0, prints.findIndex((p) => p.id === chosenId))
  const [active, setActive] = useState(initialIndex)

  const scrollToIndex = useCallback((i, smooth = true) => {
    const track = trackRef.current
    const slide = slideRefs.current[i]
    if (!track || !slide) return
    const left = slide.offsetLeft - (track.clientWidth - slide.clientWidth) / 2
    track.scrollTo({ left, behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto' })
  }, [])

  // Center the chosen vibe (or the first one) without animation on mount.
  useLayoutEffect(() => {
    scrollToIndex(initialIndex, false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Track which scene is centered while swiping.
  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    let raf = 0
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const center = track.scrollLeft + track.clientWidth / 2
        let best = 0
        let bestDist = Infinity
        slideRefs.current.forEach((el, i) => {
          if (!el) return
          const c = el.offsetLeft + el.clientWidth / 2
          const dist = Math.abs(c - center)
          if (dist < bestDist) {
            bestDist = dist
            best = i
          }
        })
        setActive(best)
      })
    }
    track.addEventListener('scroll', onScroll, { passive: true })
    const onResize = () => scrollToIndex(active, false)
    window.addEventListener('resize', onResize)
    return () => {
      track.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      cancelAnimationFrame(raf)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrollToIndex])

  const browse = (i) => {
    const n = Math.max(0, Math.min(prints.length - 1, i))
    scrollToIndex(n)
    setActive(n)
  }

  const choose = (i) => {
    if (movedRef.current) return
    onChoose(prints[i].id)
    scrollToIndex(i)
  }

  const onKeyDown = (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      browse(active + 1)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      browse(active - 1)
    }
  }

  return (
    <div className="vibe-lookbook">
      <div
        ref={trackRef}
        className="vibe-track"
        role="radiogroup"
        aria-label={v.radiogroupAria}
        onKeyDown={onKeyDown}
        onPointerDown={(e) => {
          pointerRef.current = { x: e.clientX, y: e.clientY }
          movedRef.current = false
        }}
        onPointerMove={(e) => {
          const p = pointerRef.current
          if (p && (Math.abs(e.clientX - p.x) > 8 || Math.abs(e.clientY - p.y) > 8)) movedRef.current = true
        }}
        onPointerUp={() => {
          pointerRef.current = null
          // Let the click that follows a drag be ignored, then reset.
          setTimeout(() => {
            movedRef.current = false
          }, 0)
        }}
      >
        {prints.map((p, i) => {
          const story = t.inspiration.stories[p.id]
          const selected = chosenId === p.id
          const isActive = i === active
          return (
            <div
              key={p.id}
              ref={(el) => {
                slideRefs.current[i] = el
              }}
              className={`vibe-slide${isActive ? ' is-active' : ''}${selected ? ' is-selected' : ''}`}
            >
              <button
                type="button"
                role="radio"
                aria-checked={selected}
                tabIndex={isActive ? 0 : -1}
                className="vibe-scene"
                onClick={() => choose(i)}
                onFocus={() => {
                  if (!isActive) scrollToIndex(i)
                }}
              >
                <img
                  src={`./inspiration/${p.id}-1400.webp`}
                  srcSet={`./inspiration/${p.id}-800.webp 800w, ./inspiration/${p.id}-1400.webp 1152w`}
                  sizes="(max-width: 760px) 88vw, 60vw"
                  alt=""
                  draggable="false"
                  loading="eager"
                />
                <span className="vibe-scene-shade" aria-hidden="true" />
                <span className="vibe-scene-copy">
                  <span className="vibe-scene-kicker">
                    <span lang="pt-BR">{p.pt}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{i + 1} / {prints.length}</span>
                  </span>
                  <span className="vibe-scene-place" lang="pt-BR">{story.place}</span>
                  <span className="vibe-scene-line">{v.lines[p.id]}</span>
                  <span className={`vibe-scene-cta${selected ? ' is-selected' : ''}`}>
                    {selected ? `✓ ${v.chosen}` : v.choose}
                  </span>
                </span>
              </button>
              <InspirationCorner printId={p.id} onOpen={onOpenInspiration} />
            </div>
          )
        })}
      </div>

      <div className="vibe-controls">
        <button
          type="button"
          className="vibe-arrow"
          onClick={() => browse(active - 1)}
          disabled={active === 0}
          aria-label={v.prev}
        >
          ‹
        </button>
        <div className="vibe-dots" aria-hidden="true">
          {prints.map((p, i) => (
            <span key={p.id} className={`vibe-dot${i === active ? ' is-active' : ''}${chosenId === p.id ? ' is-chosen' : ''}`} />
          ))}
        </div>
        <button
          type="button"
          className="vibe-arrow"
          onClick={() => browse(active + 1)}
          disabled={active === prints.length - 1}
          aria-label={v.next}
        >
          ›
        </button>
      </div>
    </div>
  )
}
