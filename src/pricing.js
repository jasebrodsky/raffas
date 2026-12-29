// Concept pricing. Prices are stored as numbers in Brazilian reais (BRL),
// the approved concept prices. The market selector (the language picker) chooses
// the display currency: Português shows BRL, English shows USD, and Español,
// Français, Italiano and Deutsch show EUR.
// Concept prices only: the site is a concept preview and checkout is not open.
//
// Exchange rates used for USD and EUR display, looked up 28 Dec 2026:
// Source: European Central Bank euro foreign exchange reference rates for 28 Dec 2026,
// https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml
//   1 EUR = 6.0621 BRL
//   1 EUR = 1.0677 USD  ->  1 USD = 6.0621 / 1.0677 = 5.6777 BRL
// Cross-check: Banco Central do Brasil PTAX closing venda, 28 Dec 2026,
// USD/BRL 5.6691, EUR/BRL 6.0529 (https://olinda.bcb.gov.br PTAX CotacaoMoedaDia).
// Converted prices are rounded to whole currency units and are approximate.

export const ECB_RATES = {
  date: '2026-12-28',
  brlPerEur: 6.0621,
  usdPerEur: 1.0677,
}

const BRL_PER_USD = ECB_RATES.brlPerEur / ECB_RATES.usdPerEur

export const MARKET_CURRENCY = {
  en: 'USD',
  pt: 'BRL',
  es: 'EUR',
  fr: 'EUR',
  it: 'EUR',
  de: 'EUR',
}

const EUR_LOCALES = { es: 'es-ES', fr: 'fr-FR', it: 'it-IT', de: 'de-DE' }

export function currencyForLang(lang) {
  return MARKET_CURRENCY[lang] || 'USD'
}

export function convertFromBrl(amountBrl, currency) {
  if (currency === 'BRL') return amountBrl
  if (currency === 'USD') return Math.round(amountBrl / BRL_PER_USD)
  return Math.round(amountBrl / ECB_RATES.brlPerEur)
}

export function formatPrice(amountBrl, lang) {
  const currency = currencyForLang(lang)
  const value = convertFromBrl(amountBrl, currency)
  if (currency === 'BRL') {
    // Brazilian format: R$240, R$1.000
    return `R$${String(value).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`
  }
  if (currency === 'USD') return `$${value}`
  const locale = EUR_LOCALES[lang] || 'de-DE'
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(value)
}

// Piece prices and beach sets now live in editable content files (src/content/*.json).
export { piecePrices, beachSets } from './content'
