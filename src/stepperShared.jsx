import {
  cangaFitOptions,
  cutGroups,
  detailGroups,
  fabrics,
  fitOptions,
  fittingSlots,
  measurementFields,
  patternScales,
  pieces,
  prints,
  receiveOptions,
  sizeCharts,
  stepperColors,
} from './stepperData'

export const find = (list, id) => list.find((x) => x.id === id)
export const label = (opt) => (opt ? `${opt.pt} · ${opt.en}` : '—')

export function pieceName(id) {
  const p = find(pieces, id)
  return p ? `${p.pt} · ${p.en}` : '—'
}

export function cutSummary(d) {
  if (!d.piece || !cutGroups[d.piece]) return []
  return cutGroups[d.piece].map((g) => ({
    title: `${g.pt} · ${g.en}`,
    value: label(find(g.options, d.cut[g.key])),
  }))
}

export function detailSummary(d) {
  if (!d.piece || !detailGroups[d.piece]) return []
  return detailGroups[d.piece].map((g) => ({
    title: `${g.pt} · ${g.en}`,
    value: label(find(g.options, d.details[g.key])),
  }))
}

export function fabricSummary(d) {
  const pr = find(prints, d.print)
  const c = find(stepperColors, d.color)
  const sc = find(patternScales, d.patternScale)
  const rows = [
    { title: 'Vibe / Estampa · Print', value: label(pr) },
    {
      title: 'Cor · Color',
      value: c ? `${c.name}${c.en && c.en !== c.name ? ` · ${c.en}` : ''}` : d.print === 'solid' ? '—' : 'Paleta original · Original palette',
    },
  ]
  if (d.print && d.print !== 'solid') {
    rows.push({ title: 'Escala · Pattern scale', value: label(sc) })
  }
  rows.push({ title: 'Acabamento · Fabric finish', value: label(find(fabrics, d.fabric)) })
  return rows
}

export function fitSummary(d) {
  if (d.piece === 'canga') {
    const cf = find(cangaFitOptions, d.fit)
    return cf ? `Tamanho único · ${cf.pt} · ${cf.en}` : '—'
  }
  const f = find(fitOptions, d.fit)
  if (!f) return '—'
  if (d.fit === 'size' && d.size) return `${f.pt} · ${f.en}: ${d.size}`
  if (d.fit === 'measurements') {
    const fields = measurementFields[d.piece === 'bikini' ? 'bikini' : 'men']
    const vals = fields
      .filter((m) => d.measurements[m.key])
      .map((m) => `${m.en.toLowerCase()} ${d.measurements[m.key]} ${d.unit}`)
    return vals.length ? `${f.pt} · ${f.en}: ${vals.join(', ')}` : `${f.pt} · ${f.en}`
  }
  if (d.fit === 'fitting') {
    const slot = find(fittingSlots, d.fittingSlot)
    const when = [d.fittingDate, slot ? slot.en.toLowerCase() : ''].filter(Boolean).join(', ')
    return when ? `${f.pt} · ${f.en} (${when})` : `${f.pt} · ${f.en}`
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
