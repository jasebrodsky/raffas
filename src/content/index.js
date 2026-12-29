// Editable site content (src/content/*.json).
// Prices are plain numbers in Brazilian reais (BRL) and are converted for display
// by src/pricing.js.

import productsJson from './products.json'
import printsJson from './prints.json'
import momentsJson from './moments.json'
import beachesJson from './beaches.json'

export const CONTENT_LANGS = ['en', 'pt', 'es', 'fr', 'it', 'de']

const BASE = import.meta.env?.BASE_URL || '/raffas/'

// "/raffas/patterns/x.webp" -> "./patterns/x.webp"; relative values are kept as-is.
export function toRelativeAsset(value) {
  if (typeof value !== 'string') return value
  if (value.startsWith(BASE)) return './' + value.slice(BASE.length)
  return value
}

export function toPhotoName(value) {
  if (typeof value !== 'string') return value
  const file = value.split('/').pop() || ''
  return file.replace(/\.webp$/i, '').replace(/-(800|1400|2000)$/, '')
}

// Pick a language from a { en, pt, ... } map, falling back to English.
export function pick(map, lang) {
  if (map == null || typeof map !== 'object') return map
  const v = map[lang]
  return v !== undefined && v !== null && v !== '' ? v : map.en
}

export const products = productsJson.map((p) => ({
  ...p,
  designerImage: toRelativeAsset(p.designerImage),
  homeImages: (p.homeImages || []).map((img) => ({ ...img, photo: toPhotoName(img.image ?? img.photo) })),
}))

export const productById = Object.fromEntries(products.map((p) => [p.id, p]))

export const piecePrices = Object.fromEntries(products.map((p) => [p.id, p.priceBrl]))

export const prints = printsJson.map((p) => ({
  id: p.id,
  pt: p.name,
  en: p.englishName,
  subtitle: p.subtitle,
  story: p.story?.en,
  image: toRelativeAsset(p.patternImage),
  accent: p.accent,
  mood: p.mood,
}))

export const printById = Object.fromEntries(prints.map((p) => [p.id, p]))

// Story photo file names -> "./inspiration/stories/<name>.webp"
export const storyPhotos = Object.fromEntries(
  printsJson.map((p) => [
    p.id,
    (p.inspirationStory?.photos || []).map((ph) => {
      const v = toRelativeAsset(ph.photo ?? ph.image ?? '')
      const file = String(v).split('/').pop() || ''
      return file.replace(/\.webp$/i, '')
    }),
  ]),
)

// Copy editable product and print text into translation objects.
export function applyContentToTranslations(translations) {
  for (const lang of CONTENT_LANGS) {
    const t = translations[lang]
    if (!t) continue
    for (const p of productsJson) {
      if (t.stepper?.pieceStep?.pieces) {
        t.stepper.pieceStep.pieces[p.id] = {
          ...(t.stepper.pieceStep.pieces[p.id] || {}),
          who: pick(p.who, lang),
          cutNote: pick(p.cutNote, lang),
          text: pick(p.description, lang),
        }
      }
    }
    for (const p of printsJson) {
      const meta = t.home?.prints?.printMeta?.[p.id]
      if (meta) {
        meta.subtitle = pick(p.subtitle, lang)
        meta.story = pick(p.story, lang)
        meta.inspiration = pick(p.inspiration, lang)
      }
      const story = t.inspiration?.stories?.[p.id]
      if (story && p.inspirationStory) {
        story.place = pick(p.inspirationStory.place, lang)
        story.text = pick(p.inspirationStory.text, lang)
        story.captions = (p.inspirationStory.photos || []).map((ph) => pick(ph.caption, lang))
      }
    }
  }
  return translations
}

// Rio moments (PROPOSED concept prices, draft only).
// Each moment pairs a real Rio place, its original print(s), made-to-measure piece(s)
// (with Raffa's fitting always included), and an all-inclusive day or night with a local.
// Full moment per person = piece + experience per person with ~10% off.
export const fairPriceGuide = momentsJson.fairPriceGuide
export const momentsDiscountRate = momentsJson.discountRate ?? 0.1

export const moments = momentsJson.moments.map((m) => {
  const pieces = m.pieces.map((pc) => {
    const separateBrl = pc.priceBrl + m.experiencePerPersonBrl
    return {
      ...pc,
      separateBrl,
      savingsBrl: Math.max(0, separateBrl - pc.fullMomentPerPersonBrl),
    }
  })
  const pieceFromBrl = Math.min(...pieces.map((pc) => pc.priceBrl))
  const fullMomentFromBrl = Math.min(...pieces.map((pc) => pc.fullMomentPerPersonBrl))
  const minPiece = pieces.find((pc) => pc.fullMomentPerPersonBrl === fullMomentFromBrl) || pieces[0]
  return {
    ...m,
    pieces,
    pieceFromBrl,
    fullMomentFromBrl,
    fullMomentSavingsFromBrl: minPiece ? minPiece.savingsBrl : 0,
    prints: m.printIds.map((id) => printById[id]).filter(Boolean),
  }
})

// Version C · Beaches: the 9 best-known beaches in coastal order (Flamengo -> Recreio).
// Each beach is a print. Copacabana, Arpoador and Ipanema reuse existing prints
// (calcadao, arpoador, praia); Leme uses the rainbow print (formerly amoedo); Barra and Recreio have new prints.
export const beaches = beachesJson.map((b) => ({ ...b, image: toRelativeAsset(b.patternImage) }))
export const beachByPrintId = Object.fromEntries(beaches.map((b) => [b.printId, b]))
export const beachPrints = beaches
  .filter((b) => !printById[b.printId])
  .map((b) => ({ id: b.printId, pt: b.name, en: b.name, image: b.image, accent: b.accent, mood: b.mood }))
// All prints, for lookups that must also resolve the beach prints (customizer, inspiration modal).
export const allPrints = [...prints, ...beachPrints]
export const allPrintById = Object.fromEntries(allPrints.map((p) => [p.id, p]))
