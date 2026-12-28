import { useEffect, useRef, useState } from 'react'
import { Application, Assets, Container, DisplacementFilter, Sprite, Texture, TilingSprite } from 'pixi.js'
import { fabrics, patternScales, pieces, prints, stepperColors } from '../stepperData'

const STAGE_W = 900
const STAGE_H = 1200

const SCALE_TABLE = {
  bikini: { subtle: 0.26, classic: 0.4, bold: 0.58 },
  sunga: { subtle: 0.24, classic: 0.38, bold: 0.56 },
  shorts: { subtle: 0.3, classic: 0.46, bold: 0.68 },
  canga: { subtle: 0.44, classic: 0.68, bold: 0.96 },
}

const DISP_SCALE = {
  bikini: 12,
  sunga: 13,
  shorts: 15,
  canga: 16,
}

const textureCache = new Map()
const finishTextureCache = new Map()

async function loadTexture(url) {
  if (!textureCache.has(url)) {
    textureCache.set(
      url,
      Assets.load(url).catch((err) => {
        textureCache.delete(url)
        throw err
      }),
    )
  }
  return textureCache.get(url)
}

function hexToRgb(hex) {
  const clean = (hex || '#2F7F95').replace('#', '')
  const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function lerpWhiteToHex(hex, amount) {
  const [r, g, b] = hexToRgb(hex)
  const mr = Math.round(255 + (r - 255) * amount)
  const mg = Math.round(255 + (g - 255) * amount)
  const mb = Math.round(255 + (b - 255) * amount)
  return (mr << 16) | (mg << 8) | mb
}

function hexToNumber(hex) {
  const [r, g, b] = hexToRgb(hex)
  return (r << 16) | (g << 8) | b
}

function getFinishTexture(fabricId) {
  if (finishTextureCache.has(fabricId)) return finishTextureCache.get(fabricId)
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, 64, 64)

  if (fabricId === 'ribbed') {
    for (let x = 0; x < 64; x += 6) {
      ctx.fillStyle = 'rgba(48, 35, 31, 0.34)'
      ctx.fillRect(x, 0, 2, 64)
      ctx.fillStyle = 'rgba(48, 35, 31, 0.12)'
      ctx.fillRect(x + 2, 0, 1, 64)
    }
  } else if (fabricId === 'textured') {
    for (let y = 0; y < 64; y += 8) {
      for (let x = 0; x < 64; x += 8) {
        const off = (y / 8) % 2 === 0 ? 0 : 4
        ctx.fillStyle = 'rgba(48, 35, 31, 0.24)'
        ctx.beginPath()
        ctx.arc((x + off) % 64, y + 3, 1.8, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = 'rgba(48, 35, 31, 0.12)'
        ctx.fillRect((x + off + 3) % 64, y, 1, 6)
      }
    }
  } else {
    // Ultra-fine matte Lycra micro-grain
    for (let y = 0; y < 64; y += 4) {
      for (let x = 0; x < 64; x += 4) {
        ctx.fillStyle = (x + y) % 8 === 0 ? 'rgba(48, 35, 31, 0.06)' : 'rgba(48, 35, 31, 0.02)'
        ctx.fillRect(x, y, 2, 2)
      }
    }
  }

  const tex = Texture.from(canvas)
  tex.source.addressMode = 'repeat'
  finishTextureCache.set(fabricId, tex)
  return tex
}

export default function PhotoCustomizer({ d, compact = false }) {
  const hostRef = useRef(null)
  const appRef = useRef(null)
  const renderSeq = useRef(0)
  const [ready, setReady] = useState(false)
  const [fallback, setFallback] = useState(false)

  const piece = d.piece || 'bikini'
  const printId = d.print || 'calcadao'
  const colorId = d.color || (printId === 'solid' ? 'oceano' : 'original')
  const scaleId = d.patternScale || 'classic'
  const fabricId = d.fabric || 'matte'

  const pieceObj = pieces.find((p) => p.id === piece) || pieces[0]
  const printObj = prints.find((p) => p.id === printId) || prints[0]
  const colorObj = stepperColors.find((c) => c.id === colorId)
  const fabricObj = fabrics.find((f) => f.id === fabricId)
  const scaleObj = patternScales.find((s) => s.id === scaleId)

  // Initialize PixiJS Application once
  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    let cancelled = false
    let appInstance = null

    async function boot() {
      try {
        const app = new Application()
        await app.init({
          width: STAGE_W,
          height: STAGE_H,
          background: 0xf4efe6,
          antialias: true,
          resolution: Math.min(window.devicePixelRatio || 1, 2),
          autoDensity: false,
          preserveDrawingBuffer: true,
        })
        if (cancelled) {
          app.destroy(true, { children: true })
          return
        }
        appInstance = app
        appRef.current = app
        app.canvas.style.width = '100%'
        app.canvas.style.height = '100%'
        app.canvas.style.display = 'block'
        app.canvas.setAttribute('aria-hidden', 'true')
        host.innerHTML = ''
        host.appendChild(app.canvas)
        setReady(true)
      } catch {
        if (!cancelled) setFallback(true)
      }
    }

    boot()

    return () => {
      cancelled = true
      appRef.current = null
      setReady(false)
      if (appInstance) {
        try {
          appInstance.destroy(true, { children: true })
        } catch {
          /* ignore */
        }
      }
    }
  }, [])

  // Rebuild / update the PixiJS scene whenever piece, print, color, scale, or fabric changes
  useEffect(() => {
    const app = appRef.current
    if (!app || !ready) return
    const seq = ++renderSeq.current

    async function updateScene() {
      const baseUrl = `./customizer/${piece}-base.webp`
      const maskUrl = `./customizer/${piece}-mask.png`
      const shadeUrl = `./customizer/${piece}-shade.png`
      const specUrl = `./customizer/${piece}-spec.png`
      const dispUrl = `./customizer/${piece}-disp.png`
      const patUrl = printId !== 'solid' && printObj?.image ? printObj.image : null

      const loads = [
        loadTexture(baseUrl),
        loadTexture(maskUrl),
        loadTexture(shadeUrl),
        loadTexture(specUrl),
        loadTexture(dispUrl),
      ]
      if (patUrl) loads.push(loadTexture(patUrl))

      const results = await Promise.all(loads)
      if (seq !== renderSeq.current || !appRef.current) return

      const [baseTex, maskTex, shadeTex, specTex, dispTex, patTex] = results

      app.stage.removeChildren()

      // 1. Studio base photo (uniform #F4EFE6 backdrop + soft contact shadow + untouched shorts cord)
      const baseSprite = new Sprite(baseTex)
      baseSprite.width = STAGE_W
      baseSprite.height = STAGE_H
      app.stage.addChild(baseSprite)

      // 2. Garment-only alpha mask
      const maskSprite = new Sprite(maskTex)
      maskSprite.width = STAGE_W
      maskSprite.height = STAGE_H
      app.stage.addChild(maskSprite)

      // 3. Fold displacement sprite (hidden from direct draw, drives DisplacementFilter)
      const dispSprite = new Sprite(dispTex)
      dispSprite.width = STAGE_W
      dispSprite.height = STAGE_H
      dispSprite.renderable = false
      app.stage.addChild(dispSprite)

      const dispAmount = DISP_SCALE[piece] || 13
      const dispFilter = new DisplacementFilter({
        sprite: dispSprite,
        scale: { x: dispAmount, y: dispAmount },
      })

      // 4. Masked garment composite group
      const garmentGroup = new Container()
      garmentGroup.mask = maskSprite

      // 4a. Pattern / solid color layer + fabric finish (warped by real cloth folds)
      const patternLayer = new Container()
      patternLayer.filters = [dispFilter]

      if (printId === 'solid' || !patTex) {
        const solidColor = colorObj ? colorObj.hex : '#2F7F95'
        const solidSprite = new Sprite(Texture.WHITE)
        solidSprite.width = STAGE_W
        solidSprite.height = STAGE_H
        solidSprite.tint = hexToNumber(solidColor)
        patternLayer.addChild(solidSprite)
      } else {
        patTex.source.addressMode = 'repeat'
        const tileScale = (SCALE_TABLE[piece] || SCALE_TABLE.bikini)[scaleId] || 0.4
        const tiling = new TilingSprite({
          texture: patTex,
          width: STAGE_W,
          height: STAGE_H,
        })
        tiling.tileScale.set(tileScale, tileScale)
        if (colorObj) {
          // Tasteful colorway harmonizing tint when a Rio color swatch is selected on a pattern
          tiling.tint = lerpWhiteToHex(colorObj.hex, 0.42)
        }
        patternLayer.addChild(tiling)
      }

      // 4b. Fabric finish micro-texture (matte / textured / ribbed)
      const finishTex = getFinishTexture(fabricId)
      const finishTiling = new TilingSprite({
        texture: finishTex,
        width: STAGE_W,
        height: STAGE_H,
      })
      finishTiling.blendMode = 'multiply'
      finishTiling.alpha = fabricId === 'ribbed' ? 0.55 : fabricId === 'textured' ? 0.48 : 0.25
      patternLayer.addChild(finishTiling)

      garmentGroup.addChild(patternLayer)

      // 4c. Photographic garment fold shading (multiply)
      const shadeSprite = new Sprite(shadeTex)
      shadeSprite.width = STAGE_W
      shadeSprite.height = STAGE_H
      shadeSprite.blendMode = 'multiply'
      shadeSprite.alpha = 0.94
      garmentGroup.addChild(shadeSprite)

      // 4d. Soft matte Lycra / cotton specular highlights (screen)
      const specSprite = new Sprite(specTex)
      specSprite.width = STAGE_W
      specSprite.height = STAGE_H
      specSprite.blendMode = 'screen'
      specSprite.alpha = 0.42
      garmentGroup.addChild(specSprite)

      app.stage.addChild(garmentGroup)
      app.render()
    }

    updateScene().catch(() => {
      if (seq === renderSeq.current) setFallback(true)
    })
  }, [ready, piece, printId, colorId, scaleId, fabricId, printObj, colorObj])

  const caption = [
    pieceObj.pt,
    printObj.pt,
    colorObj ? colorObj.name : printId !== 'solid' ? 'Original' : null,
    fabricObj?.pt,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <div className={`photo-customizer${compact ? ' is-compact' : ''}`} role="img" aria-label={`Prévia: ${caption}`}>
      <div className="photo-customizer-stage">
        {fallback ? (
          <img
            src={`./customizer/${piece}-base.webp`}
            alt={pieceObj.pt}
            className="photo-customizer-fallback"
          />
        ) : (
          <div className="photo-customizer-canvas" ref={hostRef} />
        )}
        {!ready && !fallback && (
          <img
            src={`./customizer/${piece}-base.webp`}
            alt=""
            className="photo-customizer-placeholder"
            aria-hidden="true"
          />
        )}
      </div>
      {!compact && (
        <div className="photo-customizer-meta">
          <span className="photo-customizer-vibe">
            <span lang="pt-BR">{printObj.pt}</span>
            {printId !== 'solid' && scaleObj && (
              <span className="photo-customizer-tag"> · {scaleObj.pt}</span>
            )}
          </span>
          <span className="photo-customizer-finish">
            {colorObj ? (
              <>
                <span className="photo-customizer-dot" style={{ background: colorObj.hex }} aria-hidden="true" />
                {colorObj.name}
              </>
            ) : (
              'Paleta original'
            )}
            {fabricObj ? ` · ${fabricObj.pt}` : ''}
          </span>
        </div>
      )}
    </div>
  )
}
