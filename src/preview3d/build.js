import * as THREE from 'three'
import { fabricMaterial, hardwareMaterial, liningMaterial, shadowLinerMaterial, isLight } from './materials'
import { buildBriefMesh } from './brief'
import { buildBikiniTop } from './tops'
import { buildBow, buildLoftedTwoLeg, tubeCurve } from './cloth'

function addBriefSeams(group, brief, seamMat, bindingMat) {
  if (!brief.seamPaths) return
  for (const pts of brief.seamPaths.legBindings || []) {
    group.add(tubeCurve(pts, 0.0095, bindingMat, 26, 7))
  }
  for (const pts of brief.seamPaths.waistSeams || []) {
    group.add(tubeCurve(pts, 0.0055, seamMat, 38, 6))
  }
  for (const pts of brief.seamPaths.sideSeams || []) {
    group.add(tubeCurve(pts, 0.0055, seamMat, 12, 6))
  }
}

function addMesh(group, geo, mat) {
  const m = new THREE.Mesh(geo, mat)
  m.castShadow = true
  m.receiveShadow = true
  group.add(m)
  return m
}

function ring(radius, tubeR, mat) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(radius, tubeR, 12, 24), mat)
  m.castShadow = true
  return m
}

function initialsSprite(text, color) {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 128
  const x = c.getContext('2d')
  x.font = 'italic 500 56px Georgia, serif'
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.fillStyle = color
  x.fillText(text, 128, 64)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }))
  sp.scale.set(0.34, 0.17, 1)
  return sp
}

function disposeGroup(g) {
  const mats = new Set()
  const geos = new Set()
  g.traverse((o) => {
    if (o.geometry) geos.add(o.geometry)
    if (o.material) {
      const list = Array.isArray(o.material) ? o.material : [o.material]
      list.forEach((m) => mats.add(m))
    }
  })
  geos.forEach((geo) => geo.dispose())
  mats.forEach((m) => {
    if (m.map) m.map.dispose()
    if (m.userData?.texture) m.userData.texture.dispose()
    if (m.userData?.bump) m.userData.bump.dispose()
    m.dispose()
  })
}

export function buildGarment(d, { mobile = false } = {}) {
  const group = new THREE.Group()
  const piece = d.piece || 'bikini'
  const cut = d.cut || {}
  const details = d.details || {}
  const color = d.colorHex || '#D8C8B4'
  const mat = fabricMaterial(color, d.print || 'solid', d.fabric || 'matte')
  const lineMat = liningMaterial(d.print === 'calcadao' ? '#D8D0C2' : color)
  const shadowLineMat = shadowLinerMaterial(d.print === 'calcadao' ? '#C4BCAE' : color)
  const hw = hardwareMaterial(details.hardware || details.cord || 'gold')
  const cordMat = new THREE.MeshPhysicalMaterial({
    color: isLight(color) && d.print !== 'calcadao' ? '#30231F' : '#F4EFE6',
    roughness: 0.72,
    sheen: 0.4,
  })
  const seamMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(d.print === 'calcadao' ? '#2B2724' : color).multiplyScalar(0.76),
    roughness: 0.84,
    sheen: 0.5,
  })
  const bindingMat = d.print && d.print !== 'solid' ? mat : new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color).multiplyScalar(0.92),
    roughness: 0.76,
    sheen: 0.85,
  })

  let floorY = -1.2

  if (piece === 'shorts') {
    const len = cut.length || 'mid'
    const legLen = len === 'short' ? 0.42 : len === 'knee' ? 1.06 : 0.72
    const isElastic = (cut.waist || 'drawstring') === 'elastic'
    const curvedHem = (details.hem || 'straight') === 'curved'

    const shorts = buildLoftedTwoLeg({
      yTop: 0.78,
      yBand: 0.60,
      yCrotch: 0.04,
      legLen,
      rxWaist: 0.68,
      rzWaistF: 0.39,
      rzWaistB: 0.42,
      rxHip: 0.73,
      rzHipF: 0.43,
      rzHipB: 0.47,
      waistGather: isElastic ? 0.022 : 0.013,
      gatherCount: isElastic ? 20 : 14,
      bandPuff: isElastic ? 0.028 : 0.022,
      legXCenter: 0.41,
      legRxTop: 0.37,
      legRzTop: 0.41,
      legRxHem: len === 'short' ? 0.36 : len === 'knee' ? 0.31 : 0.34,
      legRzHem: len === 'short' ? 0.38 : len === 'knee' ? 0.33 : 0.36,
      legFlare: len === 'short' ? 0.02 : 0.01,
      drapeAmp: 0.016,
      gussetDrop: 0.045,
      curvedHem,
      thickness: 0.022,
      nu: mobile ? 48 : 64,
      nvUpper: mobile ? 18 : 24,
      nvLeg: mobile ? 18 : 24,
    })

    shorts.outerGeos.forEach((g) => addMesh(group, g, mat))
    shorts.innerGeos.forEach((g) => addMesh(group, g, lineMat))
    floorY = shorts.anchors.bottomY - 0.04

    // Subtle tailored mock-fly J-stitch at center front
    group.add(tubeCurve([
      [0.035, 0.56, 0.41],
      [0.042, 0.38, 0.432],
      [0.035, 0.22, 0.425],
      [0.0, 0.14, 0.395],
    ], 0.0055, seamMat, 14, 6))

    // Subtle slanted side-pocket seam welts (flush with fabric, never bulky blocks)
    const pk = details.pockets || 'side'
    if (pk !== 'none') {
      for (const s of [-1, 1]) {
        const weltPts = [
          [s * 0.65, 0.54, 0.17],
          [s * 0.68, 0.38, 0.20],
          [s * 0.685, 0.23, 0.21],
        ]
        group.add(tubeCurve(weltPts, 0.008, seamMat, 14, 6))
      }
      if (pk === 'back') {
        // Clean flat back pocket flap on right seat
        const flap = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.07, 0.016), mat)
        flap.position.set(0.32, 0.42, -0.455)
        flap.rotation.y = -0.22
        flap.castShadow = true
        group.add(flap)
      }
    }

    // Drawstring + metallic eyelets + aglets
    if (!isElastic) {
      const yMid = shorts.anchors.waistBandMidY
      const zF = shorts.anchors.waistFrontZ + 0.005
      const eyeletMat = details.cord === 'none' ? cordMat : hw
      for (const s of [-1, 1]) {
        const eye = ring(0.018, 0.006, eyeletMat)
        eye.position.set(s * 0.085, yMid, zF)
        group.add(eye)
      }
      // Tied drawstring bow + hanging ends
      group.add(buildBow([0, yMid - 0.01, zF + 0.015], [0, 0, 1], [1, 0, 0], cordMat, 0.85, 0.013))
      const leftEnd = [-0.09, yMid - 0.28, zF + 0.06]
      const rightEnd = [0.09, yMid - 0.27, zF + 0.06]
      group.add(tubeCurve([[-0.085, yMid, zF], [-0.06, yMid - 0.12, zF + 0.05], leftEnd], 0.013, cordMat, 16, 8))
      group.add(tubeCurve([[0.085, yMid, zF], [0.06, yMid - 0.11, zF + 0.05], rightEnd], 0.013, cordMat, 16, 8))
      if (details.cord !== 'none') {
        for (const p of [leftEnd, rightEnd]) {
          const aglet = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.045, 10), hw)
          aglet.position.set(p[0], p[1] - 0.018, p[2])
          aglet.castShadow = true
          group.add(aglet)
        }
      }
    }

    if (d.initials) {
      const sp = initialsSprite(d.initials, isLight(color) ? '#30231F' : '#F4EFE6')
      sp.position.set(0.42, shorts.anchors.bottomY + 0.18, 0.42)
      group.add(sp)
    }
  } else if (piece === 'sunga') {
    const leg = cut.leg || 'brief'
    const rise = cut.rise || 'mid'

    if (leg === 'square' || leg === 'trunk') {
      // Fitted athletic legged sunga (square-cut or shorter trunk)
      const riseShift = rise === 'high' ? 0.14 : rise === 'low' ? -0.10 : 0.0
      const legLen = leg === 'square' ? 0.18 : 0.36

      const sMesh = buildLoftedTwoLeg({
        yTop: 0.46 + riseShift,
        yBand: 0.34 + riseShift,
        yCrotch: -0.34,
        legLen,
        rxWaist: 0.70,
        rzWaistF: 0.42,
        rzWaistB: 0.45,
        rxHip: 0.75,
        rzHipF: 0.46,
        rzHipB: 0.50,
        waistGather: 0.004,
        gatherCount: 12,
        bandPuff: 0.008,
        legXCenter: 0.39,
        legRxTop: 0.36,
        legRzTop: 0.40,
        legRxHem: leg === 'square' ? 0.35 : 0.32,
        legRzHem: leg === 'square' ? 0.38 : 0.34,
        legFlare: -0.01,
        drapeAmp: 0.005, // snug fitted Lycra, minimal folds
        gussetDrop: 0.055,
        curvedHem: false,
        thickness: 0.02,
        nu: mobile ? 48 : 64,
        nvUpper: mobile ? 18 : 24,
        nvLeg: mobile ? 14 : 18,
      })
      sMesh.outerGeos.forEach((g) => addMesh(group, g, mat))
      sMesh.innerGeos.forEach((g) => addMesh(group, g, lineMat))
      floorY = sMesh.anchors.bottomY - 0.04

      if (details.waistband === 'drawcord') {
        const yMid = sMesh.anchors.waistBandMidY
        const zF = sMesh.anchors.waistFrontZ + 0.008
        group.add(buildBow([0, yMid, zF], [0, 0, 1], [1, 0, 0], cordMat, 0.7, 0.011))
        if (details.hardware && details.hardware !== 'none') {
          for (const s of [-1, 1]) {
            const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.032, 10), hw)
            tip.position.set(s * 0.06, yMid - 0.13, zF + 0.015)
            group.add(tip)
          }
        }
      }
      if (d.initials) {
        const sp = initialsSprite(d.initials, isLight(color) ? '#30231F' : '#F4EFE6')
        sp.position.set(0.40, sMesh.anchors.bottomY + 0.15, 0.44)
        group.add(sp)
      }
    } else {
      // Classic Brazilian brief sunga
      const brief = buildBriefMesh('sunga', cut, details, { nu: mobile ? 32 : 42, nv: mobile ? 42 : 54 })
      addMesh(group, brief.outerGeo, mat)
      addMesh(group, brief.innerGeo, lineMat)
      addBriefSeams(group, brief, seamMat, bindingMat)
      if (brief.shadowLinerGeo) {
        const sl = new THREE.Mesh(brief.shadowLinerGeo, shadowLineMat)
        sl.receiveShadow = true
        group.add(sl)
      }
      floorY = brief.anchors.bottomY - 0.04

      if (details.waistband === 'drawcord') {
        const fc = brief.anchors.frontCenterWaist
        group.add(buildBow([fc[0], fc[1] - 0.02, fc[2] + 0.015], [0, 0, 1], [1, 0, 0], cordMat, 0.7, 0.011))
        if (details.hardware && details.hardware !== 'none') {
          for (const s of [-1, 1]) {
            const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.032, 10), hw)
            tip.position.set(s * 0.06, fc[1] - 0.14, fc[2] + 0.025)
            group.add(tip)
          }
        }
      }
      if (d.initials) {
        const hr = brief.anchors.frontRightHip
        const sp = initialsSprite(d.initials, isLight(color) ? '#30231F' : '#F4EFE6')
        sp.position.set(hr[0], hr[1] - 0.04, hr[2] + 0.04)
        group.add(sp)
      }
    }
  } else {
    // Bikini: top + bottom
    const topStyle = cut.top || 'triangle'
    const topGroup = buildBikiniTop(topStyle, details, mat, lineMat, hw)
    topGroup.position.y = 0.76
    group.add(topGroup)

    const brief = buildBriefMesh('bikini', cut, details, { nu: mobile ? 32 : 42, nv: mobile ? 42 : 54 })
    const bGroup = new THREE.Group()
    bGroup.position.y = -0.58
    addMesh(bGroup, brief.outerGeo, mat)
    addMesh(bGroup, brief.innerGeo, lineMat)
    addBriefSeams(bGroup, brief, seamMat, bindingMat)
    if (brief.shadowLinerGeo) {
      const sl = new THREE.Mesh(brief.shadowLinerGeo, shadowLineMat)
      sl.receiveShadow = true
      bGroup.add(sl)
    }
    floorY = brief.anchors.bottomY - 0.58 - 0.04

    // Tie-side bows attached directly to the exact hip corners
    if ((cut.bottom || 'classic') === 'tie') {
      const ties = details.ties || 'self'
      const hasMetal = details.hardware && details.hardware !== 'none'
      const accentMat = hasMetal ? hw : mat
      for (const [side, anchor] of [[-1, brief.anchors.hipLeft], [1, brief.anchors.hipRight]]) {
        // Prominent, realistic tied fabric hip bow + gracefully draped hanging tie ends
        const ax = anchor[0] + side * 0.015
        const ay = anchor[1] - 0.005
        const az = anchor[2] + 0.02
        bGroup.add(buildBow(
          [ax, ay, az],
          [side * 0.92, 0.12, 0.36],
          [0, 0.25, -side],
          mat,
          1.15,
          0.014,
        ))
        bGroup.add(tubeCurve([
          [ax, ay, az],
          [ax + side * 0.11, ay - 0.10, az + 0.05],
          [ax + side * 0.15, ay - 0.28, az + 0.07],
        ], 0.011, mat, 14, 7))
        bGroup.add(tubeCurve([
          [ax, ay, az],
          [ax + side * 0.08, ay - 0.12, az - 0.05],
          [ax + side * 0.10, ay - 0.26, az - 0.07],
        ], 0.011, mat, 14, 7))
        if (ties === 'rings') {
          const rg = ring(0.036, 0.009, accentMat)
          rg.position.set(anchor[0], anchor[1], anchor[2])
          rg.rotation.y = Math.PI / 2
          bGroup.add(rg)
        }
      }
    }

    if (d.initials) {
      const hr = brief.anchors.frontRightHip
      const sp = initialsSprite(d.initials, isLight(color) ? '#30231F' : '#F4EFE6')
      sp.position.set(hr[0], hr[1] - 0.03, hr[2] + 0.04)
      bGroup.add(sp)
    }

    group.add(bGroup)
  }

  // Center vertically
  const box = new THREE.Box3().setFromObject(group)
  const center = box.getCenter(new THREE.Vector3())
  group.position.y -= center.y
  const size = box.getSize(new THREE.Vector3())
  group.userData.floorY = floorY - center.y
  group.userData.height = size.y
  group.userData.footX = Math.max(1.5, size.x * 1.25)
  group.userData.footZ = Math.max(1.1, size.z * 1.75)
  group.userData.dispose = () => disposeGroup(group)
  return group
}
