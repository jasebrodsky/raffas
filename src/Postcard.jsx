import { useEffect, useRef, useState } from 'react'
import './postcard-layouts.css'
import { ArpoadorR } from './BrandMarks'
import { format } from './i18n'
import { composePiece } from './PiecePatternThumb'

// Version C confirmation: a flippable postcard.
// Front: beach photo inside a frame of the beach print, beach name + coordinates.
// Back: classic postcard layout — order summary + note on the left, divider, stamp with the
// R mark and the print plus a "Rio de Janeiro" postmark and date, and address lines that are
// a small form (name, street, city, country).
// "Save postcard" downloads the front and the back as two PNGs.

export const LAYOUT_KEY = 'raffas.postcard.layout'
export function savedLayout() {
  try {
    const v = parseInt(localStorage.getItem(LAYOUT_KEY) || '0', 10)
    return v >= 0 && v < 5 ? v : 0
  } catch {
    return 0
  }
}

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

function drawContain(ctx, img, x, y, w, h) {
  if (!img) return
  const s = Math.min(w / img.width, h / img.height)
  ctx.drawImage(img, x + (w - img.width * s) / 2, y + (h - img.height * s) / 2, img.width * s, img.height * s)
}

// Memory collage: beach photo (main), print swatch, piece in the print, and beach-day / canga / fitting touches.
async function renderCollage(card) {
  const [photo, swatch, piece, canga] = await Promise.all([loadImg(card.photo), loadImg(card.swatch), loadImg(card.pieceImg), loadImg(card.cangaImg)])
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')
  pattern(ctx, swatch, 0, 0, W, H, 170)
  const m = 40
  const gap = 22
  const colW = 340
  const pw = W - 2 * m - colW - gap
  const ph = H - 2 * m
  ctx.save()
  ctx.beginPath()
  ctx.rect(m, m, pw, ph)
  ctx.clip()
  ctx.filter = 'saturate(0.84) sepia(0.12) hue-rotate(-8deg) brightness(1.035) contrast(0.98)'
  cover(ctx, photo, m, m, pw, ph)
  ctx.filter = 'none'
  const g = ctx.createLinearGradient(0, m + ph - 260, 0, m + ph)
  g.addColorStop(0, 'rgba(30,26,24,0)')
  g.addColorStop(1, 'rgba(30,26,24,0.66)')
  ctx.fillStyle = g
  ctx.fillRect(m, m + ph - 260, pw, 260)
  ctx.restore()
  ctx.strokeStyle = '#F5EFE4'
  ctx.lineWidth = 6
  ctx.strokeRect(m, m, pw, ph)
  ctx.fillStyle = '#F5EFE4'
  ctx.font = "500 76px 'Cormorant Garamond', Georgia, serif"
  ctx.fillText(card.beachName, m + 34, m + ph - 84)
  ctx.font = '500 24px Manrope, sans-serif'
  ctx.fillText(card.coords || '', m + 36, m + ph - 40)
  const x = m + pw + gap
  const extras = [card.beachDay ? 'day' : null, card.matchCanga ? 'canga' : null, card.fitting ? 'fitting' : null].filter(Boolean)
  const exH = extras.length ? 150 : 0
  const th = (ph - (extras.length ? exH + gap : 0) - gap) / 2
  const tile = (yy, hh, draw) => {
    ctx.fillStyle = '#FBF7EF'
    ctx.fillRect(x, yy, colW, hh)
    ctx.save()
    ctx.beginPath()
    ctx.rect(x + 10, yy + 10, colW - 20, hh - 20)
    ctx.clip()
    draw(x + 10, yy + 10, colW - 20, hh - 20)
    ctx.restore()
  }
  tile(m, th, (tx, ty, tw, thh) => pattern(ctx, swatch, tx, ty, tw, thh, 120))
  tile(m + th + gap, th, (tx, ty, tw, thh) => {
    ctx.fillStyle = '#EFE6D8'
    ctx.fillRect(tx, ty, tw, thh)
    drawContain(ctx, piece, tx, ty, tw, thh)
  })
  if (extras.length) {
    const ey = m + ph - exH
    const ew = (colW - gap * (extras.length - 1)) / extras.length
    extras.forEach((id, i) => {
      const ex = x + i * (ew + gap)
      ctx.fillStyle = '#FBF7EF'
      ctx.fillRect(ex, ey, ew, exH)
      ctx.save()
      ctx.beginPath()
      ctx.rect(ex + 8, ey + 8, ew - 16, exH - 16)
      ctx.clip()
      if (id === 'day') {
        ctx.filter = 'saturate(0.9) sepia(0.18)'
        cover(ctx, photo, ex + 8, ey + 8, ew - 16, exH - 16, 0.7)
        ctx.filter = 'none'
      } else if (id === 'canga') {
        ctx.fillStyle = '#EFE6D8'
        ctx.fillRect(ex + 8, ey + 8, ew - 16, exH - 16)
        drawContain(ctx, canga, ex + 8, ey + 8, ew - 16, exH - 16)
      } else {
        ctx.fillStyle = '#EFE6D8'
        ctx.fillRect(ex + 8, ey + 8, ew - 16, exH - 16)
        pattern(ctx, swatch, ex + 8, ey + 8, ew - 16, exH - 16, 70)
      }
      ctx.restore()
    })
  }
  return new Promise((resolve) => c.toBlob(resolve, 'image/png'))
}

async function renderFront(card) {
  if (card.collage) return renderLayout(card)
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
  let y
  if (card.collage) {
    ctx.fillStyle = '#1E1A18'
    ctx.font = "italic 500 40px 'Cormorant Garamond', Georgia, serif"
    y = wrap(ctx, card.note, 70, 170, 520, 52, 8) + 20
    ctx.fillStyle = '#1E5E66'
    ctx.font = "italic 500 32px 'Cormorant Garamond', Georgia, serif"
    ctx.fillText(card.sign || '', 70, y + 10)
  } else {
  ctx.fillStyle = '#1E1A18'
  ctx.font = "500 48px 'Cormorant Garamond', Georgia, serif"
  y = wrap(ctx, card.title, 70, 150, 520, 52, 2)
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

// Knock out the near-white studio background so pieces and the canga read as cut-outs, not white cards.
function cutout(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(src)
    const img = new Image()
    img.onload = () => {
      try {
        const c = document.createElement('canvas')
        c.width = img.naturalWidth
        c.height = img.naturalHeight
        const ctx = c.getContext('2d')
        ctx.drawImage(img, 0, 0)
        const d = ctx.getImageData(0, 0, c.width, c.height)
        const px = d.data
        for (let i = 0; i < px.length; i += 4) {
          const m = Math.min(px[i], px[i + 1], px[i + 2])
          const sat = Math.max(px[i], px[i + 1], px[i + 2]) - m
          if (sat > 40) continue
          if (m > 222) px[i + 3] = 0
          else if (m > 200) px[i + 3] = Math.round(px[i + 3] * (222 - m) / 22)
        }
        ctx.putImageData(d, 0, 0)
        resolve(c.toDataURL('image/png'))
      } catch {
        resolve(src)
      }
    }
    img.onerror = () => resolve(src)
    img.src = src
  })
}

function useComposed(pieceId, patternSrc) {
  const [src, setSrc] = useState(null)
  useEffect(() => {
    let alive = true
    if (!pieceId || !patternSrc) return undefined
    if (pieceId === 'bottle' || pieceId === 'towel' || pieceId === 'hat') {
      const pid = (/([a-z]+)\.webp$/.exec(patternSrc) || [])[1] || 'calcadao'
      setSrc('./' + pieceId + '/cut/' + pid + '.webp')
      return undefined
    }
    composePiece(pieceId, patternSrc).then(cutout).then((u) => alive && setSrc(u)).catch(() => {})
    return () => {
      alive = false
    }
  }, [pieceId, patternSrc])
  return src
}

export default function Postcard({ card, labels }) {
  const pieceImg = useComposed(card.collage ? card.pieceId : null, card.swatch)
  const cangaImg = useComposed(card.collage && card.matchCanga ? 'canga' : null, card.swatch)
  const extraA = useComposed(card.collagePieces?.[1]?.pieceId || null, card.collagePieces?.[1]?.swatch || null)
  const extraB = useComposed(card.collagePieces?.[2]?.pieceId || null, card.collagePieces?.[2]?.swatch || null)
  const [busy, setBusy] = useState(false)
  const [layout, setLayout] = useState(() => {
    if (Number.isInteger(card.layout)) return card.layout
    try {
      const v = parseInt(localStorage.getItem(LAYOUT_KEY) || '0', 10)
      return v >= 0 && v < 5 ? v : 0
    } catch {
      return 0
    }
  })
  const touchX = useRef(null)
  const choose = (n) => {
    const v = (n + 5) % 5
    setLayout(v)
    try {
      localStorage.setItem(LAYOUT_KEY, String(v))
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new CustomEvent('raffas-postcard-layout', { detail: v }))
  }
  useEffect(() => {
    if (!card.collage) return undefined
    const onKey = (e) => {
      if (e.target.closest && e.target.closest('input, textarea, select')) return
      if (e.key === 'ArrowRight') choose(layout + 1)
      if (e.key === 'ArrowLeft') choose(layout - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [layout, card.collage])
  const [flipped, setFlipped] = useState(false)
  const [addr, setAddr] = useState({ name: card.recipient || '', street: '', city: '', country: '' })
  const [sent, setSent] = useState(false)
  const [invalid, setInvalid] = useState(false)
  const sendPostcard = () => {
    const missing = ['name', 'street', 'city', 'country'].some((k) => !addr[k].trim())
    setInvalid(missing)
    if (missing) {
      setFlipped(true)
      return
    }
    setSent(true)
  }
  const [today] = useState(() => card.date || new Date().toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' }))
  const full = { ...card, date: today, labelsPrint: labels.print }
  const save = async () => {
    setBusy(true)
    try {
      await (document.fonts ? document.fonts.ready : Promise.resolve())
      download(await renderFront({ ...full, pieceImg, cangaImg, layout, extraImgs: [extraA, extraB].filter(Boolean) }), 'raffas-postcard-' + card.beachId + '-front.png')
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
        aria-invalid={invalid && !addr[key].trim() ? 'true' : undefined}
        readOnly={sent}
      />
    </label>
  )
  return (
    <div className="postcard-wrap">
      {card.collage && labels.giftLine && (
        <div className="pc-gift">
          <p className="eyebrow">{labels.giftEyebrow}</p>
          <p>{format(labels.giftLine, { beach: card.beachName })}</p>
        </div>
      )}
      <div
        className={'pc-scene' + (flipped ? ' is-flipped' : '')}
        onClick={onCardClick}
        onTouchStart={(e) => { touchX.current = e.touches[0].clientX }}
        onTouchEnd={(e) => {
          if (touchX.current == null || flipped || !card.collage) return
          const dx = e.changedTouches[0].clientX - touchX.current
          touchX.current = null
          if (Math.abs(dx) > 40) choose(layout + (dx < 0 ? 1 : -1))
        }}
      >
        <div className="pc-flip">
          <figure className="pc-face pc-front" aria-hidden={flipped}>
            <PostcardFront layout={layout} card={card} labels={labels} pieceImg={pieceImg} cangaImg={cangaImg} extras={[extraA, extraB].filter(Boolean)} />
          </figure>
          <div className="pc-face pc-back" aria-hidden={!flipped}>
            <div className="pc-back-left">
              <p className="postcard-stamp">{card.stamp}</p>
              {card.collage ? (
                <>
                  <p className="pc-note">{card.note}</p>
                  <p className="pc-sign">{card.sign}</p>
                </>
              ) : (
                <>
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
                </>
              )}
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
                {card.collage && labels.sendTo && (
                  <div className="pc-sendto">
                    <p className="pc-sendto-label">{labels.sendTo}</p>
                    <p className="pc-sendto-help">{labels.freeNote}</p>
                  </div>
                )}
                {field('name', labels.to || 'To')}
                {field('street', labels.street || 'Street')}
                {field('city', labels.city || 'City')}
                {field('country', labels.country || 'Country')}
              </div>
            </div>
          </div>
        </div>
      </div>
      {sent && (
        <div className="pc-sent" role="status">
          <span className="pc-sent-mark" aria-hidden="true">
            <span>Rio de Janeiro</span>
            <span>{today}</span>
          </span>
          <p>{labels.sent}</p>
        </div>
      )}
      {invalid && !sent && <p className="pc-missing" role="alert">{labels.missing}</p>}
      {card.collage && (
        <div className="pc-picker" role="group" aria-label={labels.choose || 'Choose your postcard'}>
          <span className="pc-picker-label">{labels.choose || 'Choose your postcard'}</span>
          <button type="button" className="pc-picker-arrow" aria-label={labels.prevLayout || 'Previous layout'} onClick={() => choose(layout - 1)}>‹</button>
          <span className="pc-picker-dots">
            {[0, 1, 2, 3, 4].map((i) => (
              <button key={i} type="button" className={'pc-picker-dot' + (i === layout ? ' is-active' : '')} aria-label={(labels.layoutNames?.[i] || String(i + 1))} aria-pressed={i === layout} onClick={() => choose(i)} />
            ))}
          </span>
          <button type="button" className="pc-picker-arrow" aria-label={labels.nextLayout || 'Next layout'} onClick={() => choose(layout + 1)}>›</button>
          <span className="pc-picker-count" aria-live="polite">{layout + 1}/5 · {labels.layoutNames?.[layout] || ''}</span>
        </div>
      )}
      <div className="pc-actions">
        <button type="button" className="btn btn-outline postcard-flip" onClick={() => setFlipped((f) => !f)} aria-pressed={flipped}>
          {flipped ? labels.flipFront || 'See the front' : labels.flip || 'Flip the postcard'}
        </button>
        <button type="button" className="btn btn-outline postcard-save" onClick={save} disabled={busy}>
          {labels.save}
        </button>
        {card.collage && !sent && (
          <button type="button" className="btn btn-terracotta postcard-send" onClick={sendPostcard}>
            {labels.send}
          </button>
        )}
      </div>
    </div>
  )
}

const GREET = { en: 'Greetings from', pt: 'Lembranças de', es: 'Recuerdos de', fr: 'Souvenirs de', it: 'Saluti da', de: 'Grüße aus' }

function AddOns({ card, cangaImg, className = '' }) {
  if (!card.beachDay && !card.matchCanga && !card.fitting) return null
  return (
    <div className={'pl-addons ' + className} aria-hidden="true">
      {card.matchCanga && cangaImg && (
        <span className="pl-canga">
          <img src={cangaImg} alt="" />
        </span>
      )}
      {card.beachDay && (
        <span className="pl-charm pl-charm-day">
          <img src={card.photo} alt="" />
        </span>
      )}
      {card.fitting && (
        <span className="pl-charm pl-charm-fit">
          <ArpoadorR className="pl-charm-mark" />
        </span>
      )}
    </div>
  )
}

function Pieces({ pieceImg, extras, className = '' }) {
  if (!pieceImg) return null
  return (
    <span className={'pl-pieces ' + className}>
      <img src={pieceImg} alt="" />
      {extras.map((src, i) => <img key={i} src={src} alt="" />)}
    </span>
  )
}

function PostcardFront({ layout, card, labels, pieceImg, cangaImg, extras }) {
  const lang = (typeof document !== 'undefined' && document.documentElement.lang || 'en').slice(0, 2)
  const greet = GREET[lang] || GREET.en
  const name = card.beachName
  const sw = { backgroundImage: 'url(' + card.swatch + ')' }
  const cls = 'pl pl-' + layout
  if (!card.collage) {
    return (
      <div className="pc-print-frame" style={sw}>
        <figure className="pc-photo">
          <img src={card.photo} alt={name} />
          <figcaption>
            <span className="postcard-beach" lang="pt-BR">{name}</span>
            <span className="postcard-coords">{card.coords}</span>
          </figcaption>
        </figure>
      </div>
    )
  }
  let body = null
  if (layout === 0) {
    body = (
      <div className="pl-collage">
        <figure className="pl-photo pl-collage-photo">
          <img src={card.photo} alt={name} />
          <figcaption>
            <span className="pl-name" lang="pt-BR">{name}</span>
            <span className="pl-coords">{card.coords}</span>
          </figcaption>
        </figure>
        <div className="pl-collage-side">
          <Pieces pieceImg={pieceImg} extras={extras} className="pl-collage-pieces" />
          <AddOns card={card} cangaImg={cangaImg} className="pl-collage-addons" />
          <ArpoadorR className="pl-mark" />
        </div>
      </div>
    )
  } else if (layout === 1) {
    body = (
      <div className="pl-greet" style={sw}>
        <div className="pl-greet-inner">
          <span className="pl-greet-top">{greet}</span>
          <span className="pl-greet-big" lang="pt-BR" style={{ backgroundImage: 'url(' + card.photo + ')', fontSize: name.length > 12 ? 'clamp(2.2rem, 9cqw, 6.5rem)' : 'clamp(3rem, 15cqw, 10rem)' }}>{name}</span>
          <span className="pl-greet-coords">{card.coords} · Rio de Janeiro</span>
        </div>
        <Pieces pieceImg={pieceImg} extras={extras} className="pl-greet-pieces" />
        <AddOns card={card} cangaImg={cangaImg} className="pl-greet-addons" />
      </div>
    )
  } else if (layout === 2) {
    body = (
      <div className="pl-arch" style={sw}>
        <figure className="pl-arch-window">
          <img src={card.photo} alt={name} />
        </figure>
        <div className="pl-arch-caption">
          <span className="pl-name" lang="pt-BR">{name}</span>
          <span className="pl-coords">{card.coords}</span>
        </div>
        <Pieces pieceImg={pieceImg} extras={extras} className="pl-arch-pieces" />
        <AddOns card={card} cangaImg={cangaImg} className="pl-arch-addons" />
      </div>
    )
  } else if (layout === 3) {
    body = (
      <div className="pl-polaroid">
        <figure className="pl-pola pl-pola-1"><img src={card.photo} alt={name} /><figcaption lang="pt-BR">{name}</figcaption></figure>
        {pieceImg && <figure className="pl-pola pl-pola-2"><Pieces pieceImg={pieceImg} extras={extras} /></figure>}
        {card.matchCanga && cangaImg ? (
          <figure className="pl-pola pl-pola-3"><img className="pl-pola-canga" src={cangaImg} alt="" /></figure>
        ) : extras[0] ? (
          <figure className="pl-pola pl-pola-3"><img className="pl-pola-canga" src={extras[0]} alt="" /></figure>
        ) : (
          <figure className="pl-pola pl-pola-3"><img className="pl-pola-canga" src={card.photo} alt="" /></figure>
        )}
        <p className="pl-pola-caption"><span lang="pt-BR">{name}</span> · {card.coords}</p>
        <AddOns card={{ ...card, matchCanga: false }} cangaImg={null} className="pl-pola-addons" />
      </div>
    )
  } else {
    body = (
      <div className="pl-split">
        <figure className="pl-photo pl-split-photo">
          <img src={card.photo} alt={name} />
          <figcaption>
            <span className="pl-name" lang="pt-BR">{name}</span>
          </figcaption>
        </figure>
        <div className="pl-split-print" style={sw}>
          <Pieces pieceImg={pieceImg} extras={extras} className="pl-split-pieces" />
          <AddOns card={card} cangaImg={cangaImg} className="pl-split-addons" />
          <span className="pl-stamp"><span>{card.coords}</span><span>Rio de Janeiro</span></span>
        </div>
      </div>
    )
  }
  return <div className={cls} key={layout}>{body}</div>
}


// Canvas versions of the five front layouts, used by "Save a copy".
async function renderLayout(card) {
  const layout = Number.isInteger(card.layout) ? card.layout : 0
  const [photo, swatch, piece, canga, ...more] = await Promise.all([loadImg(card.photo), loadImg(card.swatch), loadImg(card.pieceImg), loadImg(card.matchCanga ? card.cangaImg : null), ...(card.extraImgs || []).map(loadImg)])
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')
  const pieces = [piece, ...more].filter(Boolean)
  const lang = (document.documentElement.lang || 'en').slice(0, 2)
  const greet = GREET[lang] || GREET.en
  const SERIF = "'Cormorant Garamond', Georgia, serif"
  const cream = '#FBF7EF'
  const sand = '#EFE3CF'
  ctx.fillStyle = cream
  ctx.fillRect(0, 0, W, H)
  const photoBox = (x, y, w, h, clip) => {
    ctx.save()
    ctx.beginPath()
    if (clip) clip()
    else ctx.rect(x, y, w, h)
    ctx.clip()
    ctx.filter = 'saturate(0.86) sepia(0.1) brightness(1.03)'
    cover(ctx, photo, x, y, w, h)
    ctx.filter = 'none'
    ctx.restore()
  }
  const drawPieces = (cx, cy, size) => {
    if (!pieces.length) return
    const each = pieces.length > 1 ? size * 0.72 : size
    const total = each * pieces.length + (pieces.length - 1) * 10
    pieces.forEach((im, i) => {
      ctx.save()
      ctx.shadowColor = 'rgba(30,26,24,0.28)'
      ctx.shadowBlur = 18
      ctx.shadowOffsetY = 8
      drawContain(ctx, im, cx - total / 2 + i * (each + 10), cy - each / 2, each, each)
      ctx.restore()
    })
  }
  const cangaSwatch = (x, y, w) => {
    if (!canga) return
    ctx.save()
    ctx.translate(x + w / 2, y + w / 2)
    ctx.rotate(-0.12)
    ctx.shadowColor = 'rgba(30,26,24,0.35)'
    ctx.shadowBlur = 16
    ctx.shadowOffsetY = 8
    ctx.beginPath()
    ctx.moveTo(-w / 2, -w * 0.32)
    ctx.quadraticCurveTo(0, -w * 0.42, w / 2, -w * 0.3)
    ctx.lineTo(w * 0.46, w * 0.34)
    ctx.quadraticCurveTo(0, w * 0.44, -w * 0.48, w * 0.32)
    ctx.closePath()
    ctx.clip()
    const s = Math.max(w / canga.width, w / canga.height)
    ctx.drawImage(canga, (-canga.width * s) / 2, (-canga.height * s) / 2, canga.width * s, canga.height * s)
    ctx.restore()
  }
  const name = card.beachName || ''
  if (layout === 0) {
    ctx.fillStyle = sand
    ctx.fillRect(0, 0, W, H)
    const m = 36
    const sideW = 330
    const pw = W - 2 * m - sideW - 24
    photoBox(m, m, pw, H - 2 * m)
    const g = ctx.createLinearGradient(0, H - m - 240, 0, H - m)
    g.addColorStop(0, 'rgba(30,26,24,0)')
    g.addColorStop(1, 'rgba(30,26,24,0.66)')
    ctx.fillStyle = g
    ctx.fillRect(m, H - m - 240, pw, 240)
    ctx.fillStyle = cream
    ctx.font = '500 76px ' + SERIF
    ctx.fillText(name, m + 34, H - m - 80)
    ctx.font = '500 24px Manrope, sans-serif'
    ctx.fillText(card.coords || '', m + 36, H - m - 38)
    const sx = m + pw + 24
    drawPieces(sx + sideW / 2, m + 250, 280)
    cangaSwatch(sx + 50, m + 440, 230)
  } else if (layout === 1) {
    pattern(ctx, swatch, 0, 0, W, H, 150)
    ctx.fillStyle = 'rgba(251,247,239,0.9)'
    ctx.fillRect(50, 50, W - 100, H - 100)
    ctx.fillStyle = '#7A4A36'
    ctx.font = 'italic 500 54px ' + SERIF
    ctx.textAlign = 'center'
    ctx.fillText(greet, W / 2, 200)
    let size = name.length > 12 ? 150 : 230
    ctx.font = '600 ' + size + 'px ' + SERIF
    while (ctx.measureText(name).width > W - 200 && size > 60) {
      size -= 6
      ctx.font = '600 ' + size + 'px ' + SERIF
    }
    ctx.save()
    ctx.font = '600 ' + size + 'px ' + SERIF
    const tw = ctx.measureText(name).width
    ctx.beginPath()
    // clip to text via destination-in on an offscreen canvas
    const off = document.createElement('canvas')
    off.width = W
    off.height = H
    const o = off.getContext('2d')
    o.font = ctx.font
    o.textAlign = 'center'
    o.fillText(name, W / 2, 470)
    o.globalCompositeOperation = 'source-in'
    cover(o, photo, 0, 0, W, H)
    ctx.shadowColor = 'rgba(30,26,24,0.25)'
    ctx.shadowBlur = 6
    ctx.drawImage(off, 0, 0)
    ctx.restore()
    ctx.fillStyle = '#3A2E28'
    ctx.font = '500 26px Manrope, sans-serif'
    ctx.fillText((card.coords || '') + ' · Rio de Janeiro', W / 2, 600)
    ctx.textAlign = 'left'
    drawPieces(W - 190, H - 170, 190)
    void tw
  } else if (layout === 2) {
    pattern(ctx, swatch, 0, 0, W, H, 150)
    const aw = 520
    const ax = (W - aw) / 2
    const top = 60
    const bottom = 600
    const arch = () => {
      ctx.moveTo(ax, bottom)
      ctx.lineTo(ax, top + aw / 2)
      ctx.arc(ax + aw / 2, top + aw / 2, aw / 2, Math.PI, 0)
      ctx.lineTo(ax + aw, bottom)
      ctx.closePath()
    }
    photoBox(ax, top, aw, bottom - top, arch)
    ctx.strokeStyle = cream
    ctx.lineWidth = 10
    ctx.beginPath()
    arch()
    ctx.stroke()
    ctx.fillStyle = 'rgba(251,247,239,0.92)'
    ctx.fillRect(ax - 60, 630, aw + 120, 120)
    ctx.fillStyle = '#2E2420'
    ctx.textAlign = 'center'
    ctx.font = '500 72px ' + SERIF
    ctx.fillText(name, W / 2, 705)
    ctx.font = '500 22px Manrope, sans-serif'
    ctx.fillText(card.coords || '', W / 2, 738)
    ctx.textAlign = 'left'
    drawPieces(W - 170, H - 190, 200)
    cangaSwatch(60, H - 280, 200)
  } else if (layout === 3) {
    ctx.fillStyle = '#E9D8BE'
    ctx.fillRect(0, 0, W, H)
    const pola = (x, y, w, h, rot, draw, caption) => {
      ctx.save()
      ctx.translate(x + w / 2, y + h / 2)
      ctx.rotate(rot)
      ctx.shadowColor = 'rgba(30,26,24,0.3)'
      ctx.shadowBlur = 24
      ctx.shadowOffsetY = 10
      ctx.fillStyle = '#FFFDF8'
      ctx.fillRect(-w / 2, -h / 2, w, h)
      ctx.shadowColor = 'transparent'
      draw(-w / 2 + 22, -h / 2 + 22, w - 44, h - 44 - (caption ? 50 : 0))
      if (caption) {
        ctx.fillStyle = '#3A2E28'
        ctx.font = 'italic 500 40px ' + SERIF
        ctx.textAlign = 'center'
        ctx.fillText(caption, 0, h / 2 - 30)
        ctx.textAlign = 'left'
      }
      ctx.restore()
    }
    pola(90, 90, 520, 560, -0.06, (x, y, w, h) => photoBox(x, y, w, h), name)
    if (piece) pola(560, 60, 330, 380, 0.07, (x, y, w, h) => {
      ctx.fillStyle = sand
      ctx.fillRect(x, y, w, h)
      pieces.forEach((im, i) => drawContain(ctx, im, x + (i * w) / pieces.length, y, w / pieces.length, h))
    })
    pola(640, 400, 300, 320, -0.04, (x, y, w, h) => {
      if (canga) drawContain(ctx, canga, x, y, w, h)
      else pattern(ctx, swatch, x, y, w, h, 90)
    })
    ctx.fillStyle = '#3A2E28'
    ctx.font = 'italic 500 44px ' + SERIF
    ctx.fillText(name + ' · ' + (card.coords || ''), 100, H - 40)
  } else {
    photoBox(0, 0, W / 2, H)
    const g = ctx.createLinearGradient(0, H - 240, 0, H)
    g.addColorStop(0, 'rgba(30,26,24,0)')
    g.addColorStop(1, 'rgba(30,26,24,0.66)')
    ctx.fillStyle = g
    ctx.fillRect(0, H - 240, W / 2, 240)
    ctx.fillStyle = cream
    ctx.font = '500 80px ' + SERIF
    ctx.fillText(name, 44, H - 56)
    pattern(ctx, swatch, W / 2, 0, W / 2, H, 150)
    drawPieces(W * 0.75, H * 0.46, 360)
    cangaSwatch(W / 2 + 40, H - 250, 190)
    ctx.save()
    ctx.strokeStyle = 'rgba(251,247,239,0.9)'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.arc(W - 150, 130, 86, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = cream
    ctx.textAlign = 'center'
    ctx.font = '600 20px Manrope, sans-serif'
    ctx.fillText(card.coords || '', W - 150, 126)
    ctx.fillText('Rio de Janeiro', W - 150, 154)
    ctx.restore()
  }
  return new Promise((resolve) => c.toBlob(resolve, 'image/png'))
}
