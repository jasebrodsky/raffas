import { useEffect } from 'react'

// Subtle scroll parallax for homepage photographs and Rio pattern bands.
// Photos drift a few pixels inside their clipped frames; pattern backgrounds
// shift their background-position. Off when prefers-reduced-motion is set.
// Never applied inside the customizer.

const PHOTO_SELECTOR = [
  '.home-rio .hero-image',
  '.home-rio .design-media img',
  '.home-rio .process-item img',
  '.home-rio .rio-item img',
  '.home-rio .visit-media img',
  '.home-rio .rio-print-tile-art img',
].join(', ')

const PATTERN_SELECTOR = [
  '.home-rio .marquee-calcadao',
  '.home-rio .rio-divider',
  '.home-rio .design-rio',
  '.home-rio .steps-rio',
  '.home-rio .rio-prints-band',
  '.home-rio .founder-rio',
  '.home-rio .rio-textured',
  '.home-rio .visit-rio',
].join(', ')

export function useHomepageParallax() {
  useEffect(() => {
    const root = document.querySelector('.home-rio')
    if (!root) return undefined

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    let photos = []
    let patterns = []
    let frame = 0
    let listening = false

    const clear = () => {
      photos.forEach((el) => el.style.removeProperty('--py'))
      patterns.forEach((el) => el.style.removeProperty('--pattern-shift'))
    }

    const update = () => {
      frame = 0
      const vh = window.innerHeight || 1
      const mobile = window.innerWidth < 760
      const photoAmp = mobile ? 10 : 18
      const patternAmp = mobile ? 8 : 16

      const progressOf = (el) => {
        const rect = el.getBoundingClientRect()
        if (rect.bottom < -80 || rect.top > vh + 80) return null
        const center = rect.top + rect.height / 2
        const progress = (center - vh / 2) / (vh / 2 + rect.height / 2)
        return Math.max(-1, Math.min(1, progress))
      }

      photos.forEach((el) => {
        const p = progressOf(el)
        if (p === null) return
        el.style.setProperty('--py', `${(-p * photoAmp).toFixed(2)}px`)
      })

      patterns.forEach((el) => {
        const p = progressOf(el)
        if (p === null) return
        el.style.setProperty('--pattern-shift', `${(-p * patternAmp).toFixed(2)}px`)
      })
    }

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    const start = () => {
      photos = Array.from(root.querySelectorAll(PHOTO_SELECTOR))
      patterns = Array.from(root.querySelectorAll(PATTERN_SELECTOR))
      photos.forEach((el) => el.classList.add('parallax-photo'))
      patterns.forEach((el) => el.classList.add('parallax-pattern'))
      if (!listening) {
        window.addEventListener('scroll', onScroll, { passive: true })
        window.addEventListener('resize', onScroll)
        listening = true
      }
      update()
    }

    const stop = () => {
      if (listening) {
        window.removeEventListener('scroll', onScroll)
        window.removeEventListener('resize', onScroll)
        listening = false
      }
      if (frame) cancelAnimationFrame(frame)
      frame = 0
      clear()
    }

    const sync = () => {
      if (reduce.matches) stop()
      else start()
    }

    sync()
    reduce.addEventListener('change', sync)

    return () => {
      reduce.removeEventListener('change', sync)
      stop()
      photos.forEach((el) => el.classList.remove('parallax-photo'))
      patterns.forEach((el) => el.classList.remove('parallax-pattern'))
    }
  }, [])
}
