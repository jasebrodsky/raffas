// Editable site content for Pages CMS (.pages.yml at the repo root).
// Jason or Raffa edit the JSON files in this folder through the Pages CMS forms;
// the app reads them here. Prices are plain numbers in Brazilian reais (BRL) and
// are converted for display by src/pricing.js, exactly as before.
//
// Image values may be written by Pages CMS as public paths such as
// "/raffas/images/shorts-gen-1400.webp". They are normalised back to the
// relative paths the site has always used, so the rendered markup is unchanged.

import productsJson from './products.json'
import setsJson from './sets.json'
import experiencesJson from './experiences.json'
import printsJson from './prints.json'
import beachDayJson from './beach-day.json'
import rioNightsJson from './rio-nights.json'

export const CONTENT_LANGS = ['en', 'pt', 'es', 'fr', 'it', 'de']

const BASE = import.meta.env?.BASE_URL || '/raffas/'

// "/raffas/patterns/x.webp" -> "./patterns/x.webp"; relative values are kept as-is.
export function toRelativeAsset(value) {
  if (typeof value !== 'string') return value
  if (value.startsWith(BASE)) return './' + value.slice(BASE.length)
  return value
}

// A homepage photo is stored as one file of its responsive set, e.g.
// "/raffas/images/shorts-gen-1400.webp" (or "shorts-gen"); the Photo component
// builds the -800/-1400/-2000 variants from the base name.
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

// Sets: the "bought separately" price is the sum of the pieces' prices, and the
// saving is that total minus the set price. Neither is entered by hand.
export const beachSets = setsJson.map((s) => {
  const separate = s.pieces.reduce((sum, id) => sum + (productById[id]?.priceBrl || 0), 0)
  return {
    id: s.id,
    pieceIds: s.pieces,
    pieces: s.pieces.map((id) => productById[id]?.name || id),
    separate,
    set: s.setPriceBrl,
    save: separate - s.setPriceBrl,
  }
})

export const experiencePackages = experiencesJson
export const experiencePrice = Object.fromEntries(experiencesJson.map((e) => [e.id, e.priceBrl]))

export const prints = printsJson.map((p) => ({
  id: p.id,
  pt: p.name,
  en: p.englishName,
  story: p.story?.en,
  image: toRelativeAsset(p.patternImage),
  accent: p.accent,
  mood: p.mood,
}))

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

// Copy the editable product and print text into the translation objects, so every
// component keeps reading t.home.pieces.cards, t.stepper.pieceStep.pieces,
// t.home.prints.printMeta and t.inspiration.stories exactly as before.
export function applyContentToTranslations(translations) {
  for (const lang of CONTENT_LANGS) {
    const t = translations[lang]
    if (!t) continue
    for (const p of productsJson) {
      const card = t.home?.pieces?.cards?.[p.id]
      if (card) {
        card.cut = pick(p.cardCut, lang)
        card.customize = pick(p.cardCustomize, lang)
      }
      const step = t.stepper?.pieceStep?.pieces?.[p.id]
      if (step) {
        step.who = pick(p.who, lang)
        step.cutNote = pick(p.cutNote, lang)
        step.text = pick(p.description, lang)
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

// Beach day with a local (PROPOSED prices, draft only). Prices live in
// src/content/beach-day.json. Bundle savings are computed, never entered by hand:
// the gift package price plus the matching beach-day tier, minus the bundle price.
export const beachDay = beachDayJson
export const beachDayTiers = beachDayJson.tiers
export const beachDayBundles = beachDayJson.bundles.map((b, i) => {
  const packagePrice = experiencePrice[b.id] || 0
  const beachPrice = beachDayJson.tiers[i]?.priceBrl || 0
  const separate = packagePrice + beachPrice
  return { id: b.id, packagePrice, beachPrice, separate, bundle: b.priceBrl, save: separate - b.priceBrl }
})
export const fairPriceGuide = beachDayJson.fairPriceGuide

// Rio nights: each guest picks ONE made-to-measure piece, a dress or a shirt, in the night's print.
// Full package = one piece per guest + fitting & styling with Raffa + the all-inclusive night, ~10% off
// buying separately. Shown as a "from" price (every guest in a shirt) and a price with dresses.
export const rioNightsFitting = rioNightsJson.fittingBrl
export const rioNights = rioNightsJson.nights.map((n) => {
  const shirt = n.capsule.find((g) => g.kind === 'shirt')?.priceBrl || 0
  const dress = n.capsule.find((g) => g.kind === 'dress')?.priceBrl || 0
  return {
    ...n,
    tiers: n.tiers.map((t) => {
      const fitting = rioNightsJson.fittingBrl[t.id] || 0
      const separateShirtsBrl = t.guests * shirt + fitting + t.nightBrl
      const separateDressesBrl = t.guests * dress + fitting + t.nightBrl
      return {
        ...t,
        fittingBrl: fitting,
        separateShirtsBrl,
        separateDressesBrl,
        savingsShirtsBrl: Math.max(0, separateShirtsBrl - t.packageShirtsBrl),
        savingsDressesBrl: Math.max(0, separateDressesBrl - t.packageDressesBrl),
      }
    }),
  }
})
