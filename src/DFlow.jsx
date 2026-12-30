import { useEffect, useMemo, useRef, useState } from 'react'
import { useI18n, format } from './i18n'
import { piecePrices, formatPrice } from './pricing'
import { beaches, beachByPrintId } from './content'
import BeachCoords from './BeachCoords'
import { accessoryGroups, embroideryPresets, embroideryThreads, pieces, standardSizes } from './stepperData'
import { computeMood, find, pieceName } from './stepperShared'
import PhotoCustomizer from './customizer/PhotoCustomizer'
import InspirationModal, { InspirationCorner } from './InspirationModal'
import PiecePatternThumb from './PiecePatternThumb'
import PatternBackdrop from './PatternBackdrop'
import Postcard from './Postcard'
import { setChosenBeach, shortCoords } from './beachMemory'
import { savedLayout } from './Postcard'
import { PaymentSection, payCopy } from './DPayment'
import { priceCopy } from './priceCopy'
import { d4 } from './d4copy'
import { dx } from './d4x'
import { ShareButton, ReviewsRow } from './DSocial'
import BottleThumb from './Bottle'
import {
  useBag, updateBag, loadBag, emptyBag, emptyCheckout, standardDetails, itemPrice, bagTotals, pieceCount, uid, orderNumber, saveOrder,
  takeIntent, PREMIUM_BRL, EMBROIDERY_BRL, CANGA_SET_BRL, CANGA_BRL, FITTING_BRL, BEACH_DAY_BRL, SHIPPING_BRL, PREMIUM_OPTIONS, PROMO_CODE, BOTTLE_BRL, ENGRAVE_BRL,
} from './d4Store'
import { SignInForm, SizeGuide, PromoField, openSignIn } from './DChrome'
import './d4.css'

const cPhoto = (printId) => './inspiration/' + (['calcadao', 'arpoador', 'praia'].includes(printId) ? 'c-' : '') + printId + '-1400.webp'
const BEACH_PIECES = ['bikini', 'sunga', 'shorts', 'canga', 'bottle']
const STEPS = ['beach', 'piece', 'day', 'review']

export const freshDraft = (print) => ({
  id: uid(), print, piece: null, size: 'M', details: {}, embroidery: '', embroideryThread: 'offwhite',
  fitting: false, fittingDate: '', fittingSlot: '', fittingArea: '', matchCanga: false, bottleQty: 0,
  gift: false, giftName: '', giftEmail: '', giftMessage: '', hidePrices: false,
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

function Section({ id, title, summary, open, onToggle, children, locked }) {
  return (
    <div className={'d4-sec' + (open ? ' is-open' : '') + (locked ? ' is-locked' : '')}>
      <button type="button" className="d4-sec-head" aria-expanded={open} onClick={() => !locked && onToggle(id)} disabled={locked}>
        <span className="d4-sec-title">{title}</span>
        {!open && summary && <span className="d4-sec-chip">{summary}</span>}
        <span className="d4-sec-caret" aria-hidden="true">{open ? '−' : '+'}</span>
      </button>
      {open && <div className="d4-sec-body">{children}</div>}
    </div>
  )
}

export default function DFlow({ mode = 'shop' }) {
  const { t, lang } = useI18n()
  const c = d4(lang)
  const x = dx(lang)
  const w = t.beachesWizard
  const s = t.stepper
  const fx = t.home.beaches.fittingAddon || {}
  const pc = t.home.beaches.postcard
  const bag = useBag()
  const price = (v) => formatPrice(v, lang)
  const [inspirationId, setInspirationId] = useState(null)
  const [open, setOpen] = useState('size')
  const [sheet, setSheet] = useState(false)
  const [guide, setGuide] = useState(false)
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
    if (mode === 'day') {
      const patch = { dayOnly: true, redeem: intent?.type === 'redeem' ? intent.booking : b.dayOnly ? b.redeem : null, upsellReturn: false, ...(b.dayOnly ? {} : { requested: false }) }
      if (qPrint && beachByPrintId[qPrint]) { patch.print = qPrint; patch.step = 2; patch.beachDayChoice = 'add' }
      else if (!b.dayOnly) { patch.step = 0 }
      else if (b.step === 1) patch.step = b.items.length ? 3 : 2
      updateBag(patch)
      if (intent?.type === 'redeem') updateBag({ ...emptyBag(), dayOnly: true, redeem: intent.booking, print: intent.booking.print, step: 2, beachDayChoice: 'add', guests: intent.booking.guests, beachDayDate: intent.booking.date, checkout: { ...emptyCheckout(), email: intent.booking.email || '' } })
    } else if (b.dayOnly && !b.upsellReturn && !intent) {
      updateBag({ dayOnly: false, step: b.requested ? b.step : 0 })
    }
    if (intent?.type === 'shared' && intent.design) {
      const d = intent.design
      updateBag({ ...emptyBag(), print: d.print, step: 1, revealed: true, draft: { ...freshDraft(d.print), piece: d.piece, details: Object.keys(d.details || {}).length ? d.details : standardDetails(d.piece), embroidery: d.embroidery || '', embroideryThread: d.embroideryThread || 'offwhite', matchCanga: d.piece !== 'canga' && !!d.matchCanga } })
      return
    }
    if (intent?.type === 'redeem') {
      updateBag({ ...emptyBag(), redeem: intent.booking, print: intent.booking.print, step: intent.booking.pieces === 0 ? 2 : 1, beachDayChoice: 'add', guests: intent.booking.guests, beachDayDate: intent.booking.date, checkout: { ...emptyCheckout(), email: intent.booking.email || '' } })
      return
    }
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

  const dayFlow = mode === 'day' || (bag.dayOnly && bag.requested)
  const step = STEPS[bag.step] || 'beach'
  const redeem = bag.redeem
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

  const draft = bag.draft || freshDraft(bag.print)
  const setDraft = (patch) => updateBag((b) => ({ ...b, draft: { ...(b.draft || freshDraft(b.print)), ...patch } }))
  const beach = bag.print ? beachByPrintId[bag.print] : null
  const prevStep = useRef(null)
  const dir = prevStep.current != null && bag.step < prevStep.current ? 'back' : 'fwd'
  useEffect(() => { prevStep.current = bag.step }, [bag.step])
  const beachName = beach ? beach.name : ''
  const mood = computeMood({ print: bag.print || 'calcadao' })
  const beachPieces = BEACH_PIECES.filter((id) => id !== 'bottle' || !redeem).map((id) => (id === 'bottle' ? { id: 'bottle', pt: c.bottle } : find(pieces, id))).filter(Boolean)
  const go = (n) => {
    let target = Math.max(0, Math.min(3, n))
    if (target >= 1 && !bag.print) target = 0
    if (target >= 2 && !bag.items.length && !bag.draft?.piece && mode !== 'day') target = 1
    if (mode === 'day' && target === 1) target = n > bag.step ? 2 : 0
    if (mode === 'day' && target === 2) updateBag({ beachDayChoice: 'add' })
    updateBag({ step: target })
    setError('')
  }

  const chooseBeach = (printId) => {
    const bb = beachByPrintId[printId]
    if (bb) setChosenBeach(bb.id)
    updateBag((b) => ({ ...b, print: printId, draft: b.draft && !b.draft.piece ? { ...b.draft, print: printId } : b.draft || freshDraft(printId) }))
  }
  const choosePiece = (pieceId) =>
    updateBag((b) => {
      const d = b.draft || freshDraft(b.print)
      return { ...b, draft: { ...d, print: b.print, piece: pieceId, bottleQty: pieceId === 'bottle' ? Math.max(1, d.bottleQty || 1) : d.piece === 'bottle' ? 0 : d.bottleQty || 0, details: d.piece === pieceId && Object.keys(d.details || {}).length ? d.details : standardDetails(pieceId), matchCanga: pieceId === 'canga' ? false : d.matchCanga } }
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
      const item = { ...draft, print: b.print, kind: 'piece', prepaid: !!b.redeem }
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
      window.location.hash = '#/beach-day'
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
                <button key={sz.id} type="button" role="radio" aria-checked={draft.size === sz.id} className={'size-pill' + (draft.size === sz.id ? ' is-selected' : '')} onClick={() => setDraft({ size: sz.id })}>
                  <strong>{s.size.primaryIsBr ? sz.pt : sz.en}</strong>
                </button>
              ))}
            </div>
          )}
        </div>
        {!redeem && <div className={'bw-addon-block bw-fit-inline d4-fit' + (draft.fitting ? ' is-selected' : '')}>
          <button type="button" role="switch" aria-checked={!!draft.fitting} className={'bw-addon-card bw-fitting-card' + (draft.fitting ? ' is-selected' : '')} onClick={() => setDraft({ fitting: !draft.fitting })}>
            <span className="bw-addon-check" aria-hidden="true">{draft.fitting ? '✓' : '+'}</span>
            <span className="bw-addon-text">
              <span className="eyebrow">{w.flow.fitAsk}</span>
              <strong>{c.fittingTitle}</strong>
              <span className="bw-fit-inline-meta">{c.fittingMeta} · + {price(FITTING_BRL)}</span>
            </span>
          </button>
          {draft.fitting && (
            <div className="bw-fitting-picker">
              <p className="bw-fitting-note">{fx.requestedNote}</p>
              <div className="bw-fitting-fields">
                <label>
                  <span>{fx.dateLabel}</span>
                  <input type="date" value={draft.fittingDate || ''} min={todayIso} onChange={(e) => setDraft({ fittingDate: e.target.value })} />
                </label>
                <label>
                  <span>{fx.areaLabel}</span>
                  <input type="text" value={draft.fittingArea || ''} placeholder={fx.areaPlaceholder} maxLength={60} onChange={(e) => setDraft({ fittingArea: e.target.value })} />
                </label>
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
        </div>}
      </div>
      <button type="button" className="btn btn-outline d4-next" onClick={() => setOpen(redeem ? 'gift' : 'details')}>{c.next}: {redeem ? c.secGift : c.secDetails}</button>
    </Section>
  )
  if (!isBottle) sections.push(sizeSection)
  if (redeem) sections.push(<p key="rx" className="d4-extras-included">{x.extrasIncluded}</p>)

  if (!redeem && !isBottle) sections.push(
    <Section key="details" id="details" title={c.secDetails} open={open === 'details'} onToggle={(id) => setOpen(open === id ? null : id)}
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
                    <button key={o.id} type="button" role="radio" aria-checked={selected} className={'opt-btn d4-opt' + (selected ? ' is-selected' : '')} onClick={() => setDraft({ details: { ...draft.details, [g.key]: o.id } })}>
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
      <button type="button" className="btn btn-outline d4-next" onClick={() => setOpen('embroidery')}>{c.next}: {c.secEmbroidery}</button>
    </Section>,
  )

  const embOn = !!(draft.embroidery || '').trim()
  if (!redeem) sections.push(
    <Section key="emb" id="embroidery" title={isBottle ? c.engraveTitle : c.secEmbroidery} open={open === 'embroidery'} onToggle={(id) => setOpen(open === id ? null : id)}
      summary={embOn ? '“' + draft.embroidery.trim() + '” · + ' + price(isBottle ? ENGRAVE_BRL : EMBROIDERY_BRL) : isBottle ? c.engraveNone : c.embNone}>
      <p className="opt-group-hint">{isBottle ? c.engraveHint : s.embroidery.hint}</p>
      <div className="preset-row" aria-label={s.embroidery.presetsAria}>
        <button type="button" className={'preset-chip' + (!embOn ? ' is-selected' : '')} onClick={() => setDraft({ embroidery: '' })}>{isBottle ? c.engraveNone : c.embNone} · {c.free}</button>
        {beach && (
          <button type="button" className={'preset-chip preset-chip-coords' + (draft.embroidery.trim() === coordsText ? ' is-selected' : '')} onClick={() => setDraft({ embroidery: draft.embroidery.trim() === coordsText ? '' : coordsText })}>
            {t.home.beaches.coordsEmbroidery} · {coordsText} · + {price(isBottle ? ENGRAVE_BRL : EMBROIDERY_BRL)}
          </button>
        )}
        {embroideryPresets.map((p) => {
          const active = draft.embroidery.trim().toLowerCase() === p.text.toLowerCase()
          return (
            <button key={p.id} type="button" className={'preset-chip' + (active ? ' is-selected' : '')} onClick={() => setDraft({ embroidery: active ? '' : p.text })}>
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
      <button type="button" className="btn btn-outline d4-next" onClick={() => setOpen(isBottle ? 'gift' : 'bottle')}>{c.next}: {isBottle ? c.secGift : isCanga ? c.bottleAddon : c.secCanga}</button>
    </Section>,
  )

  if (!isCanga && !isBottle && !redeem) {
    sections.push(
      <Section key="canga" id="canga" title={t.beachesWizard.flow.cangaTitle} open={open === 'canga'} onToggle={(id) => setOpen(open === id ? null : id)}
        summary={draft.matchCanga ? c.cangaSet + ' · + ' + price(CANGA_SET_BRL) : c.none}>
        <div className={'bw-addon-block bw-canga-addon' + (draft.matchCanga ? ' is-selected' : '')}>
          <button type="button" role="switch" aria-checked={!!draft.matchCanga} className={'bw-addon-card bw-fitting-card bw-canga-card' + (draft.matchCanga ? ' is-selected' : '')} onClick={() => setDraft({ matchCanga: !draft.matchCanga })}>
            <span className="bw-addon-check" aria-hidden="true">{draft.matchCanga ? '✓' : '+'}</span>
            <span className="bw-addon-text">
              <span className="eyebrow">{w.flow.optional}</span>
              <strong>{w.flow.cangaTitle}</strong>
              <span className="bw-fit-inline-meta">+ {price(CANGA_SET_BRL)} · {c.cangaSet} <s>{price(CANGA_BRL)}</s></span>
            </span>
            {beach && <span className="bw-canga-thumb"><PiecePatternThumb pieceId="canga" patternSrc={beach.image} alt="" /></span>}
          </button>
        </div>
        <button type="button" className="btn btn-outline d4-next" onClick={() => setOpen('bottle')}>{c.next}: {c.bottleAddon}</button>
      </Section>,
    )
  }

  if (!redeem && !isBottle) {
    const bq = draft.bottleQty || 0
    sections.push(
      <Section key="bottle" id="bottle" title={c.bottleAddon} open={open === 'bottle'} onToggle={(id) => setOpen(open === id ? null : id)}
        summary={bq ? c.bottleQty + ' ' + bq + ' · + ' + price(BOTTLE_BRL * bq) : c.none}>
        <div className={'bw-addon-block bw-canga-addon d4-bottle-addon' + (bq ? ' is-selected' : '')}>
          <button type="button" role="switch" aria-checked={bq > 0} className={'bw-addon-card bw-fitting-card bw-canga-card' + (bq ? ' is-selected' : '')} onClick={() => setDraft({ bottleQty: bq ? 0 : 1 })}>
            <span className="bw-addon-check" aria-hidden="true">{bq ? '✓' : '+'}</span>
            <span className="bw-addon-text">
              <span className="eyebrow">{w.flow.optional}</span>
              <strong>{c.bottleAddon}</strong>
              <span className="bw-fit-inline-meta">+ {price(BOTTLE_BRL)}</span>
              <span className="d4-bottle-desc">{c.bottleAddonText}</span>
            </span>
            <span className="bw-canga-thumb d4-bottle-thumb"><BottleThumb printId={bag.print} alt="" /></span>
          </button>
          {bq > 0 && (
            <div className="bw-day-guests d4-bottle-qty" role="group" aria-label={c.bottleQty}>
              <span className="bw-day-guests-label">{c.bottleQty}</span>
              <button type="button" className="bw-day-guest-btn" onClick={() => setDraft({ bottleQty: Math.max(1, bq - 1) })} disabled={bq <= 1} aria-label="−">−</button>
              <span className="bw-day-guest-count" aria-live="polite">{bq}</span>
              <button type="button" className="bw-day-guest-btn" onClick={() => setDraft({ bottleQty: Math.min(4, bq + 1) })} disabled={bq >= 4} aria-label="+">+</button>
              <span className="d4-bottle-qty-price">{price(BOTTLE_BRL * bq)}</span>
            </div>
          )}
        </div>
        <button type="button" className="btn btn-outline d4-next" onClick={() => setOpen('gift')}>{c.next}: {c.secGift}</button>
      </Section>,
    )
  }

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
        </div>
      )}
      <p className="d4-gift-link"><a href="#/gift">{c.giftBeach} →</a></p>
    </Section>,
  )

  const totalLines = (
    <dl className="d4-lines">
      {step === 'piece' && draft.piece && (
        <>
          <div><dt><span lang="pt-BR">{pieceName(draft.piece)}</span></dt><dd>{redeem ? x.included : price(draftPrice.base)}</dd></div>
          {draftPrice.premium > 0 && <div><dt>{c.secDetails} · {c.premiumNote}</dt><dd>+ {price(draftPrice.premium)}</dd></div>}
          {draftPrice.embroidery > 0 && <div><dt>{isBottle ? c.engraveTitle : c.embCustom}</dt><dd>+ {price(draftPrice.embroidery)}</dd></div>}
          {draftPrice.canga > 0 && <div><dt>{w.flow.cangaTitle}</dt><dd>+ {price(draftPrice.canga)}</dd></div>}
          {draftPrice.bottle > 0 && <div><dt>{c.bottleAddon}{(draft.bottleQty || 0) > 1 ? ' × ' + draft.bottleQty : ''}</dt><dd>+ {price(draftPrice.bottle)}</dd></div>}
          {draftPrice.fitting > 0 && <div><dt>{c.fittingTitle}</dt><dd>+ {price(draftPrice.fitting)}</dd></div>}
        </>
      )}
      {bag.items.length > 0 && step !== 'piece' && <div><dt>{bag.items.length} {bag.items.length === 1 ? c.piece : c.pieces}</dt><dd>{redeem ? x.included : price(totals.pieces)}</dd></div>}
      {bag.items.length > 0 && step === 'piece' && <div><dt>{c.bag} · {bag.items.length}</dt><dd>{redeem ? x.included : price(totals.pieces - (editing ? itemPrice(bag.items.find((x) => x.id === bag.editingId), piecePrices).total : 0))}</dd></div>}
      {totals.day > 0 && <div><dt>{c.dayTitle}</dt><dd>{price(totals.day)}</dd></div>}
      {totals.discount > 0 && <div><dt>{c.discount} · RIO10</dt><dd>− {price(totals.discount)}</dd></div>}
      <div className="d4-lines-sum"><dt>{c.total}</dt><dd>{redeem ? x.included : price(Math.max(0, liveTotal))}</dd></div>
    </dl>
  )

  // ---------- Thank-you ----------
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
                collagePieces: (() => { const list = items.filter((i) => i.kind !== 'gift').map((i) => ({ pieceId: i.piece, printId: i.print, swatch: (beachByPrintId[i.print] || pb).image })); const bi = items.find((i) => i.kind !== 'gift' && i.piece !== 'bottle' && i.bottleQty > 0); if (bi && !list.some((x) => x.pieceId === 'bottle')) list.push({ pieceId: 'bottle', printId: bi.print, swatch: (beachByPrintId[bi.print] || pb).image }); return list.slice(0, 3) })(),
                bottle: items.some((i) => i.piece === 'bottle' || i.bottleQty > 0),
                beachDay: bag.beachDayChoice === 'add', fitting: items.some((i) => i.fitting), matchCanga: items.some((i) => i.matchCanga && i.piece !== 'canga'),
                recipient,
                note: !firstPiece && bag.beachDayChoice === 'add' ? format(dx(lang).dayOnlyNote, { beach: pb.name }) : format((pc.memoryNotes?.[pb.id] || {})[bag.beachDayChoice === 'add' ? 'day' : 'piece'] || '', { piece: firstPiece ? pieceName(firstPiece.piece).toLowerCase() : '', print: (t.home.prints.printMeta[pb.printId] || {}).subtitle || pb.name }),
                sign: pc.sign,
              }}
            />
          </div>
          <aside className="d4-keep">
            {bag.orderId && <p className="eyebrow d4-paid">✓ {bag.redeem ? dx(lang).bookingConfirmed + ' · ' + format(dx(lang).bookedVia, { platform: bag.redeem.platform }) : c.paymentConfirmed} · {c.orderNo} {bag.orderId}</p>}
            <h2>{c.keepTitle}</h2>
            <p>{c.keepNote}</p>
            <SignInForm inline />
            <div className="d4-keep-links">
              <a href="#/order">{c.trackOrder}</a>
              <button type="button" className="bw-link-btn" onClick={() => { updateBag({ ...emptyBag(), checkout: bag.checkout }); }}>{c.designAnother}</button>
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
          <nav className="progress-wrap" aria-label={s.stepsAria}>
            <ol className="progress progress-4 bw-progress">
              {(dayFlow ? ['beach', 'day', 'review'] : STEPS).map((id, k) => {
                const i = dayFlow ? [0, 2, 3][k] : k
                const labels = dayFlow ? x.daySteps : c.steps
                const done = i < bag.step
                const current = i === bag.step
                const canJump = dayFlow ? (i === 0 || !!bag.print) : redeem ? (i === 1 || (i >= 2 && bag.items.length > 0)) : i === 0 || (i === 1 && !!bag.print) || (i >= 2 && bag.items.length > 0)
                return (
                  <li key={id} className={'progress-item' + (current ? ' is-current' : '') + (done ? ' is-done' : '')}>
                    <button type="button" disabled={!canJump} aria-current={current ? 'step' : undefined} onClick={() => canJump && go(i)}>
                      <span className="progress-n" aria-hidden="true">{done ? '✓' : k + 1}</span>
                      <span className="progress-label"><span>{labels[k]}</span></span>
                    </button>
                  </li>
                )
              })}
            </ol>
            <div className="progress-bar" aria-hidden="true"><span style={{ width: (bag.step / 3) * 100 + '%' }} /></div>
            <div className="progress-mobile" aria-live="polite"><span className="progress-mobile-count">{dayFlow ? [1, 1, 2, 3][bag.step] : bag.step + 1} / {dayFlow ? 3 : 4}</span><span className="progress-mobile-name">{dayFlow ? x.daySteps[[0, 0, 1, 2][bag.step]] : c.steps[bag.step]}</span></div>
          </nav>
        </div>

        <div className="stepper-body">
          <div className={"stepper-main d4-step-anim d4-dir-" + dir} key={step}>
            {step === 'beach' && (
              <section className="step">
                <header className="step-head">
                  <h1 ref={headingRef} tabIndex={-1}>{w.beachStep.title}</h1>
                  <p className="step-lede">{mode === 'day' ? x.dayPickLede : w.beachStep.lede}</p>
                </header>
                <div className="bw-beach-grid" role="radiogroup" aria-label={w.beachStep.radiogroupAria}>
                  {beaches.map((bch, idx) => {
                    const selected = bag.print === bch.printId
                    const meta = t.home.prints.printMeta[bch.printId]
                    return (
                      <div key={bch.id} role="radio" tabIndex={0} aria-checked={selected} className={'bw-beach-card' + (selected ? ' is-selected' : '')} onClick={() => chooseBeach(bch.printId)}
                        onKeyDown={(e) => { if (e.target !== e.currentTarget) return; if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); chooseBeach(bch.printId) } }}>
                        <div className="bw-beach-art">
                          <img src={bch.image} alt={bch.name + ' — ' + meta.subtitle} loading="eager" />
                          <InspirationCorner printId={bch.printId} onOpen={setInspirationId} />
                          <span className="beach-card-num" aria-hidden="true">{String(idx + 1).padStart(2, '0')}</span>
                          {selected && <span className="card-check" aria-hidden="true">✓</span>}
                        </div>
                        <div className="bw-beach-copy">
                          <strong lang="pt-BR">{bch.name}</strong>
                          <span>{t.home.beaches.items[bch.id].vibe}</span>
                          <BeachCoords id={bch.id} />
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
                  <h1 ref={headingRef} tabIndex={-1}>{c.pieceTitle}</h1>
                  <p className="step-lede">{c.pieceLede}</p>
                  {beach && (
                    <p className="arrival-note" role="status">
                      <span className="arrival-note-dot" style={{ background: beach.accent }} aria-hidden="true" />
                      <span>{format(w.pieceStep.arrival, { beach: beachName })}</span>
                      <button type="button" className="bw-link-btn" onClick={() => go(0)}>{w.changeBeach}</button>
                    </p>
                  )}
                </header>
                {!bag.revealed ? (
                  <div className="piece-grid bw-piece-grid" role="radiogroup" aria-label={w.pieceStep.radiogroupAria}>
                    {beachPieces.map((p) => {
                      const selected = draft.piece === p.id
                      const copy = s.pieceStep.pieces[p.id] || {}
                      return (
                        <button key={p.id} type="button" role="radio" aria-checked={selected} className={'piece-card' + (selected ? ' is-selected' : '')} onClick={() => choosePiece(p.id)}>
                          <div className="piece-card-media">
                            {p.id === 'bottle' ? <BottleThumb printId={bag.print} alt={c.bottle} /> : <PiecePatternThumb pieceId={p.id} patternSrc={beach ? beach.image : null} fallbackSrc={p.thumb} alt={p.pt} />}
                            {selected && <span className="card-check" aria-hidden="true">✓</span>}
                          </div>
                          <div className="piece-card-body">
                            <span className="piece-card-who">{p.id === 'bottle' ? c.bottleWho : copy.who}</span>
                            <div className="piece-card-titles"><strong lang="pt-BR">{p.pt}</strong><span className="bw-piece-price">{redeem ? x.included : price(p.id === 'bottle' ? BOTTLE_BRL : piecePrices[p.id])}</span></div>
                            <p>{p.id === 'bottle' ? c.bottleText : copy.text}</p>
                            <span className="piece-card-cut">{p.id === 'bottle' ? c.bottleCut : copy.cutNote}</span>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                ) : (
                  <div className="d4-customize">
                    <div className="d4-chosen">
                      <span className="d4-chosen-thumb">{isBottle ? <BottleThumb printId={bag.print} alt="" /> : <PiecePatternThumb pieceId={draft.piece} patternSrc={beach ? beach.image : null} alt="" />}</span>
                      <span className="d4-chosen-text"><span className="eyebrow">{c.choosePiece}</span><strong lang="pt-BR">{isBottle ? c.bottle : pieceName(draft.piece)}</strong><span>{redeem ? x.included : price(isBottle ? BOTTLE_BRL : piecePrices[draft.piece])}</span></span>
                      <button type="button" className="bw-link-btn" onClick={() => updateBag({ revealed: false })}>{c.changePiece}</button>
                    </div>
                    <div className="d4-secs">{sections}</div>
                    <div className="d4-add-row">
                      <ShareButton design={{ ...draft, print: bag.print }} />
                      <button type="button" className="btn btn-terracotta" onClick={addToBag}>{redeem ? c.continueReview : (editing ? c.updateBag : c.addToBag) + ' · ' + price(draftPrice.total)}</button>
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
                <DayStep bag={bag} beach={beach} guests={guests} todayIso={todayIso} price={price} c={c} standalone={mode === 'day'} locked={!!redeem} />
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
                <ReviewsRow day />
                {error && <p className="d4-error" role="alert">{error}</p>}
              </section>
            )}

            {step === 'review' && (
              <section className="step">
                <header className="step-head">
                  <h1 ref={headingRef} tabIndex={-1}>{c.reviewTitle}</h1>
                  <p className="step-lede">{c.reviewLede}</p>
                </header>
                <Review bag={bag} c={c} t={t} price={price} totals={totals} error={error} setError={setError} />
              </section>
            )}

            <div className="step-actions d4-actions">
              {step !== 'beach' && (
                <span className="bw-actions-total" aria-live="polite"><span className="bw-mobile-bar-label">{c.total}</span><strong>{redeem ? x.included : price(Math.max(0, liveTotal))}</strong></span>
              )}
              {bag.step > 0 ? (
                <button type="button" className="btn btn-outline" onClick={() => { if (step === 'piece' && bag.revealed) updateBag({ revealed: false }); else if (step === 'piece' && bag.upsellReturn) { updateBag({ upsellReturn: false, step: 3 }); window.location.hash = '#/beach-day' } else if (redeem && step === 'piece') return; else go(bag.step - 1) }}>{w.back}</button>
              ) : <span className="step-actions-spacer" aria-hidden="true" />}
              {step === 'beach' && <button type="button" className="btn btn-terracotta" disabled={!canContinueBeach} onClick={() => go(mode === 'day' ? 2 : 1)}>{mode === 'day' ? x.dayContinue : w.continue}</button>}
              {step === 'piece' && !bag.revealed && <button type="button" className="btn btn-terracotta" disabled={!draft.piece} onClick={() => { updateBag({ revealed: true }); setOpen('size') }}>{c.continueCustomize}</button>}
              {step === 'piece' && bag.revealed && <button type="button" className="btn btn-terracotta" onClick={addToBag}>{redeem ? c.continueReview : editing ? c.updateBag : c.addToBag}</button>}
              {step === 'day' && (
                <button type="button" className="btn btn-terracotta" onClick={() => { if (!bag.beachDayChoice && mode !== 'day') { setError(c.needDay); return } if (mode === 'day') updateBag({ beachDayChoice: 'add' }); go(3) }}>{w.continue}</button>
              )}
              {step === 'review' && <button type="button" className="btn btn-terracotta bw-actions-send" onClick={() => window.dispatchEvent(new Event('raffas-d4-pay'))}>{bag.redeem ? x.confirmDesign : format(payCopy(lang).pay, { total: price(bagTotals(bag, piecePrices).total) })}</button>}
            </div>
          </div>

          {step !== 'beach' && (
            <aside className="stepper-preview d4-side" aria-label={s.preview.asideAria}>
              <div className="preview-card">
                {step === 'piece' && draft.piece && (
                  <>
                    <div className="preview-card-head"><span className="eyebrow">{s.preview.liveEyebrow}</span><span className="preview-piece-tag" lang="pt-BR">{draft.piece === 'bottle' ? c.bottle : pieceName(draft.piece)}</span></div>
                    {draft.piece === 'bottle' ? <div className="d4-bottle-preview"><BottleThumb studio printId={bag.print} alt={c.bottle} />{(draft.embroidery || '').trim() && <span className="d4-bottle-engrave">{draft.embroidery.trim()}</span>}</div> : <PhotoCustomizer d={{ piece: draft.piece, print: bag.print || 'calcadao', details: draft.details, embroidery: draft.embroidery || '', embroideryThread: draft.embroideryThread || 'offwhite' }} />}
                    {draft.piece !== 'bottle' && draft.bottleQty > 0 && <div className="d4-bottle-side"><BottleThumb printId={bag.print} alt="" /><span>{c.bottleAddon}{draft.bottleQty > 1 ? ' × ' + draft.bottleQty : ''}</span></div>}
                  </>
                )}
                {step === 'piece' && draft.piece && bag.revealed && <div className="d4-side-share"><ShareButton design={{ ...draft, print: bag.print }} /></div>}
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
      <InspirationModal printId={inspirationId} onClose={() => setInspirationId(null)}
        onChoose={(printId) => { chooseBeach(printId); setInspirationId(null); updateBag({ step: mode === 'day' ? 2 : 1, ...(mode === 'day' ? { beachDayChoice: 'add' } : {}) }) }}
        onBookDay={(printId) => { setInspirationId(null); updateBag({ dayOnly: true, redeem: null, requested: false, print: printId, step: 2, beachDayChoice: 'add' }); window.location.hash = '#/beach-day' }} />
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
        <h2>{beach ? format(fl.hook || '{spot}', { spot }) : bs.cardTitleNoBeach}</h2>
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
        return (
          <li key={it.id} className="d4-bag-line">
            <span className="d4-bag-thumb">{it.piece === 'bottle' ? <BottleThumb printId={it.print} alt="" /> : <PiecePatternThumb pieceId={it.piece} patternSrc={bch ? bch.image : null} alt="" />}</span>
            <div className="d4-bag-info">
              <strong lang="pt-BR">{it.piece === 'bottle' ? c.bottle : pieceName(it.piece)}</strong>
              <span><span lang="pt-BR">{bch ? bch.name : ''}</span>{sizeText(it, s) ? ' · ' + sizeText(it, s) : ''}</span>
              <span className="d4-bag-extras">{extrasText(it, t, c, price).join(' · ')}</span>
              {editable && (
                <span className="d4-bag-actions">
                  <button type="button" className="bw-link-btn" onClick={() => { updateBag({ draft: { ...it }, editingId: it.id, step: 1, revealed: true, print: it.print || bag.print, requested: false }); window.location.hash = '#/design' }}>{c.edit}</button>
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
  const redeem = bag.redeem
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
        {bag.items.length === 0 && !dayOnly && <p>{c.bagEmpty}</p>}
        <BagLines bag={bag} c={c} t={t} price={price} />
        {bag.beachDayChoice && (
          <div className="d4-day-line">
            <span>{c.dayTitle}{day ? ' · ' + format(c.guestsN, { count: totals.guests }) + (bag.beachDayDate ? ' · ' + bag.beachDayDate : '') : ' · ' + c.justPieces}</span>
            <span>{day ? (redeem ? x.included : price(totals.day)) : '—'}</span>
            <button type="button" className="bw-link-btn" onClick={() => updateBag({ step: 2 })}>{c.edit}</button>
          </div>
        )}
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
        {!redeem && !dayOnly && <button type="button" className="btn btn-outline d4-another" onClick={() => updateBag((b) => ({ ...b, draft: freshDraft(b.print), step: b.print ? 1 : 0, revealed: false }))}>{c.designAnother}</button>}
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
  updateBag({ requested: true, orderId: id })
  setError('')
  window.scrollTo({ top: 0 })
}
