import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

// Full-screen zoom viewer for the live preview. Wheel / +− / pinch zoom, drag or touch pan.
export default function PreviewLightbox({ open, onClose, lang, children }) {
  const [scale, setScale] = useState(1)
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const pts = useRef(new Map())
  const pinch = useRef(null)
  const drag = useRef(null)
  const stageRef = useRef(null)
  const closeRef = useRef(null)
  const pt = lang === 'pt'
  const clamp = (v) => Math.max(1, Math.min(5, v))
  const zoomBy = (f) => setScale((s) => { const n = clamp(s * f); if (n === 1) setPos({ x: 0, y: 0 }); return n })
  const reset = () => { setScale(1); setPos({ x: 0, y: 0 }) }

  useEffect(() => {
    if (!open) return undefined
    reset()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus({ preventScroll: true })
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === '+' || e.key === '=') zoomBy(1.3)
      if (e.key === '-') zoomBy(1 / 1.3)
    }
    window.addEventListener('keydown', onKey)
    const el = stageRef.current
    const onWheel = (e) => { e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.12 : 1 / 1.12) }
    el?.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
      el?.removeEventListener('wheel', onWheel)
    }
  }, [open])

  if (!open) return null
  const dist = () => { const [a, b] = [...pts.current.values()]; return Math.hypot(a.x - b.x, a.y - b.y) }
  const onDown = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId)
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pts.current.size === 2) pinch.current = { d: dist(), s: scale }
    else drag.current = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y, moved: false }
  }
  const onMove = (e) => {
    if (!pts.current.has(e.pointerId)) return
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pts.current.size === 2 && pinch.current) {
      const n = clamp(pinch.current.s * (dist() / pinch.current.d))
      setScale(n)
      if (n === 1) setPos({ x: 0, y: 0 })
    } else if (drag.current && scale > 1) {
      setPos({ x: drag.current.px + e.clientX - drag.current.x, y: drag.current.py + e.clientY - drag.current.y })
    }
  }
  const onUp = (e) => {
    pts.current.delete(e.pointerId)
    if (pts.current.size < 2) pinch.current = null
    drag.current = null
  }
  const onDouble = () => { if (scale > 1) reset(); else setScale(2.2) }

  return createPortal(
    <div className="d4-lb" role="dialog" aria-modal="true" aria-label={pt ? 'Visualização ampliada' : 'Zoomed preview'} onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <button ref={closeRef} type="button" className="d4-lb-close" aria-label={pt ? 'Fechar' : 'Close'} onClick={onClose}>×</button>
      <div ref={stageRef} className="d4-lb-stage" onClick={(e) => { if (e.target === e.currentTarget) onClose() }} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onDoubleClick={onDouble}>
        <div className="d4-lb-content" style={{ transform: `translate(${pos.x}px, ${pos.y}px) scale(${scale})` }}>{children}</div>
      </div>
      <div className="d4-lb-controls">
        <button type="button" onClick={() => zoomBy(1 / 1.3)} aria-label={pt ? 'Diminuir zoom' : 'Zoom out'}>−</button>
        <span>{Math.round(scale * 100)}%</span>
        <button type="button" onClick={() => zoomBy(1.3)} aria-label={pt ? 'Aumentar zoom' : 'Zoom in'}>+</button>
      </div>
      <p className="d4-lb-hint">{pt ? 'Role, use + / − ou pince para ampliar · arraste para mover' : 'Scroll, use + / − or pinch to zoom · drag to move'}</p>
    </div>,
    document.body,
  )
}
