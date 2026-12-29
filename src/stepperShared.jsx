import { beachPrints } from './content'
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
  return p ? p.pt : ''
}

export function chartFor(piece) {
  return piece === 'bikini' ? sizeCharts.bikini : sizeCharts.men
}

export function accessorySummary(d, t) {
  const groups = accessoryGroups[d.piece] || []
  const st = t.stepper.accessoriesStep
  return groups
    .map((g) => {
      const opt = find(g.options, d.details?.[g.key])
      if (!opt) return null
      const meta = st.groups[`${d.piece}_${g.key}`]
      const val = st.options[opt.id] || opt.en
      return {
        key: g.key,
        title: meta ? meta.title : g.en,
        shortTitle: meta ? meta.shortTitle : g.pt,
        value: val,
        shortValue: val,
      }
    })
    .filter(Boolean)
}

export function embroiderySummary(d, t) {
  const text = (d.embroidery || '').trim()
  if (!text) return null
  const thread = find(embroideryThreads, d.embroideryThread)
  const threadName = thread ? (t.stepper.embroidery.threads[thread.id] || thread.name) : t.stepper.embroidery.threads.offwhite
  return `"${text}" (${threadName})`
}

export function sizeSummary(d, t) {
  if (d.piece === 'canga') return t.stepper.size.oneSizeSummary
  const sz = find(standardSizes, d.size)
  if (!sz) return t.stepper.size.toSelect
  return t.stepper.size.primaryIsBr ? `${sz.pt} (${sz.en})` : `${sz.en} (BR ${sz.pt})`
}

// Compute immersive page mood wash from the selected Rio pattern.
export function computeMood({ print }) {
  const pr = find(prints, print) || find(beachPrints, print) || prints[0]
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
