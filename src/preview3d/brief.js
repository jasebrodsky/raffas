import * as THREE from 'three'
import { buildThickSurface, lerp, smoothstep } from './cloth'

/**
 * Photorealistic 3D fitted brief builder for men's Brazilian sungas and women's bikini bottoms.
 *
 * Designed like a ghost-mannequin swimwear product render:
 * - Full anatomical 3D body volume (rounded front pelvis/pouch, sculpted hip wrap, shaped glute seat)
 *   so the side view has real garment depth — never a flat 2D cut-out.
 * - Distinct solid upper hip side panels + crisp concave curved leg openings with stitched elastic binding.
 * - Recessed interior shadow liner inside the lower cavity so looking into the leg opening from the side
 *   shows deep shaded interior fabric rather than a bright background diamond hole punched through.
 * - Soft organic stretch folds and subtle stitched waistband/leg-binding channels.
 */
export function buildBriefMesh(kind, cut = {}, details = {}, opts = {}) {
  const isSunga = kind === 'sunga'
  const nu = opts.nu ?? 48
  const nv = opts.nv ?? 60

  let yTopFront = 0.30
  let yTopBack = 0.34
  let yCrotch = -0.56
  let rxWaist = 0.78
  let rxHip = 0.82
  let rzFront = 0.30
  let rzBack = 0.36
  let pouchBoost = 0.045
  let seatBoost = 0.095
  let sideFrac = 0.22
  let wCrotch = 0.14
  let frontCutPow = 1.72
  let backCutPow = 1.32
  let sideRiseDip = 0.0
  let centerFrontDip = 0.055
  let waistBandDepth = 0.085
  let waistBandPuff = 0.014

  if (isSunga) {
    const rise = cut.rise || 'mid'
    const riseShift = rise === 'high' ? 0.13 : rise === 'low' ? -0.10 : 0.0
    yTopFront = 0.44 + riseShift
    yTopBack = 0.48 + riseShift
    yCrotch = -0.58
    rxWaist = 0.77
    rxHip = 0.80
    rzFront = 0.35
    rzBack = 0.39
    pouchBoost = 0.085 // athletic sculpted men's front contour
    seatBoost = 0.11   // full rounded athletic seat
    sideFrac = rise === 'high' ? 0.50 : rise === 'low' ? 0.34 : 0.43
    wCrotch = 0.22
    frontCutPow = 1.52
    backCutPow = 1.12
    centerFrontDip = 0.016
    waistBandDepth = 0.115
    waistBandPuff = 0.018
  } else {
    const style = cut.bottom || 'classic'
    if (style === 'tie') {
      yTopFront = 0.25
      yTopBack = 0.29
      yCrotch = -0.54
      rxWaist = 0.78
      rxHip = 0.81
      rzFront = 0.28
      rzBack = 0.34
      pouchBoost = 0.038
      seatBoost = 0.085
      sideFrac = 0.09
      wCrotch = 0.125
      frontCutPow = 1.92
      backCutPow = 1.50
      centerFrontDip = 0.068
      waistBandDepth = 0.065
      waistBandPuff = 0.011
    } else if (style === 'highcut') {
      yTopFront = 0.26
      yTopBack = 0.31
      yCrotch = -0.55
      rxWaist = 0.76
      rxHip = 0.80
      rzFront = 0.29
      rzBack = 0.35
      pouchBoost = 0.042
      seatBoost = 0.09
      sideFrac = 0.155
      wCrotch = 0.125
      frontCutPow = 2.20
      backCutPow = 1.62
      sideRiseDip = 0.155
      centerFrontDip = 0.068
      waistBandDepth = 0.075
      waistBandPuff = 0.012
    } else if (style === 'cheeky') {
      yTopFront = 0.27
      yTopBack = 0.31
      yCrotch = -0.54
      rxWaist = 0.77
      rxHip = 0.80
      rzFront = 0.29
      rzBack = 0.35
      pouchBoost = 0.04
      seatBoost = 0.095
      sideFrac = 0.165
      wCrotch = 0.115
      frontCutPow = 1.82
      backCutPow = 2.30
      centerFrontDip = 0.055
      waistBandDepth = 0.075
    } else if (style === 'full') {
      yTopFront = 0.42
      yTopBack = 0.46
      yCrotch = -0.56
      rxWaist = 0.78
      rxHip = 0.83
      rzFront = 0.32
      rzBack = 0.38
      pouchBoost = 0.045
      seatBoost = 0.105
      sideFrac = 0.36
      wCrotch = 0.165
      frontCutPow = 1.40
      backCutPow = 0.96
      centerFrontDip = 0.028
      waistBandDepth = 0.095
      waistBandPuff = 0.015
    } else {
      // classic
      yTopFront = 0.30
      yTopBack = 0.34
      yCrotch = -0.55
      rxWaist = 0.78
      rxHip = 0.82
      rzFront = 0.30
      rzBack = 0.36
      pouchBoost = 0.042
      seatBoost = 0.095
      sideFrac = 0.22
      wCrotch = 0.135
      frontCutPow = 1.72
      backCutPow = 1.30
      centerFrontDip = 0.055
      waistBandDepth = 0.082
    }
  }

  const cov = details.coverage || 'classic'
  if (cov === 'less') {
    backCutPow += 0.34
    wCrotch *= 0.9
  } else if (cov === 'more') {
    backCutPow = Math.max(0.84, backCutPow - 0.30)
    wCrotch *= 1.12
  }

  const sLeg = 1 - sideFrac
  const ySideTop = (yTopFront + yTopBack) * 0.5 + sideRiseDip
  const yProgFn = (s) => lerp(1 - Math.cos(s * Math.PI * 0.5), Math.pow(s, 1.16), smoothstep(0.0, 0.36, s))

  const evalPoint = (u01, v01) => {
    const u = u01 * 2 - 1 // -1 (left) .. +1 (right)
    const v = v01 * 2 - 1 // -1 (back waist) .. 0 (crotch) .. +1 (front waist)
    const s = Math.abs(v)
    const absU = Math.abs(u)
    const isFront = v >= 0
    const sign = isFront ? 1 : -1

    const yProg = yProgFn(s)
    const yTopCenter = isFront ? yTopFront : yTopBack
    const waistContour = (isFront ? -centerFrontDip * (1 - u * u) : -0.014 * (1 - u * u))
      + sideRiseDip * Math.pow(absU, 2.0)
    const yTop = yTopCenter + waistContour

    // Natural hip wrap: slightly fuller at mid-hip, sleek at waist
    const hipCurve = Math.sin(smoothstep(0.25, 1.0, s) * Math.PI) * 0.022
    const rx = lerp(rxHip, rxWaist, smoothstep(0.55, 1.0, s)) + hipCurve

    // Full anatomical 3D depth: rounded front pelvis/pouch + sculpted rounded seat
    const sDepth = Math.pow(Math.sin(s * Math.PI * 0.5), 0.72)
    const frontPouch = pouchBoost * Math.sin(Math.pow(s, 0.82) * Math.PI) * Math.exp(-Math.pow(u / 0.58, 2))
    const seatShape = seatBoost * Math.sin(Math.pow(s, 0.80) * Math.PI) * (0.62 + 0.38 * Math.cos(u * Math.PI * 0.82))
    // Subtle natural center-back glute seam contour
    const backSeam = !isFront ? -0.016 * Math.exp(-Math.pow(u / 0.13, 2)) * Math.sin(s * Math.PI) : 0

    // Stitched waistband puff + subtle seam line
    const distFromTop = 1 - s
    const bandPuff = waistBandPuff * Math.sin(Math.min(1, distFromTop / waistBandDepth) * Math.PI) * (distFromTop < waistBandDepth ? 1 : 0)
    const bandGroove = -0.006 * Math.exp(-Math.pow((distFromTop - waistBandDepth) / 0.018, 2))

    // Elastic leg-opening binding bead near |u| -> 1 in the leg cutout zone
    const legRimPuff = s < sLeg ? 0.007 * Math.exp(-Math.pow((1 - absU) / 0.055, 2)) * smoothstep(0.05, 0.25, s) : 0

    // Subtle organic stretch folds radiating near hip/waist & side ties
    const stretchFold = (0.005 * Math.sin(s * Math.PI * 7 + absU * 2.2) + 0.003 * Math.cos(u * Math.PI * 5))
      * Math.sin(s * Math.PI) * (0.35 + 0.65 * absU)

    const rzCenter = (isFront ? rzFront * sDepth + frontPouch : rzBack * sDepth + seatShape + backSeam)
      + bandPuff + bandGroove + legRimPuff + stretchFold

    let x, y, z
    if (s >= sLeg) {
      // Solid hip side-panel zone: full 3D wrap around the hips meeting cleanly at z = 0
      const theta = u * Math.PI * 0.5
      x = (rx + bandPuff * 0.5) * Math.sin(theta)
      z = sign * rzCenter * Math.cos(theta)
      const yBlendTop = lerp(yTop, ySideTop, Math.pow(absU, 2.1))
      y = lerp(yCrotch, yBlendTop, yProg)
    } else {
      // Concave leg-cutout zone: sweeps cleanly around the thigh with real 3D front & back volume
      const t = s / Math.max(0.001, sLeg)
      const cutPow = isFront ? frontCutPow : backCutPow
      const pX = smoothstep(0, 1, Math.pow(t, cutPow * 0.88))

      const xFull = rx * Math.sin(u * Math.PI * 0.5)
      const xCrotch = u * wCrotch
      x = lerp(xCrotch, xFull, pX)

      // Natural leg opening contour: curves gently around the front/back thigh (moderate opening, never gaping)
      const angSpan = Math.PI * 0.5 * lerp(0.55, 1.0, Math.pow(t, 0.65))
      z = sign * rzCenter * Math.cos(u * angSpan)

      const yLegTop = lerp(yCrotch, ySideTop, yProgFn(sLeg))
      const yCenter = lerp(yCrotch, yTopCenter - (isFront ? centerFrontDip : 0.014), yProg)
      const yEdge = lerp(yCrotch + 0.018, yLegTop, Math.pow(t, 0.78))
      y = lerp(yCenter, yEdge, Math.pow(absU, 1.65))
    }

    return [x, y, z]
  }

  const surf = buildThickSurface(nu, nv, evalPoint, {
    thickness: isSunga ? 0.022 : 0.018,
    closedU: false,
    closedV: false,
    flipNormals: false,
    openEdges: { u0: true, u1: true, v0: true, v1: true },
  })

  // Recessed interior shadow liner inside the lower leg cavity:
  // Blocks bright background from punching a diamond hole through the side view while preserving
  // the crisp outer leg-opening silhouette, rounded hemmed rim, and open waist interior!
  const yLegTop = lerp(yCrotch, ySideTop, yProgFn(sLeg))
  const linerMidY = lerp(yCrotch + 0.05, yLegTop + 0.04, 0.52)
  const linerHalfH = (yLegTop - yCrotch) * 0.48
  const linerGeo = new THREE.SphereGeometry(1, 24, 18)
  const posAttr = linerGeo.attributes.position
  for (let i = 0; i < posAttr.count; i++) {
    const px = posAttr.getX(i)
    const py = posAttr.getY(i)
    const pz = posAttr.getZ(i)
    // Taper gently toward crotch at bottom so it stays strictly inside the outer garment shell
    const hT = (py + 1) * 0.5 // 0 at bottom .. 1 at top
    const xScale = lerp(wCrotch * 0.85, rxHip * 0.72, Math.pow(hT, 0.85))
    const zScale = lerp(0.11, (pz >= 0 ? rzFront : rzBack) * 0.80, Math.pow(hT, 0.65))
    posAttr.setXYZ(i, px * xScale, linerMidY + py * linerHalfH, pz * zScale)
  }
  linerGeo.computeVertexNormals()

  const hipRight = evalPoint(1, 1 - sideFrac * 0.35)
  const hipLeft = evalPoint(0, 1 - sideFrac * 0.35)
  const frontCenterWaist = evalPoint(0.5, 0.945)
  const frontRightHip = evalPoint(0.76, 0.85)

  return {
    outerGeo: surf.outerGeo,
    innerGeo: surf.innerGeo,
    shadowLinerGeo: linerGeo,
    anchors: {
      hipLeft,
      hipRight,
      frontCenterWaist,
      frontRightHip,
      topY: Math.max(yTopFront, yTopBack) + sideRiseDip,
      bottomY: yCrotch,
    },
  }
}
