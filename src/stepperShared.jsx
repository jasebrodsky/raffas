import {
  accessoryGroups,
  embroideryThreads,
  pieces,
  prints,
  sizeCharts,
  standardSizes,
} from './stepperData'

export const find = (list, id) => list?.find((x) => x.id === id)

export function pieceName(id) {
  const p = find(pieces, id)
  return p ? `${p.pt} · ${p.en}` : ''
}

export function chartFor(piece) {
  return piece === 'bikini' ? sizeCharts.bikini : sizeCharts.men
}

export function accessorySummary(d) {
  const groups = accessoryGroups[d.piece] || []
  return groups
    .map((g) => {
      const opt = find(g.options, d.details?.[g.key])
      return opt ? { key: g.key, title: `${g.pt} · ${g.en}`, shortTitle: g.pt, value: `${opt.pt} · ${opt.en}`, shortValue: opt.pt } : null
    })
    .filter(Boolean)
}

export function embroiderySummary(d) {
  const text = (d.embroidery || '').trim()
  if (!text) return null
  const thread = find(embroideryThreads, d.embroideryThread)
  return `"${text}" (${thread ? thread.name : 'Off-white'})`
}

export function sizeSummary(d) {
  if (d.piece === 'canga') return 'Tamanho único · One size (1,15 × 1,75 m)'
  const sz = find(standardSizes, d.size)
  return sz ? `${sz.pt} (${sz.en})` : 'A escolher · To select'
}

// Compute immersive page mood wash from the selected Rio pattern.
export function computeMood({ print }) {
  const pr = find(prints, print) || prints[0]
  const base = pr.mood

  return {
    washA: base.washA,
    washB: base.washB,
    accent: base.glow,
    badge: base.badge,
    patternImage: pr.image,
    label: pr.pt,
  }
}
