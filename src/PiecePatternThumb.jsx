import { useEffect, useState } from 'react'

// Piece card image for the piece step.
// With no Rio vibe chosen it shows the plain studio photo (fallbackSrc).
// Once a vibe is chosen, it composites that vibe's print onto the garment with the
// same assets the live customizer uses (mask, fold shading, highlights), so every
// piece card already shows the preselected pattern.

const W = 900
const H = 1200

const SIGNATURE_SCALE = {
  bikini: 0.4,
  sunga: 0.38,
  shorts: 0.46,
  canga: 0.68,
}

const imageCache = new Map()
const resultCache = new Map()

function loadImage(src) {
  if (!imageCache.has(src)) {
    imageCache.set(
      src,
      new Promise((resolve, reject) => {
        const img = new Image()
        img.decoding = 'async'
        img.onload = () => resolve(img)
        img.onerror = () => {
          imageCache.delete(src)
          reject(new Error('image failed: ' + src))
        }
        img.src = src
      }),
    )
  }
  return imageCache.get(src)
}

function layer(draw) {
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')
  draw(ctx)
  return c
}

export async function composePiece(pieceId, patternSrc) {
  const key = pieceId + '|' + patternSrc
  if (resultCache.has(key)) return resultCache.get(key)
  const job = (async () => {
    const [base, mask, shade, spec, pattern] = await Promise.all([
      loadImage('./customizer/' + pieceId + '-base.webp'),
      loadImage('./customizer/' + pieceId + '-mask.png'),
      loadImage('./customizer/' + pieceId + '-shade.png'),
      loadImage('./customizer/' + pieceId + '-spec.png'),
      loadImage(patternSrc),
    ])

    // Pattern tiled at the signature scale, clipped to the garment.
    const garment = layer((ctx) => {
      const tile = document.createElement('canvas')
      tile.width = pattern.naturalWidth || pattern.width
      tile.height = pattern.naturalHeight || pattern.height
      tile.getContext('2d').drawImage(pattern, 0, 0)
      const fill = ctx.createPattern(tile, 'repeat')
      const s = SIGNATURE_SCALE[pieceId] || 0.4
      if (fill.setTransform && typeof DOMMatrix !== 'undefined') fill.setTransform(new DOMMatrix([s, 0, 0, s, 0, 0]))
      ctx.fillStyle = fill
      ctx.fillRect(0, 0, W, H)

      ctx.globalCompositeOperation = 'multiply'
      ctx.globalAlpha = 0.94
      ctx.drawImage(shade, 0, 0, W, H)

      ctx.globalCompositeOperation = 'screen'
      ctx.globalAlpha = 0.42
      ctx.drawImage(spec, 0, 0, W, H)

      ctx.globalCompositeOperation = 'destination-in'
      ctx.globalAlpha = 1
      ctx.drawImage(mask, 0, 0, W, H)
    })

    const out = layer((ctx) => {
      ctx.drawImage(base, 0, 0, W, H)
      ctx.drawImage(garment, 0, 0)
    })
    return out.toDataURL('image/webp', 0.9)
  })()
  resultCache.set(key, job)
  job.catch(() => resultCache.delete(key))
  return job
}

export default function PiecePatternThumb({ pieceId, patternSrc, fallbackSrc, alt }) {
  const [src, setSrc] = useState(null)

  useEffect(() => {
    let alive = true
    if (!patternSrc) {
      setSrc(null)
      return undefined
    }
    composePiece(pieceId, patternSrc)
      .then((url) => {
        if (alive) setSrc(url)
      })
      .catch(() => {
        if (alive) setSrc(null)
      })
    return () => {
      alive = false
    }
  }, [pieceId, patternSrc])

  const patterned = Boolean(patternSrc && src)
  return (
    <img
      src={patterned ? src : fallbackSrc}
      alt={alt}
      loading="eager"
      className={patterned ? 'is-patterned' : undefined}
      data-patterned={patterned ? 'true' : 'false'}
    />
  )
}
