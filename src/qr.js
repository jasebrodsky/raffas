// Minimal QR encoder (byte mode, error correction level M, versions 1-6) for the Pix code display.
const EXP = new Uint8Array(512)
const LOG = new Uint8Array(256)
;(() => {
  let x = 1
  for (let i = 0; i < 255; i++) {
    EXP[i] = x
    LOG[x] = i
    x <<= 1
    if (x & 0x100) x ^= 0x11d
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255]
})()
const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0)

function rsGenerator(n) {
  let g = [1]
  for (let i = 0; i < n; i++) {
    const ng = new Array(g.length + 1).fill(0)
    for (let j = 0; j < g.length; j++) {
      ng[j] ^= g[j]
      ng[j + 1] ^= mul(g[j], EXP[i])
    }
    g = ng
  }
  return g
}
function rsEncode(data, n) {
  const g = rsGenerator(n)
  const res = new Array(n).fill(0)
  for (const d of data) {
    const f = d ^ res.shift()
    res.push(0)
    for (let j = 0; j < n; j++) res[j] ^= mul(g[j + 1], f)
  }
  return res
}

// [total codewords, ec per block, blocks] for level M
const VERSIONS = { 1: [26, 10, 1], 2: [44, 16, 1], 3: [70, 26, 1], 4: [100, 18, 2], 5: [134, 24, 2], 6: [172, 16, 4] }
const ALIGN = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34] }

function bch(data, poly, bits) {
  let d = data << bits
  const top = () => 31 - Math.clz32(d || 1)
  const ptop = 31 - Math.clz32(poly)
  while (d && top() >= ptop) d ^= poly << (top() - ptop)
  return d
}
function formatBits(mask) {
  const data = (0b00 << 3) | mask // M = 00
  const rem = bch(data, 0x537, 10)
  return ((data << 10) | rem) ^ 0x5412
}

export function qrMatrix(text) {
  const bytes = Array.from(new TextEncoder().encode(text))
  let version = 1
  while (version <= 6) {
    const [total, ec, blocks] = VERSIONS[version]
    if (bytes.length + 2 <= total - ec * blocks) break
    version++
  }
  if (version > 6) throw new Error('too long')
  const [total, ecLen, nBlocks] = VERSIONS[version]
  const dataLen = total - ecLen * nBlocks
  const bits = []
  const put = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1) }
  put(0b0100, 4)
  put(bytes.length, 8)
  bytes.forEach((b) => put(b, 8))
  put(0, Math.min(4, dataLen * 8 - bits.length))
  while (bits.length % 8) bits.push(0)
  const data = []
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2))
  for (let p = 0xec; data.length < dataLen; p = p === 0xec ? 0x11 : 0xec) data.push(p)
  // split blocks
  const shortLen = Math.floor(dataLen / nBlocks)
  const longCount = dataLen % nBlocks
  const dBlocks = []
  const eBlocks = []
  let off = 0
  for (let b = 0; b < nBlocks; b++) {
    const len = shortLen + (b >= nBlocks - longCount ? 1 : 0)
    const blk = data.slice(off, off + len)
    off += len
    dBlocks.push(blk)
    eBlocks.push(rsEncode(blk, ecLen))
  }
  const out = []
  for (let i = 0; i < shortLen + 1; i++) dBlocks.forEach((b) => { if (i < b.length) out.push(b[i]) })
  for (let i = 0; i < ecLen; i++) eBlocks.forEach((b) => out.push(b[i]))
  const stream = []
  out.forEach((byte) => { for (let i = 7; i >= 0; i--) stream.push((byte >> i) & 1) })

  const size = 17 + 4 * version
  const m = Array.from({ length: size }, () => new Array(size).fill(null))
  const fn = Array.from({ length: size }, () => new Array(size).fill(false))
  const set = (r, c, v) => { m[r][c] = v; fn[r][c] = true }
  const finder = (r0, c0) => {
    for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
      const rr = r0 + r, cc = c0 + c
      if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue
      const inRing = r >= 0 && r <= 6 && c >= 0 && c <= 6
      const dark = inRing && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4))
      set(rr, cc, dark ? 1 : 0)
    }
  }
  finder(0, 0); finder(0, size - 7); finder(size - 7, 0)
  for (let i = 8; i < size - 8; i++) { set(6, i, i % 2 === 0 ? 1 : 0); set(i, 6, i % 2 === 0 ? 1 : 0) }
  const al = ALIGN[version]
  for (const r of al) for (const c of al) {
    if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) continue
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) set(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1 ? 1 : 0)
  }
  set(size - 8, 8, 1)
  // reserve format areas
  for (let i = 0; i < 9; i++) { if (!fn[8][i]) set(8, i, 0); if (!fn[i][8]) set(i, 8, 0) }
  for (let i = 0; i < 8; i++) { if (!fn[8][size - 1 - i]) set(8, size - 1 - i, 0); if (!fn[size - 1 - i][8]) set(size - 1 - i, 8, 0) }

  // place data
  let idx = 0
  let up = true
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--
    for (let k = 0; k < size; k++) {
      const row = up ? size - 1 - k : k
      for (const c of [col, col - 1]) {
        if (fn[row][c]) continue
        m[row][c] = idx < stream.length ? stream[idx] : 0
        idx++
      }
    }
    up = !up
  }
  const maskFn = [
    (r, c) => (r + c) % 2 === 0,
    (r) => r % 2 === 0,
    (r, c) => c % 3 === 0,
    (r, c) => (r + c) % 3 === 0,
    (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
    (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
    (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
    (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
  ]
  const apply = (mask) => {
    const g = m.map((row) => row.slice())
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (!fn[r][c] && maskFn[mask](r, c)) g[r][c] ^= 1
    const f = formatBits(mask)
    const bit = (i) => (f >> i) & 1
    for (let i = 0; i <= 5; i++) g[8][i] = bit(i)
    g[8][7] = bit(6); g[8][8] = bit(7); g[7][8] = bit(8)
    for (let i = 9; i < 15; i++) g[14 - i][8] = bit(i)
    for (let i = 0; i < 8; i++) g[size - 1 - i][8] = bit(i)
    for (let i = 8; i < 15; i++) g[8][size - 15 + i] = bit(i)
    g[size - 8][8] = 1
    return g
  }
  const penalty = (g) => {
    let p = 0
    for (let r = 0; r < size; r++) {
      for (const line of [g[r], g.map((row) => row[r])]) {
        let run = 1
        for (let i = 1; i < size; i++) {
          if (line[i] === line[i - 1]) run++
          else { if (run >= 5) p += run - 2; run = 1 }
        }
        if (run >= 5) p += run - 2
      }
    }
    for (let r = 0; r < size - 1; r++) for (let c = 0; c < size - 1; c++) {
      const v = g[r][c]
      if (v === g[r][c + 1] && v === g[r + 1][c] && v === g[r + 1][c + 1]) p += 3
    }
    let dark = 0
    g.forEach((row) => row.forEach((v) => { dark += v }))
    p += Math.floor(Math.abs((dark * 100) / (size * size) - 50) / 5) * 10
    return p
  }
  let best = null
  let bestP = Infinity
  for (let k = 0; k < 8; k++) {
    const g = apply(k)
    const p = penalty(g)
    if (p < bestP) { bestP = p; best = g }
  }
  return best
}

export function qrSvgPath(matrix) {
  let d = ''
  matrix.forEach((row, r) => row.forEach((v, c) => { if (v) d += `M${c} ${r}h1v1h-1z` }))
  return d
}
