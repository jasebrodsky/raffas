import * as THREE from 'three'
import { buildThickSurface, lerp, smoothstep } from './cloth'

/**
 * Ghost-mannequin 3D fitted brief builder for men's Brazilian sungas and women's bikini bottoms.
 *
 * Approach:
 * 1. Define an invisible 3D anatomical pelvis / hip / buttock body form with realistic
 *    front-to-back depth (~68-74% of hip width), sculpted rounded glutes, gentle lower-belly/pelvis
 *    curve, and a smooth rounded U-saddle crotch.
 * 2. Drape the swimwear fabric smoothly over that body form with C-smooth leg-arch curves
 *    (zero kink at the hip/leg transition, zero dangling crotch tab, zero folded-panel artifacts).
 * 3. Add realistic swimwear construction: doubled waistband channel, tucked elastic leg-opening
 *    binding hugging the invisible thigh, and subtle organic Lycra tension folds.
 */
export function buildBriefMesh(kind, cut = {}, details = {}, opts = {}) {
  const isSunga = kind === 'sunga'
  const nu = opts.nu ?? 56
  const nv = opts.nv ?? 68

  // Default anatomical body & cut parameters
  let yTopFront = 0.30
  let yTopBack = 0.35
  let yCrotch = -0.56
  let rxWaist = 0.69
  let rxHip = 0.80
  let rzFront = 0.44
  let rzBack = 0.56
  let pouchBoost = 0.032
  let seatBoost = 0.13
  let backCleft = 0.022
  let sideFrac = 0.22
  let wCrotch = 0.18
  let frontCutPow = 1.45
  let backCutPow = 1.15
  let sideRiseDip = 0.0
  let centerFrontDip = 0.048
  let waistBandDepth = 0.085
  let waistBandPuff = 0.014

  if (isSunga) {
    const rise = cut.rise || 'mid'
    const riseShift = rise === 'high' ? 0.13 : rise === 'low' ? -0.10 : 0.0
    yTopFront = 0.44 + riseShift
    yTopBack = 0.48 + riseShift
    yCrotch = -0.56
    rxWaist = 0.74
    rxHip = 0.77
    rzFront = 0.48
    rzBack = 0.53
    pouchBoost = 0.082 // natural athletic men's front volume
    seatBoost = 0.105  // full rounded athletic seat
    backCleft = 0.015
    sideFrac = rise === 'high' ? 0.50 : rise === 'low' ? 0.35 : 0.44
    wCrotch = 0.25
    frontCutPow = 1.42
    backCutPow = 0.98
    centerFrontDip = 0.015
    waistBandDepth = 0.115
    waistBandPuff = 0.018
  } else {
    const style = cut.bottom || 'classic'
    if (style === 'tie') {
      yTopFront = 0.26
      yTopBack = 0.31
      yCrotch = -0.54
      rxWaist = 0.71
      rxHip = 0.79
      rzFront = 0.43
      rzBack = 0.55
      pouchBoost = 0.030
      seatBoost = 0.128
      backCleft = 0.022
      sideFrac = 0.12
      wCrotch = 0.165
      frontCutPow = 1.62
      backCutPow = 1.30
      centerFrontDip = 0.062
      waistBandDepth = 0.065
      waistBandPuff = 0.011
    } else if (style === 'highcut') {
      yTopFront = 0.27
      yTopBack = 0.33
      yCrotch = -0.55
      rxWaist = 0.69
      rxHip = 0.79
      rzFront = 0.44
      rzBack = 0.56
      pouchBoost = 0.032
      seatBoost = 0.132
      backCleft = 0.024
      sideFrac = 0.16
      wCrotch = 0.165
      frontCutPow = 1.85
      backCutPow = 1.42
      sideRiseDip = 0.155
      centerFrontDip = 0.062
      waistBandDepth = 0.072
      waistBandPuff = 0.012
    } else if (style === 'cheeky') {
      yTopFront = 0.28
      yTopBack = 0.33
      yCrotch = -0.54
      rxWaist = 0.70
      rxHip = 0.79
      rzFront = 0.43
      rzBack = 0.56
      pouchBoost = 0.030
      seatBoost = 0.138
      backCleft = 0.030
      sideFrac = 0.17
      wCrotch = 0.155
      frontCutPow = 1.55
      backCutPow = 1.95
      centerFrontDip = 0.052
      waistBandDepth = 0.075
    } else if (style === 'full') {
      yTopFront = 0.42
      yTopBack = 0.47
      yCrotch = -0.56
      rxWaist = 0.69
      rxHip = 0.81
      rzFront = 0.46
      rzBack = 0.58
      pouchBoost = 0.036
      seatBoost = 0.135
      backCleft = 0.018
      sideFrac = 0.36
      wCrotch = 0.20
      frontCutPow = 1.22
      backCutPow = 0.88
      centerFrontDip = 0.026
      waistBandDepth = 0.095
      waistBandPuff = 0.015
    } else {
      // classic
      yTopFront = 0.31
      yTopBack = 0.36
      yCrotch = -0.55
      rxWaist = 0.70
      rxHip = 0.80
      rzFront = 0.44
      rzBack = 0.56
      pouchBoost = 0.032
      seatBoost = 0.132
      backCleft = 0.022
      sideFrac = 0.23
      wCrotch = 0.175
      frontCutPow = 1.46
      backCutPow = 1.14
      centerFrontDip = 0.050
      waistBandDepth = 0.082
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

  // Smooth vertical progression along the body's U-saddle from crotch (s=0) to waist (s=1)
  // Derivative is 0 at s=0 so the crotch bottom is a full, soft, rounded curve — never a V-point.
  const hCenterFn = (s) => {
    const uCurve = 1 - Math.cos(s * Math.PI * 0.5)
    const linCurve = Math.pow(s, 1.06)
    return lerp(uCurve, linCurve, smoothstep(0.0, 0.42, s))
  }

  // Height of the leg-opening apex on the outer hip
  const hLegTop = hCenterFn(sLeg)

  const evalPoint = (u01, v01) => {
    const u = u01 * 2 - 1 // -1 (left) .. +1 (right)
    const v = v01 * 2 - 1 // -1 (back waist) .. 0 (crotch) .. +1 (front waist)
    const s = Math.abs(v)
    const absU = Math.abs(u)
    const isFront = v >= 0
    const sign = isFront ? 1 : -1

    // 1. Vertical height h in [0, 1] along the invisible body form
    const hC = hCenterFn(s)
    const tLeg = Math.min(1, s / Math.max(0.001, sLeg))
    // Smooth leg-arch edge height from crotch (0.025) up to hLegTop, then continuing up the hip side seam
    const hSideEdge = s >= sLeg
      ? lerp(hLegTop, 1.0, (s - sLeg) / Math.max(0.001, 1 - sLeg))
      : lerp(0.025, hLegTop, smoothstep(0, 1, Math.pow(tLeg, 0.78)))
    const h = lerp(hC, hSideEdge, Math.pow(absU, 1.65))

    // Waistline contour (subtle sweetheart dip at center front, optional high-cut hip lift)
    const yTopBase = isFront ? yTopFront : yTopBack
    const waistDip = isFront ? -centerFrontDip * (1 - u * u) : -0.015 * (1 - u * u)
    const yTopAtU = lerp(yTopBase + waistDip, ySideTop, Math.pow(absU, 2.0))
    const y = lerp(yCrotch, yTopAtU, h)

    // 2. Invisible 3D anatomical pelvis / hip / buttock cross-section at height h
    // Lateral half-width rx(h): full rounded hips around h = 0.45..0.68, gently tapered at waist
    const hipSwell = Math.sin(smoothstep(0.10, 1.0, h) * Math.PI) * (isSunga ? 0.018 : 0.048)
    const rxBody = lerp(rxHip, rxWaist, smoothstep(0.55, 1.0, h)) + hipSwell

    // Smooth U-saddle front/back depth profile along h:
    // Full rounded anatomical depth through mid-pelvis & glutes, curving smoothly under to crotch
    const depthArch = Math.pow(Math.sin(Math.min(1, h) * Math.PI * 0.5), 0.56)
    // Gentle inward lumbar / lower-abdomen taper right near top waist
    const waistTaperF = 1 - 0.08 * smoothstep(0.75, 1.0, h)
    const waistTaperB = 1 - 0.13 * smoothstep(0.72, 1.0, h)

    // 3. Smooth wrap angle phi(u, s) around the body form (C-smooth at s = sLeg, zero kink!)
    const cutPow = isFront ? frontCutPow : backCutPow
    const legOpenT = smoothstep(0, 1, Math.pow(tLeg, cutPow))
    const phiCrotch = Math.asin(Math.min(0.85, wCrotch / Math.max(0.25, rxBody)))
    const phiSpan = lerp(phiCrotch, Math.PI * 0.5, legOpenT)
    const localPhi = u * phiSpan

    // Soft superellipse rounding (p ~ 1.88) so hips look organic & body-shaped, not boxy or pointy
    const sinP = Math.sin(localPhi)
    const cosP = Math.cos(localPhi)
    const superBoost = 1 + 0.055 * Math.pow(Math.sin(2 * Math.abs(localPhi)), 2)

    // Anatomical front contour (rounded lower pelvis + men's front volume)
    const frontContour = pouchBoost
      * Math.sin(Math.pow(h, 0.78) * Math.PI)
      * Math.exp(-Math.pow(localPhi / 0.62, 2))

    // Anatomical back contour (full rounded twin-cheek glutes + subtle center-back cleft)
    const gluteBell = Math.sin(Math.pow(Math.min(1, h * 1.06), 0.76) * Math.PI)
    const cheekShape = 0.58 + 0.42 * Math.cos(localPhi * 1.15)
    const backContour = seatBoost * gluteBell * cheekShape
    const cleftDip = -backCleft
      * Math.exp(-Math.pow(localPhi / 0.20, 2))
      * Math.sin(h * Math.PI)

    // 4. Swimwear fabric details: doubled waistband, tucked elastic leg binding, subtle Lycra tension folds
    const distFromTop = 1 - s
    const bandPuff = distFromTop < waistBandDepth
      ? waistBandPuff * Math.sin((distFromTop / waistBandDepth) * Math.PI)
      : 0
    const bandGroove = -0.0055 * Math.exp(-Math.pow((distFromTop - waistBandDepth) / 0.016, 2))

    // Elastic leg-opening binding: slight bead + gentle inward hug toward the invisible thigh
    const inLegZone = 1 - smoothstep(sLeg * 0.94, Math.min(1, sLeg * 1.06), s)
    const edgeProx = Math.exp(-Math.pow((1 - absU) / 0.065, 2))
    const legRimPuff = inLegZone * 0.006 * edgeProx * smoothstep(0.04, 0.22, s)
    const thighHug = -inLegZone * 0.014 * Math.pow(absU, 4.0) * Math.sin(tLeg * Math.PI)

    // Subtle organic Lycra stretch folds radiating softly from hips & side seams
    const tensionFold = (
      0.0042 * Math.sin(h * Math.PI * 6.5 + absU * 1.8) +
      0.0024 * Math.cos(localPhi * 4.0 + h * 3.0)
    ) * Math.sin(h * Math.PI) * (0.3 + 0.7 * absU)

    const radialDetail = bandPuff + bandGroove + legRimPuff + thighHug + tensionFold

    // Smoothly blend crotch width at s=0 into full body rxBody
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
    thickness: isSunga ? 0.022 : 0.018,
    closedU: false,
    closedV: false,
    flipNormals: false,
    openEdges: { u0: true, u1: true, v0: true, v1: true },
  })

  // Recessed mid-sagittal interior lining curtain (strictly on the center x=0 plane inside the lower cavity):
  // Completely invisible from front, 3/4, and back, while giving the dead-on 90-degree side view
  // a natural softly shaded interior fabric lining instead of a see-through background hole.
  const sepSegs = 28
  const sepPos = []
  const sepIdx = []
  // Center reference point inside the lower cavity
  // Fan center sits at the top of the leg arch (strictly below the waist opening so never visible from top/front)
  const yApex = lerp(yCrotch, ySideTop, Math.min(0.92, hLegTop + 0.08))
  sepPos.push(0, yApex, 0)
  const spanV = Math.min(0.47, sLeg * 0.5 + 0.14)
  for (let k = 0; k <= sepSegs; k++) {
    // Trace the full inner center-sagittal profile from upper back -> seat -> crotch -> front pelvis -> upper front
    const v01 = lerp(0.5 - spanV, 0.5 + spanV, k / sepSegs)
    const pt = evalPoint(0.5, v01)
    // Inset slightly inside the outer shell so it never pokes through any surface
    sepPos.push(0, Math.min(yApex, lerp(yApex, pt[1], 0.94)), pt[2] * 0.94)
  }
  for (let k = 1; k <= sepSegs; k++) {
    sepIdx.push(0, k, k + 1)
  }
  const shadowLinerGeo = new THREE.BufferGeometry()
  shadowLinerGeo.setAttribute('position', new THREE.Float32BufferAttribute(sepPos, 3))
  shadowLinerGeo.setIndex(sepIdx)
  shadowLinerGeo.computeVertexNormals()

  // Anchor points for drawcord, hip ties, and initials
  const hipRight = evalPoint(1, 1 - sideFrac * 0.42)
  const hipLeft = evalPoint(0, 1 - sideFrac * 0.42)
  const frontCenterWaist = evalPoint(0.5, 0.945)
  const frontRightHip = evalPoint(0.75, 0.85)

  return {
    outerGeo: surf.outerGeo,
    innerGeo: surf.innerGeo,
    shadowLinerGeo,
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
