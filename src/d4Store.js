// Version D (4 steps): bag, current piece draft, orders and account, all in localStorage.
import { useSyncExternalStore } from 'react'

export const BAG_KEY = 'raffas.d4.bag.v1'
export const ORDERS_KEY = 'raffas.d4.orders.v1'
export const ACCOUNT_KEY = 'raffas.account.v1'

export const PREMIUM_BRL = 40
export const EMBROIDERY_BRL = 60
export const CANGA_SET_BRL = 200
export const CANGA_BRL = 240
export const FITTING_BRL = 180
export const BOTTLE_BRL = 150
export const ENGRAVE_BRL = 30
export const TOWEL_BRL = 180
export const HAT_BRL = 140
export const SET_INITIALS_BRL = 40
export const SET_DISCOUNT = 0.1
export const SET_DISCOUNT_MIN = 3
export const SET_KINDS = ['canga', 'towel', 'hat', 'bottle']
export const BEACH_DAY_BRL = 520
export const SHIPPING_BRL = 140
export const GIFT_TIERS_BRL = [300, 600, 1200]
export const PROMO_CODE = 'RIO10'
export const WHATSAPP_NUMBER = '5521999999999'

// Premium trims: decorative upgrades over the plain option. Metal finishes are included.
export const PREMIUM_OPTIONS = new Set(['tips', 'beads', 'piping', 'zip', 'fringe', 'pompoms'])

// Standard (included) starting details for a fresh piece in version D.
export function standardDetails(piece) {
  if (piece === 'bikini') return { hardware: 'gold', tieAccent: 'clean' }
  if (piece === 'sunga') return { hardware: 'gold', sideDetail: 'plain' }
  if (piece === 'shorts') return { hardware: 'gold', pocketZip: 'eyelet' }
  if (piece === 'canga') return { edge: 'hem' }
  return {}
}

function read(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key) || 'null')
    return v == null ? fallback : v
  } catch {
    return fallback
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* ignore */
  }
}

export const emptyCheckout = () => ({ name: '', email: '', whatsapp: '', delivery: 'pickup', address: '', city: '', postal: '', country: '', payment: 'pix' })
export const emptyBag = () => ({
  print: null, items: [], draft: null, step: 0, revealed: false, editingId: null,
  beachDayChoice: null, beachDayDate: '', guests: null, requested: false, orderId: null,
  promo: '', checkout: emptyCheckout(), dayOnly: false, redeem: null, upsellReturn: false,
})

let bagCache = null
const listeners = new Set()
function emit() {
  listeners.forEach((l) => l())
}

export function loadBag() {
  if (bagCache) return bagCache
  const b = read(BAG_KEY, null)
  bagCache = b && typeof b === 'object' ? { ...emptyBag(), ...b, items: Array.isArray(b.items) ? b.items : [], checkout: { ...emptyCheckout(), ...(b.checkout || {}) } } : emptyBag()
  return bagCache
}
export function saveBag(bag) {
  bagCache = bag
  write(BAG_KEY, bag)
  emit()
}
export function updateBag(patch) {
  const prev = loadBag()
  const next = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch }
  saveBag(next)
  return next
}
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === BAG_KEY) {
      bagCache = null
      emit()
    }
  })
}
export function useBag() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    loadBag,
  )
}

export const loadOrders = () => {
  const o = read(ORDERS_KEY, [])
  return Array.isArray(o) ? o : []
}
export function saveOrder(order) {
  const orders = loadOrders().filter((o) => o.id !== order.id)
  orders.unshift(order)
  write(ORDERS_KEY, orders)
  window.dispatchEvent(new Event('raffas-orders'))
}

export const loadAccount = () => read(ACCOUNT_KEY, null)
export function setAccount(acc) {
  if (acc) write(ACCOUNT_KEY, acc)
  else {
    try {
      localStorage.removeItem(ACCOUNT_KEY)
    } catch {
      /* ignore */
    }
  }
  window.dispatchEvent(new Event('raffas-account'))
}
export function useAccount() {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener('raffas-account', cb)
      window.addEventListener('storage', cb)
      return () => {
        window.removeEventListener('raffas-account', cb)
        window.removeEventListener('storage', cb)
      }
    },
    () => {
      const a = loadAccount()
      return a && a.email ? a.email : null
    },
  )
}

export function premiumCount(details) {
  if (!details) return 0
  return Object.values(details).filter((v) => PREMIUM_OPTIONS.has(v)).length
}

// Beach set (canga, towel, hat, bottle) attached to a bag line.
export function setLines(item) {
  const st = item && item.set
  if (!st) return []
  const main = !!item.piece && item.piece !== 'set' && !item.justSet
  return SET_KINDS.filter((k) => st[k] && st[k].qty > 0).map((k) => {
    const q = Math.max(1, Math.min(4, st[k].qty))
    const unit = k === 'canga' ? (main ? CANGA_SET_BRL : CANGA_BRL) : k === 'towel' ? TOWEL_BRL : k === 'hat' ? HAT_BRL : BOTTLE_BRL
    const opt = k === 'bottle' ? ((st[k].name || '').trim() ? ENGRAVE_BRL : 0) : ((st[k].initials || '').trim() ? SET_INITIALS_BRL : 0)
    return { kind: k, qty: q, unit, opt, total: (unit + opt) * q, size: st[k].size, text: k === 'bottle' ? (st[k].name || '') : (st[k].initials || '') }
  })
}
export const setCount = (item) => setLines(item).reduce((n, l) => n + l.qty, 0)

export function itemPrice(item, piecePrices) {
  if (!item) return { base: 0, premium: 0, embroidery: 0, canga: 0, fitting: 0, total: 0 }
  if (item.prepaid) return { base: 0, premium: 0, embroidery: 0, canga: 0, fitting: 0, bottle: 0, total: 0 }
  return withSet(item, itemPriceBase(item, piecePrices))
}

function itemPriceBase(item, piecePrices) {
  if (item.kind === 'gift') {
    const base = item.giftKind === 'day' ? BEACH_DAY_BRL * 2 : item.amount || 0
    return { base, premium: 0, embroidery: 0, canga: 0, fitting: 0, total: base }
  }
  if (!item.piece) return { base: 0, premium: 0, embroidery: 0, canga: 0, fitting: 0, total: 0 }
  const isBottle = item.piece === 'bottle'
  const qty = Math.max(1, Math.min(4, item.bottleQty || 1))
  const base = isBottle ? BOTTLE_BRL * qty : piecePrices[item.piece] || 0
  const premium = isBottle ? 0 : premiumCount(item.details) * PREMIUM_BRL
  const embroidery = (item.embroidery || '').trim() ? (isBottle ? ENGRAVE_BRL : EMBROIDERY_BRL) : 0
  const canga = item.matchCanga && item.piece !== 'canga' ? CANGA_SET_BRL : 0
  const bottle = !isBottle && item.bottleQty > 0 ? BOTTLE_BRL * Math.min(4, item.bottleQty) : 0
  const fitting = item.fitting ? FITTING_BRL : 0
  return { base, premium, embroidery, canga, fitting, bottle, total: base + premium + embroidery + canga + fitting + bottle }
}

function withSet(item, p) {
  const lines = setLines(item)
  if (!lines.length && item.piece !== 'set') return p
  const setSub = lines.reduce((a, l) => a + l.total, 0)
  const n = lines.reduce((a, l) => a + l.qty, 0)
  const setDiscount = n >= SET_DISCOUNT_MIN ? Math.round(setSub * SET_DISCOUNT) : 0
  const base = item.piece === 'set' ? 0 : p.base
  const total = (item.piece === 'set' ? 0 : p.total) + setSub - setDiscount
  return { ...p, base, setLines: lines, setSub, setCount: n, setDiscount, total }
}

export const pieceCount = (bag) => bag.items.filter((i) => i.kind !== 'gift').length

export function bagTotals(bag, piecePrices) {
  const pieces = bag.items.reduce((s, it) => s + itemPrice(it, piecePrices).total, 0)
  const n = pieceCount(bag)
  const guests = bag.guests || Math.max(1, n)
  const day = bag.beachDayChoice === 'add' && !bag.redeem ? BEACH_DAY_BRL * guests : 0
  const discount = bag.promo === PROMO_CODE ? Math.round(pieces * 0.1) : 0
  const setDiscount = bag.items.reduce((a, it) => a + (it.prepaid ? 0 : itemPrice(it, piecePrices).setDiscount || 0), 0)
  const physical = n > 0
  const shipping = physical && !bag.redeem && bag.checkout?.delivery === 'worldwide' ? SHIPPING_BRL : 0
  const subtotal = pieces + day
  let giftCredit = 0
  if (bag.redeem && bag.redeem.gift) {
    const pkg = bag.redeem.pkg
    const first = bag.items.find((i) => i.kind !== 'gift' && i.piece)
    if (first) {
      const fp = itemPrice(first, piecePrices)
      giftCredit += first.piece === 'set' ? 0 : fp.base || 0
      if (pkg === 'set' || pkg === 'day') {
        const units = []
        for (const it of bag.items) for (const l of setLines(it)) for (let k = 0; k < l.qty; k++) units.push(l.unit)
        if (first.piece === 'set') for (const l of setLines(first)) { /* included above? */ }
        units.sort((a, b) => b - a)
        giftCredit += units.slice(0, 3).reduce((a, b) => a + b, 0)
      }
    }
    if (pkg === 'day' && day > 0) giftCredit += BEACH_DAY_BRL * 2
    giftCredit = Math.min(giftCredit, subtotal - discount)
  }
  return { pieces, day, guests, discount, setDiscount, giftCredit, shipping, subtotal, total: Math.max(0, subtotal - discount - giftCredit) + shipping, count: bag.items.length }
}

export const uid = () => Math.random().toString(36).slice(2, 9)
export const orderNumber = () => 'RIO-' + Math.random().toString(36).slice(2, 7).toUpperCase()

// Intent passed between pages and the flow (reorder, matching piece, review).
export const INTENT_KEY = 'raffas.d4.intent'
export function setIntent(intent) {
  try {
    sessionStorage.setItem(INTENT_KEY, JSON.stringify(intent))
  } catch {
    /* ignore */
  }
}
export function takeIntent() {
  try {
    const v = JSON.parse(sessionStorage.getItem(INTENT_KEY) || 'null')
    sessionStorage.removeItem(INTENT_KEY)
    return v
  } catch {
    return null
  }
}
