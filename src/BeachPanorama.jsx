import { useVersion } from './version'
import { d4 } from './d4copy'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { beaches } from './content'
import { useI18n } from './i18n'
import { composePiece } from './PiecePatternThumb'
import { pieceName } from './stepperShared'
import './panorama.css'

// Version C · "Which beach are you?" photo panorama.
// Nine beach photos in coastal order; swipe, drag, arrows, pills and ←/→ move between views.
// Each photo slides one full frame while the picture inside drifts a little slower (depth),
// with a gentle Ken Burns drift at rest. Reduced motion: plain crossfade.

const C_SHARED_PRINTS = new Set(['calcadao', 'arpoador', 'praia'])
// Same version C photos the inspiration tiles use.
const photoFor = (printId, w) =>
  './inspiration/' + (C_SHARED_PRINTS.has(printId) ? 'c-' : '') + printId + '-' + w + '.webp'

// Per-beach crops: [desktop x, desktop y, mobile x, mobile y] in %, chosen so the landmark
// stays in frame and above the print card.
const CROPS = {
  flamengo: [30, 45, 4, 40],
  botafogo: [50, 40, 47, 30],
  leme: [50, 45, 36, 35],
  copacabana: [55, 45, 62, 40],
  arpoador: [50, 45, 50, 40],
  ipanema: [50, 45, 24, 30],
  leblon: [45, 45, 36, 40],
  barra: [50, 45, 55, 35],
  recreio: [55, 55, 56, 50, 'translateY(-17%)'],
}

// Hero only: nudge a photo down so a tall landmark clears the headline in the sky.
const HERO_SHIFT = {
  'botafogo-d': 'translateY(4%)',
  'botafogo-m': 'translateY(9%)',
  'recreio-m': 'translateY(9%) scale(1.2)',
}


// Version D hero card: cycles the pieces in this beach's print with a gentle crossfade.
const HERO_PIECES = ['bikini', 'sunga', 'shorts', 'canga', 'towel', 'hat', 'bottle']
function HeroPieceCycle({ beach, fallback, heroLang = 'en', onPiece }) {
  const [imgs, setImgs] = useState({})
  const [idx, setIdx] = useState(0)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    let alive = true
    setIdx(0)
    HERO_PIECES.forEach((id) => {
      if (id === 'bottle' || id === 'towel' || id === 'hat') { setImgs((m) => ({ ...m, [beach.printId + id]: './' + id + '/cut/' + beach.printId + '.webp' })); return }
      composePiece(id, './patterns/' + beach.printId + '.webp').then((url) => { if (alive) setImgs((m) => ({ ...m, [beach.printId + id]: url })) }).catch(() => {})
    })
    return () => { alive = false }
  }, [beach.printId])
  useEffect(() => {
    if (paused) return undefined
    const t = setInterval(() => setIdx((i) => (i + 1) % HERO_PIECES.length), 2500)
    return () => clearInterval(t)
  }, [paused, beach.printId])
  const cur = HERO_PIECES[idx]
  const label = cur === 'bottle' ? d4(heroLang).bottle : cur === 'towel' ? d4(heroLang).set.towel : cur === 'hat' ? d4(heroLang).set.hat : pieceName(cur)
  const inner = (
    <>
      {HERO_PIECES.map((id, i) => {
        const url = imgs[beach.printId + id]
        return <img key={id} src={url || (id === 'bikini' ? fallback : undefined)} alt="" aria-hidden="true" className={'d4-hero-piece' + (i === idx ? ' is-on' : '')} style={url || id === 'bikini' ? undefined : { display: 'none' }} />
      })}
      <span className="d4-hero-piece-name" lang="pt-BR" key={cur}>{label}</span>
    </>
  )
  const pause = { onMouseEnter: () => setPaused(true), onMouseLeave: () => setPaused(false), onTouchStart: () => setPaused(true), onTouchEnd: () => setPaused(false) }
  if (onPiece) {
    return (
      <a className="pano-piece d4-hero-pieces d4-hc-piece" href={'#/design?print=' + beach.printId + '&piece=' + cur} onClick={() => onPiece(cur)} aria-label={label + ' · ' + beach.name} {...pause} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
        {inner}
      </a>
    )
  }
  return (
    <div className="pano-piece d4-hero-pieces" {...pause}>
      {inner}
    </div>
  )
}

// Version D hero: per-beach focal points [desktop x, desktop y, mobile x, mobile y] in %.
const D_HERO_POS = {
  flamengo: [8, 60, 0, 55],
  botafogo: [50, 45, 47, 40],
  leme: [50, 60, 40, 55],
  copacabana: [55, 60, 60, 55],
  arpoador: [50, 60, 50, 55],
  ipanema: [50, 60, 30, 50],
  leblon: [45, 60, 36, 55],
  barra: [50, 60, 55, 50],
  recreio: [55, 60, 56, 55],
}
const N = beaches.length
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

const IPANEMA = Math.max(0, beaches.findIndex((x) => x.id === 'ipanema'))
const AUTOPLAY_MS = 6500

export default function BeachPanorama({ focusId = null, onActiveChange, onPick, variant = 'section', initialId = null }) {
  const dVersion = useVersion() === 'd'
  const hero = variant === 'hero'
  const { t, lang: heroLang } = useI18n()
  const b = t.home.beaches
  const pz = b.choose.panorama || {}
  const rootRef = useRef(null)
  const stageRef = useRef(null)
  const pillsRef = useRef(null)
  const slidesRef = useRef([])
  const depthsRef = useRef([])

  const [mobile, setMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth <= 760)
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const initial = (() => { const i = initialId ? beaches.findIndex((x) => x.id === initialId) : hero ? IPANEMA : 0; return i >= 0 ? i : 0 })()
  const [near, setNear] = useState(hero) // section is close to the viewport: start loading photos (hero loads at once)
  const [shown, setShown] = useState(initial) // beach whose card is displayed
  const [loaded, setLoaded] = useState(() => new Set())

  // Motion state lives in refs; frames are written straight to the DOM.
  const P = useRef(initial)
  const mode = useRef({ kind: 'track' }) // track | jump {from,to,dir,q} | fade {from,to,q}
  const anim = useRef(0)
  const drag = useRef(null)
  const width = useRef(1)
  const shownRef = useRef(initial)
  const reducedRef = useRef(reduced)
  const interacted = useRef(false)
  const hoverPause = useRef(false)
  const focusPause = useRef(false)
  const touchPause = useRef(false)
  const syncRef = useRef(() => {})
  const markInteracted = () => { interacted.current = true; setAutoplayOn(false) }
  const [autoplayOn, setAutoplayOn] = useState(hero)

  const render = useCallback(() => {
    const W = width.current
    const m = mode.current
    const rm = reducedRef.current
    const p = P.current
    const pc = clamp(p, 0, N - 1)
    slidesRef.current.forEach((sl, i) => {
      if (!sl) return
      const depth = depthsRef.current[i]
      sl.style.zIndex = ''
      if (rm || m.kind === 'fade') {
        // crossfade between m.from and m.to (reduced motion), or plain rest
        let o = i === Math.round(pc) ? 1 : 0
        if (m.kind === 'fade') {
          if (i === m.from) o = 1 - m.q
          else if (i === m.to) o = m.q
          else o = 0
          if (i === m.from) sl.style.zIndex = '1'
          if (i === m.to) sl.style.zIndex = '2'
        }
        sl.style.transform = 'none'
        sl.style.opacity = String(o)
        sl.style.visibility = o > 0 ? 'visible' : 'hidden'
        if (depth) depth.style.transform = 'none'
        return
      }
      sl.style.opacity = ''
      let x
      let rel // position of this photo relative to the frame centre, in frames
      if (m.kind === 'jump') {
        if (i === m.from) {
          x = -m.dir * m.q * W
          rel = m.dir * m.q
        } else if (i === m.to) {
          x = m.dir * (1 - m.q) * W
          rel = -m.dir * (1 - m.q)
        } else {
          sl.style.visibility = 'hidden'
          return
        }
      } else {
        rel = p - i
        x = -rel * W
      }
      if (Math.abs(x) >= W - 0.5) {
        sl.style.visibility = 'hidden'
        return
      }
      sl.style.visibility = 'visible'
      sl.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)'
      if (depth) {
        const bump = m.kind === 'jump' ? Math.sin(Math.PI * m.q) : Math.abs(rel) < 1 ? Math.sin(Math.PI * Math.abs(rel)) : 0
        const lag = clamp(rel, -1, 1) * W * 0.07
        depth.style.transform = 'translate3d(' + lag.toFixed(2) + 'px,0,0) scale(' + (1 + 0.05 * bump).toFixed(4) + ')'
      }
    })
    let idx
    if (m.kind === 'jump' || m.kind === 'fade') idx = m.q >= 0.5 ? m.to : m.from
    else idx = Math.round(pc)
    idx = clamp(idx, 0, N - 1)
    if (idx !== shownRef.current) {
      shownRef.current = idx
      setShown(idx)
    }
  }, [])

  const stopAnim = () => cancelAnimationFrame(anim.current)

  const animateRef = useRef(null)
  const animate = (dur, step, done) => animateRef.current(dur, step, done)
  const animateImpl = (dur, step, done) => {
    stopAnim()
    const start = performance.now()
    const tick = (now) => {
      const t = dur <= 0 ? 1 : Math.min(1, (now - start) / dur)
      step(easeInOut(t))
      render()
      if (t < 1) anim.current = requestAnimationFrame(tick)
      else if (done) done()
    }
    anim.current = requestAnimationFrame(tick)
  }
  useEffect(() => { animateRef.current = animateImpl })


  const preload = (i) => setLoaded((s) => (s.has(i) ? s : new Set(s).add(i)))

  const goTo = useCallback((i) => {
    i = clamp(i, 0, N - 1)
    const from = mode.current.kind === 'track' ? P.current : mode.current.q >= 0.5 ? mode.current.to : mode.current.from
    stopAnim()
    if (reducedRef.current) {
      const f = Math.round(from)
      if (f === i) {
        mode.current = { kind: 'track' }
        P.current = i
        render()
        return
      }
      mode.current = { kind: 'fade', from: f, to: i, q: 0 }
      animate(320, (t) => { mode.current.q = t }, () => {
        mode.current = { kind: 'track' }
        P.current = i
        render()
      })
      return
    }
    if (mode.current.kind !== 'track') {
      mode.current = { kind: 'track' }
      P.current = from
    }
    const start = P.current
    if (Math.abs(i - start) > 1.001) {
      // far jump (pill tap): the current view slides out and the chosen one slides in
      const dir = i > start ? 1 : -1
      mode.current = { kind: 'jump', from: Math.round(start), to: i, dir, q: 0 }
      P.current = start
      animate(1000, (t) => { mode.current.q = t }, () => {
        mode.current = { kind: 'track' }
        P.current = i
        render()
      })
      return
    }
    animate(1050 * Math.max(0.35, Math.abs(i - start)), (t) => { P.current = start + (i - start) * t }, () => {
      P.current = i
      render()
    })
  }, [render])

  // Size
  useLayoutEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const measure = () => {
      width.current = stage.clientWidth || 1
      setMobile(window.innerWidth <= 760)
      render()
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(stage)
    return () => ro.disconnect()
  }, [render])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => { setReduced(mq.matches); reducedRef.current = mq.matches; render() }
    reducedRef.current = mq.matches
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [render])

  // Load photos only when the section approaches the viewport.
  useEffect(() => {
    const el = rootRef.current
    if (!el || near) return
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        setNear(true)
        io.disconnect()
      }
    }, { rootMargin: '600px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [near])

  // Quiz result: glide the panorama to that beach.
  useEffect(() => {
    if (!focusId) return
    const i = beaches.findIndex((x) => x.id === focusId)
    if (i >= 0) goTo(i)
  }, [focusId, goTo])

  useEffect(() => {
    if (onActiveChange) onActiveChange(beaches[shown].id)
  }, [shown, onActiveChange])

  // Keep the active pill in view inside the pill strip (never scrolls the page).
  useEffect(() => {
    const strip = pillsRef.current
    if (!strip) return
    const pill = strip.querySelector('[data-i="' + shown + '"]')
    if (!pill || strip.scrollWidth <= strip.clientWidth) return
    const left = pill.offsetLeft - (strip.clientWidth - pill.offsetWidth) / 2
    strip.scrollTo({ left, behavior: reducedRef.current ? 'auto' : 'smooth' })
  }, [shown])

  useEffect(() => () => stopAnim(), [])

  // Hero autoplay: advance every ~6.5s until the visitor takes over.
  // Pauses on hover, focus or touch, while the tab is hidden or the hero is offscreen,
  // and never runs under prefers-reduced-motion.
  const [autoPaused, setAutoPaused] = useState(false)
  const autoTimer = useRef(0)
  const goToRef = useRef(goTo)
  useEffect(() => { goToRef.current = goTo }, [goTo])
  useEffect(() => {
    if (!hero || !autoplayOn || autoPaused || reduced) return
    let cancelled = false
    const schedule = () => {
      clearTimeout(autoTimer.current)
      autoTimer.current = setTimeout(() => {
        if (cancelled || interacted.current || drag.current) return
        const cur = shownRef.current
        const next = (cur + 1) % N
        const img = new Image()
        const w = window.innerWidth <= 760 ? 800 : 1400
        img.src = photoFor(beaches[next].printId, w)
        const advance = () => {
          if (cancelled || interacted.current || drag.current) return
          preload(next)
          goToRef.current(next)
          schedule()
        }
        if (img.decode) img.decode().then(advance, advance)
        else advance()
      }, AUTOPLAY_MS)
    }
    // Wait for the intro animation to hand off before the first advance.
    const waitIntro = () => {
      if (document.documentElement.classList.contains('intro-active')) {
        autoTimer.current = setTimeout(waitIntro, 250)
      } else schedule()
    }
    waitIntro()
    return () => { cancelled = true; clearTimeout(autoTimer.current) }
  }, [hero, autoplayOn, autoPaused, reduced])

  useEffect(() => {
    if (!hero) return
    const el = rootRef.current
    let offscreen = false
    const sync = () => setAutoPaused(offscreen || document.hidden || hoverPause.current || focusPause.current || touchPause.current)
    const onVis = () => sync()
    document.addEventListener('visibilitychange', onVis)
    const io = new IntersectionObserver((entries) => {
      offscreen = !entries.some((e) => e.isIntersecting && e.intersectionRatio > 0.35)
      sync()
    }, { threshold: [0, 0.35, 0.6] })
    if (el) io.observe(el)
    syncRef.current = sync
    return () => { document.removeEventListener('visibilitychange', onVis); io.disconnect() }
  }, [hero])

  // Pointer drag / swipe
  const onPointerDown = (e) => {
    if (hero && e.pointerType !== 'mouse') { touchPause.current = true; syncRef.current() }
    preload(Math.round(P.current) + 1 < N ? Math.round(P.current) + 1 : N - 1)
    preload(Math.max(0, Math.round(P.current) - 1))
    if (e.target.closest('a,button')) return
    if (e.pointerType === 'mouse' && e.button !== 0) return
    stopAnim()
    if (mode.current.kind !== 'track') {
      const m = mode.current
      P.current = m.q >= 0.5 ? m.to : m.from
      mode.current = { kind: 'track' }
    }
    drag.current = { x: e.clientX, y: e.clientY, p: P.current, t: performance.now(), moved: false, horiz: null, id: e.pointerId }
  }
  const onPointerMove = (e) => {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (d.horiz === null && Math.hypot(dx, dy) > 6) {
      d.horiz = Math.abs(dx) > Math.abs(dy)
      if (d.horiz) {
        try { stageRef.current.setPointerCapture(d.id) } catch { /* ignore */ }
        stageRef.current.classList.add('is-dragging')
      }
    }
    if (!d.horiz) return
    d.moved = true
    if (reducedRef.current) return
    let p = d.p - dx / width.current
    if (p < 0) p = p * 0.3
    if (p > N - 1) p = N - 1 + (p - (N - 1)) * 0.3
    P.current = p
    render()
  }
  const endDrag = (e) => {
    const d = drag.current
    if (!d) return
    drag.current = null
    stageRef.current.classList.remove('is-dragging')
    if (hero) { touchPause.current = false; syncRef.current() }
    if (hero && d.moved && d.horiz) markInteracted()
    if (!d.moved || !d.horiz) return
    const dx = e.clientX - d.x
    const dt = performance.now() - d.t
    const far = Math.abs(dx) > width.current * 0.18 || (Math.abs(dx) > 30 && dt < 300)
    let target
    if (far) target = dx < 0 ? Math.min(N - 1, Math.round(d.p) + 1) : Math.max(0, Math.round(d.p) - 1)
    else target = Math.round(clamp(P.current, 0, N - 1))
    goTo(target)
  }

  const onKeyDown = (e) => {
    if (hero && ['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) markInteracted()
    if (e.key === 'ArrowRight') { e.preventDefault(); preload(Math.round(P.current) + 1); goTo(Math.round(P.current) + 1) }
    if (e.key === 'ArrowLeft') { e.preventDefault(); preload(Math.round(P.current) - 1); goTo(Math.round(P.current) - 1) }
    if (e.key === 'Home') { e.preventDefault(); goTo(0) }
    if (e.key === 'End') { e.preventDefault(); goTo(N - 1) }
  }

  const beach = beaches[shown]
  const item = b.items[beach.id] || {}
  const cropW = mobile ? 800 : 1400
  const focusIdx = focusId ? beaches.findIndex((x) => x.id === focusId) : -1
  const wanted = (i) => near && (Math.abs(i - shown) <= 1 || loaded.has(i) || i === focusIdx)
  const markLoaded = (i) => setLoaded((s) => (s.has(i) ? s : new Set(s).add(i)))

  return (
    <div className={'pano' + (hero ? ' pano-hero' : '') + (hero && dVersion ? ' pano-hero-d' : '')} ref={rootRef} id={hero ? 'top' : undefined}>
      <div
        className="pano-stage"
        ref={stageRef}
        role="region"
        aria-roledescription="carousel"
        aria-label={pz.aria || b.choose.eyebrow}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerEnter={(e) => { if (hero && e.pointerType === 'mouse') { hoverPause.current = true; syncRef.current() } }}
        onPointerLeave={(e) => { if (hero && e.pointerType === 'mouse') { hoverPause.current = false; syncRef.current() } }}
        onFocusCapture={() => { if (hero) { focusPause.current = true; syncRef.current() } }}
        onBlurCapture={(e) => { if (hero && !e.currentTarget.contains(e.relatedTarget)) { focusPause.current = false; syncRef.current() } }}
      >
        {beaches.map((bh, i) => {
          const c = CROPS[bh.id] || [50, 50, 50, 50]
          const dp = hero && dVersion ? D_HERO_POS[bh.id] : null
          const pos = dp ? (mobile ? dp[2] + '% ' + dp[3] + '%' : dp[0] + '% ' + dp[1] + '%') : hero ? (mobile ? c[2] : c[0]) + '% 0%' : mobile ? c[2] + '% ' + c[3] + '%' : c[0] + '% ' + c[1] + '%'
          return (
            <div
              className="pano-slide"
              key={bh.id}
              data-beach={bh.id}
              ref={(el) => { slidesRef.current[i] = el }}
              aria-hidden={i !== shown}
            >
              <div className="pano-depth" ref={(el) => { depthsRef.current[i] = el }}>
                <div className={'pano-kb' + (i % 2 ? ' is-alt' : '')}>
                  {wanted(i) && (
                    <img
                      src={photoFor(bh.printId, cropW)}
                      srcSet={photoFor(bh.printId, 800) + ' 800w, ' + photoFor(bh.printId, 1400) + ' 1400w'}
                      sizes="100vw"
                      alt={bh.name}
                      draggable="false"
                      decoding="async"
                      loading={hero && i === initial ? 'eager' : 'lazy'}
                      fetchPriority={hero && i === initial ? 'high' : undefined}
                      style={{ objectPosition: pos, transform: hero && dVersion ? undefined : hero ? HERO_SHIFT[bh.id + (mobile ? '-m' : '-d')] : mobile && c[4] ? c[4] : undefined }}
                      onLoad={() => markLoaded(i)}
                    />
                  )}
                </div>
              </div>
            </div>
          )
        })}
        <div className="pano-scrim" aria-hidden="true" />
        {hero && (
          <>
            <div className="pano-hero-shade" aria-hidden="true" />
            <div className="pano-hero-copy hero-enter">
              <p className="pano-hero-eyebrow">{t.home.beaches.hero.eyebrow}</p>
              <h1 className="pano-hero-title">
                {t.home.beaches.hero.titleLine1}
                <em>{t.home.beaches.hero.titleLine2}</em>
              </h1>
            </div>
          </>
        )}

        <button type="button" className="pano-arrow is-prev" aria-label={pz.prev || 'Previous beach'} disabled={!hero && shown === 0} onClick={() => { if (hero) markInteracted(); const j = shown === 0 ? N - 1 : shown - 1; preload(j); goTo(j) }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <button type="button" className="pano-arrow is-next" aria-label={pz.next || 'Next beach'} disabled={!hero && shown === N - 1} onClick={() => { if (hero) markInteracted(); const j = shown === N - 1 ? 0 : shown + 1; preload(j); goTo(j) }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
        </button>

        {hero && dVersion ? (
        <aside className="pano-card d4-hc" aria-live="polite">
          <div className="d4-hc-progress" aria-hidden="true">
            {beaches.map((x, i) => (
              <i key={x.id} className={i < shown ? 'is-done' : i === shown ? 'is-active' : ''}>
                {i === shown && <b key={shown + '-' + (autoplayOn && !autoPaused ? 'run' : 'idle')} className={autoplayOn && !autoPaused ? 'is-running' : ''} style={{ animationDuration: AUTOPLAY_MS + 'ms' }} />}
              </i>
            ))}
          </div>
          <div className="d4-hc-grid" key={beach.id}>
            <button type="button" className="d4-hc-tile d4-hc-swatch" onClick={(e) => window.dispatchEvent(new CustomEvent('raffas-open-inspiration', { detail: { printId: beach.printId, trigger: e.currentTarget } }))} aria-haspopup="dialog" aria-label={beach.name + ' — ' + t.inspiration.see}>
              <img src={'./fabric/' + beach.printId + '.webp'} alt="" loading="lazy" />
              <span className="d4-hc-expand" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" /></svg></span>
            </button>
            <div className="d4-hc-info">
              <button type="button" className="d4-hc-name" onClick={(e) => window.dispatchEvent(new CustomEvent('raffas-open-inspiration', { detail: { printId: beach.printId, trigger: e.currentTarget } }))} aria-haspopup="dialog" aria-label={beach.name + ' — ' + t.inspiration.see}>
                <span lang="pt-BR">{beach.name}</span>
              </button>
              <p className="d4-hc-vibe">{item.vibe}</p>
              <button type="button" className="d4-hc-coords d4-textlink" onClick={(e) => window.dispatchEvent(new CustomEvent('raffas-open-inspiration', { detail: { printId: beach.printId, trigger: e.currentTarget } }))} aria-haspopup="dialog">{d4(heroLang).seeInspiration}</button>
            </div>
            <HeroPieceCycle heroLang={heroLang} beach={beach} fallback={'./panorama/piece-' + beach.printId + '.webp'} onPiece={() => onPick && onPick(beach.id)} />
          </div>
          <a className="pano-cta d4-hc-cta" href={'#/design?print=' + beach.printId} onClick={() => onPick && onPick(beach.id)}>{(b.choose.chooseCta || 'Choose {beach} →').replace('{beach}', beach.name)}</a>
        </aside>
        ) : (
        <aside className="pano-card" aria-live="polite">
          <div className="pano-pane" key={beach.id}>
            <div className="pano-swatch">
              <img src={beach.image} alt={beach.name + ' — ' + (t.home.prints.printMeta[beach.printId]?.subtitle || '')} loading="lazy" />
            </div>
            <div className="pano-info">
              {!(hero && dVersion) && <p className="pano-eyebrow">{pz.yourView || 'Your view'}</p>}
              <h3 className="pano-name" lang="pt-BR">{beach.name}</h3>
              <p className="pano-coords">{beach.coords}</p>
              <p className="pano-vibe">{item.vibe}</p>
              
              {!mobile && (
                <a className="pano-cta" href={'#/design?print=' + beach.printId} onClick={() => onPick && onPick(beach.id)}>{(b.choose.chooseCta || 'Choose {beach} →').replace('{beach}', beach.name)}</a>
              )}
            </div>
            {hero && dVersion ? <HeroPieceCycle heroLang={heroLang} beach={beach} fallback={'./panorama/piece-' + beach.printId + '.webp'} /> : (
            <div className="pano-piece">
              <img src={'./panorama/piece-' + beach.printId + '.webp'} alt={(pz.pieceAlt || 'Biquíni · {beach}').replace('{beach}', beach.name)} loading="lazy" />
            </div>
            )}
            {mobile && (
              <a className="pano-cta" href={'#/design?print=' + beach.printId} onClick={() => onPick && onPick(beach.id)}>{(b.choose.chooseCta || 'Choose {beach} →').replace('{beach}', beach.name)}</a>
            )}
            <div className="pano-meta">
              <span className="pano-dots" aria-hidden="true">
                {beaches.map((x, i) => <i key={x.id} className={i === shown ? 'on' : ''} />)}
              </span>
              <span className="pano-hint">{mobile ? pz.hintSwipe : pz.hintDrag}</span>
            </div>
          </div>
        </aside>
        )}
      </div>
    </div>
  )
}
