import * as THREE from 'three'

export function smoothstep(a, b, x) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export function lerp(a, b, t) {
  return a + (b - a) * t
}

/**
 * Builds an outer surface, inner lining surface, and rounded hemmed boundary edges
 * from a parametric (u, v) evaluator: evalPoint(u, v) -> [x, y, z].
 */
export function buildThickSurface(nu, nv, evalPoint, opts = {}) {
  const {
    thickness = 0.02,
    closedU = false,
    closedV = false,
    flipNormals = false,
    openEdges = { u0: !closedU, u1: !closedU, v0: !closedV, v1: !closedV },
  } = opts

  const cols = nu + 1
  const rows = nv + 1
  const pts = new Array(rows)
  for (let j = 0; j < rows; j++) {
    pts[j] = new Array(cols)
    const v = j / nv
    for (let i = 0; i < cols; i++) {
      const u = closedU && i === nu ? 0 : i / nu
      pts[j][i] = evalPoint(u, v)
    }
  }

  // Compute smooth outward normals
  const nrms = new Array(rows)
  for (let j = 0; j < rows; j++) {
    nrms[j] = new Array(cols)
    const jm = j > 0 ? j - 1 : closedV ? nv - 1 : 0
    const jp = j < nv ? j + 1 : closedV ? 1 : nv
    for (let i = 0; i < cols; i++) {
      const im = i > 0 ? i - 1 : closedU ? nu - 1 : 0
      const ip = i < nu ? i + 1 : closedU ? 1 : nu
      const pL = pts[j][im], pR = pts[j][ip]
      const pD = pts[jm][i], pU = pts[jp][i]
      const tx = pR[0] - pL[0], ty = pR[1] - pL[1], tz = pR[2] - pL[2]
      const bx = pU[0] - pD[0], by = pU[1] - pD[1], bz = pU[2] - pD[2]
      let nx = ty * bz - tz * by
      let ny = tz * bx - tx * bz
      let nz = tx * by - ty * bx
      if (flipNormals) { nx = -nx; ny = -ny; nz = -nz }
      const len = Math.hypot(nx, ny, nz) || 1
      nrms[j][i] = [nx / len, ny / len, nz / len]
    }
  }

  // Build outer geometry
  const outPos = []
  const outUv = []
  const outIdx = []
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const p = pts[j][i]
      outPos.push(p[0], p[1], p[2])
      outUv.push(i / nu, j / nv)
    }
  }
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const a = j * cols + i
      const b = a + 1
      const c = a + cols
      const d = c + 1
      if (flipNormals) {
        outIdx.push(a, c, b, b, c, d)
      } else {
        outIdx.push(a, b, c, b, d, c)
      }
    }
  }

  // Build inner lining geometry (offset inward along -normal * thickness)
  const inPts = new Array(rows)
  const inPos = []
  const inUv = []
  const inIdx = []
  for (let j = 0; j < rows; j++) {
    inPts[j] = new Array(cols)
    for (let i = 0; i < cols; i++) {
      const p = pts[j][i], n = nrms[j][i]
      const ip = [p[0] - n[0] * thickness, p[1] - n[1] * thickness, p[2] - n[2] * thickness]
      inPts[j][i] = ip
      inPos.push(ip[0], ip[1], ip[2])
      inUv.push(i / nu, j / nv)
    }
  }
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const a = j * cols + i
      const b = a + 1
      const c = a + cols
      const d = c + 1
      if (flipNormals) {
        inIdx.push(a, b, c, b, d, c)
      } else {
        inIdx.push(a, c, b, b, c, d)
      }
    }
  }

  // Build rounded hem bevels along open edges (appended to outer mesh so fabric/print wraps cleanly)
  const addEdgeBevel = (samples, invertWinding) => {
    // samples: array of { out, inn, outDir }
    const m = samples.length
    const base = outPos.length / 3
    const steps = 3 // 0 = out, 1 = rounded peak, 2 = rounded peak2, 3 = inn
    const r = thickness * 0.5
    for (let k = 0; k < m; k++) {
      const { out, inn, outDir } = samples[k]
      const mx = (out[0] + inn[0]) * 0.5
      const my = (out[1] + inn[1]) * 0.5
      const mz = (out[2] + inn[2]) * 0.5
      const nx = (out[0] - inn[0]) * 0.5
      const ny = (out[1] - inn[1]) * 0.5
      const nz = (out[2] - inn[2]) * 0.5
      for (let s = 0; s <= steps; s++) {
        const ang = (s / steps) * Math.PI
        const c = Math.cos(ang)
        const sn = Math.sin(ang) * 0.72
        outPos.push(
          mx + nx * c + outDir[0] * r * sn,
          my + ny * c + outDir[1] * r * sn,
          mz + nz * c + outDir[2] * r * sn,
        )
        outUv.push(k / Math.max(1, m - 1), s / steps)
      }
    }
    const stride = steps + 1
    for (let k = 0; k < m - 1; k++) {
      for (let s = 0; s < steps; s++) {
        const a = base + k * stride + s
        const b = a + 1
        const c = a + stride
        const d = c + 1
        if (invertWinding) {
          outIdx.push(a, c, b, b, c, d)
        } else {
          outIdx.push(a, b, c, b, d, c)
        }
      }
    }
  }

  const normDir = (a, b) => {
    const dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2]
    const l = Math.hypot(dx, dy, dz) || 1
    return [dx / l, dy / l, dz / l]
  }

  if (openEdges.v0 && nv >= 1) {
    const samples = []
    for (let i = 0; i < cols; i++) {
      samples.push({ out: pts[0][i], inn: inPts[0][i], outDir: normDir(pts[0][i], pts[1][i]) })
    }
    addEdgeBevel(samples, !flipNormals)
  }
  if (openEdges.v1 && nv >= 1) {
    const samples = []
    for (let i = 0; i < cols; i++) {
      samples.push({ out: pts[nv][i], inn: inPts[nv][i], outDir: normDir(pts[nv][i], pts[nv - 1][i]) })
    }
    addEdgeBevel(samples, flipNormals)
  }
  if (openEdges.u0 && nu >= 1) {
    const samples = []
    for (let j = 0; j < rows; j++) {
      samples.push({ out: pts[j][0], inn: inPts[j][0], outDir: normDir(pts[j][0], pts[j][1]) })
    }
    addEdgeBevel(samples, flipNormals)
  }
  if (openEdges.u1 && nu >= 1) {
    const samples = []
    for (let j = 0; j < rows; j++) {
      samples.push({ out: pts[j][nu], inn: inPts[j][nu], outDir: normDir(pts[j][nu], pts[j][nu - 1]) })
    }
    addEdgeBevel(samples, !flipNormals)
  }

  const outerGeo = new THREE.BufferGeometry()
  outerGeo.setAttribute('position', new THREE.Float32BufferAttribute(outPos, 3))
  outerGeo.setAttribute('uv', new THREE.Float32BufferAttribute(outUv, 2))
  outerGeo.setIndex(outIdx)
  outerGeo.computeVertexNormals()

  const innerGeo = new THREE.BufferGeometry()
  innerGeo.setAttribute('position', new THREE.Float32BufferAttribute(inPos, 3))
  innerGeo.setAttribute('uv', new THREE.Float32BufferAttribute(inUv, 2))
  innerGeo.setIndex(inIdx)
  innerGeo.computeVertexNormals()

  return { outerGeo, innerGeo, pts, nrms }
}

export function tubeCurve(points, radius, mat, tubularSegs = 28, radialSegs = 10) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])))
  const geo = new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, false)
  const mesh = new THREE.Mesh(geo, mat)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

/**
 * Adds a soft 3D tied fabric bow (two loops + two hanging tails + knot) at origin.
 * dir: outward normal direction [x, y, z]
 * right: tangent along the bow width [x, y, z]
 */
export function buildBow(origin, dir, right, mat, scale = 1, radius = 0.014) {
  const g = new THREE.Group()
  const o = new THREE.Vector3(...origin)
  const d = new THREE.Vector3(...dir).normalize()
  const r = new THREE.Vector3(...right).normalize()
  const u = new THREE.Vector3().crossVectors(d, r).normalize()

  const pt = (dr, du, dd) => {
    const v = o.clone()
      .addScaledVector(r, dr * scale)
      .addScaledVector(u, du * scale)
      .addScaledVector(d, dd * scale)
    return [v.x, v.y, v.z]
  }

  // Knot
  const knot = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.45, 12, 10), mat)
  knot.scale.set(1.1, 0.95, 0.9)
  knot.position.copy(o)
  knot.castShadow = true
  g.add(knot)

  // Left & right bow loops
  for (const s of [-1, 1]) {
    g.add(tubeCurve([
      pt(0, 0, 0.005),
      pt(s * 0.075, 0.055, 0.025),
      pt(s * 0.125, 0.025, 0.02),
      pt(s * 0.085, -0.025, 0.015),
      pt(0, 0, 0.005),
    ], radius * 0.92, mat, 20, 8))

    // Hanging tail
    g.add(tubeCurve([
      pt(s * 0.01, -0.005, 0.008),
      pt(s * 0.055, -0.085, 0.022),
      pt(s * 0.085, -0.175, 0.012),
    ], radius * 0.85, mat, 14, 8))
  }

  return g
}

/**
 * Seamless lofted two-leg garment builder for swim shorts and legged sungas (square-cut / trunk).
 */
export function buildLoftedTwoLeg(params) {
  const {
    yTop = 0.82,
    yBand = 0.64,
    yCrotch = 0.0,
    legLen = 0.65,
    rxWaist = 0.68,
    rzWaistF = 0.40,
    rzWaistB = 0.43,
    rxHip = 0.78,
    rzHipF = 0.46,
    rzHipB = 0.52,
    waistGather = 0.016,
    gatherCount = 16,
    bandPuff = 0.024,
    legXCenter = 0.41,
    legRxTop = 0.37,
    legRzTop = 0.41,
    legRxHem = 0.34,
    legRzHem = 0.36,
    legFlare = 0.0,
    drapeAmp = 0.016,
    gussetDrop = 0.065,
    curvedHem = false,
    thickness = 0.022,
    nu = 64,
    nvUpper = 24,
    nvLeg = 24,
  } = params

  // Ensure nu is divisible by 4 so front (PI/2), back (3PI/2), sides (0, PI) hit exact columns
  const nAround = Math.max(32, Math.round(nu / 4) * 4)
  const nHalf = nAround / 2

  // Helper to evaluate upper pelvis at angle theta in [0, 2PI] and t in [0, 1]
  const evalUpperPoint = (theta, t) => {
    const c = Math.cos(theta)
    const s = Math.sin(theta)
    const isBack = s < 0

    // Waistband channel vs hip body
    const tBandFrac = (yTop - yBand) / Math.max(0.1, yTop - yCrotch)
    const bandZone = 1 - smoothstep(tBandFrac * 0.7, tBandFrac * 1.35, t)
    const hipCurve = Math.sin(smoothstep(tBandFrac * 0.5, 1, t) * Math.PI * 0.85)
    const bodyT = smoothstep(0, 1, t)

    // Radii
    const rx = lerp(rxWaist, rxHip, smoothstep(0, 0.75, t)) + hipCurve * 0.012
    const rzF = lerp(rzWaistF, rzHipF, smoothstep(0, 0.75, t)) + hipCurve * 0.010
    const rzB = lerp(rzWaistB, rzHipB, smoothstep(0, 0.75, t)) + hipCurve * 0.028 // natural seat curve
    const rz = isBack ? rzB : rzF

    // Waistband puff & elastic gathers
    const puff = bandPuff * Math.sin(Math.min(1, t / Math.max(0.05, tBandFrac)) * Math.PI) * bandZone
    const gather = waistGather * Math.cos(theta * gatherCount) * (0.45 + 0.55 * bandZone) * (1 - 0.55 * bodyT)
    // Subtle waistband stitch groove
    const bandSeam = -0.008 * Math.exp(-Math.pow((t - tBandFrac) / 0.035, 2))
    // Soft organic fabric drape folds radiating from gathered waistband
    const drape = drapeAmp * (
      Math.sin(theta * 7 + 0.4) * 0.45
      + Math.cos(theta * 5 - 0.6) * 0.35
      + Math.sin(theta * 11 + t * 1.4) * 0.20
    ) * smoothstep(tBandFrac * 0.6, 1, t)
    // Subtle center front fly seam indentation
    const frontCenter = Math.exp(-Math.pow(c / 0.14, 2)) * (s > 0 ? 1 : 0)
    const flyGroove = -0.007 * frontCenter * smoothstep(tBandFrac, 0.85, t)

    // Slight pinch inward at front/back center near crotch split
    const crotchPinch = smoothstep(0.62, 1.0, t) * Math.pow(Math.abs(s), 4)
    const zScale = 1 - 0.14 * crotchPinch

    const rAdd = puff + gather + bandSeam + drape + flyGroove
    const x = (rx + rAdd) * c
    const z = (rz * zScale + rAdd) * s

    // Y coordinate: level at waist, dips gently at center front/back at split
    const ySplit = yCrotch + 0.035 * c * c
    const y = lerp(yTop, ySplit, t)

    return [x, y, z]
  }

  const upper = buildThickSurface(
    nAround,
    nvUpper,
    (u, v) => evalUpperPoint(u * Math.PI * 2, v),
    {
      thickness,
      closedU: true,
      closedV: false,
      flipNormals: false,
      openEdges: { u0: false, u1: false, v0: true, v1: false },
    },
  )

  // Sample the exact right-half split curve (theta from -PI/2 to +PI/2)
  const rightSplitOuter = []
  for (let i = 0; i <= nHalf; i++) {
    const theta = -Math.PI * 0.5 + (i / nHalf) * Math.PI
    rightSplitOuter.push(evalUpperPoint(theta, 1))
  }
  const pBackCenter = rightSplitOuter[0]
  const pFrontCenter = rightSplitOuter[nHalf]

  // Build full closed loop at t = 0 for the right leg (nAround + 1 points)
  // i = 0..nHalf: outer arc from back-center -> outer-right -> front-center
  // i = nHalf..nAround: inner crotch gusset from front-center -> crotch bottom -> back-center
  const rightTopLoop = []
  for (let i = 0; i <= nAround; i++) {
    if (i <= nHalf) {
      rightTopLoop.push(rightSplitOuter[i])
    } else {
      const f = (i - nHalf) / nHalf // 0 at front-center, 1 at back-center
      const z = lerp(pFrontCenter[2], pBackCenter[2], f)
      const y = lerp(pFrontCenter[1], pBackCenter[1], f) - gussetDrop * Math.sin(f * Math.PI)
      rightTopLoop.push([0, y, z])
    }
  }

  // Evaluate right leg at (u, v) where u in [0, 1] around leg, v in [0, 1] top-to-hem
  const evalRightLeg = (u, v) => {
    const idxF = u * nAround
    const i0 = Math.floor(idxF) % nAround
    const i1 = (i0 + 1) % nAround
    const frac = idxF - Math.floor(idxF)
    const topP = [
      lerp(rightTopLoop[i0][0], rightTopLoop[i1][0], frac),
      lerp(rightTopLoop[i0][1], rightTopLoop[i1][1], frac),
      lerp(rightTopLoop[i0][2], rightTopLoop[i1][2], frac),
    ]

    // Target oval angle: at u=0 -> -PI/2 (back), u=0.25 -> 0 (outer right), u=0.5 -> +PI/2 (front), u=0.75 -> PI (inner thigh)
    const phi = -Math.PI * 0.5 + u * Math.PI * 2
    const c = Math.cos(phi)
    const s = Math.sin(phi)

    const cx = legXCenter + legFlare * v
    const cz = -0.015 * (1 - v)
    const rx = lerp(legRxTop, legRxHem, smoothstep(0, 1, v))
    const rz = lerp(legRzTop, legRzHem, smoothstep(0, 1, v))

    // Soft fabric drape folds + subtle stitched hem band near bottom
    const hemGroove = -0.005 * Math.exp(-Math.pow((v - 0.91) / 0.022, 2))
    const drape = drapeAmp * (
      Math.sin(phi * 3 + 0.8) * 0.48
      + Math.cos(phi * 5 - 0.4) * 0.32
      + Math.sin(phi * 8 + v * 1.8) * 0.16
    ) * smoothstep(0.08, 0.95, v) + hemGroove
    const targetX = cx + (rx + drape) * c
    const targetZ = cz + (rz + drape) * s

    // Curved side slit hem (lifts upward at outer side c -> 1 near hem)
    const slitLift = curvedHem ? 0.11 * Math.pow(Math.max(0, c), 3) * smoothstep(0.55, 1.0, v) : 0
    const yHem = yCrotch - legLen + slitLift

    const blend = smoothstep(0.0, 0.62, v)
    const x = lerp(topP[0], targetX, blend)
    const z = lerp(topP[2], targetZ, blend)
    const y = lerp(topP[1], yHem, v)

    return [x, y, z]
  }

  const rightLeg = buildThickSurface(
    nAround,
    nvLeg,
    evalRightLeg,
    {
      thickness,
      closedU: true,
      closedV: false,
      flipNormals: false,
      openEdges: { u0: false, u1: false, v0: false, v1: true },
    },
  )

  // Left leg is exact mirror across X = 0
  const leftLeg = buildThickSurface(
    nAround,
    nvLeg,
    (u, v) => {
      const p = evalRightLeg(u, v)
      return [-p[0], p[1], p[2]]
    },
    {
      thickness,
      closedU: true,
      closedV: false,
      flipNormals: true,
      openEdges: { u0: false, u1: false, v0: false, v1: true },
    },
  )

  return {
    outerGeos: [upper.outerGeo, rightLeg.outerGeo, leftLeg.outerGeo],
    innerGeos: [upper.innerGeo, rightLeg.innerGeo, leftLeg.innerGeo],
    anchors: {
      waistTopY: yTop,
      waistBandMidY: (yTop + yBand) * 0.5,
      waistFrontZ: rzWaistF + bandPuff,
      bottomY: yCrotch - legLen,
      hipX: rxHip,
      hipZ: rzHipF,
      backZ: -rzHipB,
      yCrotch,
    },
  }
}
