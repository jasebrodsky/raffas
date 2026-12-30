import { useEffect, useId, useRef, useState } from 'react'
import { Application, Assets, Container, DisplacementFilter, Sprite, Texture, TilingSprite } from 'pixi.js'
import { embroideryThreads, pieces } from '../stepperData'
import { allPrints as prints } from '../content'
import { useI18n } from '../i18n'

const STAGE_W = 900
const STAGE_H = 1200

// Signature fixed print scale per piece (no resizing — matches printed fabric stock)
const SIGNATURE_SCALE = {
  bikini: 0.4,
  sunga: 0.38,
  shorts: 0.46,
  canga: 0.68,
}

const DISP_SCALE = {
  bikini: 12,
  sunga: 13,
  shorts: 15,
  canga: 16,
}

// Zoom targets on the Accessories step.
// Single-garment pieces use origin (% of the stage) + scale.
// The bikini is photographed as two separate pieces with a gap between them, so its
// targets are frames in image coordinates (0–1 of the 900×1200 photo). Each frame is
// fitted to the stage aspect so the close-up never slices the other piece.
const ZOOM_TARGETS = {
  bikini: {
    // Left hip: tie bow, slider ring and tie ends — all on the bottom piece
    default: { frame: { x0: 0.05, y0: 0.505, x1: 0.5, y1: 0.8 }, minY: 0.5, label: 'Amarrações · Hip ties' },
    tieAccent: { frame: { x0: 0.05, y0: 0.505, x1: 0.5, y1: 0.8 }, minY: 0.5, label: 'Pontas · Tie ends' },
    // Top piece: strap rings and center clasp
    hardware: { frame: { x0: 0.25, y0: 0.12, x1: 0.75, y1: 0.5 }, maxY: 0.515, label: 'Metal · Hardware' },
    // Waistband of the bottom, where the embroidery sits
    embroidery: { frame: { x0: 0.1, y0: 0.505, x1: 0.64, y1: 0.8 }, minY: 0.5, label: 'Bordado · Embroidery' },
  },
  sunga: {
    // Image-space frames, with headroom above the waistband so the drawcord sits below the zoom buttons
    default: { frame: { x0: 0.24, y0: 0.15, x1: 0.76, y1: 0.66 }, label: 'Cintura & ponteiras · Waistband & tips' },
    hardware: { frame: { x0: 0.24, y0: 0.15, x1: 0.76, y1: 0.66 }, label: 'Cordão & ponteiras · Drawcord & tips' },
    sideDetail: { frame: { x0: 0.04, y0: 0.2, x1: 0.96, y1: 0.78 }, label: 'Detalhe lateral · Side detail' },
    embroidery: { frame: { x0: 0.42, y0: 0.15, x1: 0.92, y1: 0.62 }, label: 'Bordado · Embroidery' },
  },
  shorts: {
    default: { origin: '53% 34%', scale: 1.95, label: 'Cordão & bolso · Drawstring & pocket' },
    hardware: { origin: '49% 34%', scale: 2.05, label: 'Ponteiras · Drawstring tips' },
    pocketZip: { origin: '74% 37%', scale: 2.18, label: 'Detalhe do bolso · Pocket detail' },
    embroidery: { origin: '68% 39%', scale: 2.05, label: 'Bordado · Embroidery' },
  },
  canga: {
    default: { origin: '50% 91%', scale: 1.85, label: 'Acabamento da borda · Edge trim' },
    edge: { origin: '50% 91%', scale: 1.85, label: 'Acabamento da borda · Edge trim' },
    embroidery: { origin: '68% 85%', scale: 2.0, label: 'Bordado · Embroidery' },
  },
}

const IMAGE_ASPECT = STAGE_W / STAGE_H

// Map an image-space frame onto the zoom layer.
// The canvas/overlay fill the layer with object-fit: cover, so a stage whose aspect
// differs from the photo crops the photo symmetrically before any zoom is applied.
function frameTransform(frame, stageAspect, activeBounds) {
  const A = stageAspect || IMAGE_ASPECT
  let cropX = 0
  let cropY = 0
  let visW = 1
  let visH = 1
  if (A > IMAGE_ASPECT) {
    visH = IMAGE_ASPECT / A
    cropY = (1 - visH) / 2
  } else if (A < IMAGE_ASPECT) {
    visW = A / IMAGE_ASPECT
    cropX = (1 - visW) / 2
  }

  // Frame → layer coordinates
  let lx0 = (frame.x0 - cropX) / visW
  let lx1 = (frame.x1 - cropX) / visW
  let ly0 = (frame.y0 - cropY) / visH
  let ly1 = (frame.y1 - cropY) / visH

  // Expand the frame (never shrink it) so it matches the layer's own aspect ratio
  let w = lx1 - lx0
  let h = ly1 - ly0
  if (w > h) {
    const grow = (w - h) / 2
    ly0 -= grow
    ly1 += grow
    h = w
  } else if (h > w) {
    const grow = (h - w) / 2
    lx0 -= grow
    lx1 += grow
    w = h
  }

  // Never zoom out past the full layer
  if (w > 1) {
    const c = (lx0 + lx1) / 2
    lx0 = c - 0.5
    lx1 = c + 0.5
    w = 1
  }
  if (h > 1) {
    const c = (ly0 + ly1) / 2
    ly0 = c - 0.5
    ly1 = c + 0.5
  }

  // Keep the window inside the layer so no empty edges appear
  if (lx0 < 0) {
    lx1 -= lx0
    lx0 = 0
  }
  if (lx1 > 1) {
    lx0 -= lx1 - 1
    lx1 = 1
  }
  if (ly0 < 0) {
    ly1 -= ly0
    ly0 = 0
  }
  if (ly1 > 1) {
    ly0 -= ly1 - 1
    ly1 = 1
  }
  lx0 = Math.max(0, lx0)
  ly0 = Math.max(0, ly0)

  // Keep the window on one bikini piece: shift it back inside the allowed image band
  if (activeBounds) {
    const toLayerY = (iy) => (iy - cropY) / visH
    if (activeBounds.minY != null) {
      const minL = toLayerY(activeBounds.minY)
      if (ly0 < minL) {
        const d = minL - ly0
        ly0 += d
        ly1 += d
      }
    }
    if (activeBounds.maxY != null) {
      const maxL = toLayerY(activeBounds.maxY)
      if (ly1 > maxL) {
        const d = ly1 - maxL
        ly0 -= d
        ly1 -= d
      }
    }
    if (ly0 < 0) {
      ly1 -= ly0
      ly0 = 0
    }
  }

  const scale = 1 / Math.max(0.05, lx1 - lx0)
  return {
    transformOrigin: '0 0',
    transform: 'translate(' + (-lx0 * scale * 100).toFixed(3) + '%, ' + (-ly0 * scale * 100).toFixed(3) + '%) scale(' + scale.toFixed(4) + ')',
  }
}

const textureCache = new Map()
let matteFinishTex = null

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

function getMatteFinishTexture() {
  if (matteFinishTex) return matteFinishTex
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, 64, 64)
  for (let y = 0; y < 64; y += 4) {
    for (let x = 0; x < 64; x += 4) {
      ctx.fillStyle = (x + y) % 8 === 0 ? 'rgba(30, 26, 24, 0.06)' : 'rgba(30, 26, 24, 0.02)'
      ctx.fillRect(x, y, 2, 2)
    }
  }
  const tex = Texture.from(canvas)
  tex.source.addressMode = 'repeat'
  matteFinishTex = tex
  return tex
}

function AccessoryOverlay({ piece, details = {}, embroidery = '', embroideryThread = 'offwhite', uid }) {
  const hardware = details.hardware || 'gold'
  const tieAccent = details.tieAccent || 'tips'
  const pocketZip = details.pocketZip || 'zip'
  const edge = details.edge || 'fringe'

  const metalGradId = `metal-${hardware === 'silver' ? 'silver' : 'gold'}-${uid}`
  const tipGradId = `metal-${hardware === 'silver' ? 'silver' : 'gold'}-${uid}`
  const shadowId = `acc-shadow-${uid}`

  const threadObj = embroideryThreads.find((t) => t.id === embroideryThread) || embroideryThreads[0]
  const stitchText = (embroidery || '').trim()

  // Pom-pom positions along canga top & bottom edges
  const pomCount = 21
  const pomXs = Array.from({ length: pomCount }, (_, i) => 196 + i * ((704 - 196) / (pomCount - 1)))

  return (
    <svg
      className="photo-customizer-overlay"
      viewBox="0 0 900 1200"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`metal-gold-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F8E3A3" />
          <stop offset="35%" stopColor="#D8AD54" />
          <stop offset="68%" stopColor="#A97B2C" />
          <stop offset="100%" stopColor="#F2D788" />
        </linearGradient>
        <linearGradient id={`metal-silver-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="32%" stopColor="#D6DCE2" />
          <stop offset="68%" stopColor="#8F98A3" />
          <stop offset="100%" stopColor="#ECEFF2" />
        </linearGradient>
        <linearGradient id={`cord-sand-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#DDD2BC" />
          <stop offset="50%" stopColor="#EFE7D6" />
          <stop offset="100%" stopColor="#C9B99F" />
        </linearGradient>
        <radialGradient id={`pom-cream-${uid}`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFFDF8" />
          <stop offset="65%" stopColor="#EFE7D8" />
          <stop offset="100%" stopColor="#D4C7B0" />
        </radialGradient>
        <pattern id={`stitch-${uid}`} patternUnits="userSpaceOnUse" width="3.2" height="3.2" patternTransform="rotate(38)">
          <rect width="3.2" height="3.2" fill={threadObj.hex} />
          <line x1="0" y1="0" x2="0" y2="3.2" stroke="rgba(255,255,255,0.55)" strokeWidth="0.9" />
          <line x1="1.6" y1="0" x2="1.6" y2="3.2" stroke="rgba(0,0,0,0.28)" strokeWidth="0.7" />
        </pattern>
        <filter id={`emb-${uid}`} x="-20%" y="-40%" width="140%" height="180%">
          <feDropShadow dx="0.4" dy="1.1" stdDeviation="0.7" floodColor="#1E1A18" floodOpacity="0.45" result="sh" />
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" result="n" />
          <feDisplacementMap in="sh" in2="n" scale="1.6" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id={shadowId} x="-35%" y="-35%" width="170%" height="170%">
          <feDropShadow dx="0" dy="3" stdDeviation="3.2" floodColor="#2B211C" floodOpacity="0.34" />
        </filter>
      </defs>

      {/* ==================== BIKINI ACCESSORIES ==================== */}
      {piece === 'bikini' && (
        <g>
          {/* Metallic hardware: center front clasp ring + top strap rings + hip tie sliders */}
          {hardware !== 'none' && (
            <g filter={`url(#${shadowId})`}>
              {/* Center front cup connector oval ring */}
              <ellipse
                cx="450"
                cy="521"
                rx="20"
                ry="13"
                fill="none"
                stroke={`url(#${metalGradId})`}
                strokeWidth="7.5"
              />
              <ellipse
                cx="450"
                cy="521"
                rx="20"
                ry="13"
                fill="none"
                stroke="rgba(255,255,255,0.45)"
                strokeWidth="1.5"
              />

              {/* Top triangle apex rings */}
              {[
                { x: 274, y: 233 },
                { x: 626, y: 233 },
              ].map((pt, i) => (
                <g key={i}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="11.5"
                    fill="none"
                    stroke={`url(#${metalGradId})`}
                    strokeWidth="5.5"
                  />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="11.5"
                    fill="none"
                    stroke="rgba(255,255,255,0.4)"
                    strokeWidth="1.2"
                  />
                </g>
              ))}

              {/* Hip tie slider rings beside both side bows */}
              {[
                { x: 175, y: 668 },
                { x: 725, y: 668 },
              ].map((pt, i) => (
                <g key={i}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="12"
                    fill="none"
                    stroke={`url(#${metalGradId})`}
                    strokeWidth="5.5"
                  />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="12"
                    fill="none"
                    stroke="rgba(255,255,255,0.42)"
                    strokeWidth="1.2"
                  />
                </g>
              ))}
            </g>
          )}

          {/* Tie ends: metal cord tips OR coastal Carioca beads */}
          {tieAccent === 'tips' && (
            <g filter={`url(#${shadowId})`}>
              {[
                { x: 112, y: 786, rot: 7 },
                { x: 174, y: 818, rot: -10 },
                { x: 727, y: 818, rot: 10 },
                { x: 788, y: 786, rot: -7 },
              ].map((t, i) => (
                <g key={i} transform={`translate(${t.x}, ${t.y}) rotate(${t.rot})`}>
                  <rect
                    x="-7"
                    y="-15"
                    width="14"
                    height="30"
                    rx="5"
                    fill={`url(#${tipGradId})`}
                    stroke="rgba(30, 26, 24,0.22)"
                    strokeWidth="1"
                  />
                  <rect x="-4" y="-12" width="3" height="24" rx="1.5" fill="rgba(255,255,255,0.48)" />
                  <line x1="-6" y1="-6" x2="6" y2="-6" stroke="rgba(30, 26, 24,0.25)" strokeWidth="1.2" />
                </g>
              ))}
            </g>
          )}

          {tieAccent === 'beads' && (
            <g filter={`url(#${shadowId})`}>
              {[
                { x: 113, y: 782, rot: 8 },
                { x: 174, y: 814, rot: -10 },
                { x: 726, y: 814, rot: 10 },
                { x: 787, y: 782, rot: -8 },
              ].map((t, i) => (
                <g key={i} transform={`translate(${t.x}, ${t.y}) rotate(${t.rot})`}>
                  {/* Coastal turquoise, terracotta, cream & gold spacer beads */}
                  <ellipse cx="0" cy="-14" rx="7.5" ry="5.5" fill="#2F7F95" stroke="#1E5768" strokeWidth="1" />
                  <ellipse cx="-2" cy="-15.5" rx="2.5" ry="1.5" fill="rgba(255,255,255,0.45)" />
                  <ellipse cx="0" cy="-4" rx="8.5" ry="6" fill="#D96B52" stroke="#9C4330" strokeWidth="1" />
                  <ellipse cx="-2.2" cy="-5.5" rx="2.6" ry="1.6" fill="rgba(255,255,255,0.4)" />
                  <ellipse cx="0" cy="6.5" rx="7.5" ry="5.5" fill="#f5efe4" stroke="#BEB19B" strokeWidth="1" />
                  <circle cx="0" cy="15.5" r="5" fill={`url(#${tipGradId})`} stroke="rgba(30, 26, 24,0.25)" strokeWidth="0.9" />
                </g>
              ))}
            </g>
          )}
        </g>
      )}

      {/* ==================== SUNGA ACCESSORIES ==================== */}
      {piece === 'sunga' && (
        <g>
          {/* Side detail: contrast piping along both side seams (never a zip) */}
          {details.sideDetail === 'piping' && (
            <g filter={`url(#${shadowId})`}>
              <path d="M 112 352 C 104 420, 96 500, 92 566" fill="none" stroke="#c0664a" strokeWidth="9" strokeLinecap="round" opacity="0.92" />
              <path d="M 788 352 C 796 420, 804 500, 808 566" fill="none" stroke="#c0664a" strokeWidth="9" strokeLinecap="round" opacity="0.92" />
            </g>
          )}
          {hardware !== 'none' && (
            <g filter={`url(#${shadowId})`}>
              {/* Two salt-resistant waistband grommets */}
              {[428, 472].map((cx, i) => (
                <g key={i}>
                  <circle cx={cx} cy="390" r="10.5" fill={`url(#${metalGradId})`} stroke="rgba(30, 26, 24,0.28)" strokeWidth="1.2" />
                  <circle cx={cx} cy="390" r="4.6" fill="#3B312B" />
                </g>
              ))}

              {/* Refined woven sand drawcord emerging from eyelets */}
              <path
                d="M 428 390 C 434 398, 444 401, 450 401 C 456 401, 466 398, 472 390"
                fill="none"
                stroke={`url(#cord-sand-${uid})`}
                strokeWidth="7"
                strokeLinecap="round"
              />
              {/* Neat bow loops */}
              <path
                d="M 450 401 C 424 388, 405 398, 412 412 C 419 424, 440 412, 450 403 C 460 412, 481 424, 488 412 C 495 398, 476 388, 450 401 Z"
                fill="none"
                stroke={`url(#cord-sand-${uid})`}
                strokeWidth="6.5"
                strokeLinejoin="round"
              />
              {/* Two hanging cord tails */}
              <path
                d="M 446 404 C 436 432, 424 456, 418 482"
                fill="none"
                stroke={`url(#cord-sand-${uid})`}
                strokeWidth="6.8"
                strokeLinecap="round"
              />
              <path
                d="M 454 404 C 464 432, 476 456, 482 482"
                fill="none"
                stroke={`url(#cord-sand-${uid})`}
                strokeWidth="6.8"
                strokeLinecap="round"
              />
              {/* Center knot */}
              <ellipse cx="450" cy="402" rx="9" ry="7.5" fill="#E8DFCE" stroke="#B7A88E" strokeWidth="1.2" />

              {/* Metallic aglets / cord tips */}
              {[
                { x: 416, y: 486, rot: 14 },
                { x: 484, y: 486, rot: -14 },
              ].map((t, i) => (
                <g key={i} transform={`translate(${t.x}, ${t.y}) rotate(${t.rot})`}>
                  <rect
                    x="-6.5"
                    y="-14"
                    width="13"
                    height="29"
                    rx="4.5"
                    fill={`url(#${metalGradId})`}
                    stroke="rgba(30, 26, 24,0.25)"
                    strokeWidth="1"
                  />
                  <rect x="-3.5" y="-11" width="2.8" height="23" rx="1.4" fill="rgba(255,255,255,0.5)" />
                </g>
              ))}

              {/* Subtle metallic hip bar logo plate on right waistband */}
              <g transform="translate(712, 386) rotate(-5)">
                <rect
                  x="-20"
                  y="-5.5"
                  width="40"
                  height="11"
                  rx="3.5"
                  fill={`url(#${metalGradId})`}
                  stroke="rgba(30, 26, 24,0.26)"
                  strokeWidth="1"
                />
                <rect x="-16" y="-3.2" width="32" height="2.2" rx="1" fill="rgba(255,255,255,0.45)" />
              </g>
            </g>
          )}
        </g>
      )}

      {/* ==================== SWIM SHORTS ACCESSORIES ==================== */}
      {piece === 'shorts' && (
        <g>
          {/* Metallic eyelets + aglets directly over the base drawstring ends */}
          {hardware !== 'none' && (
            <g filter={`url(#${shadowId})`}>
              {/* Waistband eyelets flanking the knot */}
              {[430, 470].map((cx, i) => (
                <g key={i}>
                  <circle cx={cx} cy="322" r="8.5" fill={`url(#${metalGradId})`} stroke="rgba(30, 26, 24,0.28)" strokeWidth="1" />
                  <circle cx={cx} cy="322" r="3.6" fill="#3B312B" />
                </g>
              ))}

              {/* Metallic aglets wrapped on both hanging drawstring tips */}
              {[
                { x: 403, y: 465, rot: 10 },
                { x: 493, y: 462, rot: -10 },
              ].map((t, i) => (
                <g key={i} transform={`translate(${t.x}, ${t.y}) rotate(${t.rot})`}>
                  <rect
                    x="-7"
                    y="-16"
                    width="14"
                    height="32"
                    rx="4.5"
                    fill={`url(#${metalGradId})`}
                    stroke="rgba(30, 26, 24,0.26)"
                    strokeWidth="1"
                  />
                  <rect x="-4" y="-13" width="3" height="26" rx="1.5" fill="rgba(255,255,255,0.52)" />
                  <line x1="-6" y1="-7" x2="6" y2="-7" stroke="rgba(30, 26, 24,0.28)" strokeWidth="1.2" />
                </g>
              ))}
            </g>
          )}

          {/* Side pocket detail: hidden zip OR classic drain eyelet */}
          {pocketZip === 'zip' && (
            <g filter={`url(#${shadowId})`}>
              {/* Concealed tonal zipper track along right pocket seam */}
              <path
                d="M 678 368 L 705 478"
                stroke="rgba(30, 26, 24,0.52)"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path
                d="M 678 368 L 705 478"
                stroke="rgba(245, 239, 228,0.68)"
                strokeWidth="2"
                strokeDasharray="3 4"
                strokeLinecap="round"
              />
              {/* Sleek zipper slider + pull tab */}
              <g transform="translate(682, 384) rotate(-14)">
                <rect
                  x="-5.5"
                  y="-7"
                  width="11"
                  height="13"
                  rx="3"
                  fill={`url(#${tipGradId})`}
                  stroke="rgba(30, 26, 24,0.3)"
                  strokeWidth="1"
                />
                <rect
                  x="-4.5"
                  y="4"
                  width="9"
                  height="22"
                  rx="4"
                  fill={`url(#${tipGradId})`}
                  stroke="rgba(30, 26, 24,0.3)"
                  strokeWidth="1"
                />
                <circle cx="0" cy="19" r="2" fill="rgba(30, 26, 24,0.35)" />
              </g>
            </g>
          )}

          {pocketZip === 'eyelet' && (
            <g filter={`url(#${shadowId})`}>
              {/* Classic stitched pocket seam + metallic water-drain eyelet */}
              <path
                d="M 678 368 L 705 478"
                stroke="rgba(30, 26, 24,0.22)"
                strokeWidth="2"
                strokeDasharray="5 4"
              />
              <circle
                cx="694"
                cy="468"
                r="13.5"
                fill="none"
                stroke="rgba(245, 239, 228,0.6)"
                strokeWidth="2.5"
                strokeDasharray="3 3"
              />
              <circle
                cx="694"
                cy="468"
                r="10.5"
                fill={`url(#${tipGradId})`}
                stroke="rgba(30, 26, 24,0.32)"
                strokeWidth="1.2"
              />
              <circle cx="694" cy="468" r="4.6" fill="#3B312B" />
            </g>
          )}
        </g>
      )}

      {/* ==================== CANGA EDGE ACCESSORIES ==================== */}
      {piece === 'canga' && (
        <g>
          {/* Pom-pom trim: cleanly masks base fringe and renders soft cotton pom-poms on top & bottom */}
          {edge === 'pompoms' && (
            <g>
              <rect x="160" y="96" width="580" height="53" fill="#f5efe4" />
              <rect x="160" y="1028" width="580" height="58" fill="#f5efe4" />
              {/* Woven trim band */}
              <rect x="184" y="143" width="532" height="7" rx="2" fill="#EFE8D9" stroke="rgba(30, 26, 24,0.14)" strokeWidth="1" />
              <rect x="184" y="1024" width="532" height="7" rx="2" fill="#EFE8D9" stroke="rgba(30, 26, 24,0.14)" strokeWidth="1" />
              <g filter={`url(#${shadowId})`}>
                {pomXs.map((cx, i) => (
                  <g key={i}>
                    <line x1={cx} y1="143" x2={cx} y2="134" stroke="#D8CCB7" strokeWidth="2.5" />
                    <circle cx={cx} cy="128" r="10.5" fill={`url(#pom-cream-${uid})`} stroke="rgba(30, 26, 24,0.14)" strokeWidth="1" />
                    <line x1={cx} y1="1031" x2={cx} y2="1040" stroke="#D8CCB7" strokeWidth="2.5" />
                    <circle cx={cx} cy="1047" r="10.5" fill={`url(#pom-cream-${uid})`} stroke="rgba(30, 26, 24,0.14)" strokeWidth="1" />
                  </g>
                ))}
              </g>
            </g>
          )}

          {/* Clean rolled hem: cleanly masks base fringe and draws double-stitched tailored hem */}
          {edge === 'hem' && (
            <g>
              <rect x="160" y="96" width="580" height="53" fill="#f5efe4" />
              <rect x="160" y="1028" width="580" height="58" fill="#f5efe4" />
              {/* Soft edge contact shadow */}
              <line x1="184" y1="149" x2="716" y2="149" stroke="rgba(30, 26, 24,0.18)" strokeWidth="2.5" />
              <line x1="184" y1="1028" x2="716" y2="1028" stroke="rgba(30, 26, 24,0.22)" strokeWidth="3" />
              {/* Double topstitching */}
              <line
                x1="188"
                y1="160"
                x2="712"
                y2="160"
                stroke="rgba(245, 239, 228,0.82)"
                strokeWidth="2.2"
                strokeDasharray="6 5"
              />
              <line
                x1="188"
                y1="1016"
                x2="712"
                y2="1016"
                stroke="rgba(245, 239, 228,0.82)"
                strokeWidth="2.2"
                strokeDasharray="6 5"
              />
            </g>
          )}
        </g>
      )}

      {/* ==================== LIVE EMBROIDERY STITCH ==================== */}
      {stitchText && (
        <g filter={`url(#emb-${uid})`}>
          {piece === 'bikini' && (
            <g transform="translate(312, 706) rotate(11)">
              <text
                x="0"
                y="4"
                textAnchor="middle"
                fill={`url(#stitch-${uid})`} stroke={threadObj.hex} strokeWidth="0.6" strokeOpacity="0.9" paintOrder="stroke" style={{ mixBlendMode: threadObj.id === 'offwhite' || threadObj.id === 'gold' ? 'normal' : 'multiply' }}
                fontFamily={/[°′″]/.test(stitchText) || /^[A-ZÀ-Ý.\s]{1,5}$/.test(stitchText) ? "'Cormorant Garamond', Georgia, serif" : "'Pinyon Script', 'Snell Roundhand', 'Cormorant Garamond', cursive"}
                fontStyle={/[°′″]/.test(stitchText) || /^[A-ZÀ-Ý.\s]{1,5}$/.test(stitchText) ? 'normal' : 'normal'}
                fontWeight="700"
                fontSize="20"
                letterSpacing="0.8"
              >
                {stitchText}
              </text>
            </g>
          )}
          {piece === 'sunga' && (
            <g transform="translate(646, 444) rotate(-4)">
              <text
                x="0"
                y="4"
                textAnchor="middle"
                fill={`url(#stitch-${uid})`} stroke={threadObj.hex} strokeWidth="0.6" strokeOpacity="0.9" paintOrder="stroke" style={{ mixBlendMode: threadObj.id === 'offwhite' || threadObj.id === 'gold' ? 'normal' : 'multiply' }}
                fontFamily={/[°′″]/.test(stitchText) || /^[A-ZÀ-Ý.\s]{1,5}$/.test(stitchText) ? "'Cormorant Garamond', Georgia, serif" : "'Pinyon Script', 'Snell Roundhand', 'Cormorant Garamond', cursive"}
                fontStyle={/[°′″]/.test(stitchText) || /^[A-ZÀ-Ý.\s]{1,5}$/.test(stitchText) ? 'normal' : 'normal'}
                fontWeight="700"
                fontSize="20"
                letterSpacing="0.8"
              >
                {stitchText}
              </text>
            </g>
          )}
          {piece === 'shorts' && (
            <g transform="translate(606, 442)">
              <text
                x="0"
                y="4"
                textAnchor="middle"
                fill={`url(#stitch-${uid})`} stroke={threadObj.hex} strokeWidth="0.6" strokeOpacity="0.9" paintOrder="stroke" style={{ mixBlendMode: threadObj.id === 'offwhite' || threadObj.id === 'gold' ? 'normal' : 'multiply' }}
                fontFamily={/[°′″]/.test(stitchText) || /^[A-ZÀ-Ý.\s]{1,5}$/.test(stitchText) ? "'Cormorant Garamond', Georgia, serif" : "'Pinyon Script', 'Snell Roundhand', 'Cormorant Garamond', cursive"}
                fontStyle={/[°′″]/.test(stitchText) || /^[A-ZÀ-Ý.\s]{1,5}$/.test(stitchText) ? 'normal' : 'normal'}
                fontWeight="700"
                fontSize="20"
                letterSpacing="0.8"
              >
                {stitchText}
              </text>
            </g>
          )}
          {piece === 'canga' && (
            <g transform="translate(602, 976)">
              <text
                x="0"
                y="4"
                textAnchor="middle"
                fill={`url(#stitch-${uid})`} stroke={threadObj.hex} strokeWidth="0.6" strokeOpacity="0.9" paintOrder="stroke" style={{ mixBlendMode: threadObj.id === 'offwhite' || threadObj.id === 'gold' ? 'normal' : 'multiply' }}
                fontFamily={/[°′″]/.test(stitchText) || /^[A-ZÀ-Ý.\s]{1,5}$/.test(stitchText) ? "'Cormorant Garamond', Georgia, serif" : "'Pinyon Script', 'Snell Roundhand', 'Cormorant Garamond', cursive"}
                fontStyle={/[°′″]/.test(stitchText) || /^[A-ZÀ-Ý.\s]{1,5}$/.test(stitchText) ? 'normal' : 'normal'}
                fontWeight="700"
                fontSize="22"
                letterSpacing="0.8"
              >
                {stitchText}
              </text>
            </g>
          )}
        </g>
      )}
    </svg>
  )
}

export default function PhotoCustomizer({
  d,
  compact = false,
  zoomed = false,
  focusGroup = null,
  showZoomToggle = false,
  onToggleZoom,
}) {
  const hostRef = useRef(null)
  const stageRef = useRef(null)
  const [stageAspect, setStageAspect] = useState(IMAGE_ASPECT)
  const appRef = useRef(null)
  const renderSeq = useRef(0)
  const uid = useId().replace(/:/g, '')
  const [ready, setReady] = useState(false)
  const [fallback, setFallback] = useState(false)

  const piece = d.piece || 'bikini'
  const printId = d.print || 'calcadao'

  const pieceObj = pieces.find((p) => p.id === piece) || pieces[0]
  const printObj = prints.find((p) => p.id === printId) || prints[0]

  const { t } = useI18n()
  const pv = t.stepper.preview
  const pieceZooms = ZOOM_TARGETS[piece] || ZOOM_TARGETS.bikini
  const activeZoomKey = focusGroup && pieceZooms[focusGroup] ? focusGroup : 'default'
  const activeZoom = pieceZooms[activeZoomKey]
  const activeZoomLabel = pv.zoomLabels[`${piece}_${activeZoomKey}`] || activeZoom.label
  const printSubtitle = t.home.prints.printMeta[printObj.id]?.subtitle || printObj.en

  // Track the stage aspect so image-space frames stay correct on square mobile stages
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const update = () => {
      const r = el.getBoundingClientRect()
      if (r.width > 0 && r.height > 0) setStageAspect(r.width / r.height)
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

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

  // Rebuild / update the PixiJS scene whenever piece or print changes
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
      const patUrl = printObj.image

      const [baseTex, maskTex, shadeTex, specTex, dispTex, patTex] = await Promise.all([
        loadTexture(baseUrl),
        loadTexture(maskUrl),
        loadTexture(shadeUrl),
        loadTexture(specUrl),
        loadTexture(dispUrl),
        loadTexture(patUrl),
      ])

      if (seq !== renderSeq.current || !appRef.current) return

      app.stage.removeChildren()

      // 1. Studio base photo
      const baseSprite = new Sprite(baseTex)
      baseSprite.width = STAGE_W
      baseSprite.height = STAGE_H
      app.stage.addChild(baseSprite)

      // 2. Garment-only alpha mask
      const maskSprite = new Sprite(maskTex)
      maskSprite.width = STAGE_W
      maskSprite.height = STAGE_H
      app.stage.addChild(maskSprite)

      // 3. Fold displacement sprite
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

      // 4a. Original-palette Rio pattern at fixed signature scale
      const patternLayer = new Container()
      patternLayer.filters = [dispFilter]

      patTex.source.addressMode = 'repeat'
      const tileScale = SIGNATURE_SCALE[piece] || 0.4
      const tiling = new TilingSprite({
        texture: patTex,
        width: STAGE_W,
        height: STAGE_H,
      })
      tiling.tileScale.set(tileScale, tileScale)
      patternLayer.addChild(tiling)

      // 4b. Subtle matte Lycra / cotton micro-grain
      const finishTiling = new TilingSprite({
        texture: getMatteFinishTexture(),
        width: STAGE_W,
        height: STAGE_H,
      })
      finishTiling.blendMode = 'multiply'
      finishTiling.alpha = 0.24
      patternLayer.addChild(finishTiling)

      garmentGroup.addChild(patternLayer)

      // 4c. Photographic garment fold shading
      const shadeSprite = new Sprite(shadeTex)
      shadeSprite.width = STAGE_W
      shadeSprite.height = STAGE_H
      shadeSprite.blendMode = 'multiply'
      shadeSprite.alpha = 0.94
      garmentGroup.addChild(shadeSprite)

      // 4d. Soft matte specular highlights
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
  }, [ready, piece, printId, printObj])

  let zoomLayerStyle
  if (activeZoom.frame) {
    zoomLayerStyle = zoomed
      ? frameTransform(activeZoom.frame, stageAspect, activeZoom)
      : { transformOrigin: '0 0', transform: 'translate(0%, 0%) scale(1)' }
  } else {
    zoomLayerStyle = {
      transformOrigin: activeZoom.origin,
      transform: 'scale(' + (zoomed ? activeZoom.scale : 1) + ')',
    }
  }

  const caption = `${pieceObj.pt} · ${printObj.pt}`

  return (
    <div
      className={`photo-customizer${compact ? ' is-compact' : ''}${zoomed ? ' is-zoomed' : ''}`}
      role="img"
      aria-label={`${pv.ariaPrefix}: ${caption}`}
    >
      <div className="photo-customizer-stage" ref={stageRef}>
        <div className="photo-customizer-zoom-layer" style={zoomLayerStyle}>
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
          <AccessoryOverlay
            piece={piece}
            details={d.details}
            embroidery={d.embroidery}
            embroideryThread={d.embroideryThread}
            uid={uid}
          />
        </div>

        {showZoomToggle && (
          <div className="photo-customizer-zoom-hud">
            {zoomed && (
              <span className="photo-customizer-zoom-badge">
                <span className="zoom-dot" aria-hidden="true" />
                {activeZoomLabel}
              </span>
            )}
            {onToggleZoom && (
              <button
                type="button"
                className="photo-customizer-zoom-toggle"
                onClick={onToggleZoom}
              >
                {zoomed ? pv.zoomFullView : pv.zoomIn}
              </button>
            )}
          </div>
        )}
      </div>

      {!compact && (
        <div className="photo-customizer-meta">
          <span className="photo-customizer-vibe">
            <span lang="pt-BR">{printObj.pt}</span>
            <span className="photo-customizer-tag"> · {printSubtitle}</span>
          </span>
          <span className="photo-customizer-finish">
            {zoomed ? pv.metaZoomed : pv.metaOriginal}
          </span>
        </div>
      )}
    </div>
  )
}
