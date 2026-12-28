import {
  accessoryGroups,
  cangaFitOptions,
  embroideryThreads,
  fabrics,
  fitOptions,
  fittingSlots,
  patternScales,
  pieces,
  prints,
  receiveOptions,
  sizeCharts,
  standardSizes,
  stepperColors,
} from './stepperData'

export const find = (list, id) => list.find((x) => x.id === id)
export const label = (opt) => (opt ? `${opt.pt} · ${opt.en}` : '—')

export function pieceName(id) {
  const p = find(pieces, id)
  return p ? `${p.pt} · ${p.en}` : '—'
}

export function accessorySummary(d) {
  if (!d.piece || !accessoryGroups[d.piece]) return []
  return accessoryGroups[d.piece].map((g) => ({
    title: `${g.pt} · ${g.en}`,
    value: label(find(g.options, d.details?.[g.key])),
  }))
}

export function embroiderySummary(d) {
  const text = (d.embroidery || '').trim()
  if (!text) return null
  const thread = find(embroideryThreads, d.embroideryThread)
  return thread ? `"${text}" (${thread.name})` : `"${text}"`
}

export function fabricSummary(d) {
  const pr = find(prints, d.print)
  const c = find(stepperColors, d.color)
  const sc = find(patternScales, d.patternScale)
  const rows = [
    { title: 'Estampa · Rio Print', value: label(pr) },
    {
      title: 'Cor · Color',
      value: c
        ? `${c.name}${c.en && c.en !== c.name ? ` · ${c.en}` : ''}`
        : d.print === 'solid'
          ? '—'
          : 'Paleta original · Original palette',
    },
  ]
  if (d.print && d.print !== 'solid') {
    rows.push({ title: 'Escala · Pattern scale', value: label(sc) })
  }
  rows.push({ title: 'Tecido · Fabric finish', value: label(find(fabrics, d.fabric)) })
  return rows
}

export function fitSummary(d) {
  if (d.piece === 'canga') {
    const cf = find(cangaFitOptions, d.fit)
    return cf ? `Tamanho único (1,15 × 1,75 m) · ${cf.pt}` : 'Tamanho único · One size'
  }
  const f = find(fitOptions, d.fit)
  if (!f) return '—'
  if (d.fit === 'size' && d.size) {
    const sz = find(standardSizes, d.size)
    return sz ? `Tamanho ${sz.pt} (${sz.en}) · Standard size` : `Tamanho ${d.size}`
  }
  if (d.fit === 'fitting') {
    const slot = find(fittingSlots, d.fittingSlot)
    const when = [d.fittingDate, slot ? slot.en.toLowerCase() : ''].filter(Boolean).join(', ')
    const base = `${f.pt} · ${f.en}`
    return when ? `${base} (${when})` : base
  }
  return `${f.pt} · ${f.en}`
}

export function reviewSummary(d) {
  return [
    { title: 'Receber · Receive', value: label(find(receiveOptions, d.receive)) },
    { title: 'Partida · Departure', value: d.departure || '—' },
  ]
}

export function chartFor(piece) {
  return piece === 'bikini' ? sizeCharts.bikini : sizeCharts.men
}

// Compute the immersive background theme tokens from current print + color selection.
export function computeMood(d) {
  const pr = find(prints, d.print) || prints[0]
  const col = d.color && d.color !== 'original' ? find(stepperColors, d.color) : null
  const base = pr.mood

  // When a specific Rio color swatch is selected, shift the primary wash & accent toward it.
  if (col) {
    return {
      washA: col.hex,
      washB: base.washB,
      accent: col.hex,
      badge: col.hex,
      patternImage: pr.image,
      isTinted: true,
      label: `${pr.pt} · ${col.name}`,
    }
  }

  return {
    washA: base.washA,
    washB: base.washB,
    accent: base.glow,
    badge: base.badge,
    patternImage: pr.image,
    isTinted: false,
    label: pr.pt,
  }
}
