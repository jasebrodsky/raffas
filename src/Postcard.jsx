import { useState } from 'react'
import { ArpoadorR } from './BrandMarks'

// Version C confirmation: a flippable postcard.
// Front: beach photo inside a frame of the beach print, beach name + coordinates.
// Back: classic postcard layout — order summary + note on the left, divider, stamp with the
// R mark and the print plus a "Rio de Janeiro" postmark and date, and address lines that are
// a small form (name, street, city, country).
// "Save postcard" downloads the front and the back as two PNGs.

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

function pattern(ctx, img, x, y, w, h, tile = 150) {
  if (!img) {
    ctx.fillStyle = '#D9C7AE'
    ctx.fillRect(x, y, w, h)
    return
  }
  const p = ctx.createPattern(img, 'repeat')
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(tile / img.width, tile / img.width)
  ctx.fillStyle = p
  ctx.fillRect(0, 0, (w * img.width) / tile, (h * img.width) / tile)
  ctx.restore()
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

function download(blob, name) {
  if (!blob) return
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

async function renderFront(card) {
  const [photo, swatch] = await Promise.all([loadImg(card.photo), loadImg(card.swatch)])
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#F5EFE4'
  ctx.fillRect(0, 0, W, H)
  pattern(ctx, swatch, 0, 0, W, H, 170)
  const m = 64
  ctx.save()
  ctx.beginPath()
  ctx.rect(m, m, W - 2 * m, H - 2 * m)
  ctx.clip()
  ctx.filter = 'saturate(0.84) sepia(0.12) hue-rotate(-8deg) brightness(1.035) contrast(0.98)'
  cover(ctx, photo, m, m, W - 2 * m, H - 2 * m)
  ctx.filter = 'none'
  const g = ctx.createLinearGradient(0, H - 330, 0, H - m)
  g.addColorStop(0, 'rgba(30,26,24,0)')
  g.addColorStop(1, 'rgba(30,26,24,0.66)')
  ctx.fillStyle = g
  ctx.fillRect(m, H - 330, W - 2 * m, 330 - m)
  ctx.restore()
  ctx.strokeStyle = '#F5EFE4'
  ctx.lineWidth = 6
  ctx.strokeRect(m, m, W - 2 * m, H - 2 * m)
  ctx.fillStyle = '#F5EFE4'
  ctx.font = "500 84px 'Cormorant Garamond', Georgia, serif"
  ctx.fillText(card.beachName, m + 40, H - m - 92)
  ctx.font = '500 26px Manrope, sans-serif'
  ctx.fillText(card.coords || '', m + 42, H - m - 44)
  return new Promise((resolve) => c.toBlob(resolve, 'image/png'))
}

async function renderBack(card, labels, addr) {
  const swatch = await loadImg(card.swatch)
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#FBF7EF'
  ctx.fillRect(0, 0, W, H)
  ctx.strokeStyle = '#B08D57'
  ctx.lineWidth = 2
  ctx.strokeRect(22, 22, W - 44, H - 44)
  // left: message
  ctx.fillStyle = '#1E5E66'
  ctx.font = '600 20px Manrope, sans-serif'
  ctx.fillText('RIO DE JANEIRO · BRASIL', 70, 90)
  ctx.fillStyle = '#1E1A18'
  ctx.font = "500 48px 'Cormorant Garamond', Georgia, serif"
  let y = wrap(ctx, card.title, 70, 150, 520, 52, 2)
  ctx.font = '400 23px Manrope, sans-serif'
  ctx.fillStyle = 'rgba(30,26,24,0.82)'
  y = wrap(ctx, card.body, 70, y + 6, 520, 32, 3) + 18
  const rows = summaryRows(card, labels)
  ctx.font = '500 23px Manrope, sans-serif'
  for (const [k, v] of rows) {
    ctx.fillStyle = '#1E5E66'
    ctx.fillText(k, 70, y)
    ctx.fillStyle = '#1E1A18'
    ctx.fillText(v, 230, y)
    y += 38
  }
  // divider
  ctx.strokeStyle = 'rgba(30,26,24,0.25)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(640, 70)
  ctx.lineTo(640, H - 70)
  ctx.stroke()
  // stamp
  ctx.save()
  ctx.beginPath()
  ctx.rect(990, 60, 140, 170)
  ctx.clip()
  pattern(ctx, swatch, 990, 60, 140, 170, 90)
  ctx.restore()
  ctx.strokeStyle = '#FBF7EF'
  ctx.lineWidth = 8
  ctx.strokeRect(990, 60, 140, 170)
  ctx.strokeStyle = '#B08D57'
  ctx.lineWidth = 2
  ctx.strokeRect(986, 56, 148, 178)
  // postmark
  ctx.strokeStyle = 'rgba(30,26,24,0.55)'
  ctx.lineWidth = 2
  for (const r of [62, 54]) {
    ctx.beginPath()
    ctx.arc(960, 150, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.fillStyle = 'rgba(30,26,24,0.7)'
  ctx.font = '600 15px Manrope, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('RIO DE JANEIRO', 960, 146)
  ctx.fillText(card.date || '', 960, 168)
  ctx.textAlign = 'left'
  // address
  const fields = [
    [labels.to || 'To', addr.name],
    [labels.street || 'Street', addr.street],
    [labels.city || 'City', addr.city],
    [labels.country || 'Country', addr.country],
  ]
  let ay = 330
  ctx.font = '500 18px Manrope, sans-serif'
  for (const [k, v] of fields) {
    ctx.fillStyle = '#1E5E66'
    ctx.fillText(k, 690, ay - 10)
    ctx.fillStyle = '#1E1A18'
    ctx.font = "500 30px 'Cormorant Garamond', Georgia, serif"
    if (v) ctx.fillText(v, 690, ay + 26)
    ctx.font = '500 18px Manrope, sans-serif'
    ctx.strokeStyle = 'rgba(30,26,24,0.35)'
    ctx.beginPath()
    ctx.moveTo(690, ay + 40)
    ctx.lineTo(1130, ay + 40)
    ctx.stroke()
    ay += 105
  }
  return new Promise((resolve) => c.toBlob(resolve, 'image/png'))
}

function summaryRows(card, labels) {
  const rows = []
  if (card.piece) rows.push([labels.piece, card.piece + (card.size ? ' · ' + card.size : '')])
  rows.push([labels.print || 'Print', card.beachName + (card.printName ? ' · ' + card.printName : '')])
  if (card.embroidery) rows.push([labels.embroidery, card.embroidery])
  for (const a of card.addons || []) rows.push([labels.addons || 'Add-ons', a])
  if (card.total) rows.push([labels.total || 'Total', card.total])
  return rows
}

export default function Postcard({ card, labels }) {
  const [busy, setBusy] = useState(false)
  const [flipped, setFlipped] = useState(false)
  const [addr, setAddr] = useState({ name: '', street: '', city: '', country: '' })
  const [today] = useState(() => card.date || new Date().toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' }))
  const full = { ...card, date: today }
  const save = async () => {
    setBusy(true)
    try {
      await (document.fonts ? document.fonts.ready : Promise.resolve())
      download(await renderFront(full), 'raffas-postcard-' + card.beachId + '-front.png')
      await new Promise((r) => setTimeout(r, 400))
      download(await renderBack(full, labels, addr), 'raffas-postcard-' + card.beachId + '-back.png')
    } finally {
      setBusy(false)
    }
  }
  const onCardClick = (e) => {
    if (e.target.closest('input, button, label, a')) return
    setFlipped((f) => !f)
  }
  const field = (key, label) => (
    <label className="pc-field">
      <span>{label}</span>
      <input
        type="text"
        value={addr[key]}
        autoComplete="off"
        onChange={(e) => setAddr((a) => ({ ...a, [key]: e.target.value }))}
      />
    </label>
  )
  return (
    <div className="postcard-wrap">
      <div className={'pc-scene' + (flipped ? ' is-flipped' : '')} onClick={onCardClick}>
        <div className="pc-flip">
          <figure className="pc-face pc-front" aria-hidden={flipped}>
            <div className="pc-print-frame" style={{ backgroundImage: 'url(' + card.swatch + ')' }}>
              <figure className="pc-photo">
                <img src={card.photo} alt={card.beachName} />
                <figcaption>
                  <span className="postcard-beach" lang="pt-BR">{card.beachName}</span>
                  <span className="postcard-coords">{card.coords}</span>
                </figcaption>
              </figure>
            </div>
          </figure>
          <div className="pc-face pc-back" aria-hidden={!flipped}>
            <div className="pc-back-left">
              <p className="postcard-stamp">{card.stamp}</p>
              <h2>{card.title}</h2>
              <p className="postcard-thanks">{card.body}</p>
              <dl className="pc-summary">
                {summaryRows(card, labels).map(([k, v], i) => (
                  <div key={i}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="pc-back-right">
              <div className="pc-stamp-row" aria-hidden="true">
                <span className="pc-postmark">
                  <span>Rio de Janeiro</span>
                  <span>{today}</span>
                </span>
                <span className="pc-stamp" style={{ backgroundImage: 'url(' + card.swatch + ')' }}>
                  <ArpoadorR className="pc-stamp-mark" />
                </span>
              </div>
              <div className="pc-address">
                {field('name', labels.to || 'To')}
                {field('street', labels.street || 'Street')}
                {field('city', labels.city || 'City')}
                {field('country', labels.country || 'Country')}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="pc-actions">
        <button type="button" className="btn btn-outline postcard-flip" onClick={() => setFlipped((f) => !f)} aria-pressed={flipped}>
          {flipped ? labels.flipFront || 'See the front' : labels.flip || 'Flip the postcard'}
        </button>
        <button type="button" className="btn btn-outline postcard-save" onClick={save} disabled={busy}>
          {labels.save}
        </button>
      </div>
    </div>
  )
}
