import * as THREE from 'three'
import { buildThickSurface, buildBow, lerp, smoothstep, tubeCurve } from './cloth'

function ringMesh(radius, tubeR, mat) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(radius, tubeR, 12, 24), mat)
  m.castShadow = true
  m.receiveShadow = true
  return m
}

function sliderMesh(mat) {
  const g = new THREE.Group()
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.044, 0.016), mat)
  frame.castShadow = true
  g.add(frame)
  return g
}

/**
 * Builds a single contoured 3D bikini cup on the invisible bust form.
 * side: -1 (left) or +1 (right)
 */
function buildTriangleCup(side, opts = {}) {
  const {
    cx = 0.36,
    baseY = -0.22,
    height = 0.56,
    halfW = 0.31,
    bustDepth = 0.25,
    baseZ = 0.36,
    ruched = false,
  } = opts

  const evalCup = (u, v) => {
    // u in [0, 1] across cup width (-1..+1), v in [0, 1] from bottom base to top apex
    const uu = u * 2 - 1 // -1 (inner edge) .. +1 (outer edge)
    // Triangle narrows smoothly toward apex (with a tiny flat top width so strap attaches cleanly)
    const widthAtV = lerp(halfW, 0.032, Math.pow(v, 0.92))
    // Slight inward lean of apex toward neck
    const apexShift = -0.05 * v
    const localX = uu * widthAtV + apexShift
    const x = side * (cx + localX)

    // Soft curved bottom edge (gentle smile curve hugging underbust)
    const bottomCurve = 0.03 * (1 - uu * uu)
    const y = baseY + bottomCurve * (1 - v) + v * height

    // Natural 3D bust dome + ribcage wraparound curvature
    const ribWrap = -0.18 * Math.pow(x, 2)
    // Dome peaks around v = 0.36, uu = 0
    const domeU = Math.cos(uu * Math.PI * 0.5)
    const domeV = Math.sin(Math.pow(v, 0.78) * Math.PI)
    const dome = bustDepth * domeU * domeV

    // Realistic soft fabric pleats/gathers radiating up from the underbust string channel
    const gather = (ruched ? 0.018 : 0.013) * Math.sin(uu * Math.PI * 6) * Math.pow(1 - v, 1.35)
      + 0.005 * Math.cos(uu * Math.PI * 3) * Math.sin(v * Math.PI)
    const z = baseZ + ribWrap + dome + gather

    return [x, y, z]
  }

  const surf = buildThickSurface(26, 24, evalCup, {
    thickness: 0.018,
    closedU: false,
    closedV: false,
    flipNormals: side < 0,
    openEdges: { u0: true, u1: true, v0: true, v1: true },
  })

  return {
    outerGeo: surf.outerGeo,
    innerGeo: surf.innerGeo,
    apex: evalCup(0.5, 0.98),
    innerBase: evalCup(0.02, 0.03),
    outerBase: evalCup(0.98, 0.03),
    midBase: evalCup(0.5, 0.03),
  }
}

/**
 * Builds a contoured full-wrap bikini top (bandeau, halter, structured, or ruched).
 */
export function buildBikiniTop(style, details = {}, mat, liningMat, hwMat) {
  const group = new THREE.Group()
  const ties = details.ties || 'self'
  const hasMetal = details.hardware && details.hardware !== 'none'
  const accentMat = hasMetal ? hwMat : mat

  const addSurf = (surf) => {
    const o = new THREE.Mesh(surf.outerGeo, mat)
    o.castShadow = true
    o.receiveShadow = true
    const inn = new THREE.Mesh(surf.innerGeo, liningMat)
    inn.castShadow = true
    inn.receiveShadow = true
    group.add(o, inn)
  }

  if (style === 'triangle') {
    const left = buildTriangleCup(-1)
    const right = buildTriangleCup(1)
    addSurf(left)
    addSurf(right)

    // Continuous underbust tie string passing through BOTH cups and tying in a back bow
    const bandY = -0.205
    const bandPts = [
      [-0.08, bandY, -0.34],
      [-0.45, bandY, -0.30],
      [-0.70, bandY, -0.05],
      left.outerBase,
      left.midBase,
      left.innerBase,
      [0, bandY + 0.015, 0.37],
      right.innerBase,
      right.midBase,
      right.outerBase,
      [0.70, bandY, -0.05],
      [0.45, bandY, -0.30],
      [0.08, bandY, -0.34],
    ]
    group.add(tubeCurve(bandPts, 0.015, mat, 64, 10))
    // Cute back bow on the underbust band
    group.add(buildBow([0, bandY, -0.35], [0, 0, -1], [1, 0, 0], mat, 0.95, 0.013))

    // Neck halter straps attached directly to each cup's exact apex
    for (const [side, cup] of [[-1, left], [1, right]]) {
      const a = cup.apex
      const strapPts = [
        [a[0], a[1] - 0.015, a[2]],
        [a[0] * 0.88, a[1] + 0.13, a[2] - 0.05],
        [side * 0.21, a[1] + 0.25, -0.02],
        [side * 0.13, a[1] + 0.26, -0.17],
        [side * 0.02, a[1] + 0.22, -0.22],
      ]
      group.add(tubeCurve(strapPts, 0.014, mat, 28, 8))

      if (ties === 'rings') {
        const rg = ringMesh(0.036, 0.009, accentMat)
        rg.position.set(a[0], a[1] + 0.01, a[2] + 0.005)
        group.add(rg)
      } else if (ties === 'sliders') {
        const sl = sliderMesh(accentMat)
        sl.position.set(a[0] * 0.93, a[1] + 0.15, a[2] - 0.05)
        sl.rotation.x = -0.35
        group.add(sl)
      }
    }

    // Back neck tie bow
    group.add(buildBow([0, left.apex[1] + 0.21, -0.23], [0, 0.05, -1], [1, 0, 0], mat, 0.62, 0.011))

    if (ties === 'rings') {
      const centerRing = ringMesh(0.042, 0.011, accentMat)
      centerRing.position.set(0, bandY + 0.015, 0.375)
      group.add(centerRing)
    }

    return group
  }

  if (style === 'bandeau') {
    // Contoured strapless sweetheart bandeau wrap around bust with center cinch
    const nu = 64
    const nv = 22
    const evalBandeau = (u, v) => {
      // u in [0, 1] wraps from center-back (-PI) around right, center-front (0), left, back to +PI
      const theta = -Math.PI + u * Math.PI * 2
      const s = Math.sin(theta)
      const c = Math.cos(theta) // +1 at center front, -1 at center back
      const frontMask = smoothstep(-0.15, 0.65, c)
      const centerMask = Math.exp(-Math.pow(theta / 0.26, 2))

      // Ribcage oval + sculpted dual bust fullness in front
      const rx = 0.70
      const rz = 0.42
      const bustL = Math.exp(-Math.pow((theta + 0.56) / 0.46, 2))
      const bustR = Math.exp(-Math.pow((theta - 0.56) / 0.46, 2))
      const bustBump = 0.165 * (bustL + bustR) * Math.sin(v * Math.PI)
      // Subtle center cinch indentation
      const centerPinch = -0.045 * centerMask * (0.4 + 0.6 * Math.sin(v * Math.PI))
      // Soft horizontal gathers near center front
      const gather = 0.008 * Math.sin(v * Math.PI * 6) * centerMask

      const rX = rx + (bustBump * 0.25)
      const rZ = rz + bustBump + centerPinch + gather

      const x = rX * s
      const z = rZ * c

      // Band height: wider over bust, sweet center dip, sleeker band in back
      const halfH = lerp(0.11, 0.22, frontMask) - 0.055 * centerMask
      const vv = v * 2 - 1 // -1 bottom .. +1 top
      const sweetheartDip = -0.035 * centerMask * smoothstep(0.2, 1.0, v)
      const y = vv * halfH + sweetheartDip + 0.02 * frontMask

      return [x, y, z]
    }

    addSurf(buildThickSurface(nu, nv, evalBandeau, {
      thickness: 0.02,
      closedU: true,
      closedV: false,
      flipNormals: false,
      openEdges: { u0: false, u1: false, v0: true, v1: true },
    }))

    // Center accent: ring or soft fabric cinch wrap
    if (ties === 'rings') {
      const rg = ringMesh(0.052, 0.013, accentMat)
      rg.position.set(0, 0.01, 0.40)
      group.add(rg)
    } else {
      // Soft center fabric wrap band
      const wrap = tubeCurve([
        [0, -0.155, 0.375],
        [0, -0.05, 0.405],
        [0, 0.05, 0.405],
        [0, 0.145, 0.37],
      ], 0.022, mat, 16, 10)
      group.add(wrap)
    }

    return group
  }

  if (style === 'halter') {
    // Sleek Brazilian "frente única" halter: sculpted high-swept cups + fitted underbust band + wide neck straps
    const evalHalterBand = (u, v) => {
      const theta = -Math.PI + u * Math.PI * 2
      const s = Math.sin(theta)
      const c = Math.cos(theta)
      const x = 0.69 * s
      const z = 0.41 * c
      const y = -0.23 + v * 0.105
      return [x, y, z]
    }
    addSurf(buildThickSurface(56, 10, evalHalterBand, {
      thickness: 0.018,
      closedU: true,
      closedV: false,
      flipNormals: false,
      openEdges: { u0: false, u1: false, v0: true, v1: true },
    }))

    // Two sculpted high-neck swept halter cups merging cleanly into neck straps
    for (const side of [-1, 1]) {
      const evalHalterCup = (u, v) => {
        const uu = u * 2 - 1 // -1 inner .. +1 outer
        const halfW = lerp(0.32, 0.075, Math.pow(v, 0.85))
        // Curves inward toward neck as v -> 1
        const centerX = lerp(0.35, 0.16, Math.pow(v, 1.1))
        const x = side * (centerX + uu * halfW)
        const y = -0.18 + v * 0.64

        const ribWrap = -0.20 * x * x
        const domeU = Math.cos(uu * Math.PI * 0.5)
        const domeV = Math.sin(Math.pow(v, 0.72) * Math.PI)
        const dome = 0.26 * domeU * domeV
        const z = 0.37 + ribWrap + dome - 0.18 * Math.pow(v, 2.2)

        return [x, y, z]
      }

      const cup = buildThickSurface(26, 26, evalHalterCup, {
        thickness: 0.018,
        closedU: false,
        closedV: false,
        flipNormals: side < 0,
        openEdges: { u0: true, u1: true, v0: true, v1: true },
      })
      addSurf(cup)

      // Continuous wide fabric halter strap flowing from cup top behind the neck
      const topL = evalHalterCup(0.15, 0.99)
      const topR = evalHalterCup(0.85, 0.99)
      const mid = [(topL[0] + topR[0]) * 0.5, (topL[1] + topR[1]) * 0.5, (topL[2] + topR[2]) * 0.5]
      group.add(tubeCurve([
        [mid[0], mid[1] - 0.01, mid[2]],
        [side * 0.15, mid[1] + 0.14, mid[2] - 0.08],
        [side * 0.12, mid[1] + 0.19, -0.22],
        [side * 0.01, mid[1] + 0.15, -0.28],
      ], 0.022, mat, 22, 10))
    }

    if (ties === 'rings') {
      const rg = ringMesh(0.044, 0.011, accentMat)
      rg.position.set(0, -0.15, 0.415)
      group.add(rg)
    }

    return group
  }

  // 'structured' (Estruturado - demi/underwire) or 'ruched' (Franzido - gathered sweetheart)
  const isRuched = style === 'ruched'

  // Fitted back/side wings wrapping around ribcage
  const evalWings = (u, v) => {
    const theta = -Math.PI + u * Math.PI * 2
    const s = Math.sin(theta)
    const c = Math.cos(theta)
    const frontCut = smoothstep(-0.2, 0.55, c)
    const x = 0.69 * s
    const z = 0.41 * c
    const h = lerp(0.11, 0.14, frontCut)
    const y = -0.22 + v * h
    return [x, y, z]
  }
  addSurf(buildThickSurface(56, 10, evalWings, {
    thickness: 0.018,
    closedU: true,
    closedV: false,
    flipNormals: true,
    openEdges: { u0: false, u1: false, v0: true, v1: true },
  }))

  // Two sculpted demi/sweetheart cups
  for (const side of [-1, 1]) {
    const evalCup = (u, v) => {
      const uu = u * 2 - 1 // -1 inner .. +1 outer
      // Rounded demi-cup silhouette: narrower at bottom underwire, fuller at mid-bust, curved top rim
      const widthEnv = 0.28 + 0.08 * Math.sin(v * Math.PI * 0.85) - 0.04 * v
      const x = side * (0.345 + uu * widthEnv)

      // Curved underwire bottom & sweetheart top edge
      const underwireCurve = 0.065 * uu * uu
      const topCurve = isRuched
        ? 0.045 * Math.sin(u * Math.PI) - 0.03 * (1 - u)
        : 0.035 * Math.sin(u * Math.PI)
      const yBot = -0.20 + underwireCurve
      const yTop = 0.25 + topCurve
      const y = lerp(yBot, yTop, v)

      const ribWrap = -0.19 * x * x
      const domeU = Math.cos(uu * Math.PI * 0.48)
      const domeV = Math.sin(Math.pow(v, 0.85) * Math.PI * 0.92 + 0.08)
      const dome = 0.255 * domeU * domeV

      // Ruched diagonal/horizontal ripples for 'ruched' style
      const ruche = isRuched
        ? 0.020 * Math.sin(v * Math.PI * 9 + uu * 1.5) * Math.sin(u * Math.PI)
        : 0

      const z = 0.37 + ribWrap + dome + ruche
      return [x, y, z]
    }

    const cup = buildThickSurface(26, 24, evalCup, {
      thickness: 0.019,
      closedU: false,
      closedV: false,
      flipNormals: side < 0,
      openEdges: { u0: true, u1: true, v0: true, v1: true },
    })
    addSurf(cup)

    // Crisp underwire seam piping for 'structured'
    if (!isRuched) {
      const wirePts = []
      for (let k = 0; k <= 12; k++) {
        const p = evalCup(k / 12, 0.02)
        wirePts.push([p[0], p[1], p[2] + 0.008])
      }
      group.add(tubeCurve(wirePts, 0.011, mat, 20, 8))
    }

    // Over-the-shoulder straps anchored directly to upper outer cup edge and curving to back band
    const anchor = evalCup(0.62, 0.98)
    const strapPts = [
      [anchor[0], anchor[1] - 0.015, anchor[2]],
      [anchor[0] * 0.98, anchor[1] + 0.22, anchor[2] - 0.08],
      [anchor[0] * 0.92, anchor[1] + 0.34, -0.06],
      [anchor[0] * 0.88, anchor[1] + 0.16, -0.32],
      [side * 0.40, -0.14, -0.34],
    ]
    group.add(tubeCurve(strapPts, isRuched ? 0.013 : 0.017, mat, 32, 8))

    if (ties === 'sliders') {
      const sl = sliderMesh(accentMat)
      sl.position.set(anchor[0] * 0.98, anchor[1] + 0.18, anchor[2] - 0.06)
      sl.rotation.x = -0.3
      group.add(sl)
    } else if (ties === 'rings') {
      const rg = ringMesh(0.032, 0.008, accentMat)
      rg.position.set(anchor[0], anchor[1] + 0.01, anchor[2] + 0.005)
      group.add(rg)
    }
  }

  // Center bridge detail
  if (isRuched) {
    group.add(buildBow([0, -0.06, 0.41], [0, 0, 1], [1, 0, 0], mat, 0.65, 0.011))
  } else if (ties === 'rings') {
    const rg = ringMesh(0.04, 0.01, accentMat)
    rg.position.set(0, -0.08, 0.41)
    group.add(rg)
  }

  return group
}
