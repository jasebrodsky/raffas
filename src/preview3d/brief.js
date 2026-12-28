import { buildThickSurface, lerp, smoothstep } from './cloth'

/**
 * Parametric fitted brief builder for bikini bottoms and brief sungas.
 * Parameterized continuously over v in [-1, 1] (back waistband -> seat -> closed crotch -> front -> front waistband)
 * and u in [-1, 1] (left edge -> center -> right edge).
 * Guarantees a watertight closed crotch, smooth contoured pelvis/seat volume, and clean curved leg openings.
 */
export function buildBriefMesh(kind, cut = {}, details = {}, opts = {}) {
  const isSunga = kind === 'sunga'
  const nu = opts.nu ?? 40
  const nv = opts.nv ?? 52

  // Default parameters
  let yTopFront = 0.34
  let yTopBack = 0.37
  let yCrotch = -0.58
  let rxWaist = 0.72
  let rxHip = 0.77
  let rzFront = 0.42
  let rzBack = 0.48
  let sideFrac = 0.22 // fraction of [0..1] near waistband where front & back meet at side seam
  let wCrotch = 0.145
  let frontCutPow = 1.15
  let backCutPow = 1.05
  let sideRiseDip = 0.0 // >0 raises the side hip corners (asa-delta / high-cut)
  let centerFrontDip = 0.03
  let waistBandPuff = 0.015

  if (isSunga) {
    const rise = cut.rise || 'mid'
    const riseShift = rise === 'high' ? 0.14 : rise === 'low' ? -0.10 : 0.0
    yTopFront = 0.38 + riseShift
    yTopBack = 0.41 + riseShift
    yCrotch = -0.60
    rxWaist = 0.73
    rxHip = 0.77
    rzFront = 0.47
    rzBack = 0.50
    sideFrac = rise === 'high' ? 0.46 : rise === 'low' ? 0.30 : 0.38
    wCrotch = 0.23
    frontCutPow = 0.85
    backCutPow = 0.65
    centerFrontDip = 0.015
    waistBandPuff = 0.018
  } else {
    const style = cut.bottom || 'classic'
    if (style === 'tie') {
      yTopFront = 0.28
      yTopBack = 0.30
      rxWaist = 0.71
      rxHip = 0.74
      sideFrac = 0.075
      wCrotch = 0.13
      frontCutPow = 1.32
      backCutPow = 1.25
      centerFrontDip = 0.04
      waistBandPuff = 0.012
    } else if (style === 'highcut') {
      yTopFront = 0.30
      yTopBack = 0.34
      rxWaist = 0.70
      rxHip = 0.75
      sideFrac = 0.14
      wCrotch = 0.135
      frontCutPow = 1.65
      backCutPow = 1.38
      sideRiseDip = 0.115 // iconic Brazilian asa-delta upward sweep at hips
      centerFrontDip = 0.05
    } else if (style === 'cheeky') {
      yTopFront = 0.30
      yTopBack = 0.32
      rxWaist = 0.71
      rxHip = 0.75
      sideFrac = 0.16
      wCrotch = 0.125
      frontCutPow = 1.25
      backCutPow = 1.85 // narrower cheeky back panel
      centerFrontDip = 0.035
    } else if (style === 'full') {
      yTopFront = 0.44
      yTopBack = 0.46
      rxWaist = 0.72
      rxHip = 0.78
      sideFrac = 0.34
      wCrotch = 0.175
      frontCutPow = 0.88
      backCutPow = 0.62 // fuller coverage over seat
      centerFrontDip = 0.02
    } else {
      // classic
      yTopFront = 0.33
      yTopBack = 0.36
      rxWaist = 0.71
      rxHip = 0.76
      sideFrac = 0.21
      wCrotch = 0.145
      frontCutPow = 1.15
      backCutPow = 1.0
    }
  }

  // Coverage detail modifier (less / classic / more)
  const cov = details.coverage || 'classic'
  if (cov === 'less') {
    backCutPow += 0.32
    wCrotch *= 0.9
  } else if (cov === 'more') {
    backCutPow = Math.max(0.48, backCutPow - 0.28)
    wCrotch *= 1.12
  }

  const sLeg = 1 - sideFrac

  const evalPoint = (u01, v01) => {
    const u = u01 * 2 - 1 // -1 (left) .. +1 (right)
    const v = v01 * 2 - 1 // -1 (back waist) .. 0 (crotch) .. +1 (front waist)
    const s = Math.abs(v)
    const isFront = v >= 0
    const sign = isFront ? 1 : -1

    // True U-shaped vertical progress from crotch (0) to waistband (1) so side view is softly rounded, not V-pointed
    const yProg = 1 - Math.cos(s * Math.PI * 0.5)
    const yTopCenter = isFront ? yTopFront : yTopBack
    // Waistband contour: gentle front dip and optional high-cut hip rise
    const waistContour = (isFront ? -centerFrontDip * (1 - u * u) : 0) + sideRiseDip * Math.pow(Math.abs(u), 2.1)
    const yTop = yTopCenter + waistContour

    // Pelvis width & depth profile at height s
    const hipSwell = Math.sin(s * Math.PI) * 0.045
    const rx = lerp(rxHip, rxWaist, smoothstep(0.55, 1.0, s)) + hipSwell

    // Natural front tummy/pelvis curve & rounded back seat curve (opens cleanly from rounded U-crotch)
    const frontProfile = Math.pow(Math.sin(s * Math.PI * 0.5), 0.74) * (1 + 0.08 * Math.sin(s * Math.PI))
    const backProfile = Math.pow(Math.sin(s * Math.PI * 0.5), 0.72) * (1 + 0.16 * Math.sin(Math.pow(s, 0.85) * Math.PI))
    const rzBase = isFront ? rzFront * frontProfile : rzBack * backProfile

    // Subtle waistband channel puff near s = 1
    const bandPuff = waistBandPuff * Math.exp(-Math.pow((1 - s) / 0.08, 2))

    let x, y, z
    if (s >= sLeg) {
      // Side-seam zone: front and back meet seamlessly at u = +/-1 (z = 0, x = +/-rx)
      const theta = u * Math.PI * 0.5
      x = (rx + bandPuff) * Math.sin(theta)
      z = sign * (rzBase + bandPuff) * Math.cos(theta)
      // At u = +/-1, side seam height must match between front and back
      const ySideTop = (yTopFront + yTopBack) * 0.5 + sideRiseDip
      const yBlendTop = lerp(yTop, ySideTop, Math.pow(Math.abs(u), 2.5))
      y = lerp(yCrotch, yBlendTop, yProg)
    } else {
      // Leg cutout zone: smoothly narrows from hip side seam down to closed crotch gusset
      const t = s / Math.max(0.001, sLeg) // 0 at crotch, 1 at top of leg arch
      const cutPow = isFront ? frontCutPow : backCutPow
      const p = Math.pow(t, cutPow)

      // Smoothly blend X from crotch width to full hip sine curve
      const xFull = rx * Math.sin(u * Math.PI * 0.5)
      const xCrotch = u * wCrotch
      x = lerp(xCrotch, xFull, p)

      // Smoothly blend Z: at p=1, cos(u*PI/2) -> 0 at u=+/-1 (matches side seam);
      // for 0<p<1, the leg edge curves naturally around the front/back of the thigh
      const angSpan = Math.PI * 0.5 * lerp(0.18, 1.0, p)
      z = sign * rzBase * Math.cos(u * angSpan)

      // Y: arches gently upward toward the outer leg edge as it approaches the side seam
      const ySideTop = (yTopFront + yTopBack) * 0.5 + sideRiseDip
      const yLegTop = lerp(yCrotch, ySideTop, 1 - Math.cos(sLeg * Math.PI * 0.5))
      const yCenter = lerp(yCrotch, yTopCenter - (isFront ? centerFrontDip : 0), yProg)
      const yEdge = lerp(yCrotch + 0.015, yLegTop, Math.pow(t, 0.72))
      y = lerp(yCenter, yEdge, Math.pow(Math.abs(u), 1.85))
    }

    // Subtle soft fabric contour ripple (keeps it feeling like cloth, not plastic)
    const softFold = 0.004 * Math.sin(u * Math.PI * 4) * Math.sin(s * Math.PI)
    z += sign * softFold

    return [x, y, z]
  }

  const surf = buildThickSurface(nu, nv, evalPoint, {
    thickness: isSunga ? 0.022 : 0.018,
    closedU: false,
    closedV: false,
    flipNormals: false,
    openEdges: { u0: true, u1: true, v0: true, v1: true },
  })

  // Exact 3D anchor points for ties, rings, drawcords, initials
  const hipRight = evalPoint(1, 1 - sideFrac * 0.25)
  const hipLeft = evalPoint(0, 1 - sideFrac * 0.25)
  const frontCenterWaist = evalPoint(0.5, 0.96)
  const frontRightHip = evalPoint(0.76, 0.86)

  return {
    outerGeo: surf.outerGeo,
    innerGeo: surf.innerGeo,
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
