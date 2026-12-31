import { cloneElement, useEffect, useMemo, useRef, useState } from 'react'
import { useI18n, format } from './i18n'
import { piecePrices, formatPrice } from './pricing'
import { beaches, beachByPrintId } from './content'
import BeachCoords from './BeachCoords'
import { accessoryGroups, embroideryPresets, embroideryThreads, pieces, standardSizes } from './stepperData'
import { computeMood, find, pieceName } from './stepperShared'
import PhotoCustomizer from './customizer/PhotoCustomizer'
import PreviewLightbox from './PreviewLightbox'
import InspirationModal, { InspirationCorner } from './InspirationModal'
import PiecePatternThumb from './PiecePatternThumb'
import { PieceDetails } from './PiecesSection'
import PatternBackdrop from './PatternBackdrop'
import Postcard from './Postcard'
import { setChosenBeach, shortCoords } from './beachMemory'
import { savedLayout } from './Postcard'
import { PaymentSection, payCopy } from './DPayment'
import { priceCopy } from './priceCopy'
import { d4 } from './d4copy'
import { useVersion } from './version'
import { dx } from './d4x'
import { GBagAddon, GConfirmPrompt, gEditTarget } from './GPages'
import { g as gCopy, fill as gFill } from './gCopy'
import { ShareButton, ReviewsRow } from './DSocial'
import BottleThumb from './Bottle'
import {
  useBag, updateBag, loadBag, emptyBag, emptyCheckout, standardDetails, itemPrice, bagTotals, pieceCount, uid, orderNumber, saveOrder,
  takeIntent, PREMIUM_BRL, EMBROIDERY_BRL, CANGA_SET_BRL, CANGA_BRL, FITTING_BRL, BEACH_DAY_BRL, SHIPPING_BRL, PREMIUM_OPTIONS, PROMO_CODE, BOTTLE_BRL, ENGRAVE_BRL, TOWEL_BRL, HAT_BRL, SET_INITIALS_BRL, setLines,
} from './d4Store'
import { SignInForm, SizeGuide, PromoField, openSignIn } from './DChrome'
import './d4.css'

const cPhoto = (printId) => './inspiration/' + (['calcadao', 'arpoador', 'praia'].includes(printId) ? 'c-' : '') + printId + '-1400.webp'
const ZONA_SUL = ['Leme', 'Copacabana', 'Ipanema', 'Arpoador', 'Leblon', 'Gávea', 'Jardim Botânico', 'Lagoa', 'Humaitá', 'Botafogo', 'Urca', 'Flamengo', 'Laranjeiras', 'Catete', 'Glória', 'Cosme Velho', 'São Conrado']
const BEACH_PIECES = ['bikini', 'sunga', 'shorts', 'set']
const STEPS = ['beach', 'piece', 'day', 'review']

export const freshDraft = (print) => ({
  id: uid(), print, piece: null, size: 'M', details: {}, embroidery: '', embroideryThread: 'offwhite',
  fitting: false, fittingDate: '', fittingSlot: '', fittingArea: '', matchCanga: false, bottleQty: 0,
  gift: false, giftName: '', giftEmail: '', giftMessage: '', hidePrices: false,
  setStage: false, justSet: false,
  set: { canga: { qty: 0, initials: '' }, towel: { qty: 0, initials: '' }, hat: { qty: 0, size: 'M', initials: '' }, bottle: { qty: 0, name: '' } },
})

export function sizeText(item, s) {
  if (!item.piece) return ''
  if (item.piece === 'canga') return s.size.oneSizeBadge
  if (item.piece === 'bottle') return ''
  const sz = standardSizes.find((x) => x.id === item.size)
  return sz ? (s.size.primaryIsBr ? sz.pt : sz.en) : ''
}

export function extrasText(item, t, c, price) {
  const s = t.stepper
  const out = []
  for (const g of accessoryGroups[item.piece] || []) {
    const o = g.options.find((x) => x.id === item.details?.[g.key])
    if (o) out.push(s.accessoriesStep.options[o.id] || o.en)
  }
  if ((item.embroidery || '').trim()) out.push((item.piece === 'bottle' ? c.engraveTitle : c.secEmbroidery) + ' “' + item.embroidery.trim() + '”')
  if (item.piece === 'bottle' && item.bottleQty > 1) out.push(c.bottleQty + ' ' + item.bottleQty)
  if (item.piece !== 'bottle' && item.bottleQty > 0) out.push(c.bottleAddon + (item.bottleQty > 1 ? ' × ' + item.bottleQty : ''))
  if (item.matchCanga && item.piece !== 'canga') out.push(t.beachesWizard.flow.cangaTitle)
  if (item.fitting) out.push(c.fittingTitle)
  if (item.gift) out.push(c.giftToggle + (item.giftName ? ' · ' + item.giftName : ''))
  return out
}

function Section({ id, title, summary, open, onToggle, children, locked, guided, done, onEdit, editLabel }) {
  return (
    <div className={'d4-sec' + (open ? ' is-open' : '') + (locked ? ' is-locked' : '') + (guided ? ' is-guided' : '') + (guided && !open && !done ? ' is-upcoming' : '')} data-sec={id}>
      <button type="button" className="d4-sec-head" aria-expanded={open} onClick={() => !locked && onToggle(id)} disabled={locked}>
        <span className="d4-sec-title">{title}</span>
        {!open && summary && <span className="d4-sec-chip">{summary}</span>}
        {guided && !open && done ? <span className="d4-sec-edit">{editLabel}</span> : <span className="d4-sec-caret" aria-hidden="true">{open ? '−' : '+'}</span>}
      </button>
      <div className="d4-sec-wrap" aria-hidden={!open} inert={!open ? '' : undefined}>
        <div className="d4-sec-body">{children}</div>
      </div>
    </div>
  )
}

// Smooth-scroll so an element's top sits just below the sticky header + stepper.
export function scrollBelowStepper(el, focus = true) {
  if (!el) return
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const header = document.querySelector('.site-header')
  const top = document.querySelector('.flow-d .stepper-top')
  const offset = (header ? header.getBoundingClientRect().height : 0) + (top && getComputedStyle(top).position === 'sticky' ? top.getBoundingClientRect().height : 0) + 12
  const r = el.getBoundingClientRect()
  if (r.top >= offset - 4 && r.top < window.innerHeight * 0.6) {
    if (focus) el.focus?.({ preventScroll: true })
    return
  }
  window.scrollTo({ top: Math.max(0, window.scrollY + r.top - offset), behavior: reduce ? 'auto' : 'smooth' })
  if (focus) setTimeout(() => el.focus?.({ preventScroll: true }), reduce ? 0 : 450)
}

export default function DFlow({ mode = 'shop' }) {
  const [pieceDetails, setPieceDetails] = useState(null)
  useEffect(() => {
    const on = (e) => setPieceDetails(e.detail)
    window.addEventListener('raffas-piece-details', on)
    return () => window.removeEventListener('raffas-piece-details', on)
  }, [])
  const { t, lang } = useI18n()
  const GB = (d4(lang).giftB || d4('en').giftB)
  const c = d4(lang)
  const x = dx(lang)
  const w = t.beachesWizard
  const s = t.stepper
  const fx = t.home.beaches.fittingAddon || {}
  const pc = t.home.beaches.postcard
  const bag = useBag()
  const version = useVersion()
  const guided = version === 'f' || version === 'g'
  const G = d4(lang).guided || d4('en').guided
  const price = (v) => formatPrice(v, lang)
  const [inspirationId, setInspirationId] = useState(null)
  const [open, setOpen] = useState('size')
  const [reached, setReached] = useState({})
  const [sheet, setSheet] = useState(false)
  const [guide, setGuide] = useState(false)
  const [previewFull, setPreviewFull] = useState(false)
  const [lightbox, setLightbox] = useState(false)
  useEffect(() => { setPreviewFull(false) }, [open])
  const [error, setError] = useState('')
  const [todayIso] = useState(() => new Date().toISOString().slice(0, 10))
  const headingRef = useRef(null)
  const first = useRef(true)

  // Intents from the account page, mini bag or gift page.
  useEffect(() => {
    const intent = takeIntent()
    const b = loadBag()
    const q = new URLSearchParams((window.location.hash.split('?')[1] || ''))
    const qPrint = q.get('print')
    const qPiece = q.get('piece')
    const qStart = q.get('start')
    if (mode !== 'day' && qStart && ['bikini', 'sunga', 'shorts', 'canga', 'towel', 'hat', 'bottle'].includes(qStart)) {
      const pv = null // the print cycling on the Pieces card is not a beach choice
      const main = ['bikini', 'sunga', 'shorts'].includes(qStart)
      const base = freshDraft(pv)
      const d = main ? { ...base, piece: qStart, details: standardDetails(qStart) } : { ...base, piece: 'set', justSet: true, setStage: true, set: { ...base.set, [qStart]: { ...base.set[qStart], qty: 1 } } }
      updateBag({ ...emptyBag(), door: 'piece', step: 0, startPiece: qStart, print: pv, revealed: true, draft: d })
    }
    const qDay = mode === 'day' || q.get('day') === '1'
    if (qDay && !intent) {
      // Beach-day door: beach preset (if any) -> step 2 with the day prefilled and a skip option.
      const hasP = qPrint && beachByPrintId[qPrint]
      updateBag({ ...emptyBag(), door: 'day', dayEntry: true, dayOnly: false, requested: false, print: hasP ? qPrint : null, step: hasP ? 1 : 0, beachDayChoice: 'add', draft: hasP ? freshDraft(qPrint) : null, revealed: false })
    } else if (b.dayOnly && !b.upsellReturn && !intent && !b.dayEntry) {
      updateBag({ dayOnly: false, step: b.requested ? b.step : 0 })
    }
    if (!qDay && mode !== 'day' && !intent && !qStart && qPiece && ['bikini', 'sunga', 'shorts', 'canga', 'towel', 'hat', 'bottle'].includes(qPiece) && !(qPrint && beachByPrintId[qPrint])) {
      const pv = null
      const main = ['bikini', 'sunga', 'shorts'].includes(qPiece)
      const base = freshDraft(pv)
      const d = main ? { ...base, piece: qPiece, details: standardDetails(qPiece) } : { ...base, piece: 'set', justSet: true, setStage: true, set: { ...base.set, [qPiece]: { ...base.set[qPiece], qty: 1 } } }
      updateBag({ ...emptyBag(), door: 'piece', step: 0, startPiece: qPiece, print: null, revealed: true, draft: d })
    }
    if (!qDay && mode !== 'day' && !intent && !qStart && qPrint && beachByPrintId[qPrint]) {
      const pc = ['bikini', 'sunga', 'shorts'].includes(qPiece) ? qPiece : null
      const sk = ['canga', 'towel', 'hat', 'bottle'].includes(qPiece) ? qPiece : null
      const d = { ...freshDraft(qPrint), ...(sk ? { piece: 'set', justSet: true, setStage: true, set: { ...freshDraft(qPrint).set, [sk]: { ...freshDraft(qPrint).set[sk], qty: 1 } } } : {}), ...(pc ? { piece: pc, details: standardDetails(pc), bottleQty: pc === 'bottle' ? 1 : 0 } : {}) }
      updateBag({ ...emptyBag(), print: qPrint, step: 1, door: (pc || sk) ? 'piece' : 'beach', startPiece: pc || sk || null, revealed: !!pc || !!sk, draft: d, dayOnly: false, dayEntry: false, requested: false })
    }
    if (intent?.type === 'shared' && intent.design) {
      const d = intent.design
      updateBag({ ...emptyBag(), print: d.print, step: 1, revealed: true, draft: { ...freshDraft(d.print), piece: d.piece, details: Object.keys(d.details || {}).length ? d.details : standardDetails(d.piece), embroidery: d.embroidery || '', embroideryThread: d.embroideryThread || 'offwhite', matchCanga: d.piece !== 'canga' && !!d.matchCanga } })
      return
    }
    if (intent?.type === 'redeem') {
      updateBag({ ...emptyBag(), redeem: intent.booking, print: intent.booking.print, step: intent.booking.gift && intent.booking.anyBeach ? 0 : intent.booking.pieces === 0 ? 2 : 1, beachDayChoice: intent.booking.gift && !intent.booking.day ? null : 'add', guests: intent.booking.guests, beachDayDate: intent.booking.date, checkout: { ...emptyCheckout(), email: intent.booking.email || '' } })
      return
    }
    if (q.get('gift') === '1') updateBag((b) => ({ ...b, draft: { ...(b.draft || freshDraft(b.print || 'praia')), gift: true, giftModeB: true } }))
    if (!intent) return
    if (intent.type === 'review') updateBag({ step: 3, requested: false })
    if (intent.type === 'edit') {
      const it = b.items.find((x) => x.id === intent.id)
      if (it && it.kind !== 'gift') updateBag({ draft: { ...it }, editingId: it.id, step: 1, revealed: true, print: it.print || b.print, requested: false })
    }
    if (intent.type === 'another') updateBag({ draft: freshDraft(b.print), editingId: null, step: b.print ? 1 : 0, revealed: false, requested: false })
    if (intent.type === 'reorder' && intent.item) {
      updateBag({ print: intent.item.print, draft: { ...intent.item, id: uid() }, editingId: null, step: 1, revealed: true, requested: false })
    }
    if (intent.type === 'match' && intent.item) {
      const next = intent.item.piece === 'canga' ? 'bikini' : 'canga'
      updateBag({ print: intent.item.print, draft: { ...freshDraft(intent.item.print), piece: next, details: standardDetails(next) }, editingId: null, step: 1, revealed: true, requested: false })
    }
    if (intent.type === 'fresh') updateBag({ requested: false, step: b.items.length ? 1 : 0 })
  }, [])

  const dayFlow = false // d6: one flow, one 4-step stepper
  const step = STEPS[bag.step] || 'beach'
  useEffect(() => {
    if (version !== 'g' || bag.requested) return
    if ((STEPS[bag.step] || 'beach') !== 'review') updateBag({ step: 3 })
  }, [version, bag.step, bag.requested])
  const door = bag.door === 'piece' || bag.door === 'day' ? bag.door : 'beach'
  const pos = Math.max(0, Math.min(3, bag.step))
  const [hoverPrint, setHoverPrint] = useState(null)
  // Piece door before a beach is chosen: no invented default print. Show the hovered/focused beach, else neutral.
  const previewPrint = bag.print || (door === 'piece' ? hoverPrint : null) || (door === 'piece' ? null : 'praia')
  const pieceSaved = door === 'piece' && !!(bag.startPiece || bag.draft?.piece || bag.items.some((i) => i.kind !== 'gift'))
  const goPos = (k) => {
    const target = Math.max(0, Math.min(3, k))
    if (target >= 1 && !bag.print && !pieceSaved) { updateBag({ step: 0 }); setError(''); return }
    updateBag({ step: target })
    setError('')
  }
  const redeem = bag.redeem && !bag.redeem.gift ? bag.redeem : null
  const giftR = bag.redeem && bag.redeem.gift ? bag.redeem : null
  useEffect(() => {
    document.title = t.meta.designTitle
  }, [t.meta.designTitle])
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    window.scrollTo({ top: 0, behavior: 'auto' })
    headingRef.current?.focus({ preventScroll: true })
  }, [step, bag.requested])
  const subRef = useRef(null)
  const subKey = bag.step + '|' + !!bag.revealed + '|' + !!bag.draft?.setStage
  useEffect(() => {
    if (subRef.current === null) { subRef.current = subKey; return }
    if (subRef.current === subKey) return
    subRef.current = subKey
    const t = setTimeout(() => {
      const el = document.querySelector('.flow-d .stepper-main .step')
      if (!el) return
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const header = document.querySelector('.site-header')
      const topBar = document.querySelector('.flow-d .stepper-top')
      const offset = (header ? header.getBoundingClientRect().height : 0) + (topBar && getComputedStyle(topBar).position === 'sticky' ? topBar.getBoundingClientRect().height : 0) + 12
      window.scrollTo({ top: Math.max(0, window.scrollY + el.getBoundingClientRect().top - offset), behavior: reduce ? 'auto' : 'smooth' })
      headingRef.current?.focus({ preventScroll: true })
    }, 60)
    return () => clearTimeout(t)
  }, [subKey])

  const draft = bag.draft || (bag.door === 'piece' && bag.items.find((i) => i.kind !== 'gift')) || freshDraft(bag.print)
  const advanceSection = (id) => {
    const order = ['size', 'details', 'embroidery', 'gift']
    const next = order[order.indexOf(id) + 1]
    if (guided) setReached((r) => ({ ...r, [id]: true }))
    if (!next) { if (guided) setDraft({ setStage: true }); return }
    setOpen(next)
    setTimeout(() => {
      const head = document.querySelector('.d4-sec[data-sec="' + next + '"] .d4-sec-head')
      if (head) { head.setAttribute('tabindex', '-1'); scrollBelowStepper(head) }
    }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 380)
  }
  const setDraft = (patch) => updateBag((b) => ({ ...b, draft: { ...(b.draft || freshDraft(b.print)), ...patch } }))
  const beach = bag.print ? beachByPrintId[bag.print] : null
  const prevStep = useRef(null)
  const dir = prevStep.current != null && bag.step < prevStep.current ? 'back' : 'fwd'
  useEffect(() => { prevStep.current = bag.step }, [bag.step])
  const beachName = beach ? beach.name : ''
  const mood = computeMood({ print: bag.print || 'calcadao' })
  const beachPieces = BEACH_PIECES.filter((id) => id !== 'bottle' || !redeem).map((id) => (id === 'set' ? { id: 'set', pt: d4(lang).set.justSet } : find(pieces, id))).filter(Boolean)
  const go = (n) => {
    let target = Math.max(0, Math.min(3, n))
    if (target >= 1 && !bag.print && !pieceSaved) target = 0
    if (target >= 2 && !bag.items.length && !bag.draft?.piece && !bag.dayOnly) target = 1
    updateBag({ step: target })
    setError('')
  }

  const chooseBeach = (printId) => {
    const bb = beachByPrintId[printId]
    if (bb) setChosenBeach(bb.id)
    updateBag((b) => {
      let d = b.draft && !b.draft.piece ? { ...b.draft, print: printId } : b.draft ? { ...b.draft, print: printId } : freshDraft(printId)
      const sp = b.startPiece
      let revealed = b.revealed
      if (sp && !d.piece) {
        if (['bikini', 'sunga', 'shorts'].includes(sp)) d = { ...d, print: printId, piece: sp, details: standardDetails(sp) }
        else {
          const base = freshDraft(printId)
          d = { ...base, piece: 'set', justSet: true, setStage: true, set: { ...base.set, [sp]: { ...base.set[sp], qty: 1 } } }
          revealed = true
        }
      }
      return { ...b, print: printId, draft: d, revealed }
    })
  }
  const choosePiece = (pieceId) =>
    updateBag((b) => {
      const d = b.draft || freshDraft(b.print)
      return { ...b, draft: { ...d, print: b.print, piece: pieceId, justSet: pieceId === 'set', setStage: false, bottleQty: pieceId === 'bottle' ? Math.max(1, d.bottleQty || 1) : d.piece === 'bottle' ? 0 : d.bottleQty || 0, details: d.piece === pieceId && Object.keys(d.details || {}).length ? d.details : standardDetails(pieceId), matchCanga: pieceId === 'canga' ? false : d.matchCanga } }
    })

  const totals = bagTotals(bag, piecePrices)
  const draftPrice = itemPrice(draft, piecePrices)
  const nPieces = pieceCount(bag)
  const guests = bag.guests || Math.max(1, nPieces + (bag.editingId ? 0 : 0))
  const editing = !!bag.editingId
  const liveTotal = totals.total + (step === 'piece' && draft.piece && !editing ? draftPrice.total : step === 'piece' && editing ? draftPrice.total - itemPrice(bag.items.find((x) => x.id === bag.editingId), piecePrices).total : 0)

  const isCanga = draft.piece === 'canga'
  const isBottle = draft.piece === 'bottle'
  const activeThread = embroideryThreads.find((th) => th.id === draft.embroideryThread) || embroideryThreads[0]
  const coordsText = beach ? shortCoords(beach.coords) : ''

  const flyToBag = () => {
    try {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const src = [...document.querySelectorAll('.stepper-preview .preview-card img, .stepper-preview .preview-card canvas, .stepper-main img, .stepper-main canvas')].find((el) => el.offsetParent !== null && el.getBoundingClientRect().width > 60)
      const targets = [...document.querySelectorAll('.d4-bag-icon')].filter((el) => el.offsetParent !== null)
      const target = targets[0]
      if (!src || !target) return
      const a = src.getBoundingClientRect(); const b = target.getBoundingClientRect()
      const ghost = src.cloneNode(true)
      ghost.className = 'd4-fly'
      Object.assign(ghost.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' })
      document.body.appendChild(ghost)
      const dx = b.left + b.width / 2 - (a.left + a.width / 2); const dy = b.top + b.height / 2 - (a.top + a.height / 2)
      const anim = ghost.animate([
        { transform: 'translate(0,0) scale(1)', opacity: 0.95 },
        { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 60}px) scale(0.5)`, opacity: 0.9, offset: 0.55 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.08)`, opacity: 0.2 },
      ], { duration: 450, easing: 'cubic-bezier(.4,.0,.2,1)' })
      anim.onfinish = () => { ghost.remove(); target.classList.remove('is-bump'); void target.offsetWidth; target.classList.add('is-bump'); setTimeout(() => target.classList.remove('is-bump'), 450) }
    } catch { /* ignore */ }
  }
  const addToBag = () => {
    if (!draft.piece) return
    if (!editing && !bag.redeem) flyToBag()
    updateBag((b) => {
      const item = { ...draft, print: b.print || 'praia', kind: 'piece', prepaid: !!b.redeem }
      const items = b.editingId ? b.items.map((x) => (x.id === b.editingId ? item : x)) : [...b.items, item]
      return { ...b, items, editingId: null }
    })
    if (editing) {
      updateBag({ step: 3, draft: null })
    } else if (bag.redeem) {
      const want = bag.redeem.pieces ?? 1
      if (bag.items.length + 1 < want) {
        updateBag((b) => ({ ...b, draft: freshDraft(b.print), step: 1, revealed: false }))
        setOpen('size')
      } else updateBag({ step: 3, draft: null })
    } else setSheet(true)
  }
  const designAnother = () => {
    setSheet(false)
    updateBag((b) => ({ ...b, draft: freshDraft(b.print), step: 1, revealed: false }))
    setOpen('size')
  }
  const continueDay = () => {
    setSheet(false)
    if (bag.upsellReturn) {
      updateBag({ upsellReturn: false, draft: null, step: 3 })
      window.location.hash = '#/design'
      return
    }
    updateBag((b) => ({ ...b, draft: null, step: b.beachDayChoice ? 3 : 2 }))
  }

  const detailSummary = (accessoryGroups[draft.piece] || [])
    .map((g) => {
      const o = g.options.find((x) => x.id === draft.details?.[g.key])
      return o ? s.accessoriesStep.options[o.id] || o.en : null
    })
    .filter(Boolean)
    .join(' · ')
  const premiumDraft = itemPrice(draft, piecePrices).premium

  const sections = []

  const sizeSection = (
    <Section id="size" title={c.secSize} open={open === 'size'} onToggle={(id) => setOpen(open === id ? null : id)}
      summary={[isCanga ? c.oneSize : sizeText(draft, s), draft.fitting ? c.fittingTitle : null].filter(Boolean).join(' · ')}>
      <div className="d4-size-row">
        <div className="d4-size-main">
          <div className="d4-size-head">
            <span className="field-label">{isCanga ? s.size.oneSizeTitle : s.size.standardTitle}</span>
            <button type="button" className="bw-link-btn d4-guide-link" onClick={() => setGuide(true)}>{c.sizeGuide}</button>
          </div>
          {isCanga ? (
            <div className="canga-size-inline">
              <span className="canga-size-badge">{s.size.oneSizeBadge}</span>
              <span>{s.size.oneSizeDetail}</span>
            </div>
          ) : (
            <div className="size-pills" role="radiogroup" aria-label={s.size.radiogroupAria}>
              {standardSizes.map((sz) => (
                <button key={sz.id} type="button" role="radio" aria-checked={draft.size === sz.id} className={'size-pill' + (draft.size === sz.id ? ' is-selected' : '')} onClick={() => { setDraft({ size: sz.id }); if (!guided) advanceSection('size') }}>
                  <strong>{s.size.primaryIsBr ? sz.pt : sz.en}</strong>
                </button>
              ))}
            </div>
          )}
        </div>
        {!redeem && (() => {
          const F = d4(lang).fit
          const hood = draft.fittingHood || ''
          const ok = !!hood && hood !== 'other'
          return (
        <div className={'bw-addon-block bw-fit-inline d4-fit' + (draft.fitting ? ' is-selected' : '')}>
          <label className="d4-fit-where">
            <span>{F.where}</span>
            <select value={hood} onChange={(e) => { const v = e.target.value; setDraft({ fittingHood: v, fitting: v && v !== 'other' ? draft.fitting : false }) }}>
              <option value="">{F.pick}</option>
              {ZONA_SUL.map((z) => <option key={z} value={z}>{z}</option>)}
              <option value="atelier">{F.atelier}</option>
              <option value="other">{F.other}</option>
            </select>
          </label>
          {hood === 'other' && <p className="d4-fit-outside">{F.outside} <button type="button" className="bw-link-btn" onClick={() => setGuide(true)}>{F.sizeGuide}</button></p>}
          <button type="button" role="switch" aria-checked={!!draft.fitting} disabled={!ok} className={'bw-addon-card bw-fitting-card' + (draft.fitting ? ' is-selected' : '') + (!ok ? ' is-disabled' : '')} onClick={() => ok && setDraft({ fitting: !draft.fitting })}>
            <span className="bw-addon-check" aria-hidden="true">{draft.fitting ? '✓' : '+'}</span>
            <span className="bw-addon-text">
              <span className="eyebrow">{w.flow.fitAsk}</span>
              <strong>{c.fittingTitle}</strong>
              <span className="bw-fit-inline-meta">{c.fittingMeta} · + {price(FITTING_BRL)}</span>
            </span>
          </button>
          {draft.fitting && ok && (
            <div className="bw-fitting-picker">
              <p className="bw-fitting-note">{fx.requestedNote}</p>
              <div className="bw-fitting-fields">
                <label>
                  <span>{fx.dateLabel}</span>
                  <input type="date" value={draft.fittingDate || ''} min={todayIso} onChange={(e) => setDraft({ fittingDate: e.target.value })} />
                </label>
                {hood !== 'atelier' && (
                  <>
                    <label>
                      <span>{F.street}</span>
                      <input type="text" value={draft.fittingArea || ''} placeholder={fx.areaPlaceholder} maxLength={80} onChange={(e) => setDraft({ fittingArea: e.target.value })} />
                    </label>
                    <label>
                      <span>{F.apt}</span>
                      <input type="text" value={draft.fittingApt || ''} maxLength={30} onChange={(e) => setDraft({ fittingApt: e.target.value })} />
                    </label>
                  </>
                )}
              </div>
              <div className="bw-fitting-slots" role="radiogroup" aria-label={fx.slotLabel}>
                <span className="bw-fitting-slots-label">{fx.slotLabel}</span>
                {['morning', 'afternoon', 'evening'].map((slot) => (
                  <button key={slot} type="button" role="radio" aria-checked={draft.fittingSlot === slot} className={'bw-slot' + (draft.fittingSlot === slot ? ' is-selected' : '')} onClick={() => setDraft({ fittingSlot: slot })}>
                    {fx.slots?.[slot] || slot}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
          )
        })()}
      </div>
      <button type="button" className="btn btn-outline d4-next" onClick={() => advanceSection('size')}>{c.next}: {redeem ? c.secGift : guided ? G.finish : c.secDetails}</button>
    </Section>
  )
  if (!isBottle) sections.push(sizeSection)
  if (redeem) sections.push(<p key="rx" className="d4-extras-included">{x.extrasIncluded}</p>)

  if (!redeem && !isBottle) sections.push(
    <Section key="details" id="details" title={guided ? G.finish : c.secDetails} open={open === 'details'} onToggle={(id) => setOpen(open === id ? null : id)}
      summary={detailSummary + (premiumDraft ? ' · + ' + price(premiumDraft) : '')}>
      <div className="bw-details-groups">
        {(accessoryGroups[draft.piece] || []).map((g) => {
          const groupCopy = s.accessoriesStep.groups[draft.piece + '_' + g.key]
          return (
            <div className="opt-group" key={g.key}>
              <div className="opt-group-head">
                <h2>{groupCopy ? groupCopy.title : g.en}</h2>
                {groupCopy?.hint && <p className="opt-group-hint">{groupCopy.hint}</p>}
              </div>
              <div className={'opt-grid ' + (g.options.length === 2 ? 'opt-grid-2' : 'opt-grid-3')} role="radiogroup" aria-label={groupCopy ? groupCopy.title : g.en}>
                {g.options.map((o) => {
                  const selected = draft.details?.[g.key] === o.id
                  const prem = PREMIUM_OPTIONS.has(o.id)
                  return (
                    <button key={o.id} type="button" role="radio" aria-checked={selected} className={'opt-btn d4-opt' + (selected ? ' is-selected' : '')} onClick={() => { setDraft({ details: { ...draft.details, [g.key]: o.id } }); const gs = accessoryGroups[draft.piece] || []; if (!guided && gs.every((gg) => gg.key === g.key || draft.details?.[gg.key])) advanceSection('details') }}>
                      <strong>{s.accessoriesStep.options[o.id] || o.en}</strong>
                      <span className="d4-opt-price">{prem ? '+ ' + price(PREMIUM_BRL) : c.free}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
      <button type="button" className="btn btn-outline d4-next" onClick={() => advanceSection('details')}>{c.next}: {c.secEmbroidery}</button>
    </Section>,
  )

  const embOn = !!(draft.embroidery || '').trim()
  if (!redeem) sections.push(
    <Section key="emb" id="embroidery" title={isBottle ? c.engraveTitle : c.secEmbroidery} open={open === 'embroidery'} onToggle={(id) => setOpen(open === id ? null : id)}
      summary={embOn ? '“' + draft.embroidery.trim() + '” · + ' + price(isBottle ? ENGRAVE_BRL : EMBROIDERY_BRL) : isBottle ? c.engraveNone : c.embNone}>
      <p className="opt-group-hint">{isBottle ? c.engraveHint : s.embroidery.hint}</p>
      <div className="preset-row" aria-label={s.embroidery.presetsAria}>
        <button type="button" className={'preset-chip' + (!embOn ? ' is-selected' : '')} onClick={() => { setDraft({ embroidery: '' }); if (!guided) advanceSection('embroidery') }}>{guided ? (isBottle ? c.engraveNone : G.noEmbroidery) : <>{isBottle ? c.engraveNone : c.embNone} · {c.free}</>}</button>
        {beach && (
          <button type="button" className={'preset-chip preset-chip-coords' + (draft.embroidery.trim() === coordsText ? ' is-selected' : '')} onClick={() => { const was = draft.embroidery.trim() === coordsText; setDraft({ embroidery: was ? '' : coordsText }); if (!was && !guided) advanceSection('embroidery') }}>
            {t.home.beaches.coordsEmbroidery} · {coordsText} · + {price(isBottle ? ENGRAVE_BRL : EMBROIDERY_BRL)}
          </button>
        )}
        {embroideryPresets.map((p) => {
          const active = draft.embroidery.trim().toLowerCase() === p.text.toLowerCase()
          return (
            <button key={p.id} type="button" className={'preset-chip' + (active ? ' is-selected' : '')} onClick={() => { setDraft({ embroidery: active ? '' : p.text }); if (!active && !guided) advanceSection('embroidery') }}>
              {p.label} · + {price(isBottle ? ENGRAVE_BRL : EMBROIDERY_BRL)}
            </button>
          )
        })}
      </div>
      <div className="embroidery-input-row">
        <label className="field">
          <span className="field-label">{isBottle ? c.engraveLabel : s.embroidery.inputLabel} · + {price(isBottle ? ENGRAVE_BRL : EMBROIDERY_BRL)}</span>
          <input type="text" maxLength={22} value={draft.embroidery || ''} placeholder={s.embroidery.inputPlaceholder} onChange={(e) => setDraft({ embroidery: e.target.value })} />
        </label>
        {embOn && (
          <div className="embroidery-preview" aria-label={s.embroidery.previewAria}>
            <span className="embroidery-preview-eyebrow">{s.embroidery.previewLabel}</span>
            <span className="embroidery-stitch" style={{ color: activeThread.id === 'offwhite' ? '#f5efe4' : activeThread.hex, background: activeThread.id === 'offwhite' ? '#1e1a18' : 'rgba(245, 239, 228, 0.92)' }}>{draft.embroidery.trim()}</span>
          </div>
        )}
      </div>
      {embOn && !isBottle && (
        <div className="thread-row">
          <span className="field-label">{s.embroidery.threadLabel}</span>
          <div className="thread-pills" role="radiogroup" aria-label={s.embroidery.threadAria}>
            {embroideryThreads.map((th) => (
              <button key={th.id} type="button" role="radio" aria-checked={draft.embroideryThread === th.id} className={'thread-pill' + (draft.embroideryThread === th.id ? ' is-selected' : '')} onClick={() => setDraft({ embroideryThread: th.id })}>
                <span className="thread-dot" style={{ background: th.hex }} aria-hidden="true" />
                <span>{s.embroidery.threads[th.id] || th.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {guided ? (
        <div className="d4-next-row is-guided">
          <button type="button" className="btn btn-outline d4-next" onClick={() => advanceSection('embroidery')}>{c.next}: {c.secGift}</button>
          <button type="button" className="bw-link-btn d4-skip" onClick={() => { setDraft({ embroidery: '' }); advanceSection('embroidery') }}>{G.skip}</button>
        </div>
      ) : (
        <button type="button" className="btn btn-outline d4-next" onClick={() => advanceSection('embroidery')}>{c.next}: {c.secGift}</button>
      )}
    </Section>,
  )

  sections.push(
    <Section key="gift" id="gift" title={c.secGift} open={open === 'gift'} onToggle={(id) => setOpen(open === id ? null : id)} summary={draft.gift ? c.giftToggle + (draft.giftName ? ' · ' + draft.giftName : '') : c.none}>
      <label className="d4-check">
        <input type="checkbox" checked={!!draft.gift} onChange={(e) => setDraft({ gift: e.target.checked })} />
        <span>{c.giftToggle}</span>
      </label>
      {draft.gift && (
        <div className="d4-form-grid">
          <label><span>{c.giftRecipient}</span><input type="text" value={draft.giftName} maxLength={60} onChange={(e) => setDraft({ giftName: e.target.value })} /></label>
          <label><span>{c.giftEmail}</span><input type="email" value={draft.giftEmail} onChange={(e) => setDraft({ giftEmail: e.target.value })} /></label>
          <label className="d4-span"><span>{c.giftMessage}</span><textarea rows={3} maxLength={240} value={draft.giftMessage} onChange={(e) => setDraft({ giftMessage: e.target.value })} /></label>
          <label className="d4-check d4-span"><input type="checkbox" checked={!!draft.hidePrices} onChange={(e) => setDraft({ hidePrices: e.target.checked })} /><span>{c.hidePrices}</span></label>
          <fieldset className="d4-span d4-gift-ship"><legend>{GB.shipTo}</legend>
            <label className="d4-check"><input type="radio" name="giftShip" checked={(draft.giftShipTo || 'recipient') === 'recipient'} onChange={() => setDraft({ giftShipTo: 'recipient' })} /><span>{GB.toRecipient}</span></label>
            <label className="d4-check"><input type="radio" name="giftShip" checked={draft.giftShipTo === 'giver'} onChange={() => setDraft({ giftShipTo: 'giver' })} /><span>{GB.toMe}</span></label>
          </fieldset>
          {(draft.giftShipTo || 'recipient') === 'recipient' && <label className="d4-span"><span>{GB.recipientAddress}</span><input type="text" value={draft.giftAddress || ''} onChange={(e) => setDraft({ giftAddress: e.target.value })} /></label>}
          <label className="d4-check d4-span"><input type="checkbox" checked={!!draft.giftConfirmSize} onChange={(e) => setDraft({ giftConfirmSize: e.target.checked })} /><span>{GB.confirmSizeOpt}</span></label>
          {draft.giftConfirmSize && <p className="d4-span d4-gift-size-note">{GB.confirmSizeNote}</p>}
        </div>
      )}
      <p className="d4-gift-link"><a href="#/gift">{c.giftBeach} →</a></p>
    </Section>,
  )

  const guidedIds = sections.filter((el) => el && el.props && el.props.id).map((el) => el.props.id)
  const curIdx = Math.max(0, guidedIds.indexOf(open))
  const guidedSections = sections.map((el) => {
    if (!el || !el.props || !el.props.id) return el
    const id = el.props.id
    const idx = guidedIds.indexOf(id)
        const done = idx < curIdx || !!reached[id]
    let summary = el.props.summary
    if (id === 'embroidery') summary = embOn ? '“' + draft.embroidery.trim() + '”' + (draft.embroideryThread && !isBottle ? ' · ' + (s.embroidery.threads[draft.embroideryThread] || '') : '') : G.noEmbroidery
    return cloneElement(el, { guided: true, open: id === (guidedIds.includes(open) ? open : guidedIds[0]), done, summary, editLabel: G.edit, onToggle: () => setOpen(id) })
  })
  const lastGuided = guidedIds[guidedIds.length - 1]

  const totalLines = (
    <dl className="d4-lines">
      {step === 'piece' && draft.piece && (
        <>
          {draft.piece !== 'set' && <div><dt><span lang="pt-BR">{pieceName(draft.piece)}</span></dt><dd>{redeem ? x.included : price(draftPrice.base)}</dd></div>}
          {draftPrice.premium > 0 && <div><dt>{c.secDetails} · {c.premiumNote}</dt><dd>+ {price(draftPrice.premium)}</dd></div>}
          {draftPrice.embroidery > 0 && <div><dt>{isBottle ? c.engraveTitle : c.embCustom}</dt><dd>+ {price(draftPrice.embroidery)}</dd></div>}
          {draftPrice.canga > 0 && <div><dt>{w.flow.cangaTitle}</dt><dd>+ {price(draftPrice.canga)}</dd></div>}
          {draftPrice.bottle > 0 && <div><dt>{c.bottleAddon}{(draft.bottleQty || 0) > 1 ? ' × ' + draft.bottleQty : ''}</dt><dd>+ {price(draftPrice.bottle)}</dd></div>}
          {draftPrice.fitting > 0 && <div><dt>{c.fittingTitle}</dt><dd>+ {price(draftPrice.fitting)}</dd></div>}
          {setLines(draft).map((l) => <div key={l.kind}><dt>{l.kind === 'bottle' ? c.bottle : l.kind === 'towel' ? d4(lang).set.towel : l.kind === 'hat' ? d4(lang).set.hat : d4(lang).set.canga}{l.qty > 1 ? ' × ' + l.qty : ''}</dt><dd>+ {price(l.total)}</dd></div>)}
          {draftPrice.setDiscount > 0 && <div><dt>{d4(lang).set.setDiscount}</dt><dd>− {price(draftPrice.setDiscount)}</dd></div>}
        </>
      )}
      {bag.items.length > 0 && step !== 'piece' && version !== 'g' && <div><dt>{bag.items.length} {bag.items.length === 1 ? c.piece : c.pieces}</dt><dd>{redeem ? x.included : price(totals.pieces)}</dd></div>}
      {bag.items.length > 0 && step !== 'piece' && version === 'g' && bag.items.flatMap((it) => {
        const p = itemPrice(it, piecePrices)
        const rows = []
        if (it.kind === 'gift') {
          rows.push(<div key={it.id}><dt>{c.giftCard}</dt><dd>{it.prepaid ? x.included : price(p.total)}</dd></div>)
          return rows
        }
        const sl = setLines(it)
        const setSub = sl.reduce((a, l) => a + l.total, 0)
        const mainTotal = it.piece === 'set' ? 0 : Math.max(0, p.total - setSub + (p.setDiscount || 0))
        if (it.piece && it.piece !== 'set') rows.push(<div key={it.id + '-main'}><dt><span lang="pt-BR">{it.piece === 'bottle' ? c.bottle : pieceName(it.piece)}</span></dt><dd>{it.prepaid || redeem ? x.included : price(mainTotal)}</dd></div>)
        for (const l of sl) rows.push(<div key={it.id + '-' + l.kind}><dt>{l.kind === 'bottle' ? c.bottle : l.kind === 'towel' ? d4(lang).set.towel : l.kind === 'hat' ? d4(lang).set.hat : d4(lang).set.canga}{l.qty > 1 ? ' × ' + l.qty : ''}</dt><dd>{it.prepaid ? x.included : price(l.total)}</dd></div>)
        return rows
      })}
      {bag.items.length > 0 && step === 'piece' && <div><dt>{c.bag} · {bag.items.length}</dt><dd>{redeem ? x.included : price(totals.pieces + (totals.setDiscount || 0) - (editing ? itemPrice(bag.items.find((x) => x.id === bag.editingId), piecePrices).total : 0))}</dd></div>}
      {totals.day > 0 && <div><dt>{c.dayTitle}</dt><dd>{price(totals.day)}</dd></div>}
      {totals.setDiscount > 0 && <div><dt>{d4(lang).set.setDiscount}</dt><dd>− {price(totals.setDiscount)}</dd></div>}
          {totals.giftCredit > 0 && <div><dt>{d4(lang).giftFlow.giftFrom.replace('{name}', bag.redeem?.from || 'Raffa’s')} · {d4(lang).giftFlow.included}</dt><dd>− {price(totals.giftCredit)}</dd></div>}
          {totals.discount > 0 && <div><dt>{c.discount} · RIO10</dt><dd>− {price(totals.discount)}</dd></div>}
      {step === 'beach' && pieceSaved && !liveTotal && draft.piece ? <div className="d4-lines-sum"><dt>{(d4(lang).piecesHome || d4('en').piecesHome).from.replace('{price}', '').trim()}</dt><dd>{price(draft.piece === 'set' ? setFromPrice(bag.startPiece) : piecePrices[draft.piece] || 0)}</dd></div> : <div className="d4-lines-sum"><dt>{c.total}</dt><dd>{redeem ? x.included : price(Math.max(0, liveTotal))}</dd></div>}
    </dl>
  )

  // ---------- Thank-you ----------
  const detailsModal = pieceDetails ? <PieceDetails info={pieceDetails} lang={lang} onClose={() => setPieceDetails(null)} /> : null
  const order = bag.requested && bag.orderId ? loadOrderSafe(bag.orderId) : null
  if (bag.requested) {
    const items = bag.items
    const firstPiece = items.find((i) => i.kind !== 'gift')
    const giftItem = items.find((i) => i.gift && i.giftName) || items.find((i) => i.kind === 'gift')
    const recipient = giftItem ? (giftItem.kind === 'gift' ? giftItem.toName : giftItem.giftName) : ''
    const pb = beach || (firstPiece && beachByPrintId[firstPiece.print]) || beaches[0]
    return (
      <div id="design-stepper" className={'stepper beaches-wizard stepper-mood-carry has-photo-backdrop flow-d d4' + (pb ? ' has-chosen-pattern' : '')} style={{ '--mood-a': mood.washA, '--mood-b': mood.washB, '--mood-accent': mood.accent }}>
        <div className="stepper-backdrop" aria-hidden="true"><div className="stepper-backdrop-wash" /><PatternBackdrop image={pb ? cPhoto(pb.printId) : null} photo /><div className="stepper-backdrop-vignette" /></div>
        <div className="stepper-shell d4-thanks">
          <div className="requested-box requested-postcard" role="status">
            <Postcard
              labels={pc}
              card={{
                beachId: pb.id, beachName: pb.name, coords: pb.coords, photo: cPhoto(pb.printId), swatch: pb.image,
                pieceImage: firstPiece ? './panorama/piece-' + pb.printId + '.webp' : null,
                stamp: pc.stamp, printName: (t.home.prints.printMeta[pb.printId] || {}).subtitle || '',
                title: w.total.requestedTitle, body: bag.beachDayChoice === 'add' ? w.total.requestedBodyDay : w.total.requestedBody,
                piece: firstPiece ? (firstPiece.piece === 'bottle' ? c.bottle : pieceName(firstPiece.piece)) : '', size: '', embroidery: '',
                collage: true, pieceId: firstPiece ? firstPiece.piece : null,
                collagePieces: (() => { const list = items.filter((i) => i.kind !== 'gift').map((i) => ({ pieceId: i.piece === 'set' ? (setLines(i)[0] || {}).kind || 'canga' : i.piece, printId: i.print, swatch: (beachByPrintId[i.print] || pb).image })); for (const i of items) { for (const l of setLines(i)) { if (!(i.piece === 'set' && l === setLines(i)[0]) && !list.some((x) => x.pieceId === l.kind)) list.push({ pieceId: l.kind, printId: i.print, swatch: (beachByPrintId[i.print] || pb).image }) } } const bi = items.find((i) => i.kind !== 'gift' && i.piece !== 'bottle' && i.bottleQty > 0); if (bi && !list.some((x) => x.pieceId === 'bottle')) list.push({ pieceId: 'bottle', printId: bi.print, swatch: (beachByPrintId[bi.print] || pb).image }); return list.slice(0, 4) })(),
                bottle: items.some((i) => i.piece === 'bottle' || i.bottleQty > 0),
                beachDay: bag.beachDayChoice === 'add', fitting: items.some((i) => i.fitting), matchCanga: items.some((i) => i.matchCanga && i.piece !== 'canga'),
                recipient,
                note: !firstPiece && bag.beachDayChoice === 'add' ? format(dx(lang).dayOnlyNote, { beach: pb.name }) : format((pc.memoryNotes?.[pb.id] || {})[bag.beachDayChoice === 'add' ? 'day' : 'piece'] || '', { piece: firstPiece ? pieceName(firstPiece.piece).toLowerCase() : '', print: (t.home.prints.printMeta[pb.printId] || {}).subtitle || pb.name }),
                sign: pc.sign,
              }}
            />
          </div>
          <aside className="d4-keep">
            {bag.orderId && <p className="eyebrow d4-paid">✓ {bag.redeem && !bag.redeem.gift ? dx(lang).bookingConfirmed + ' · ' + format(dx(lang).bookedVia, { platform: bag.redeem.platform }) : c.paymentConfirmed} · {c.orderNo} {bag.orderId}</p>}
            <h2>{c.keepTitle}</h2>
            <p>{c.keepNote}</p>
            <SignInForm inline />
            {bag.giftSizeCode && (() => { const GB = d4(lang).giftB || d4('en').giftB; return <div className="d4-gift-size-code"><p className="eyebrow">{GB.sizeCode}</p><strong>{bag.giftSizeCode}</strong><p>{GB.sizeLink} <a href={'#/redeem?code=' + bag.giftSizeCode}>#/redeem?code={bag.giftSizeCode}</a></p></div> })()}
            {version === 'g' && bag.beachDayChoice !== 'add' && <GConfirmPrompt beach={pb} />}
            <div className="d4-keep-links">
              <a href="#/order">{c.trackOrder}</a>
              <button type="button" className="bw-link-btn" onClick={() => { updateBag({ ...emptyBag(), checkout: bag.checkout }); if (version === 'g') window.location.hash = '#momentos' }}>{c.designAnother}</button>
            </div>
          </aside>
        </div>
      </div>
    )
  }

  const canContinueBeach = !!bag.print
  return (
    <div id="design-stepper" className={'stepper beaches-wizard stepper-mood-carry has-photo-backdrop flow-d d4' + (bag.print ? ' has-chosen-pattern' : ' is-neutral-backdrop')} style={{ '--mood-a': mood.washA, '--mood-b': mood.washB, '--mood-accent': mood.accent }}>
      <div className="stepper-backdrop" aria-hidden="true"><div className="stepper-backdrop-wash" /><PatternBackdrop image={bag.print && beach ? cPhoto(beach.printId) : null} photo /><div className="stepper-backdrop-vignette" /></div>
      <div className="stepper-shell">
        <div className="stepper-top">
          <div className="stepper-heading">
            <div className="stepper-eyebrow-row">
              <span className="eyebrow">{t.home.beaches.hero.eyebrow}</span>
              {beach && step !== 'beach' && (
                <span className="mood-pill"><span className="mood-pill-dot" style={{ background: beach.accent }} aria-hidden="true" /><span lang="pt-BR">{beach.name}</span></span>
              )}
            </div>
          </div>
          {!(version === 'g' && step === 'review') && <nav className="progress-wrap d4-steps" aria-label={s.stepsAria}>
            {(() => {
              const ids = STEPS
              const labels = ids.map((id) => c.steps[STEPS.indexOf(id)])
              const curK = pos
              const total = ids.length
              const sub = (id) => {
                if (id === 'beach') return beach ? beach.name : ''
                if (id === 'day') return bag.beachDayChoice === 'add' ? (beach ? beach.name : (d4(lang).doors || d4('en').doors).daySaved) : ''
                if (id === 'piece') {
                  const it = bag.items.find((i) => i.kind !== 'gift') || (pieceSaved ? draft : null)
                  if (!it) return ''
                  const n = setLines(it).reduce((q, l) => q + l.qty, 0)
                  const base = it.piece === 'set' ? d4(lang).set.justSet : pieceName(it.piece)
                  return base + (n ? ' + ' + n : '') + (bag.items.length > 1 ? ' · ' + bag.items.length : '')
                }
                return ''
              }
              return (
                <>
                  <ol className="d4-steps-list" style={{ '--n': total }}>
                    {ids.map((id, k) => {
                      const i = k
                      const current = k === curK
                      const prefilled = (id === 'beach' && !!bag.print) || (id === 'piece' && (pieceSaved || bag.items.some((i) => i.kind !== 'gift'))) || (id === 'day' && bag.beachDayChoice === 'add')
                      const done = !current && (k < pos || prefilled)
                      const canJump = done && (redeem ? (k === 1 || bag.items.length > 0) : k === 0 || !!bag.print || pieceSaved)
                      const sb = done ? sub(id) : ''
                      return (
                        <li key={id} className={'d4-steps-item' + (current ? ' is-current' : '') + (done ? ' is-done' : '') + (done || current ? ' is-filled' : '')}>
                          <button type="button" disabled={!canJump} aria-current={current ? 'step' : undefined} onClick={() => canJump && goPos(k)}>
                            <span className="d4-steps-seg" aria-hidden="true" />
                            <span className="d4-steps-label">{done && prefilled && k > pos && <span className="d4-steps-pin" aria-hidden="true">✓ </span>}{labels[k]}</span>
                            {sb && <span className="d4-steps-sub" lang="pt-BR">{k < pos ? '✓ ' : ''}{sb}</span>}
                          </button>
                        </li>
                      )
                    })}
                  </ol>
                  <p className="d4-steps-mobile" aria-live="polite"><span className="d4-steps-mobile-name">{labels[curK]}</span><span className="d4-steps-mobile-count">{d4(lang).set.stepOf.replace('{n}', curK + 1).replace('{total}', total)}</span></p>
                </>
              )
            })()}
          </nav>}
          {version === 'g' && step === 'review' && (
            <ol className="g-checkout-steps" aria-label={gCopy(lang).checkoutAria}>
              {gCopy(lang).checkoutSteps.map((label, i) => <li key={label} className={i === 0 ? 'is-current' : ''}><span>{label}</span></li>)}
            </ol>
          )}
        </div>

        <div className={'stepper-body' + (step === 'beach' ? ' d4-body-beach' : '') + (step === 'beach' && pieceSaved && draft.piece ? ' d4-body-preview' : '')}>
          <div className={"stepper-main d4-step-anim d4-dir-" + dir} key={step + (step === "piece" ? (bag.revealed ? (draft.setStage || draft.piece === "set" ? "-2b" : "-2a") : "-pick") : "")}>
            {step === 'beach' && (
              <section className="step">
                {pieceSaved && draft.piece && step === 'beach' && (() => { const pb = previewPrint ? beachByPrintId[previewPrint] : null; const D = d4(lang).doors || d4('en').doors; const sp = bag.startPiece; return (
                  <div className="d4-door-preview-m d4-zoomable" aria-live="polite" onClick={() => setLightbox(true)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setLightbox(true) } }}>
                    <span className="d4-door-preview-m-img"><DoorPieceVisual draft={draft} sp={sp} printId={previewPrint} /></span>
                    <span className="d4-door-preview-m-text"><span className="eyebrow">{s.preview.liveEyebrow}</span><strong lang="pt-BR">{doorPieceName(draft, sp, lang)}</strong><span>{pb ? pb.name : D.neutralNote}</span></span>
                  </div>
                ) })()}
                {false && bag.startPiece && <p className="d4-start-chip" role="status"><span>{d4(lang).piecesHome.startingWith.replace('{piece}', ['towel','hat'].includes(bag.startPiece) ? d4(lang).setNames[bag.startPiece] : bag.startPiece === 'bottle' ? c.bottle : pieceName(bag.startPiece))}</span> · <button type="button" className="bw-link-btn" onClick={() => updateBag({ startPiece: null })}>{d4(lang).piecesHome.change}</button></p>
                }
                <header className="step-head">
                  <h1 ref={headingRef} tabIndex={-1}>{pieceSaved ? doorHeading(draft, bag.startPiece, lang) : door === 'day' && !bag.print ? (d4(lang).doors || d4('en').doors).dayTitle : w.beachStep.title}</h1>
                  <p className="step-lede">{pieceSaved ? (d4(lang).doors || d4('en').doors).pieceLede : door === 'day' && !bag.print ? (d4(lang).doors || d4('en').doors).dayLede : w.beachStep.lede}</p>
                </header>
                <div className="bw-beach-grid" role="radiogroup" aria-label={w.beachStep.radiogroupAria}>
                  {beaches.map((bch, idx) => {
                    const selected = bag.print === bch.printId
                    const meta = t.home.prints.printMeta[bch.printId]
                    return (
                      <div key={bch.id} role="radio" tabIndex={0} aria-checked={selected} className={'bw-beach-card' + (selected ? ' is-selected' : '')} onClick={() => chooseBeach(bch.printId)} onMouseEnter={() => setHoverPrint(bch.printId)} onMouseLeave={() => setHoverPrint(null)} onFocus={() => setHoverPrint(bch.printId)} onBlur={() => setHoverPrint(null)}
                        onKeyDown={(e) => { if (e.target !== e.currentTarget) return; if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); chooseBeach(bch.printId) } }}>
                        <div className="bw-beach-art">
                          <img src={'./fabric/' + bch.printId + '.webp'} srcSet={'./fabric/' + bch.printId + '.webp 1024w'} sizes="(min-width: 1500px) 20vw, (min-width: 900px) 32vw, 46vw" alt={bch.name + ' — ' + meta.subtitle} loading="eager" />
                          <InspirationCorner printId={bch.printId} onOpen={setInspirationId} />
                          <span className="beach-card-num" aria-hidden="true">{String(idx + 1).padStart(2, '0')}</span>
                          {selected && <span className="card-check" aria-hidden="true">✓</span>}
                          {selected && (
                            <div className="d4-tile-choose-wrap">
                              <button type="button" className="btn btn-terracotta d4-tile-choose" onClick={(e) => { e.stopPropagation(); updateBag({ step: 1 }) }}>{(t.home.beaches.choose?.chooseCta || 'Choose {beach} →').replace('{beach}', bch.name)}</button>
                            </div>
                          )}
                        </div>
                        <div className="bw-beach-copy">
                          <strong lang="pt-BR">{bch.name}</strong>
                          <span>{t.home.beaches.items[bch.id].vibe}</span>
                          {selected && <button type="button" className="d4-textlink d4-see-insp" onClick={(e) => { e.stopPropagation(); setInspirationId(bch.printId) }} aria-haspopup="dialog">{d4(lang).seeInspiration.replace(' →', '')}</button>}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>
            )}

            {step === 'piece' && (
              <section className="step">
                <header className="step-head">
                  <h1 ref={headingRef} tabIndex={-1}>{bag.revealed && draft.setStage ? d4(lang).set.setTitle : bag.revealed ? d4(lang).set.mainTitle : d4(lang).set.mainTitle}</h1>
                  <p className="step-lede">{bag.revealed && draft.setStage ? d4(lang).set.setLede : d4(lang).set.mainLede}</p>
                  {beach && (
                    <p className="arrival-note" role="status">
                      <span className="arrival-note-dot" style={{ background: beach.accent }} aria-hidden="true" />
                      <span>{format(w.pieceStep.arrival, { beach: beachName })}</span>
                      <button type="button" className="bw-link-btn" onClick={() => go(0)}>{w.changeBeach}</button>
                    </p>
                  )}
                </header>
                {bag.dayEntry && !bag.upsellReturn && !bag.items.some((i) => i.kind !== 'gift') && (() => { const bd = d4(lang).beachDaysHome || d4('en').beachDaysHome; return (
                  <div className="d4-day-skip" role="region" aria-label={bd.skipTitle}>
                    <div><strong>{(d4(lang).doors || d4('en').doors).daySet.replace('{beach}', beachName)}</strong><p>{(d4(lang).doors || d4('en').doors).daySetText}</p></div>
                    <button type="button" className="btn btn-terracotta" onClick={() => { updateBag({ dayOnly: true, beachDayChoice: 'add', step: 3 }); setError('') }}>{(d4(lang).doors || d4('en').doors).skipReview} →</button>
                  </div>
                ) })()}
                {!bag.revealed ? (
                  <div className="piece-grid bw-piece-grid" role="radiogroup" aria-label={w.pieceStep.radiogroupAria}>
                    {beachPieces.map((p) => {
                      const selected = draft.piece === p.id
                      const copy = s.pieceStep.pieces[p.id] || {}
                      return (
                        <div key={p.id} className="d4-piece-card-wrap">
                        <button type="button" role="radio" aria-checked={selected} className={'piece-card' + (selected ? ' is-selected' : '')} onClick={() => choosePiece(p.id)}>
                          <div className="piece-card-media">
                            {p.id === 'set' ? <span className="d4-justset-thumb"><PiecePatternThumb pieceId="canga" patternSrc={beach ? beach.image : null} alt="" /><img src={'./towel/cut/' + (bag.print || 'calcadao') + '.webp'} alt="" /><img src={'./hat/cut/' + (bag.print || 'calcadao') + '.webp'} alt="" /></span> : <PiecePatternThumb pieceId={p.id} patternSrc={beach ? beach.image : null} fallbackSrc={p.thumb} alt={p.pt} />}
                            {selected && <span className="card-check" aria-hidden="true">✓</span>}
                          </div>
                          <div className="piece-card-body">
                            <span className="piece-card-who">{p.id === 'set' ? '' : copy.who}</span>
                            <div className="piece-card-titles"><strong lang="pt-BR">{p.pt}</strong><span className="bw-piece-price">{p.id === 'set' ? '' : redeem ? x.included : price(piecePrices[p.id])}</span></div>
                            <p>{p.id === 'set' ? d4(lang).set.justSetText : copy.text}</p>
                            <span className="piece-card-cut">{p.id === 'set' ? '' : copy.cutNote}</span>
                          </div>
                        </button>
                        {p.id !== 'set' && <button type="button" className="d4-textlink d4-card-details" onClick={(e) => setPieceDetails({ piece: p.id, print: bag.print || 'praia', trigger: e.currentTarget, onChoose: () => choosePiece(p.id) })}><span aria-hidden="true">ⓘ</span> {d4(lang).set.details}</button>}
                      </div>
                      )
                    })}
                  </div>
                ) : draft.setStage || draft.piece === 'set' ? (
                  <SetBuilder draft={draft} setDraft={setDraft} printId={previewPrint} beach={beach || beachByPrintId[previewPrint]} lang={lang} price={price} t={t} c={c} />
                ) : (
                  <div className="d4-customize">
                    <div className="d4-m-preview d4-zoomable" role="button" tabIndex={0} aria-label={lang === 'pt' ? 'Ampliar a prévia' : 'Zoom the preview'} onClick={() => setLightbox(true)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setLightbox(true) } }}><PhotoCustomizer d={{ piece: draft.piece, print: previewPrint || bag.print || 'praia', details: draft.details, embroidery: draft.embroidery || '', embroideryThread: draft.embroideryThread || 'offwhite' }} /><span className="d4-zoom-hint">{lang === 'pt' ? 'Toque para ampliar' : 'Tap to zoom'}</span></div>
                    <div className="d4-chosen">
                      <span className="d4-chosen-thumb">{isBottle ? <BottleThumb printId={previewPrint} alt="" /> : <PiecePatternThumb pieceId={draft.piece} patternSrc={(beach || beachByPrintId[previewPrint])?.image || null} alt="" />}</span>
                      <span className="d4-chosen-text"><span className="eyebrow">{c.choosePiece}</span><strong lang="pt-BR">{isBottle ? c.bottle : pieceName(draft.piece)}</strong><span>{redeem ? x.included : price(isBottle ? BOTTLE_BRL : piecePrices[draft.piece])}</span></span>
                      <button type="button" className="bw-link-btn" onClick={() => updateBag({ revealed: false })}>{c.changePiece}</button>
                    </div>
                    <div className={"d4-secs" + (guided ? " d4-guided" : "")}>{guided ? guidedSections : sections}</div>
                    <div className="d4-add-row">
                      <ShareButton design={{ ...draft, print: bag.print }} />
                      {redeem ? <button type="button" className="btn btn-terracotta" onClick={addToBag}>{c.continueReview}</button> : <button type="button" className="btn btn-terracotta" onClick={() => setDraft({ setStage: true })}>{d4(lang).set.continueSet} →</button>}
                    </div>
                  </div>
                )}
              </section>
            )}

            {step === 'day' && (
              <section className="step">
                <header className="step-head">
                  <h1 ref={headingRef} tabIndex={-1}>{c.dayTitle}</h1>
                  <p className="step-lede">{mode === 'day' ? x.dayCardText : w.flow.dayStepLede}</p>
                </header>
                <DayStep bag={bag} beach={beach} guests={guests} todayIso={todayIso} price={price} c={c} standalone={false} locked={!!redeem} />
                {!redeem && beach && (() => {
                  const has = bag.items.some((i) => i.piece === 'bottle' || i.bottleQty > 0)
                  return (
                    <div className={'d4-bring-bottle' + (has ? ' is-added' : '')}>
                      <span className="d4-bring-bottle-img"><BottleThumb printId={beach.printId} alt="" /></span>
                      <span className="d4-bring-bottle-text"><strong>{c.bringBottle}</strong><span>{format(c.bringBottleText, { beach: beach.name })}</span></span>
                      {has ? <span className="d4-bring-bottle-done">✓ {c.bringBottleAdded}</span> : (
                        <button type="button" className="btn btn-outline d4-bring-bottle-btn" onClick={() => updateBag((b) => ({ ...b, items: [...b.items, { ...freshDraft(b.print || beach.printId), print: b.print || beach.printId, piece: 'bottle', bottleQty: 1, kind: 'piece' }] }))}>+ {c.bringBottleAdd} · {price(BOTTLE_BRL)}</button>
                      )}
                    </div>
                  )
                })()}
                {(() => { const I = d4(lang).dayIncluded; const icons = ['⛱', '🥥', '☀', '☂']; return (
                  <section className="d4-day-included" aria-labelledby="d4-day-included-title">
                    <h3 id="d4-day-included-title" className="eyebrow">{I.title}</h3>
                    <ul>{I.items.map((it, i) => <li key={it}><span className="d4-day-included-icon" aria-hidden="true">{icons[i]}</span><span>{it}</span></li>)}</ul>
                  </section>
                ) })()}
                {error && <p className="d4-error" role="alert">{error}</p>}
              </section>
            )}

            {step === 'review' && (
              <section className="step">
                <header className="step-head">
                  <h1 ref={headingRef} tabIndex={-1}>{c.reviewTitle}</h1>
                  <p className="step-lede">{version === 'g' ? gCopy(lang).checkoutLede : c.reviewLede}</p>
                </header>
                <Review bag={bag} c={c} t={t} price={price} totals={totals} error={error} setError={setError} />
              </section>
            )}

            <div className="step-actions d4-actions">
              {step !== 'beach' && (
                <span className="bw-actions-total" aria-live="polite"><span className="bw-mobile-bar-label">{c.total}</span><strong>{redeem ? x.included : price(Math.max(0, liveTotal))}</strong></span>
              )}
              {version === 'g' && step === 'review' ? (
                <a className="btn btn-outline" href={beach ? '#/beach/' + beach.id : '#momentos'}>{beach ? gFill(gCopy(lang).backToBeach, { beach: beach.name }) : gCopy(lang).backToBeaches}</a>
              ) : pos > 0 || (door === 'piece' && step === 'piece' && bag.revealed && draft.setStage && draft.piece !== 'set') ? (
                <button type="button" className="btn btn-outline" onClick={() => { if (step === 'piece' && bag.revealed && draft.setStage && draft.piece !== 'set') setDraft({ setStage: false }); else if (step === 'piece' && bag.revealed && !(door === 'piece' && bag.startPiece)) updateBag({ revealed: false });  else if (step === 'piece' && bag.upsellReturn) { updateBag({ upsellReturn: false, step: 3 }); window.location.hash = '#/design' } else if (redeem && step === 'piece') return; else go(bag.step - 1) }}>{w.back}</button>
              ) : <span className="step-actions-spacer" aria-hidden="true" />}
              {step === 'beach' && <button type="button" className="btn btn-terracotta" disabled={!canContinueBeach} onClick={() => go(1)}>{ beach ? d4(lang).continueWith.replace('{beach}', beach.name) : w.continue}</button>}
              {step === 'piece' && !bag.revealed && <button type="button" className="btn btn-terracotta" disabled={!draft.piece} onClick={() => { updateBag((b) => ({ ...b, revealed: true, draft: { ...(b.draft || freshDraft(b.print)), setStage: (b.draft || {}).piece === 'set' } })); setOpen('size') }}>{draft.piece === 'set' ? d4(lang).set.continueSet : c.continueCustomize}</button>}
              {step === 'piece' && bag.revealed && !draft.setStage && draft.piece !== 'set' && !redeem && <button type="button" className="btn btn-terracotta" onClick={() => setDraft({ setStage: true })}>{d4(lang).set.continueSet} →</button>}
              {step === 'piece' && bag.revealed && (draft.setStage || draft.piece === 'set' || redeem) && <button type="button" className="btn btn-terracotta" disabled={draft.piece === 'set' && !setLines(draft).length} onClick={addToBag}>{redeem ? c.continueReview : editing ? c.updateBag : c.addToBag}</button>}
              {step === 'day' && (
                <button type="button" className="btn btn-terracotta" onClick={() => { if (!bag.beachDayChoice && mode !== 'day') { setError(c.needDay); return } if (!bag.print) { updateBag({ step: 0 }); setError(''); return } go(3) }}>{w.continue}</button>
              )}
              {step === 'review' && <button type="button" className="btn btn-terracotta bw-actions-send" onClick={() => window.dispatchEvent(new Event('raffas-d4-pay'))}>{bag.redeem && !bag.redeem.gift ? x.confirmDesign : format(payCopy(lang).pay, { total: price(bagTotals(bag, piecePrices).total) })}</button>}
            </div>
          </div>

          {(step !== 'beach' || (pieceSaved && !!draft.piece)) && (
            <aside className="stepper-preview d4-side" aria-label={s.preview.asideAria}>
              <div className="preview-card d4-zoomable" onClick={(e) => { if (e.target.closest('button, a')) return; if ((step === 'piece' || (step === 'beach' && pieceSaved)) && draft.piece) setLightbox(true) }}>
                {(step === 'piece' || (step === 'beach' && pieceSaved)) && draft.piece && <><button type="button" className="d4-zoom-open" aria-label={lang === 'pt' ? 'Ampliar a prévia' : 'Zoom the preview'} onClick={() => setLightbox(true)}>⤢</button><span className="d4-zoom-hint">{lang === 'pt' ? 'Toque para ampliar' : 'Tap to zoom'}</span></>}
                {(step === 'piece' || (step === 'beach' && pieceSaved)) && draft.piece && (
                  <>
                    <div className="preview-card-head"><span className="eyebrow">{s.preview.liveEyebrow}</span><span className="preview-piece-tag" lang="pt-BR">{draft.piece === 'set' ? doorPieceName(draft, bag.startPiece, lang) : draft.piece === 'bottle' ? c.bottle : pieceName(draft.piece)}</span></div>
                    {step === 'beach' && pieceSaved && !previewPrint ? <div className="d4-neutral-preview"><DoorPieceVisual draft={draft} sp={bag.startPiece} printId={null} /><span className="d4-neutral-note">{(d4(lang).doors || d4('en').doors).neutralNote}</span></div> : draft.piece === 'set' ? <SetComposition draft={draft} printId={previewPrint || bag.print || 'praia'} /> : draft.piece === 'bottle' ? <div className="d4-bottle-preview"><BottleThumb studio printId={previewPrint} alt={c.bottle} />{(draft.embroidery || '').trim() && <span className="d4-bottle-engrave">{draft.embroidery.trim()}</span>}</div> : <div className="d4-zoom-host"><PhotoCustomizer zoomed={!previewFull && ['details', 'embroidery'].includes(open)} focusGroup={open === 'embroidery' ? 'embroidery' : open === 'details' ? 'hardware' : null} d={{ piece: draft.piece, print: previewPrint, details: draft.details, embroidery: draft.embroidery || '', embroideryThread: draft.embroideryThread || 'offwhite' }} />{!previewFull && ['details', 'embroidery'].includes(open) && <button type="button" className="d4-zoom-reset" onClick={() => setPreviewFull(true)}>{d4(lang).viewFull}</button>}</div>}
                    {draft.piece !== 'bottle' && draft.bottleQty > 0 && <div className="d4-bottle-side"><BottleThumb printId={previewPrint} alt="" /><span>{c.bottleAddon}{draft.bottleQty > 1 ? ' × ' + draft.bottleQty : ''}</span></div>}
                  </>
                )}
                {(step === 'piece' || (step === 'beach' && pieceSaved)) && draft.piece && bag.revealed && <div className="d4-side-share"><ShareButton design={{ ...draft, print: bag.print }} /></div>}
                <div className="d4-side-total">
                  <span className="eyebrow">{c.yourTotal}</span>
                  {totalLines}
                </div>
                
              </div>
            </aside>
          )}
        </div>
      </div>

      {step !== 'beach' && (
        <div className="d4-sticky" aria-live="polite">
          <span><span className="bw-mobile-bar-label">{c.total}</span><strong>{redeem ? x.included : price(Math.max(0, liveTotal))}</strong></span>
        </div>
      )}

      {sheet && (
        <div className="d4-sheet-backdrop" onClick={() => setSheet(false)}>
          <div className="d4-sheet" role="dialog" aria-modal="true" aria-label={c.addedTitle} onClick={(e) => e.stopPropagation()}>
            <span className="d4-sheet-check" aria-hidden="true">✓</span>
            <h2>{c.addedTitle}</h2>
            <p>{bag.items.length} {bag.items.length === 1 ? c.piece : c.pieces} · {redeem ? x.included : price(totals.pieces)}</p>
            <div className="d4-sheet-actions">
              <button type="button" className="btn btn-outline" onClick={designAnother}>{c.designAnother}</button>
              <button type="button" className="btn btn-terracotta" onClick={continueDay}>{bag.beachDayChoice ? c.continueReview : c.continueDay}</button>
            </div>
          </div>
        </div>
      )}
      {guide && <SizeGuide piece={draft.piece || 'bikini'} onClose={() => setGuide(false)} onFitting={() => { setGuide(false); setOpen('size'); setDraft({ fitting: true }) }} />}
      {detailsModal}
      <PreviewLightbox open={lightbox} onClose={() => setLightbox(false)} lang={lang}>
        {step === 'beach' && pieceSaved && !previewPrint ? <div className="d4-neutral-preview"><DoorPieceVisual draft={draft} sp={bag.startPiece} printId={null} /></div> : draft.piece === 'set' ? <SetComposition draft={draft} printId={previewPrint || bag.print || 'praia'} /> : draft.piece === 'bottle' ? <div className="d4-bottle-preview"><BottleThumb studio printId={previewPrint || 'praia'} alt={c.bottle} /></div> : <div className="d4-zoom-host"><PhotoCustomizer d={{ piece: draft.piece || 'bikini', print: previewPrint || bag.print || 'praia', details: draft.details, embroidery: draft.embroidery || '', embroideryThread: draft.embroideryThread || 'offwhite' }} /></div>}
      </PreviewLightbox>
      <InspirationModal printId={inspirationId} onClose={() => setInspirationId(null)}
        onChoose={(printId) => { chooseBeach(printId); setInspirationId(null); updateBag({ step: 1 }) }}
        onBookDay={(printId) => { setInspirationId(null); window.location.hash = '#/design?day=1&print=' + printId }} />
    </div>
  )
}


// d7 doors: piece visuals for the piece door (neutral, unprinted state before any beach is hovered or tapped)
function setFromPrice(sp) {
  return sp === 'towel' ? TOWEL_BRL : sp === 'hat' ? HAT_BRL : sp === 'bottle' ? BOTTLE_BRL : CANGA_BRL
}
function doorPieceName(draft, sp, lang = 'en') {
  const c = d4(lang)
  if (draft.piece === 'set') return ['towel', 'hat'].includes(sp) ? c.setNames[sp] : sp === 'bottle' ? c.bottle : sp === 'canga' ? pieceName('canga') : c.set.justSet
  return draft.piece === 'bottle' ? c.bottle : pieceName(draft.piece)
}
function doorHeading(draft, sp, lang = 'en') {
  const D = d4(lang).doors || d4('en').doors
  const key = draft.piece === 'set' ? (['canga', 'towel', 'hat', 'bottle'].includes(sp) ? sp : 'set') : draft.piece
  return (D.pieceTitle[key] || D.pieceTitle.bikini)
}
function NeutralPiece({ piece }) {
  if (['bikini', 'sunga', 'shorts', 'canga'].includes(piece)) return <img className="d4-neutral-img" src={'./customizer/' + piece + '-base.webp'} alt="" />
  return <img className="d4-neutral-img is-faded" src={setItemImg(piece, 'praia')} alt="" />
}
function DoorPieceVisual({ draft, sp, printId }) {
  const pb = printId ? beachByPrintId[printId] : null
  const kind = draft.piece === 'set' ? (['canga', 'towel', 'hat', 'bottle'].includes(sp) ? sp : 'canga') : draft.piece
  if (!printId) return <NeutralPiece piece={kind === 'bottle' ? 'bottle' : kind} />
  if (kind === 'bottle') return <BottleThumb printId={printId} alt="" />
  if (kind === 'towel' || kind === 'hat') return <img src={'./' + kind + '/cut/' + printId + '.webp'} alt="" />
  return <PiecePatternThumb pieceId={kind} patternSrc={pb ? pb.image : null} alt="" />
}
function SetComposition({ draft, printId }) {
  const lines = setLines(draft)
  const kinds = lines.length ? lines.map((l) => l.kind) : ['canga', 'towel', 'hat', 'bottle']
  const pb = beachByPrintId[printId]
  return (
    <div className={'d4-set-comp n' + kinds.length + (lines.length ? '' : ' is-empty')} aria-hidden="true">
      {kinds.map((k) => (
        <span key={k} className={'d4-set-comp-item is-' + k}>
          {k === 'canga' ? <PiecePatternThumb pieceId="canga" patternSrc={pb ? pb.image : null} alt="" /> : k === 'bottle' ? <BottleThumb printId={printId} alt="" /> : <img src={setItemImg(k, printId)} alt="" />}
        </span>
      ))}
    </div>
  )
}

export const setItemImg = (kind, printId) => (kind === 'bottle' ? './bottle/cut/' : './' + kind + '/cut/') + (printId || 'calcadao') + '.webp'

function SetItemThumb({ kind, printId, beach }) {
  if (kind === 'canga') return <PiecePatternThumb pieceId="canga" patternSrc={beach ? beach.image : null} alt="" />
  return <img className="d4-set-img" src={setItemImg(kind, printId)} alt="" loading="lazy" />
}

function SetBuilder({ draft, setDraft, printId, beach, lang, price, t, c }) {
  const L = d4(lang).set
  const st = draft.set || freshDraft(printId).set
  const main = draft.piece && draft.piece !== 'set'
  const lines = setLines({ ...draft, set: st })
  const count = lines.reduce((n, l) => n + l.qty, 0)
  const sub = lines.reduce((n, l) => n + l.total, 0)
  const disc = count >= 3 ? Math.round(sub * 0.1) : 0
  const emb = (draft.embroidery || '').trim()
  const upd = (kind, patch) => setDraft({ set: { ...st, [kind]: { ...st[kind], ...patch } } })
  const N = d4(lang).setNames
  const name = (k) => N[k]
  const custom = (k) => N[k + 'Custom']
  const unit = (k) => (k === 'canga' ? (main ? CANGA_SET_BRL : CANGA_BRL) : k === 'towel' ? TOWEL_BRL : k === 'hat' ? HAT_BRL : BOTTLE_BRL)
  const applyAll = (on) => {
    const next = { ...st }
    for (const k of ['canga', 'towel', 'hat']) next[k] = { ...st[k], initials: on ? emb : '' }
    setDraft({ set: next, setEmbroidery: on })
  }
  return (
    <div className="d4-set">
      {count >= 3 && <p className="d4-set-badge">{L.fullSet}</p>}
      {main && emb && (
        <label className="d4-set-apply">
          <input type="checkbox" checked={!!draft.setEmbroidery} onChange={(e) => applyAll(e.target.checked)} />
          <span><strong>{L.applyEmb}</strong> “{emb}” · + {price(SET_INITIALS_BRL)} {L.perItem}<small>{L.applyEmbText}</small></span>
        </label>
      )}
      <div className="d4-set-grid">
        {['canga', 'towel', 'hat', 'bottle'].map((k) => {
          const it = st[k] || { qty: 0 }
          const on = it.qty > 0
          return (
            <div key={k} className={'d4-set-card' + (on ? ' is-selected' : '')}>
              <div className="d4-set-media"><button type="button" className="d4-pieces-info d4-set-info" aria-haspopup="dialog" aria-label={L.details + ' · ' + name(k)} title={L.details} onClick={(e) => { e.stopPropagation(); window.dispatchEvent(new CustomEvent('raffas-piece-details', { detail: { piece: k, light: true, print: printId, trigger: e.currentTarget, onChoose: () => { if (!on) upd(k, { qty: 1 }) } } })) }}><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" strokeWidth="1.6" /><circle cx="12" cy="7.8" r="1.2" fill="currentColor" /><path d="M12 11v6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg></button><SetItemThumb kind={k} printId={printId} beach={beach} />{on && <span className="card-check" aria-hidden="true">✓</span>}</div>
              <div className="d4-set-body">
                <strong lang={k === 'canga' ? 'pt-BR' : undefined}>{name(k)}</strong>
                <span className="d4-set-custom">{custom(k)}</span>
                <span className="d4-set-price">{price(unit(k))}{k === 'canga' && main ? <> <s>{price(CANGA_BRL)}</s></> : null}</span>
                
                <button type="button" className={'btn d4-set-toggle ' + (on ? 'btn-outline is-on' : 'btn-terracotta')} aria-pressed={on} onClick={() => upd(k, { qty: on ? 0 : 1 })}>{on ? '✓ ' + L.added : '+ ' + L.add}</button>
                {on && (
                  <div className="d4-set-opts">
                    <div className="bw-day-guests d4-bottle-qty" role="group" aria-label={L.qty}>
                      <button type="button" className="bw-day-guest-btn" onClick={() => upd(k, { qty: Math.max(0, it.qty - 1) })} aria-label="−">−</button>
                      <span className="bw-day-guest-count" aria-live="polite">{it.qty}</span>
                      <button type="button" className="bw-day-guest-btn" onClick={() => upd(k, { qty: Math.min(4, it.qty + 1) })} disabled={it.qty >= 4} aria-label="+">+</button>
                    </div>
                    {k === 'hat' && (
                      <div className="d4-set-sizes" role="radiogroup" aria-label={L.hatSize}>
                        {['S', 'M', 'L'].map((z) => <button key={z} type="button" role="radio" aria-checked={(it.size || 'M') === z} className={'preset-chip' + ((it.size || 'M') === z ? ' is-selected' : '')} onClick={() => upd(k, { size: z })}>{z}</button>)}
                      </div>
                    )}
                    {k === 'bottle' ? (
                      <label className="d4-set-field"><span>{L.bottleName} · + {price(ENGRAVE_BRL)}</span><input type="text" maxLength={16} value={it.name || ''} onChange={(e) => upd(k, { name: e.target.value })} /></label>
                    ) : (
                      <label className="d4-set-field"><span>{L.initials} · + {price(SET_INITIALS_BRL)}</span><input type="text" maxLength={12} value={it.initials || ''} onChange={(e) => upd(k, { initials: e.target.value })} /></label>
                    )}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
      {draft.piece === 'set' && !count && <p className="d4-set-need">{L.needSet}</p>}
      <dl className="d4-lines d4-set-lines">
        {lines.map((l) => <div key={l.kind}><dt>{name(l.kind)}{l.qty > 1 ? ' × ' + l.qty : ''}{l.text ? ' · “' + l.text + '”' : ''}</dt><dd>{price(l.total)}</dd></div>)}
        {disc > 0 && <div className="d4-set-disc"><dt>{L.setDiscount}</dt><dd>− {price(disc)}</dd></div>}
      </dl>
    </div>
  )
}

function loadOrderSafe(id) {
  try {
    return JSON.parse(localStorage.getItem('raffas.d4.orders.v1') || '[]').find((o) => o.id === id) || null
  } catch {
    return null
  }
}

function DayStep({ bag, beach, guests, todayIso, price, c, standalone = false, locked = false }) {
  const { lang: lg } = useI18n()
  const x = dx(lg)
  const { t, lang } = useI18n()
  const bs = t.beachesWizard.beachDayStep
  const fl = t.beachesWizard.flow
  const spot = beach ? (beach.id === 'ipanema' ? 'Posto 9' : beach.name) : ''
  const choice = standalone || locked ? 'add' : bag.beachDayChoice
  const pick = (v) => updateBag({ beachDayChoice: v, guests: bag.guests || guests })
  return (
    <div className={'bw-day-card bw-flow-day bw-daystep-card d4-day' + (choice === 'add' ? ' is-selected' : '')}>
      {beach && <div className="bw-day-photo"><img src={cPhoto(beach.printId)} alt="" /><span className="bw-day-photo-name" lang="pt-BR">{beach.name}</span></div>}
      <div className="bw-day-copy">
        <p className="eyebrow">{standalone ? x.dayEyebrow : locked ? x.includedBooking : fl.optional + ' · ' + fl.dayTitle}</p>
        <h2 className="d4-day-headline">{beach ? format(bs.cardTitle, { beach: beach.name }) : bs.cardTitleNoBeach}</h2>
        <p>{bs.text}</p>
        <p className="bw-day-price">{locked ? x.included : format(t.beachesWizard.addon.perPerson, { price: price(BEACH_DAY_BRL) })}</p>
        {!standalone && !locked && <div className="bw-daystep-choices" role="radiogroup" aria-label={bs.choicesAria}>
          <button type="button" role="radio" aria-checked={choice === 'add'} className={'bw-daystep-choice' + (choice === 'add' ? ' is-selected' : '')} onClick={() => pick('add')}>
            <span className="bw-daystep-choice-mark" aria-hidden="true">{choice === 'add' ? '✓' : ''}</span>
            <strong>{bs.add}</strong>
            <span>{format(t.beachesWizard.addon.perPerson, { price: price(BEACH_DAY_BRL) })}</span>
          </button>
          <button type="button" role="radio" aria-checked={choice === 'skip'} className={'bw-daystep-choice' + (choice === 'skip' ? ' is-selected' : '')} onClick={() => pick('skip')}>
            <span className="bw-daystep-choice-mark" aria-hidden="true">{choice === 'skip' ? '✓' : ''}</span>
            <strong>{c.justPieces}</strong>
            <span>{bs.skipNote}</span>
          </button>
        </div>}
        <details className="beach-addon-details bw-day-included" open>
          <summary>{t.home.beaches.addon.details}</summary>
          <ul>{t.home.beaches.addon.included.map((line) => <li key={line}>{priceCopy(line, lang)}</li>)}</ul>
        </details>
        {choice === 'add' && (
          <div className="bw-flow-day-open">
            <div className="bw-day-meta">
              <div className="bw-day-guests" role="group" aria-label={bs.guestsAria}>
                <span className="bw-day-guests-label">{bs.guestsLabel}</span>
                <button type="button" className="bw-day-guest-btn" onClick={() => updateBag({ guests: Math.max(1, guests - 1) })} disabled={guests <= 1} aria-label={bs.fewerGuests}>−</button>
                <span className="bw-day-guest-count" aria-live="polite">{guests}</span>
                <button type="button" className="bw-day-guest-btn" onClick={() => updateBag({ guests: Math.min(8, guests + 1) })} disabled={guests >= 8} aria-label={bs.moreGuests}>+</button>
              </div>
              <label className="bw-flow-day-date"><span>{fl.dayDate}</span><input type="date" value={bag.beachDayDate || ''} min={todayIso} onChange={(e) => updateBag({ beachDayDate: e.target.value })} /></label>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export function BagLines({ bag, c, t, price, editable = true, hidePrices = false }) {
  const version = useVersion()
  const { lang: lg2 } = useI18n()
  const x = dx(lg2)
  const s = t.stepper
  return (
    <ul className="d4-bag-lines">
      {bag.items.map((it) => {
        const p = itemPrice(it, piecePrices)
        if (it.kind === 'gift') {
          return (
            <li key={it.id} className="d4-bag-line">
              <span className="d4-bag-thumb d4-bag-gift" aria-hidden="true">✦</span>
              <div className="d4-bag-info">
                <strong>{c.giftCard} · {it.giftKind === 'day' ? c.giftDayTwo : price(it.amount)}</strong>
                <span>{c.giftTo} {it.toName}{it.date ? ' · ' + it.date : ''}</span>
                {editable && <span className="d4-bag-actions"><button type="button" className="bw-link-btn" onClick={() => updateBag((b) => ({ ...b, items: b.items.filter((x) => x.id !== it.id) }))}>{c.remove}</button></span>}
              </div>
              {!hidePrices && <span className="d4-bag-price">{it.prepaid ? x.included : price(p.total)}</span>}
            </li>
          )
        }
        const bch = beachByPrintId[it.print]
        const sl = setLines(it)
        if (sl.length) {
          const L = d4(lg2).set
          const nm = (k) => d4(lg2).setNames[k]
          const edit = (stage, kind) => { if (version === 'g') { window.location.hash = gEditTarget(it, kind || (stage ? undefined : it.piece === 'set' ? undefined : it.piece)); return } updateBag({ draft: { ...it, setStage: stage }, editingId: it.id, step: 1, revealed: true, print: it.print || bag.print, requested: false }); window.location.hash = '#/design' }
          const dropKind = (k) => updateBag((b) => ({ ...b, items: b.items.map((x) => (x.id === it.id ? { ...x, set: { ...x.set, [k]: { ...x.set[k], qty: 0 } } } : x)) }))
          const isSet = it.piece === 'set'
          return (
            <li key={it.id} className="d4-bag-line d4-bag-set">
              <span className="d4-bag-thumb">{isSet ? <img className="d4-set-img" src={setItemImg(sl[0].kind, it.print)} alt="" /> : <PiecePatternThumb pieceId={it.piece} patternSrc={bch ? bch.image : null} alt="" />}</span>
              <div className="d4-bag-info">
                <strong>{L.setOf.replace('{beach}', bch ? bch.name : '')}</strong>
                {!isSet && <span className="d4-bag-sub"><span lang="pt-BR">{pieceName(it.piece)}</span>{sizeText(it, s) ? ' · ' + sizeText(it, s) : ''}{extrasText(it, t, c, price).length ? ' · ' + extrasText(it, t, c, price).join(' · ') : ''}{editable && <> · <button type="button" className="bw-link-btn" onClick={() => edit(false, it.piece)}>{c.edit}</button></>}</span>}
                <ul className="d4-bag-sublines">
                  {sl.map((l) => (
                    <li key={l.kind}>
                      {l.kind === 'canga' && version === 'g' ? <span className="d4-bag-subthumb g-canga-thumb"><PiecePatternThumb pieceId="canga" patternSrc={beachByPrintId[it.print]?.image || null} alt="" /></span> : <img className="d4-bag-subthumb" src={setItemImg(l.kind, it.print)} alt="" />}
                      <span>{nm(l.kind)}{l.qty > 1 ? ' × ' + l.qty : ''}{l.kind === 'hat' && l.size ? ' · ' + l.size : ''}{l.text ? ' · “' + l.text + '”' : ''}</span>
                      {!hidePrices && <span className="d4-bag-subprice">{price(l.total)}</span>}
                      {editable && <button type="button" className="bw-link-btn" onClick={() => edit(true, l.kind)}>{c.edit}</button>}
                      {editable && <button type="button" className="bw-link-btn" onClick={() => dropKind(l.kind)}>{c.remove}</button>}
                    </li>
                  ))}
                </ul>
                {p.setDiscount > 0 && <span className="d4-set-badge">{L.fullSet} · − {price(p.setDiscount)}</span>}
                {editable && (
                  <span className="d4-bag-actions">
                    <ShareButton design={it} />
                    <button type="button" className="bw-link-btn" onClick={() => updateBag((b) => ({ ...b, items: b.items.filter((x) => x.id !== it.id) }))}>{c.remove}</button>
                  </span>
                )}
              </div>
              {!hidePrices && <span className="d4-bag-price">{it.prepaid ? x.included : price(p.total)}</span>}
            </li>
          )
        }
        return (
          <li key={it.id} className="d4-bag-line">
            <span className="d4-bag-thumb">{it.piece === 'bottle' ? <BottleThumb printId={it.print} alt="" /> : <PiecePatternThumb pieceId={it.piece} patternSrc={bch ? bch.image : null} alt="" />}</span>
            <div className="d4-bag-info">
              <strong lang="pt-BR">{it.piece === 'bottle' ? c.bottle : pieceName(it.piece)}</strong>
              <span><span lang="pt-BR">{bch ? bch.name : ''}</span>{sizeText(it, s) ? ' · ' + sizeText(it, s) : ''}</span>
              <span className="d4-bag-extras">{extrasText(it, t, c, price).join(' · ')}</span>
              {editable && (
                <span className="d4-bag-actions">
                  <button type="button" className="bw-link-btn" onClick={() => { if (version === 'g') { window.location.hash = gEditTarget(it, it.piece); return } updateBag({ draft: { ...it }, editingId: it.id, step: 1, revealed: true, print: it.print || bag.print, requested: false }); window.location.hash = '#/design' }}>{c.edit}</button>
                  <ShareButton design={it} />
                  <button type="button" className="bw-link-btn" onClick={() => updateBag((b) => ({ ...b, items: b.items.filter((x) => x.id !== it.id) }))}>{c.remove}</button>
                </span>
              )}
            </div>
            {!hidePrices && <span className="d4-bag-price">{it.prepaid ? x.included : price(p.total)}</span>}
          </li>
        )
      })}
    </ul>
  )
}

function Review({ bag, c, t, price, totals, error, setError }) {
  const version = useVersion()
  const { lang } = useI18n()
  const [method, setMethod] = useState(lang === 'pt' ? 'pix' : 'card')
  const payRef = useRef(null)
  const register = (fn) => {
    payRef.current = () => {
      const co = bag.checkout
      if (!bag.items.length && bag.beachDayChoice !== 'add') return
      if (!co.name.trim() || !/^\S+@\S+\.\S+$/.test(co.email.trim())) { setError(c.needContact); return }
      if (co.delivery === 'worldwide' && pieceCount(bag) > 0 && (!co.address.trim() || !co.city.trim() || !co.country.trim())) { setError(c.needAddress); return }
      setError('')
      fn()
    }
  }
  const payLabel = format(payCopy(lang).pay, { total: price(totals.total) })
  const onPaid = (info) => sendRequest(bag, setError, c, info)
  const x = dx(lang)
  const redeem = bag.redeem && !bag.redeem.gift ? bag.redeem : null
  const dayOnly = bag.dayOnly && !redeem
  const beachR = beachByPrintId[bag.print]
  const confirmRedeem = () => {
    sendRequest(bag, setError, c, { method: 'booking', platform: redeem.platform })
  }
  useEffect(() => {
    if (redeem) payRef.current = () => sendRequest(bag, setError, c, { method: 'booking', platform: redeem.platform })
  })
  const confirmRedeemUnused = () => {
    sendRequest(bag, setError, c, { method: 'booking', platform: redeem.platform })
  }
  useEffect(() => {
    const h = () => payRef.current?.()
    window.addEventListener('raffas-d4-pay', h)
    return () => window.removeEventListener('raffas-d4-pay', h)
  }, [])
  const co = bag.checkout
  const setCo = (patch) => updateBag((b) => ({ ...b, checkout: { ...b.checkout, ...patch } }))
  const day = bag.beachDayChoice === 'add'
  return (
    <div className="d4-review">
      <div className="d4-review-bag">
        <h2>{c.bag}</h2>
        {bag.items.length === 0 && !dayOnly && <p>{version === 'g' ? gCopy(lang).bagEmpty : c.bagEmpty}</p>}
        <BagLines bag={bag} c={c} t={t} price={price} />
        {bag.beachDayChoice && !(version === 'g' && !bag.dayEntry && !redeem && bag.items.some((i) => i.kind !== 'gift')) && (
          <div className="d4-day-line">
            <span>{c.dayTitle}{day ? ' · ' + format(c.guestsN, { count: totals.guests }) + (bag.beachDayDate ? ' · ' + bag.beachDayDate : '') : ' · ' + c.justPieces}</span>
            <span>{day ? (redeem ? x.included : price(totals.day)) : '—'}</span>
            {version === 'g' && bag.dayEntry ? <a className="bw-link-btn" href="#/beach-day">{c.edit}</a> : version === 'g' ? null : <button type="button" className="bw-link-btn" onClick={() => updateBag({ step: 2 })}>{c.edit}</button>}
          </div>
        )}
        {version === 'g' && <GBagAddon />}
        {dayOnly && !bag.items.some((i) => i.kind !== 'gift') && (
          <div className="d4-upsell">
            <span className="d4-upsell-thumb">{beachR && <PiecePatternThumb pieceId="bikini" patternSrc={beachR.image} alt="" />}</span>
            <div>
              <strong>{format(x.upsellTitle, { beach: beachR ? beachR.name : '' })}</strong>
              <p>{x.upsellText}</p>
              <button type="button" className="btn btn-outline" onClick={() => { updateBag((b) => ({ ...b, upsellReturn: true, dayOnly: true, draft: freshDraft(b.print), step: 1, revealed: false, requested: false })); window.location.hash = '#/design' }}>{x.upsellCta}</button>
            </div>
          </div>
        )}
        {redeem && <p className="d4-redeem-banner">{format(x.redeemBanner, { platform: redeem.platform, booking: redeem.booking })}</p>}
        {!redeem && !dayOnly && <button type="button" className="btn btn-outline d4-another" onClick={() => { if (version === 'g') { window.location.hash = '#momentos'; return } updateBag((b) => ({ ...b, draft: freshDraft(b.print), step: b.print ? 1 : 0, revealed: false })) }}>{c.designAnother}</button>}
      </div>

      <div className="d4-checkout">
        <fieldset className="d4-fieldset">
          <legend>{c.contact}</legend>
          <div className="d4-form-grid">
            <label><span>{c.name}</span><input type="text" autoComplete="name" value={co.name} onChange={(e) => setCo({ name: e.target.value })} /></label>
            <label><span>{c.email}</span><input type="email" autoComplete="email" value={co.email} onChange={(e) => setCo({ email: e.target.value })} /></label>
            <label><span>{c.whatsapp}</span><input type="tel" autoComplete="tel" value={co.whatsapp} onChange={(e) => setCo({ whatsapp: e.target.value })} /></label>
          </div>
        </fieldset>
        <fieldset className="d4-fieldset">
          <legend>{c.delivery}</legend>
          <div className="d4-choices" role="radiogroup" aria-label={c.delivery}>
            <button type="button" role="radio" aria-checked={co.delivery === 'pickup'} className={'d4-choice' + (co.delivery === 'pickup' ? ' is-selected' : '')} onClick={() => setCo({ delivery: 'pickup' })}>
              <strong>{c.pickup}</strong><span>{c.pickupNote}</span><em>{c.freeShip}</em>
            </button>
            <button type="button" role="radio" aria-checked={co.delivery === 'worldwide'} className={'d4-choice' + (co.delivery === 'worldwide' ? ' is-selected' : '')} onClick={() => setCo({ delivery: 'worldwide' })}>
              <strong>{c.worldwide}</strong><span>{c.worldwideNote}</span><em>{price(SHIPPING_BRL)}</em>
            </button>
          </div>
          {co.delivery === 'worldwide' && (
            <div className="d4-form-grid">
              <label className="d4-span"><span>{c.address}</span><input type="text" autoComplete="street-address" value={co.address} onChange={(e) => setCo({ address: e.target.value })} /></label>
              <label><span>{c.city}</span><input type="text" value={co.city} onChange={(e) => setCo({ city: e.target.value })} /></label>
              <label><span>{c.postal}</span><input type="text" value={co.postal} onChange={(e) => setCo({ postal: e.target.value })} /></label>
              <label><span>{c.country}</span><input type="text" autoComplete="country-name" value={co.country} onChange={(e) => setCo({ country: e.target.value })} /></label>
            </div>
          )}
        </fieldset>
        {!redeem && <PaymentSection lang={lang} method={method} setMethod={setMethod} totalLabel={price(totals.total)} onPaid={onPaid} register={register} />}
        {!redeem && <PromoField />}
      </div>

      <div className="d4-summary">
        <h2>{t.beachesWizard.flow.summary}</h2>
        <dl className="d4-lines">
          {redeem && <div><dt>{x.includedBooking}</dt><dd>{x.included}</dd></div>}
          <div><dt>{c.subtotal}</dt><dd>{redeem ? x.included : price(totals.subtotal)}</dd></div>
          {totals.setDiscount > 0 && <div><dt>{d4(lang).set.setDiscount}</dt><dd>− {price(totals.setDiscount)}</dd></div>}
          {totals.giftCredit > 0 && <div><dt>{d4(lang).giftFlow.giftFrom.replace('{name}', bag.redeem?.from || 'Raffa’s')} · {d4(lang).giftFlow.included}</dt><dd>− {price(totals.giftCredit)}</dd></div>}
          {totals.discount > 0 && <div><dt>{c.discount} · RIO10</dt><dd>− {price(totals.discount)}</dd></div>}
          <div><dt>{c.shipping}</dt><dd>{totals.shipping ? price(totals.shipping) : c.freeShip}</dd></div>
          <div className="d4-lines-sum"><dt>{c.total}</dt><dd>{redeem ? x.included : price(totals.total)}</dd></div>
        </dl>
        {redeem ? (
          <button type="button" className="btn btn-terracotta d4-send" onClick={confirmRedeem}>{x.confirmDesign}</button>
        ) : (
          <>
            <button type="button" className="btn btn-terracotta d4-send" disabled={!bag.items.length && bag.beachDayChoice !== 'add'} onClick={() => payRef.current?.()}>{payLabel}</button>
            <p className="d4-send-note"><span aria-hidden="true">🔒</span> {payCopy(lang).secure}</p>
          </>
        )}
        {error && <p className="d4-error" role="alert">{error}</p>}
      </div>
    </div>
  )
}

export function sendRequest(bag, setError, c, payment = null) {
  const co = bag.checkout
  if (!bag.items.length && bag.beachDayChoice !== 'add') return
  if (!co.name.trim() || !/^\S+@\S+\.\S+$/.test(co.email.trim())) {
    setError(c.needContact)
    updateBag({ step: 3 })
    return
  }
  if (co.delivery === 'worldwide' && pieceCount(bag) > 0 && (!co.address.trim() || !co.city.trim() || !co.country.trim())) {
    setError(c.needAddress)
    return
  }
  const id = orderNumber()
  const totals = bagTotals(bag, piecePrices)
  saveOrder({ id, email: co.email.trim().toLowerCase(), name: co.name, created: new Date().toISOString(), items: bag.items, print: bag.print, beachDayChoice: bag.beachDayChoice, beachDayDate: bag.beachDayDate, guests: totals.guests, checkout: co, totals, status: 1, payment, postcardLayout: savedLayout(), dayOnly: !!bag.dayOnly && !bag.items.length, redeem: bag.redeem || null })
  if (bag.redeem && bag.redeem.gift) { try { const all = JSON.parse(localStorage.getItem('raffas.d4.gifts.v1') || '[]'); const i = all.findIndex((g) => g.code === bag.redeem.code); if (i >= 0) all[i].redeemed = true; else if (bag.redeem.code === 'GIFT-DEMO-0001') all.push({ code: 'GIFT-DEMO-0001', redeemed: true }); localStorage.setItem('raffas.d4.gifts.v1', JSON.stringify(all)) } catch { /* ignore */ } }
  let giftSizeCode = null
  { const gi = bag.items.find((i) => i.gift && i.giftConfirmSize)
    if (gi) { try { const all = JSON.parse(localStorage.getItem('raffas.d4.gifts.v1') || '[]'); const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const rr = () => Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join(''); giftSizeCode = 'SIZE-' + rr() + '-' + rr(); all.push({ code: giftSizeCode, kind: 'size', orderId: id, to: gi.giftName || '', from: co.name || '', message: gi.giftMessage || '', print: gi.print, piece: gi.piece, size: gi.size || null, shipTo: gi.giftShipTo || 'recipient', hidePrices: !!gi.hidePrices, redeemed: false }); localStorage.setItem('raffas.d4.gifts.v1', JSON.stringify(all)) } catch { /* ignore */ } } }
  updateBag({ requested: true, orderId: id, giftSizeCode })
  setError('')
  window.scrollTo({ top: 0 })
}
