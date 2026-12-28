import * as THREE from 'three'
import { buildThickSurface, lerp, smoothstep } from './cloth'

/**
 * Tailored ghost-mannequin 3D fitted brief builder for men's Brazilian sungas and women's bikini bottoms.
 *
 * v5 realism pass:
 * - Taut, tailored swimwear proportions (no inflated balloon depth): realistic ~52-56% front-to-back
 *   depth ratio, taller hip side panels so the side view shows mostly the hip panel with a compact,
 *   natural low-set leg arch rather than a gaping hole.
 * - Realistic swimwear construction: subtle micro-gathered elastic tension folds near the waistband
 *   and leg edges, plus explicit 3D seam/binding paths (leg elastic binding, waistband topstitch,
 *   side hip seams) rendered cleanly flush against the garment.
 * - Recessed mid-sagittal deeply shadowed interior lining curtain so the side view has zero hole
 *   and zero pale flap.
 */
export function buildBriefMesh(kind, cut = {}, details = {}, opts = {}) {
  const isSunga = kind === 'sunga'
  const nu = opts.nu ?? 56
  const nv = opts.nv ?? 68

  let yTopFront = 0.31
  let yTopBack = 0.36
  let yCrotch = -0.55
  let rxWaist = 0.70
  let rxHip = 0.78
  let rzFront = 0.34
  let rzBack = 0.43
  let pouchBoost = 0.026
  let seatBoost = 0.095
  let backCleft = 0.020
  let sideFrac = 0.30
  let wCrotch = 0.17
  let frontCutPow = 1.48
  let backCutPow = 1.12
  let sideRiseDip = 0.0
  let centerFrontDip = 0.046
  let waistBandDepth = 0.088
  let waistBandPuff = 0.012

  if (isSunga) {
    const rise = cut.rise || 'mid'
    const riseShift = rise === 'high' ? 0.12 : rise === 'low' ? -0.10 : 0.0
    yTopFront = 0.44 + riseShift
    yTopBack = 0.48 + riseShift
    yCrotch = -0.56
    rxWaist = 0.74
    rxHip = 0.77
    rzFront = 0.36
    rzBack = 0.42
    pouchBoost = 0.068 // tailored athletic men's front contour (taut, not ballooned)
    seatBoost = 0.082  // clean rounded athletic seat
    backCleft = 0.014
    // Classic Rio sunga: tall, clean hip side panels so side view shows mostly the hip panel
    sideFrac = rise === 'high' ? 0.60 : rise === 'low' ? 0.44 : 0.54
    wCrotch = 0.24
    frontCutPow = 1.44
    backCutPow = 1.00
    centerFrontDip = 0.014
    waistBandDepth = 0.115
    waistBandPuff = 0.015
  } else {
    const style = cut.bottom || 'classic'
    if (style === 'tie') {
      yTopFront = 0.27
      yTopBack = 0.32
      yCrotch = -0.54
      rxWaist = 0.71
      rxHip = 0.78
      rzFront = 0.33
      rzBack = 0.42
      pouchBoost = 0.024
      seatBoost = 0.092
      backCleft = 0.020
      sideFrac = 0.18
      wCrotch = 0.16
      frontCutPow = 1.65
      backCutPow = 1.28
      centerFrontDip = 0.056
      waistBandDepth = 0.068
      waistBandPuff = 0.010
    } else if (style === 'highcut') {
      yTopFront = 0.28
      yTopBack = 0.34
      yCrotch = -0.55
      rxWaist = 0.69
      rxHip = 0.78
      rzFront = 0.34
      rzBack = 0.43
      pouchBoost = 0.026
      seatBoost = 0.096
      backCleft = 0.022
      sideFrac = 0.22
      wCrotch = 0.16
      frontCutPow = 1.88
      backCutPow = 1.40
      sideRiseDip = 0.15
      centerFrontDip = 0.058
      waistBandDepth = 0.074
      waistBandPuff = 0.011
    } else if (style === 'cheeky') {
      yTopFront = 0.29
      yTopBack = 0.34
      yCrotch = -0.54
      rxWaist = 0.70
      rxHip = 0.78
      rzFront = 0.33
      rzBack = 0.43
      pouchBoost = 0.024
      seatBoost = 0.102
      backCleft = 0.028
      sideFrac = 0.24
      wCrotch = 0.15
      frontCutPow = 1.56
      backCutPow = 1.92
      centerFrontDip = 0.048
      waistBandDepth = 0.076
    } else if (style === 'full') {
      yTopFront = 0.42
      yTopBack = 0.47
      yCrotch = -0.56
      rxWaist = 0.69
      rxHip = 0.80
      rzFront = 0.36
      rzBack = 0.45
      pouchBoost = 0.028
      seatBoost = 0.10
      backCleft = 0.016
      sideFrac = 0.42
      wCrotch = 0.195
      frontCutPow = 1.24
      backCutPow = 0.88
      centerFrontDip = 0.024
      waistBandDepth = 0.095
      waistBandPuff = 0.014
    } else {
      // classic
      yTopFront = 0.31
      yTopBack = 0.36
      yCrotch = -0.55
      rxWaist = 0.70
      rxHip = 0.78
      rzFront = 0.34
      rzBack = 0.43
      pouchBoost = 0.026
      seatBoost = 0.095
      backCleft = 0.020
      sideFrac = 0.30
      wCrotch = 0.17
      frontCutPow = 1.48
      backCutPow = 1.12
      centerFrontDip = 0.046
      waistBandDepth = 0.084
    }
  }

  const cov = details.coverage || 'classic'
  if (cov === 'less') {
    backCutPow += 0.32
    wCrotch *= 0.92
  } else if (cov === 'more') {
    backCutPow = Math.max(0.78, backCutPow - 0.28)
    wCrotch *= 1.12
  }

  const sLeg = 1 - sideFrac
  const ySideTop = (yTopFront + yTopBack) * 0.5 + sideRiseDip

  const hCenterFn = (s) => {
    const uCurve = 1 - Math.cos(s * Math.PI * 0.5)
    const linCurve = Math.pow(s, 1.08)
    return lerp(uCurve, linCurve, smoothstep(0.0, 0.40, s))
  }
  const hLegTop = hCenterFn(sLeg)

  const evalPoint = (u01, v01) => {
    const u = u01 * 2 - 1 // -1 (left) .. +1 (right)
    const v = v01 * 2 - 1 // -1 (back waist) .. 0 (crotch) .. +1 (front waist)
    const s = Math.abs(v)
    const absU = Math.abs(u)
    const isFront = v >= 0
    const sign = isFront ? 1 : -1

    // 1. Vertical height h in [0, 1] along the tailored body form
    const hC = hCenterFn(s)
    const tLeg = Math.min(1, s / Math.max(0.001, sLeg))
    const hSideEdge = s >= sLeg
      ? lerp(hLegTop, 1.0, (s - sLeg) / Math.max(0.001, 1 - sLeg))
      : lerp(0.025, hLegTop, smoothstep(0, 1, Math.pow(tLeg, 0.76)))
    const h = lerp(hC, hSideEdge, Math.pow(absU, 1.65))

    const yTopBase = isFront ? yTopFront : yTopBack
    const waistDip = isFront ? -centerFrontDip * (1 - u * u) : -0.014 * (1 - u * u)
    const yTopAtU = lerp(yTopBase + waistDip, ySideTop, Math.pow(absU, 2.0))
    const y = lerp(yCrotch, yTopAtU, h)

    // 2. Tailored athletic body cross-section (taut stretch fit, never inflated balloon)
    const hipSwell = Math.sin(smoothstep(0.12, 1.0, h) * Math.PI) * (isSunga ? 0.014 : 0.036)
    const rxBody = lerp(rxHip, rxWaist, smoothstep(0.55, 1.0, h)) + hipSwell

    // Taut vertical depth arch (0.72 power instead of 0.56 bulging balloon)
    const depthArch = Math.pow(Math.sin(Math.min(1, h) * Math.PI * 0.5), 0.72)
    const waistTaperF = 1 - 0.10 * smoothstep(0.72, 1.0, h)
    const waistTaperB = 1 - 0.14 * smoothstep(0.70, 1.0, h)

    // 3. Smooth wrap angle phi(u, s)
    const cutPow = isFront ? frontCutPow : backCutPow
    const legOpenT = smoothstep(0, 1, Math.pow(tLeg, cutPow))
    const phiCrotch = Math.asin(Math.min(0.85, wCrotch / Math.max(0.25, rxBody)))
    const phiSpan = lerp(phiCrotch, Math.PI * 0.5, legOpenT)
    const localPhi = u * phiSpan

    const sinP = Math.sin(localPhi)
    const cosP = Math.cos(localPhi)
    const superBoost = 1 + 0.035 * Math.pow(Math.sin(2 * Math.abs(localPhi)), 2)

    const frontContour = pouchBoost
      * Math.sin(Math.pow(h, 0.80) * Math.PI)
      * Math.exp(-Math.pow(localPhi / 0.56, 2))

    const gluteBell = Math.sin(Math.pow(Math.min(1, h * 1.05), 0.80) * Math.PI)
    const cheekShape = 0.60 + 0.40 * Math.cos(localPhi * 1.15)
    const backContour = seatBoost * gluteBell * cheekShape
    const cleftDip = -backCleft
      * Math.exp(-Math.pow(localPhi / 0.20, 2))
      * Math.sin(h * Math.PI)

    // 4. Realistic swimwear fabric details: waistband channel, elastic leg binding, micro-tension folds
    const distFromTop = 1 - s
    const bandPuff = distFromTop < waistBandDepth
      ? waistBandPuff * Math.sin((distFromTop / waistBandDepth) * Math.PI)
      : 0
    const bandGroove = -0.0075 * Math.exp(-Math.pow((distFromTop - waistBandDepth) / 0.015, 2))

    const inLegZone = 1 - smoothstep(sLeg * 0.94, Math.min(1, sLeg * 1.06), s)
    const edgeProx = Math.exp(-Math.pow((1 - absU) / 0.07, 2))
    const legRimPuff = inLegZone * 0.008 * edgeProx * smoothstep(0.04, 0.20, s)
    const legGroove = -inLegZone * 0.0055 * Math.exp(-Math.pow((1 - absU - 0.06) / 0.022, 2)) * smoothstep(0.05, 0.22, s)
    const thighHug = -inLegZone * 0.016 * Math.pow(absU, 4.0) * Math.sin(tLeg * Math.PI)

    // Subtle organic Lycra tension folds radiating from elastic leg openings and waistband
    const legTensionRipple = inLegZone * 0.0052
      * Math.sin(tLeg * Math.PI * 11.0 + (isFront ? 0.4 : 1.7))
      * Math.exp(-Math.pow((1 - absU) / 0.22, 2))
      * Math.sin(tLeg * Math.PI)
    const waistTensionRipple = 0.0038
      * Math.sin(localPhi * 9.0 + h * 4.0)
      * Math.exp(-Math.pow(distFromTop / 0.20, 2))
    const bodyDrape = 0.0045 * Math.sin(h * Math.PI * 5.5 + absU * 2.1) * Math.sin(h * Math.PI) * (0.35 + 0.65 * absU)

    const radialDetail = bandPuff + bandGroove + legRimPuff + legGroove + thighHug
      + legTensionRipple + waistTensionRipple + bodyDrape

    const xBody = (rxBody * superBoost + radialDetail * 0.65) * sinP
    const xCrotchFlat = u * wCrotch
    const x = lerp(xCrotchFlat, xBody, smoothstep(0.0, 0.22, s))

    const rzBase = isFront
      ? rzFront * depthArch * waistTaperF + frontContour
      : rzBack * depthArch * waistTaperB + backContour + cleftDip
    const z = sign * (rzBase * superBoost + radialDetail) * cosP

    return [x, y, z]
  }

  const surf = buildThickSurface(nu, nv, evalPoint, {
    thickness: isSunga ? 0.020 : 0.017,
    closedU: false,
    closedV: false,
    flipNormals: false,
    openEdges: { u0: true, u1: true, v0: true, v1: true },
  })

  // Recessed mid-sagittal shadowed interior lining curtain (x=0, strictly inside lower cavity)
  const sepSegs = 28
  const sepPos = []
  const sepIdx = []
  const yApex = lerp(yCrotch, ySideTop, Math.min(0.78, hLegTop + 0.02))
  sepPos.push(0, yApex, 0)
  const spanV = Math.min(0.44, sLeg * 0.5 + 0.08)
  for (let k = 0; k <= sepSegs; k++) {
    const v01 = lerp(0.5 - spanV, 0.5 + spanV, k / sepSegs)
    const pt = evalPoint(0.5, v01)
    sepPos.push(0, Math.min(yApex, lerp(yApex, pt[1], 0.90)), pt[2] * 0.84)
  }
  for (let k = 1; k <= sepSegs; k++) {
    sepIdx.push(0, k, k + 1)
  }
  const shadowLinerGeo = new THREE.BufferGeometry()
  shadowLinerGeo.setAttribute('position', new THREE.Float32BufferAttribute(sepPos, 3))
  shadowLinerGeo.setIndex(sepIdx)
  shadowLinerGeo.computeVertexNormals()

  // Explicit 3D swimwear construction seam & elastic-binding paths (flush with outer surface)
  const sampleOut = (u01, v01, outBump = 0.004) => {
    const p = evalPoint(u01, v01)
    const len = Math.hypot(p[0], p[2]) || 1
    return [p[0] + (p[0] / len) * outBump, p[1], p[2] + (p[2] / len) * outBump]
  }

  // 1. Left & right leg-opening elastic binding trim
  const legBindings = []
  for (const uEdge of [0.006, 0.994]) {
    const pts = []
    const steps = 28
    for (let k = 0; k <= steps; k++) {
      const v01 = lerp(0.5 - sLeg * 0.5, 0.5 + sLeg * 0.5, k / steps)
      pts.push(sampleOut(uEdge, v01, 0.005))
    }
    legBindings.push(pts)
  }

  // 2. Waistband topstitch seam (360-degree front + back)
  const waistSeams = []
  const vBandF = 0.5 + (1 - waistBandDepth) * 0.5
  const vBandB = 0.5 - (1 - waistBandDepth) * 0.5
  const bandPts = []
  for (let k = 0; k <= 24; k++) bandPts.push(sampleOut(k / 24, vBandF, 0.004))
  for (let k = 24; k >= 0; k--) bandPts.push(sampleOut(k / 24, vBandB, 0.004))
  waistSeams.push(bandPts)

  // 3. Side hip vertical seams (along solid hip panel)
  const sideSeams = []
  if (sideFrac > 0.16) {
    for (const uSide of [0.0, 1.0]) {
      const pts = []
      for (let k = 0; k <= 10; k++) {
        const sVal = lerp(sLeg, 0.995, k / 10)
        pts.push(sampleOut(uSide, 0.5 + sVal * 0.5, 0.004))
      }
      sideSeams.push(pts)
    }
  }

  const hipRight = evalPoint(1, 1 - sideFrac * 0.42)
  const hipLeft = evalPoint(0, 1 - sideFrac * 0.42)
  const frontCenterWaist = evalPoint(0.5, 0.945)
  const frontRightHip = evalPoint(0.75, 0.85)

  return {
    outerGeo: surf.outerGeo,
    innerGeo: surf.innerGeo,
    shadowLinerGeo,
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
