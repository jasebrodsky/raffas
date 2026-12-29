import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  R_STEM,
  R_BOWL,
  R_LEG_WAVE,
  R_LOWER_WAVE,
  R_SUN,
  WAVE_UPPER_LINE,
  WAVE_LOWER_LINE,
} from './BrandMarks'
import './intro.css'

const SEEN_KEY = 'raffas-intro-seen'
// Timeline (ms): waves draw 120–720, sun rises 380–900, R settles 640–1060,
// hold, then the mark glides to the header 1120–1700 while the page fades up.
const GLIDE_AT = 1120
const TOTAL = 2150
const REDUCED_TOTAL = 420

const seen = () => {
  try {
    return sessionStorage.getItem(SEEN_KEY) === '1'
  } catch {
    return false
  }
}
const markSeen = () => {
  try {
    sessionStorage.setItem(SEEN_KEY, '1')
  } catch {
    /* ignore */
  }
}
const reduced = () =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function IntroAnimation() {
  const [active, setActive] = useState(() => typeof window !== 'undefined' && !seen())
  const [reduce] = useState(() => typeof window !== 'undefined' && reduced())
  const [glide, setGlide] = useState(null)
  const overlayRef = useRef(null)
  const markRef = useRef(null)

  useLayoutEffect(() => {
    if (!active) return
    markSeen()
    document.documentElement.classList.add('intro-active')
    return () => document.documentElement.classList.remove('intro-active')
  }, [active])

  useEffect(() => {
    if (!active) return
    const timers = []
    const finish = () => {
      document.documentElement.classList.remove('intro-active')
      setActive(false)
    }
    if (reduce) {
      timers.push(setTimeout(finish, REDUCED_TOTAL))
    } else {
      timers.push(
        setTimeout(() => {
          const target = document.querySelector('.site-header .wordmark-mark')
          const mark = markRef.current
          if (target && mark) {
            const t = target.getBoundingClientRect()
            const m = mark.getBoundingClientRect()
            if (t.width > 0 && m.width > 0) {
              setGlide({
                dx: t.left + t.width / 2 - (m.left + m.width / 2),
                dy: t.top + t.height / 2 - (m.top + m.height / 2),
                s: t.width / m.width,
              })
            }
          }
          document.documentElement.classList.add('intro-reveal')
        }, GLIDE_AT),
      )
      timers.push(setTimeout(finish, TOTAL))
    }
    const skip = () => {
      timers.forEach(clearTimeout)
      document.documentElement.classList.add('intro-reveal')
      overlayRef.current?.classList.add('is-skipped')
      timers.push(setTimeout(finish, 260))
    }
    const onKey = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') skip()
    }
    window.addEventListener('pointerdown', skip, { passive: true })
    window.addEventListener('keydown', onKey)
    window.addEventListener('wheel', skip, { passive: true })
    window.addEventListener('touchmove', skip, { passive: true })
    return () => {
      timers.forEach(clearTimeout)
      window.removeEventListener('pointerdown', skip)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('wheel', skip)
      window.removeEventListener('touchmove', skip)
      document.documentElement.classList.remove('intro-reveal')
    }
  }, [active, reduce])

  if (!active) return null

  const style = glide
    ? { '--dx': glide.dx + 'px', '--dy': glide.dy + 'px', '--s': glide.s }
    : undefined

  return createPortal(
    <div
      ref={overlayRef}
      className={'intro-overlay' + (reduce ? ' is-reduced' : '') + (glide ? ' is-gliding' : '')}
      style={style}
      aria-hidden="true"
    >
      <div className="intro-stage">
        <svg ref={markRef} className="intro-mark" viewBox="10 10 134 94" focusable="false">
          <defs>
            <clipPath id="intro-sun-clip">
              <rect x="0" y="0" width="160" height="58.4" />
            </clipPath>
          </defs>
          <g clipPath="url(#intro-sun-clip)">
            <path className="intro-sun" d={R_SUN} fill="var(--terracotta, #C0664A)" />
          </g>
          <g className="intro-letter" fill="currentColor">
            <path d={R_STEM} />
            <path d={R_BOWL} />
          </g>
          <g className="intro-waves-fill" fill="currentColor">
            <path d={R_LEG_WAVE} />
            <path d={R_LOWER_WAVE} />
          </g>
          <g className="intro-waves-line" fill="none" stroke="currentColor" strokeLinecap="round">
            <path className="intro-wave intro-wave-upper" d={WAVE_UPPER_LINE} pathLength="1" strokeWidth="6.6" />
            <path className="intro-wave intro-wave-lower" d={WAVE_LOWER_LINE} pathLength="1" strokeWidth="6.4" />
          </g>
        </svg>
      </div>
    </div>,
    document.body,
  )
}
