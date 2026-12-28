import * as THREE from 'three'
import { buildThickSurface, lerp, smoothstep } from './cloth'

/**
 * Tailored v6 swimwear brief builder for men's Brazilian sungas and women's bikini bottoms.
 *
 * Key architectural fixes over v5:
 * 1. Sunga silhouette: wide, athletic front panel sweeping smoothly into a realistic wide crotch
 *    gusset (no narrow pinched diaper stem) with tall, clean vertical side hip panels.
 * 2. Bikini bottom silhouette: sleek, thin-edged waistband (front and back waist nearly level
 *    with natural, non-gaping waist depth) so the front panel is the hero surface — never a bowl.
 * 3. Side view: solid hip side panel covers the upper/mid side profile, and the leg opening
 *    tucks naturally downward underneath the hip (where the thigh actually exits) so the 90-degree
 *    side view shows a solid tailored hip panel with NO dark oval hole.
 * 4. Fabric realism: subtle organic elastic tension gathers along the waistband and leg openings,
 *    plus clean flush stitched topstitch & elastic binding paths.
 */
export function buildBriefMesh(kind, cut = {}, details = {}, opts = {}) {
  const isSunga = kind === 'sunga'
  const nu = opts.nu ?? 56
  const nv = opts.nv ?? 68

  let yTopFront = 0.30
  let yTopBack = 0.315
  let yCrotch = -0.50
  let rxWaist = 0.72
  let rxHip = 0.76
  let rzWaistF = 0.21
  let rzWaistB = 0.23
  let rzMidF = 0.29
  let rzMidB = 0.35
  let pouchBoost = 0.020
  let seatBoost = 0.070
  let backCleft = 0.016
  let sideFrac = 0.38
  let wCrotch = 0.22
  let frontCutPow = 1.25
  let backCutPow = 1.00
  let sideRiseDip = 0.0
  let centerFrontDip = 0.042
  let waistBandDepth = 0.085
  let waistBandPuff = 0.010

  if (isSunga) {
    const rise = cut.rise || 'mid'
    const riseShift = rise === 'high' ? 0.11 : rise === 'low' ? -0.09 : 0.0
    yTopFront = 0.42 + riseShift
    yTopBack = 0.435 + riseShift
    yCrotch = -0.48
    rxWaist = 0.75
    rxHip = 0.76
    // Sleek, tailored athletic waist & hip depth (no gaping bowl, no inflated balloon)
    rzWaistF = 0.24
    rzWaistB = 0.26
    rzMidF = 0.33
    rzMidB = 0.36
    pouchBoost = 0.058 // natural athletic men's front contour
    seatBoost = 0.068  // tailored athletic seat
    backCleft = 0.012
    // Real Rio sunga: tall solid hip side panel (60-68% of height) + wide, continuous gusset (NO diaper stem!)
    sideFrac = rise === 'high' ? 0.60 : rise === 'low' ? 0.46 : 0.54
    wCrotch = 0.33
    frontCutPow = 1.15
    backCutPow = 0.88
    centerFrontDip = 0.010
    waistBandDepth = 0.115
    waistBandPuff = 0.013
  } else {
    const style = cut.bottom || 'classic'
    if (style === 'tie') {
      yTopFront = 0.26
      yTopBack = 0.275
      yCrotch = -0.48
      rxWaist = 0.73
      rxHip = 0.76
      rzWaistF = 0.19
      rzWaistB = 0.21
      rzMidF = 0.27
      rzMidB = 0.33
      pouchBoost = 0.018
      seatBoost = 0.068
      backCleft = 0.016
      sideFrac = 0.26
      wCrotch = 0.20
      frontCutPow = 1.32
      backCutPow = 1.12
      centerFrontDip = 0.052
      waistBandDepth = 0.068
      waistBandPuff = 0.009
    } else if (style === 'highcut') {
      yTopFront = 0.27
      yTopBack = 0.285
      yCrotch = -0.49
      rxWaist = 0.71
      rxHip = 0.76
      rzWaistF = 0.19
      rzWaistB = 0.21
      rzMidF = 0.28
      rzMidB = 0.34
      pouchBoost = 0.020
      seatBoost = 0.072
      backCleft = 0.018
      sideFrac = 0.30
      wCrotch = 0.20
      frontCutPow = 1.52
      backCutPow = 1.22
      sideRiseDip = 0.135
      centerFrontDip = 0.054
      waistBandDepth = 0.074
      waistBandPuff = 0.010
    } else if (style === 'cheeky') {
      yTopFront = 0.28
      yTopBack = 0.295
      yCrotch = -0.48
      rxWaist = 0.72
      rxHip = 0.76
      rzWaistF = 0.19
      rzWaistB = 0.21
      rzMidF = 0.27
      rzMidB = 0.34
      pouchBoost = 0.018
      seatBoost = 0.076
      backCleft = 0.024
      sideFrac = 0.32
      wCrotch = 0.19
      frontCutPow = 1.28
      backCutPow = 1.62
      centerFrontDip = 0.044
      waistBandDepth = 0.076
    } else if (style === 'full') {
      yTopFront = 0.40
      yTopBack = 0.415
      yCrotch = -0.50
      rxWaist = 0.71
      rxHip = 0.78
      rzWaistF = 0.22
      rzWaistB = 0.24
      rzMidF = 0.31
      rzMidB = 0.37
      pouchBoost = 0.022
      seatBoost = 0.074
      backCleft = 0.014
      sideFrac = 0.50
      wCrotch = 0.24
      frontCutPow = 1.05
      backCutPow = 0.82
      centerFrontDip = 0.022
      waistBandDepth = 0.095
      waistBandPuff = 0.012
    } else {
      // classic
      yTopFront = 0.30
      yTopBack = 0.315
      yCrotch = -0.49
      rxWaist = 0.72
      rxHip = 0.76
      rzWaistF = 0.20
      rzWaistB = 0.22
      rzMidF = 0.28
      rzMidB = 0.34
      pouchBoost = 0.020
      seatBoost = 0.070
      backCleft = 0.016
      sideFrac = 0.38
      wCrotch = 0.21
      frontCutPow = 1.24
      backCutPow = 1.00
      centerFrontDip = 0.042
      waistBandDepth = 0.084
    }
  }

  const cov = details.coverage || 'classic'
  if (cov === 'less') {
    backCutPow += 0.28
    wCrotch *= 0.92
  } else if (cov === 'more') {
    backCutPow = Math.max(0.76, backCutPow - 0.24)
    wCrotch *= 1.10
  }

  const sLeg = 1 - sideFrac
  const ySideTop = (yTopFront + yTopBack) * 0.5 + sideRiseDip

  // Smooth vertical progression along center from crotch (0) to waist (1)
  const hCenterFn = (s) => {
    const uCurve = 1 - Math.cos(s * Math.PI * 0.5)
    const linCurve = Math.pow(s, 1.04)
    return lerp(uCurve, linCurve, smoothstep(0.0, 0.36, s))
  }
  const hLegTop = hCenterFn(sLeg)

  const evalPoint = (u01, v01) => {
    const u = u01 * 2 - 1 // -1 (left) .. +1 (right)
    const v = v01 * 2 - 1 // -1 (back waist) .. 0 (crotch) .. +1 (front waist)
    const s = Math.abs(v)
    const absU = Math.abs(u)
    const isFront = v >= 0
    const sign = isFront ? 1 : -1

    // 1. Vertical height h in [0, 1]
    const hC = hCenterFn(s)
    const tLeg = Math.min(1, s / Math.max(0.001, sLeg))
    // Smooth downward-facing leg arch: sweeps gracefully from the solid hip side down to the crotch
    const hSideEdge = s >= sLeg
      ? lerp(hLegTop, 1.0, (s - sLeg) / Math.max(0.001, 1 - sLeg))
      : lerp(0.015, hLegTop, Math.pow(tLeg, 0.88))
    const h = lerp(hC, hSideEdge, Math.pow(absU, 1.55))

    const yTopBase = isFront ? yTopFront : yTopBack
    const waistDip = isFront ? -centerFrontDip * (1 - u * u) : -0.012 * (1 - u * u)
    const yTopAtU = lerp(yTopBase + waistDip, ySideTop, Math.pow(absU, 2.0))
    const y = lerp(yCrotch, yTopAtU, h)

    // 2. Tailored cross-section: sleek at waist (no gaping bowl!), full & natural through mid-hip/seat
    const hipSwell = Math.sin(smoothstep(0.15, 1.0, h) * Math.PI) * (isSunga ? 0.012 : 0.028)
    const rxBody = lerp(rxHip, rxWaist, smoothstep(0.55, 1.0, h)) + hipSwell

    // Smooth depth profile: fuller at mid-pelvis/seat, sleeker at top waist rim so top doesn't gape like a cup
    const midBell = Math.sin(Math.pow(Math.min(1, h), 0.78) * Math.PI)
    const crotchRise = Math.pow(Math.sin(Math.min(1, h) * Math.PI * 0.5), 0.70)
    const rzFProfile = lerp(rzWaistF, rzMidF, midBell) * crotchRise
    const rzBProfile = lerp(rzWaistB, rzMidB, midBell) * crotchRise

    // 3. Smooth wrap angle phi(u, s):
    // In the solid hip-panel zone (s >= sLeg), front and back wrap cleanly all the way to the side seam (PI/2).
    // In the leg-cutout zone (s < sLeg), the edge sweeps smoothly inward along the front/back thigh
    // while keeping z close to 0 at the outer edge (tucking the leg opening UNDERNEATH the hip rather than sideways!).
    const cutPow = isFront ? frontCutPow : backCutPow
    const legOpenT = smoothstep(0, 1, Math.pow(tLeg, cutPow))
    const phiCrotch = Math.asin(Math.min(0.88, wCrotch / Math.max(0.25, rxBody)))
    const phiSpan = lerp(phiCrotch, Math.PI * 0.5, legOpenT)
    const localPhi = u * phiSpan

    const sinP = Math.sin(localPhi)
    // CRITICAL FOR SIDE VIEW: keep the leg edge curving smoothly toward z=0 as |u|->1
    // so from a 90-degree side view, front and back panels meet cleanly along the lower hip contour
    // with NO dark oval hole punched into the side!
    const sideClosePhi = u * lerp(Math.PI * 0.485, Math.PI * 0.5, legOpenT)
    const cosP = Math.cos(sideClosePhi)
    const superBoost = 1 + 0.030 * Math.pow(Math.sin(2 * Math.abs(localPhi)), 2)

    const frontContour = pouchBoost
      * Math.sin(Math.pow(h, 0.80) * Math.PI)
      * Math.exp(-Math.pow(localPhi / 0.58, 2))

    const gluteBell = Math.sin(Math.pow(Math.min(1, h * 1.05), 0.80) * Math.PI)
    const cheekShape = 0.62 + 0.38 * Math.cos(localPhi * 1.15)
    const backContour = seatBoost * gluteBell * cheekShape
    const cleftDip = -backCleft
      * Math.exp(-Math.pow(localPhi / 0.20, 2))
      * Math.sin(h * Math.PI)

    // 4. Swimwear fabric tension & construction relief
    const distFromTop = 1 - s
    const bandPuff = distFromTop < waistBandDepth
      ? waistBandPuff * Math.sin((distFromTop / waistBandDepth) * Math.PI)
      : 0
    const bandGroove = -0.007 * Math.exp(-Math.pow((distFromTop - waistBandDepth) / 0.015, 2))

    const inLegZone = 1 - smoothstep(sLeg * 0.94, Math.min(1, sLeg * 1.06), s)
    const edgeProx = Math.exp(-Math.pow((1 - absU) / 0.075, 2))
    const legRimPuff = inLegZone * 0.007 * edgeProx * smoothstep(0.04, 0.20, s)
    const legGroove = -inLegZone * 0.005 * Math.exp(-Math.pow((1 - absU - 0.065) / 0.022, 2)) * smoothstep(0.05, 0.22, s)

    // Subtle realistic Lycra elastic tension gathers radiating from leg openings & waistband
    const legTension = inLegZone * 0.0068
      * Math.sin(tLeg * Math.PI * 13.0 + (isFront ? 0.3 : 1.9))
      * Math.exp(-Math.pow((1 - absU) / 0.26, 2))
      * Math.sin(tLeg * Math.PI)
    const waistTension = 0.0046
      * Math.sin(localPhi * 11.0 + h * 3.5)
      * Math.exp(-Math.pow(distFromTop / 0.22, 2))
    const softDrape = 0.0050 * Math.sin(h * Math.PI * 6.0 + absU * 2.4) * Math.sin(h * Math.PI) * (0.35 + 0.65 * absU)

    const radialDetail = bandPuff + bandGroove + legRimPuff + legGroove + legTension + waistTension + softDrape

    // Smooth, continuous width from wide crotch gusset into full hip (ZERO pinched diaper stem!)
    const xBody = (rxBody * superBoost + radialDetail * 0.6) * sinP
    const xCrotchFlat = u * wCrotch
    const x = lerp(xCrotchFlat, xBody, smoothstep(0.0, 0.16, s))

    const rzBase = isFront
      ? rzFProfile + frontContour
      : rzBProfile + backContour + cleftDip
    const z = sign * (rzBase * superBoost + radialDetail) * cosP

    return [x, y, z]
  }

  const surf = buildThickSurface(nu, nv, evalPoint, {
    thickness: isSunga ? 0.018 : 0.015,
    closedU: false,
    closedV: false,
    flipNormals: false,
    openEdges: { u0: true, u1: true, v0: true, v1: true },
  })

  // Flush 3D swimwear construction seam & elastic-binding paths
  const sampleOut = (u01, v01, outBump = 0.0035) => {
    const p = evalPoint(u01, v01)
    const len = Math.hypot(p[0], p[2]) || 1
    return [p[0] + (p[0] / len) * outBump, p[1], p[2] + (p[2] / len) * outBump]
  }

  const legBindings = []
  for (const uEdge of [0.006, 0.994]) {
    const pts = []
    const steps = 28
    for (let k = 0; k <= steps; k++) {
      const v01 = lerp(0.5 - sLeg * 0.5, 0.5 + sLeg * 0.5, k / steps)
      pts.push(sampleOut(uEdge, v01, 0.004))
    }
    legBindings.push(pts)
  }

  const waistSeams = []
  const vBandF = 0.5 + (1 - waistBandDepth) * 0.5
  const vBandB = 0.5 - (1 - waistBandDepth) * 0.5
  const bandPts = []
  for (let k = 0; k <= 24; k++) bandPts.push(sampleOut(k / 24, vBandF, 0.0035))
  for (let k = 24; k >= 0; k--) bandPts.push(sampleOut(k / 24, vBandB, 0.0035))
  waistSeams.push(bandPts)

  const sideSeams = []
  for (const uSide of [0.0, 1.0]) {
    const pts = []
    for (let k = 0; k <= 12; k++) {
      const sVal = lerp(sLeg, 0.995, k / 12)
      pts.push(sampleOut(uSide, 0.5 + sVal * 0.5, 0.0035))
    }
    sideSeams.push(pts)
  }

  const hipRight = evalPoint(1, 0.5 + (1 - sideFrac * 0.45) * 0.5)
  const hipLeft = evalPoint(0, 0.5 + (1 - sideFrac * 0.45) * 0.5)
  const frontCenterWaist = evalPoint(0.5, 0.945)
  const frontRightHip = evalPoint(0.75, 0.85)

  return {
    outerGeo: surf.outerGeo,
    innerGeo: surf.innerGeo,
    seamPaths: {
      legBindings,
      waistSeams,
      sideSeams,
    },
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
