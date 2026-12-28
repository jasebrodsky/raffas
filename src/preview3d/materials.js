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
    const bands = 4
    const bh = size / bands
    for (let b = -2; b <= bands + 1; b++) {
      if (((b % 2) + 2) % 2) continue
      x.fillStyle = dark
      x.beginPath()
      for (let px = -8; px <= size + 8; px += 4) {
        const py = b * bh + Math.sin((px / size) * Math.PI * 2) * bh * 0.46
        if (px === -8) x.moveTo(px, py)
        else x.lineTo(px, py)
      }
      for (let px = size + 8; px >= -8; px -= 4) {
        const py = (b + 1) * bh + Math.sin((px / size) * Math.PI * 2) * bh * 0.46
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
  t.anisotropy = 4
  return t
}

export function fabricMaterial(color, print, fabric) {
  const patterned = print && print !== 'solid'
  const baseCol = new THREE.Color(color)
  const sheenCol = baseCol.clone().lerp(new THREE.Color('#fff4e6'), 0.65)
  const m = new THREE.MeshPhysicalMaterial({
    color: patterned ? '#ffffff' : color,
    roughness: fabric === 'matte' ? 0.72 : fabric === 'knit' ? 0.78 : fabric === 'ribbed' ? 0.64 : 0.62,
    sheen: fabric === 'matte' ? 0.68 : fabric === 'knit' ? 0.88 : 0.82,
    sheenRoughness: fabric === 'knit' ? 0.65 : 0.48,
    sheenColor: sheenCol,
    envMapIntensity: 0.42,
    side: THREE.DoubleSide,
  })
  const tex = patterned ? printTexture(print, color) : null
  m.userData.texture = tex
  m.userData.uniforms = {
    uPrint: { value: tex },
    uHasPrint: { value: tex ? 1 : 0 },
    uScale: { value: 0.62 },
    uFabric: { value: fabric === 'ribbed' ? 1 : fabric === 'textured' ? 2 : fabric === 'knit' ? 3 : 0 },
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
uniform float uScale;
uniform float uFabric;
float fabricH(vec3 p){
  if (uFabric < 0.5) return 0.0;
  if (uFabric < 1.5) return sin(p.x * 110.0) * 0.55;
  if (uFabric < 2.5) return sin(p.x*65.0)*sin(p.y*65.0)*0.5 + sin(p.z*60.0+p.y*25.0)*0.3;
  return sin(p.x*55.0 + sin(p.y*28.0)*1.3) * sin(p.y*55.0) * 0.55;
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
if (uHasPrint > 0.5) {
  vec3 n = abs(normalize(vObjNrm)); n = pow(n, vec3(4.0)); n /= (n.x+n.y+n.z);
  vec3 q = vObjPos * uScale;
  vec3 cx = texture2D(uPrint, q.zy).rgb;
  vec3 cy = texture2D(uPrint, q.xz).rgb;
  vec3 cz = texture2D(uPrint, q.xy).rgb;
  vec3 pc = cx*n.x + cy*n.y + cz*n.z;
  diffuseColor.rgb = sRGBTransferEOTF( vec4( pc, 1.0 ) ).rgb;
}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if (uFabric > 0.5) {
  float h = fabricH(vObjPos);
  vec3 dx = dFdx(vViewPosition), dy = dFdy(vViewPosition);
  vec3 r1 = cross(dy, normal), r2 = cross(normal, dx);
  float det = dot(dx, r1);
  vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
  normal = normalize(abs(det) * normal - grad * 0.008);
}`)
  }
  m.customProgramCacheKey = () => 'raffas-fabric-v3'
  return m
}

export function liningMaterial(color) {
  const c = new THREE.Color(color)
  c.multiplyScalar(0.68)
  return new THREE.MeshPhysicalMaterial({
    color: c,
    roughness: 0.88,
    sheen: 0.35,
    sheenRoughness: 0.7,
    envMapIntensity: 0.25,
    side: THREE.DoubleSide,
  })
}

export function hardwareMaterial(finish) {
  if (finish === 'silver') return new THREE.MeshPhysicalMaterial({ color: '#d9dde0', metalness: 1, roughness: 0.22 })
  if (finish === 'none') return new THREE.MeshPhysicalMaterial({ color: '#e9dfcf', roughness: 0.7 })
  return new THREE.MeshPhysicalMaterial({ color: '#d4af62', metalness: 1, roughness: 0.25 })
}

export { isLight }
