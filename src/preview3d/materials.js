import * as THREE from 'three'

function luminance(hex) {
  const n = parseInt(hex.slice(1), 16)
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)
}
const isLight = (hex) => luminance(hex) > 160

function wavePath(x, y, amp, period, width) {
  x.beginPath()
  for (let px = -8; px <= width + 8; px += 4) {
    const py = y + Math.sin((px / period) * Math.PI * 2) * amp
    if (px === -8) x.moveTo(px, py)
    else x.lineTo(px, py)
  }
}

/* Draw a print tile. base = garment color. */
export function drawPrint(x, size, print, base) {
  const light = isLight(base)
  const ink = light ? 'rgba(48,35,31,0.5)' : 'rgba(244,239,230,0.72)'
  x.fillStyle = print === 'calcadao' ? '#F1EBDD' : base
  x.fillRect(0, 0, size, size)
  const S = size / 512

  if (print === 'stripes') {
    x.fillStyle = ink
    for (let i = 0; i < size; i += 64 * S) x.fillRect(i, 0, 22 * S, size)
  } else if (print === 'waves') {
    x.strokeStyle = ink
    x.lineWidth = 9 * S
    for (let y = 16 * S; y < size + 40 * S; y += 48 * S) {
      wavePath(x, y, 12 * S, size / 4, size)
      x.stroke()
    }
  } else if (print === 'dots') {
    x.fillStyle = ink
    for (let yy = 0; yy < 8; yy++) for (let xx = 0; xx < 8; xx++) {
      x.beginPath()
      x.arc(xx * 64 * S + (yy % 2 ? 32 * S : 0) + 16 * S, yy * 64 * S + 16 * S, 11 * S, 0, Math.PI * 2)
      x.fill()
    }
  } else if (print === 'calcadao') {
    const dark = '#2B2724'
    const bands = 6
    const bh = size / bands
    for (let b = -2; b <= bands + 1; b++) {
      if (((b % 2) + 2) % 2) continue
      x.fillStyle = dark
      x.beginPath()
      for (let px = -8; px <= size + 8; px += 4) {
        const py = b * bh + Math.sin((px / size) * Math.PI * 4) * bh * 0.44
        if (px === -8) x.moveTo(px, py)
        else x.lineTo(px, py)
      }
      for (let px = size + 8; px >= -8; px -= 4) {
        const py = (b + 1) * bh + Math.sin((px / size) * Math.PI * 4) * bh * 0.44
        x.lineTo(px, py)
      }
      x.closePath()
      x.fill()
    }
    const step = 10 * S
    for (let yy = 0; yy < size; yy += step) {
      for (let xx = 0; xx < size; xx += step) {
        const k = Math.floor(xx / step) * 7 + Math.floor(yy / step) * 13
        x.fillStyle = k % 5 === 0 ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.16)'
        x.beginPath()
        x.arc(xx + ((Math.floor(yy / step) % 2) * step) / 2 + step / 2, yy + step / 2, step * 0.34, 0, Math.PI * 2)
        x.fill()
      }
    }
  } else if (print === 'palmeiras') {
    const frond = light ? 'rgba(47,107,79,0.88)' : 'rgba(244,239,230,0.84)'
    const sun = '#E2B04A'
    const cell = size / 2
    for (let gy = 0; gy < 2; gy++) for (let gx = 0; gx < 2; gx++) {
      const ox = gx * cell + cell * (gy % 2 ? 0.55 : 0.3)
      const oy = gy * cell + cell * 0.55
      x.save()
      x.translate(ox, oy)
      x.rotate((gx + gy) % 2 ? -0.6 : 0.5)
      x.strokeStyle = frond
      x.lineWidth = 3 * S
      x.beginPath()
      x.moveTo(0, 60 * S)
      x.quadraticCurveTo(6 * S, 0, 0, -70 * S)
      x.stroke()
      for (let i = 0; i < 9; i++) {
        const t = i / 8
        const yy = 50 * S - t * 115 * S
        const len = (34 - 18 * t) * S
        x.beginPath()
        x.moveTo(2 * S, yy)
        x.quadraticCurveTo(-len * 0.6, yy - 6 * S, -len, yy - 22 * S)
        x.moveTo(2 * S, yy)
        x.quadraticCurveTo(len * 0.6, yy - 6 * S, len, yy - 22 * S)
        x.stroke()
      }
      x.restore()
      x.fillStyle = sun
      x.beginPath()
      x.arc(gx * cell + cell * (gy % 2 ? 0.18 : 0.82), gy * cell + cell * 0.2, 13 * S, 0, Math.PI * 2)
      x.fill()
    }
  } else if (print === 'brasil') {
    const cols = ['#2E8B57', '#F2C94C', '#1F5FA8', light ? '#FFFFFF' : '#F6F0E4']
    for (let i = 0; i < 8; i++) {
      const y = (i + 0.5) * (size / 8)
      x.strokeStyle = cols[i % cols.length]
      x.lineWidth = (i % 2 ? 16 : 22) * S
      x.lineCap = 'round'
      wavePath(x, y, 22 * S, size / 2, size)
      x.stroke()
    }
  }
}

export function printTexture(print, base) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 512
  drawPrint(c.getContext('2d'), 512, print, base)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

/**
 * Mipmapped seamless textile bump texture — gives realistic swimwear Lycra,
 * vertical swim rib, crinkle piqué texture, or soft resort knit with zero moiré.
 */
function fabricBumpTexture(fabric) {
  const size = 256
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')
  const img = ctx.createImageData(size, size)
  const data = img.data

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2
      const v = (y / size) * Math.PI * 2
      let h = 0.5

      if (fabric === 'ribbed') {
        // Luxury vertical swim rib + fine cross-knit
        h = 0.5 + 0.36 * Math.sin(u * 28) + 0.08 * Math.sin(v * 64)
      } else if (fabric === 'textured') {
        // Subtle piqué / crinkle swim texture
        h = 0.5
          + 0.22 * Math.sin(u * 18) * Math.sin(v * 18)
          + 0.14 * Math.sin(u * 10 + Math.sin(v * 8) * 1.4)
          + 0.08 * Math.cos(v * 26)
      } else if (fabric === 'knit') {
        // Soft resort knit chevron/loop weave
        const row = Math.sin(v * 16)
        h = 0.5 + 0.26 * Math.sin(u * 14 + row * 1.2) * Math.cos(v * 16) + 0.12 * row
      } else {
        // Silky smooth Italian Lycra micro-knit (very subtle, tactile, zero moiré)
        const n = Math.sin(u * 48) * Math.cos(v * 48) * 0.12 + Math.sin(u * 24 + v * 24) * 0.06
        h = 0.5 + n
      }

      const val = Math.max(0, Math.min(255, Math.round(h * 255)))
      const idx = (y * size + x) * 4
      data[idx] = val
      data[idx + 1] = val
      data[idx + 2] = val
      data[idx + 3] = 255
    }
  }

  ctx.putImageData(img, 0, 0)
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(fabric === 'matte' ? 7 : 6, fabric === 'matte' ? 7 : 6)
  tex.anisotropy = 8
  return tex
}

export function fabricMaterial(color, print, fabric = 'matte') {
  const patterned = print && print !== 'solid'
  const baseCol = new THREE.Color(color)
  const sheenCol = baseCol.clone().lerp(new THREE.Color('#fff6ea'), 0.62)
  const bump = fabricBumpTexture(fabric)

  const m = new THREE.MeshPhysicalMaterial({
    color: patterned ? '#ffffff' : color,
    roughness: fabric === 'matte' ? 0.74 : fabric === 'knit' ? 0.86 : fabric === 'ribbed' ? 0.70 : 0.78,
    metalness: 0.0,
    sheen: fabric === 'matte' ? 0.94 : fabric === 'knit' ? 0.96 : 0.92,
    sheenRoughness: fabric === 'knit' ? 0.68 : 0.50,
    sheenColor: sheenCol,
    clearcoat: 0.0,
    bumpMap: bump,
    bumpScale: fabric === 'matte' ? 0.012 : fabric === 'ribbed' ? 0.024 : fabric === 'knit' ? 0.023 : 0.020,
    envMapIntensity: 0.38,
    side: THREE.DoubleSide,
  })

  const tex = patterned ? printTexture(print, color) : null
  m.userData.texture = tex
  m.userData.bump = bump
  m.userData.uniforms = {
    uPrint: { value: tex },
    uHasPrint: { value: tex ? 1 : 0 },
    uScale: { value: 0.68 },
  }

  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, m.userData.uniforms)
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vObjPos;\nvarying vec3 vObjNrm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObjPos = position;\nvObjNrm = objectNormal;')
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vObjPos;
varying vec3 vObjNrm;
uniform sampler2D uPrint;
uniform float uHasPrint;
uniform float uScale;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
if (uHasPrint > 0.5) {
  // Smooth 360-degree cylindrical wrap around Y so prints flow cleanly over curved 3D hips
  // with zero triplanar ghosting or diagonal seam folds; blend gently to XZ on flat crotch floor.
  vec3 n = abs(normalize(vObjNrm));
  float ang = atan(vObjPos.x, vObjPos.z); // -PI..PI, seamless across front & hips
  float rad = 0.72;
  vec2 cylUv = vec2((ang * rad) * uScale, vObjPos.y * uScale);
  vec2 flatUv = vObjPos.xz * uScale;
  float flatW = smoothstep(0.68, 0.92, n.y);
  vec3 pc = mix(texture2D(uPrint, cylUv).rgb, texture2D(uPrint, flatUv).rgb, flatW);
  diffuseColor.rgb = sRGBTransferEOTF( vec4( pc, 1.0 ) ).rgb;
}
// Fine swimwear Lycra micro-knit weave grain visible at preview size (eliminates smooth molded plastic look)
float kAng = atan(vObjPos.x, vObjPos.z) * 0.72;
float knitWale = sin(kAng * 145.0) * 0.55 + sin(vObjPos.y * 190.0 + sin(kAng * 72.0) * 1.4) * 0.45;
float microWeave = sin((kAng + vObjPos.y) * 95.0) * cos((kAng - vObjPos.y) * 95.0);
diffuseColor.rgb *= (1.0 + knitWale * 0.024 + microWeave * 0.016);
`)
  }
  m.customProgramCacheKey = () => 'raffas-fabric-v6'
  return m
}

export function liningMaterial(color) {
  const c = new THREE.Color(color).multiplyScalar(0.40)
  return new THREE.MeshPhysicalMaterial({
    color: c,
    roughness: 0.92,
    sheen: 0.25,
    sheenRoughness: 0.80,
    envMapIntensity: 0.14,
    side: THREE.DoubleSide,
  })
}

export function shadowLinerMaterial(color) {
  const c = new THREE.Color(color).multiplyScalar(0.30)
  return new THREE.MeshPhysicalMaterial({
    color: c,
    roughness: 0.96,
    sheen: 0.18,
    sheenRoughness: 0.86,
    envMapIntensity: 0.10,
    side: THREE.DoubleSide,
  })
}

export function hardwareMaterial(finish) {
  if (finish === 'silver') return new THREE.MeshPhysicalMaterial({ color: '#d9dde0', metalness: 1, roughness: 0.20 })
  if (finish === 'none') return new THREE.MeshPhysicalMaterial({ color: '#e9dfcf', roughness: 0.68 })
  return new THREE.MeshPhysicalMaterial({ color: '#d4af62', metalness: 1, roughness: 0.22 })
}

export { isLight }
