import { useRef, useState } from 'react'

// Version C confirmation postcard: beach photo, name + coordinates, print swatch, piece summary.
// "Save postcard" redraws the same layout on a canvas and downloads it as a PNG.

const W = 1200
const H = 800

function loadImg(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null)
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

function cover(ctx, img, x, y, w, h, fy = 0.45) {
  if (!img) return
  const s = Math.max(w / img.width, h / img.height)
  const sw = w / s
  const sh = h / s
  const sx = (img.width - sw) / 2
  const sy = (img.height - sh) * fy
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h)
}

function wrap(ctx, text, x, y, maxW, lh, maxLines = 3) {
  const words = String(text || '').split(/\s+/)
  let line = ''
  let lines = 0
  for (const word of words) {
    const test = line ? line + ' ' + word : word
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y)
      y += lh
      lines += 1
      line = word
      if (lines >= maxLines - 1) break
    } else line = test
  }
  if (line) {
    ctx.fillText(line, x, y)
    y += lh
  }
  return y
}

async function renderPng(card) {
  await (document.fonts ? document.fonts.ready : Promise.resolve())
  const [photo, swatch, piece] = await Promise.all([loadImg(card.photo), loadImg(card.swatch), loadImg(card.pieceImage)])
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#F5EFE4'
  ctx.fillRect(0, 0, W, H)
  // photo panel
  ctx.save()
  ctx.beginPath()
  ctx.rect(36, 36, 560, H - 72)
  ctx.clip()
  ctx.filter = 'saturate(0.84) sepia(0.12) hue-rotate(-8deg) brightness(1.035) contrast(0.98)'
  cover(ctx, photo, 36, 36, 560, H - 72)
  ctx.filter = 'none'
  const g = ctx.createLinearGradient(0, H - 260, 0, H - 36)
  g.addColorStop(0, 'rgba(30,26,24,0)')
  g.addColorStop(1, 'rgba(30,26,24,0.62)')
  ctx.fillStyle = g
  ctx.fillRect(36, H - 260, 560, 224)
  ctx.restore()
  ctx.fillStyle = '#F5EFE4'
  ctx.font = "500 64px 'Cormorant Garamond', Georgia, serif"
  ctx.fillText(card.beachName, 68, H - 120)
  ctx.font = "500 24px Manrope, sans-serif"
  ctx.fillText(card.coords || '', 70, H - 78)
  // right side
  const x = 650
  ctx.fillStyle = '#1E5E66'
  ctx.font = "600 20px Manrope, sans-serif"
  ctx.fillText((card.stamp || '').toUpperCase(), x, 92)
  ctx.fillStyle = '#1E1A18'
  ctx.font = "500 46px 'Cormorant Garamond', Georgia, serif"
  let y = wrap(ctx, card.title, x, 150, 500, 50, 2)
  ctx.font = "400 24px Manrope, sans-serif"
  ctx.fillStyle = 'rgba(30,26,24,0.82)'
  y = wrap(ctx, card.body, x, y + 8, 500, 34, 3)
  // swatch + piece
  const top = Math.max(y + 20, 330)
  if (swatch) {
    ctx.save()
    ctx.beginPath()
    ctx.rect(x, top, 220, 250)
    ctx.clip()
    cover(ctx, swatch, x, top, 220, 250, 0.5)
    ctx.restore()
  }
  if (piece) {
    ctx.fillStyle = '#EFE6D8'
    ctx.fillRect(x + 244, top, 220, 250)
    const s = Math.min(210 / piece.width, 240 / piece.height)
    ctx.drawImage(piece, x + 244 + (220 - piece.width * s) / 2, top + (250 - piece.height * s) / 2, piece.width * s, piece.height * s)
  }
  ctx.fillStyle = '#1E1A18'
  ctx.font = "500 24px Manrope, sans-serif"
  let ly = top + 296
  for (const line of card.lines) {
    ctx.fillText(line, x, ly)
    ly += 36
  }
  ctx.strokeStyle = '#B08D57'
  ctx.lineWidth = 2
  ctx.strokeRect(18, 18, W - 36, H - 36)
  return new Promise((resolve) => c.toBlob(resolve, 'image/png'))
}

export default function Postcard({ card, labels }) {
  const [busy, setBusy] = useState(false)
  const ref = useRef(null)
  const save = async () => {
    setBusy(true)
    try {
      const blob = await renderPng(card)
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'raffas-postcard-' + card.beachId + '.png'
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 4000)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="postcard-wrap">
      <figure className="postcard" ref={ref}>
        <div className="postcard-photo">
          <img src={card.photo} alt={card.beachName} />
          <figcaption>
            <span className="postcard-beach" lang="pt-BR">{card.beachName}</span>
            <span className="postcard-coords">{card.coords}</span>
          </figcaption>
        </div>
        <div className="postcard-body">
          <p className="postcard-stamp">{card.stamp}</p>
          <h2>{card.title}</h2>
          <p className="postcard-thanks">{card.body}</p>
          <div className="postcard-media">
            <img className="postcard-swatch" src={card.swatch} alt="" />
            {card.pieceImage && <img className="postcard-piece" src={card.pieceImage} alt="" />}
          </div>
          <ul className="postcard-lines">
            {card.lines.map((l) => <li key={l}>{l}</li>)}
          </ul>
        </div>
      </figure>
      <button type="button" className="btn btn-outline postcard-save" onClick={save} disabled={busy}>
        {labels.save}
      </button>
    </div>
  )
}
