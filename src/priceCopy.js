import { format } from './i18n'
import { formatPrice, piecePrices } from './pricing'

// Fills price placeholders in copy ({price}, {bikini}, {sunga}, {shorts}, {canga})
// with the same currency formatter the totals use, so copy follows the visitor's currency.
export const BEACH_DAY_PRICE_BRL = 520
export const FITTING_PRICE_BRL = 180
export function priceCopy(text, lang, priceBrl = BEACH_DAY_PRICE_BRL) {
  if (!text) return text
  const p = (v) => formatPrice(v, lang)
  return format(text, {
    price: p(priceBrl),
    bikini: p(piecePrices.bikini ?? 420),
    sunga: p(piecePrices.sunga ?? 340),
    shorts: p(piecePrices.shorts ?? 380),
    canga: p(piecePrices.canga ?? 240),
  })
}
