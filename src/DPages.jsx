import { useState } from 'react'
import { useI18n, format } from './i18n'
import { piecePrices, formatPrice } from './pricing'
import { beachByPrintId, beaches } from './content'
import { pieceName } from './stepperShared'
import PiecePatternThumb from './PiecePatternThumb'
import BottleThumb from './Bottle'
import { d4 } from './d4copy'
import { dx, PLATFORMS, lookupBooking } from './d4x'
import { useAccount, setAccount, loadOrders, setIntent, updateBag, loadBag, uid, GIFT_TIERS_BRL, BEACH_DAY_BRL, SHIPPING_BRL } from './d4Store'
import { SignInForm } from './DChrome'
import { sizeText } from './DFlow'
import { ShareButton } from './DSocial'
import { SizeConfirm, lookupGift, GiftRedeem } from './DGift'
import './d4.css'

function goDesign(intent, hash = '#/design') {
  setIntent(intent)
  window.location.hash = hash
  window.location.reload()
}

export function AccountPage() {
  const { t, lang } = useI18n()
  const c = d4(lang)
  const email = useAccount()
  const price = (v) => formatPrice(v, lang)
  const orders = loadOrders().filter((o) => !email || !o.email || o.email === email)
  const designs = []
  orders.forEach((o) => (o.items || []).forEach((it) => { if (it.kind !== 'gift') designs.push({ ...it, orderId: o.id }) }))
  const upcoming = []
  orders.forEach((o) => {
    if (o.beachDayChoice === 'add') upcoming.push({ key: o.id + 'd', label: format(c.beachDayAt, { beach: (beachByPrintId[o.print] || {}).name || '' }), date: o.beachDayDate })
    ;(o.items || []).forEach((it) => { if (it.fitting) upcoming.push({ key: it.id + 'f', label: c.fittingAt + (it.fittingSlot ? ' · ' + (t.home.beaches.fittingAddon?.slots?.[it.fittingSlot] || it.fittingSlot) : '') + (it.fittingArea ? ' · ' + it.fittingArea : ''), date: it.fittingDate }) })
  })
  return (
    <div className="d4-page">
      <header className="d4-page-head"><p className="eyebrow">Raffa’s</p><h1>{c.account}</h1>{email ? <p>{c.signedInAs} <strong>{email}</strong></p> : <p>{c.guestNote}</p>}</header>
      {!email && <div className="d4-card d4-account-signin"><SignInForm /></div>}
      <div className="d4-account-grid">
        <section className="d4-card">
          <h2>{c.savedDesigns}</h2>
          {designs.length === 0 && <p className="d4-empty">{c.noOrders}</p>}
          <ul className="d4-bag-lines">
            {designs.map((it) => {
              const bch = beachByPrintId[it.print]
              return (
                <li key={it.id + it.orderId} className="d4-bag-line">
                  <span className="d4-bag-thumb">{it.piece === 'bottle' ? <BottleThumb printId={it.print} alt="" /> : <PiecePatternThumb pieceId={it.piece} patternSrc={bch ? bch.image : null} alt="" />}</span>
                  <div className="d4-bag-info">
                    <strong lang="pt-BR">{it.piece === 'bottle' ? c.bottle : pieceName(it.piece)}</strong>
                    <span><span lang="pt-BR">{bch ? bch.name : ''}</span>{sizeText(it, t.stepper) ? ' · ' + sizeText(it, t.stepper) : ''}</span>
                    <span className="d4-bag-actions">
                      <button type="button" className="bw-link-btn" onClick={() => goDesign({ type: 'reorder', item: it })}>{c.reorder}</button>
                      <button type="button" className="bw-link-btn" onClick={() => goDesign({ type: 'match', item: it })}>{c.matchingPiece}</button>
                      <ShareButton design={it} />
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
        <section className="d4-card">
          <h2>{c.upcoming}</h2>
          {upcoming.length === 0 && <p className="d4-empty">—</p>}
          <ul className="d4-upcoming">{upcoming.map((u) => <li key={u.key}><strong>{u.label}</strong>{u.date && <span>{u.date}</span>}</li>)}</ul>
        </section>
        <section className="d4-card">
          <h2>{c.pastRequests}</h2>
          {orders.length === 0 && <p className="d4-empty">{c.noOrders}</p>}
          <ul className="d4-orders">
            {orders.map((o) => (
              <li key={o.id}>
                <span><strong>{o.id}</strong> · {new Date(o.created).toLocaleDateString(lang)}</span>
                <span>{price(o.totals?.total || 0)}</span>
                <span className="d4-status">{o.redeem ? format(dx(lang).bookedVia, { platform: o.redeem.platform }) : o.status >= 1 ? c.tl[1] : c.requestReceived}</span>
                <a className="bw-link-btn" href="#/order">{c.trackOrder}</a>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <p className="d4-redeem-link"><a href="#/redeem">{dx(lang).redeemTitle} {dx(lang).redeemLink} →</a></p>
      {email && <button type="button" className="btn btn-outline" onClick={() => setAccount(null)}>{c.signOut}</button>}
    </div>
  )
}

export function OrderPage() {
  const { lang } = useI18n()
  const c = d4(lang)
  const price = (v) => formatPrice(v, lang)
  const [num, setNum] = useState('')
  const [email, setEmail] = useState('')
  const [result, setResult] = useState(undefined)
  const lookup = (e) => {
    e.preventDefault()
    const n = num.trim().toUpperCase()
    const em = email.trim().toLowerCase()
    if (n === 'RIO-DEMO') {
      setResult({ id: 'RIO-DEMO', print: 'ipanema', items: [{ id: 'x', piece: 'bikini', print: 'ipanema', size: 'M', fitting: true, fittingDate: '', fittingSlot: 'morning' }], beachDayChoice: 'add', beachDayDate: '', guests: 2, checkout: { delivery: 'pickup' }, totals: { total: 420 + 180 + 1040 }, demo: true, status: 1 })
      return
    }
    const o = loadOrders().find((x) => x.id.toUpperCase() === n && (!em || x.email === em))
    setResult(o || null)
  }
  const beach = result ? beachByPrintId[result.print] : null
  return (
    <div className="d4-page">
      <header className="d4-page-head"><p className="eyebrow">Raffa’s</p><h1>{c.orderTitle}</h1><p>{c.orderLede}</p></header>
      <form className="d4-card d4-lookup" onSubmit={lookup}>
        <label className="d4-field"><span>{c.orderNumber}</span><input type="text" value={num} onChange={(e) => setNum(e.target.value)} placeholder="RIO-XXXXX" /></label>
        <label className="d4-field"><span>{c.email}</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <button type="submit" className="btn btn-terracotta">{c.lookUp}</button>
      </form>
      {result === null && <p className="d4-error" role="alert">{c.orderNotFound}</p>}
      {result && (
        <section className="d4-card d4-timeline-card">
          <h2>{c.orderNo} {result.id}</h2>
          {result.redeem && <p className="d4-booked-via">{format(dx(lang).bookedVia, { platform: result.redeem.platform })} · {result.redeem.booking}</p>}
          <ol className="d4-timeline">
            {c.tl.map((label, i) => {
              const last = i === 3 ? (result.checkout?.delivery === 'worldwide' ? label.split(' / ')[0] : label.split(' / ')[1] || label) : label
              return <li key={label} className={i <= (result.status || 0) ? 'is-done' : ''}><span className="d4-timeline-dot" aria-hidden="true" /><span>{last}</span></li>
            })}
          </ol>
          <ul className="d4-bag-lines">
            {(result.items || []).map((it) => (
              <li key={it.id} className="d4-bag-line">
                <span className="d4-bag-thumb">{it.kind === 'gift' ? <span aria-hidden="true">✦</span> : it.piece === 'bottle' ? <BottleThumb printId={it.print} alt="" /> : <PiecePatternThumb pieceId={it.piece} patternSrc={(beachByPrintId[it.print] || beach || beaches[0]).image} alt="" />}</span>
                <div className="d4-bag-info"><strong lang="pt-BR">{it.kind === 'gift' ? c.giftCard : it.piece === 'bottle' ? c.bottle : pieceName(it.piece)}</strong>{it.piece && <span>{sizeText(it, { size: {} }) && ''}</span>}</div>
              </li>
            ))}
          </ul>
          <ul className="d4-upcoming">
            {result.beachDayChoice === 'add' && <li><strong>{format(c.beachDayAt, { beach: beach ? beach.name : '' })}</strong>{result.beachDayDate && <span>{result.beachDayDate}</span>}<span>{format(c.guestsN, { count: result.guests || 1 })}</span></li>}
            {(result.items || []).filter((it) => it.fitting).map((it) => <li key={it.id}><strong>{c.fittingAt}</strong>{it.fittingDate && <span>{it.fittingDate}</span>}</li>)}
          </ul>
          {result.totals && <p className="d4-order-total">{c.total} · {price(result.totals.total)}</p>}
        </section>
      )}
    </div>
  )
}

export function PolicyPage({ kind }) {
  const { lang } = useI18n()
  const c = d4(lang)
  const price = (v) => formatPrice(v, lang)
  const body = c.policyBody[kind] || []
  return (
    <div className="d4-page d4-policy">
      <header className="d4-page-head"><p className="eyebrow">Raffa’s</p><h1>{c.policies[kind]}</h1></header>
      {body.map(([h, p]) => (
        <section key={h} className="d4-policy-sec"><h2>{h}</h2><p>{format(p, { ship: price(SHIPPING_BRL) })}</p></section>
      ))}
      <nav className="d4-policy-nav">
        {['shipping', 'exchanges', 'privacy', 'terms'].filter((k) => k !== kind).map((k) => <a key={k} href={'#/' + k}>{c.policies[k]}</a>)}
      </nav>
    </div>
  )
}

export function GiftPage() {
  const { lang } = useI18n()
  const c = d4(lang)
  const price = (v) => formatPrice(v, lang)
  const [kind, setKind] = useState('amount')
  const [amount, setAmount] = useState(GIFT_TIERS_BRL[1])
  const [toName, setToName] = useState('')
  const [toEmail, setToEmail] = useState('')
  const [message, setMessage] = useState('')
  const [date, setDate] = useState('')
  const [added, setAdded] = useState(false)
  const today = new Date().toISOString().slice(0, 10)
  return (
    <div className="d4-page d4-gift">
      <header className="d4-page-head"><p className="eyebrow">Raffa’s</p><h1>{c.giftTitle}</h1><p>{c.giftLede}</p></header>
      <div className="d4-gift-grid">
        <section className="d4-card">
          <h2>{c.giftAmount}</h2>
          <div className="d4-choices" role="radiogroup" aria-label={c.giftAmount}>
            {GIFT_TIERS_BRL.map((v) => (
              <button key={v} type="button" role="radio" aria-checked={kind === 'amount' && amount === v} className={'d4-choice' + (kind === 'amount' && amount === v ? ' is-selected' : '')} onClick={() => { setKind('amount'); setAmount(v); setAdded(false) }}>
                <strong>{price(v)}</strong><span>{c.giftCard}</span>
              </button>
            ))}
            <button type="button" role="radio" aria-checked={kind === 'day'} className={'d4-choice' + (kind === 'day' ? ' is-selected' : '')} onClick={() => { setKind('day'); setAdded(false) }}>
              <strong>{c.giftDayTwo}</strong><span>{c.giftDayTwoNote}</span><em>{price(BEACH_DAY_BRL * 2)}</em>
            </button>
          </div>
        </section>
        <section className="d4-card">
          <div className="d4-form-grid">
            <label><span>{c.giftRecipient}</span><input type="text" value={toName} onChange={(e) => setToName(e.target.value)} /></label>
            <label><span>{c.giftEmail}</span><input type="email" value={toEmail} onChange={(e) => setToEmail(e.target.value)} /></label>
            <label className="d4-span"><span>{c.giftMessage}</span><textarea rows={3} maxLength={240} value={message} onChange={(e) => setMessage(e.target.value)} /></label>
            <label><span>{c.giftDeliveryDate}</span><input type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} /></label>
          </div>
          <button type="button" className="btn btn-terracotta" onClick={() => {
            updateBag((b) => ({ ...b, requested: false, items: [...b.items, { id: uid(), kind: 'gift', giftKind: kind, amount, toName, toEmail, message, date, print: b.print }] }))
            setAdded(true)
          }}>{c.giftAdd} · {price(kind === 'day' ? BEACH_DAY_BRL * 2 : amount)}</button>
          {added && <p className="d4-news-ok" role="status">{c.addedTitle}. <a href="#/design" onClick={(e) => { e.preventDefault(); goDesign({ type: 'review' }) }}>{c.reviewBag} →</a></p>}
        </section>
      </div>
    </div>
  )
}

export function RedeemPage() {
  const { lang } = useI18n()
  const c = d4(lang)
  const x = dx(lang)
  const q = new URLSearchParams((window.location.hash.split('?')[1] || ''))
  const [platform, setPlatform] = useState(PLATFORMS.includes(q.get('platform')) ? q.get('platform') : 'Airbnb')
  const [booking, setBooking] = useState(q.get('code') || '')
  const [email, setEmail] = useState(q.get('email') || '')
  const [err, setErr] = useState('')
  const [found, setFound] = useState(() => { const g = lookupGift(new URLSearchParams(window.location.hash.split('?')[1] || '').get('code')); return g ? { gift: g } : null })
  const giftHit = lookupGift(q.get('code'))
  const submit = (e) => {
    e.preventDefault()
    const g = lookupGift(booking)
    if (g) { setErr(''); setFound({ gift: g }); window.scrollTo({ top: 0 }); return }
    const r = lookupBooking(platform, booking)
    if (!r || (email.trim() && !/^\S+@\S+\.\S+$/.test(email.trim()))) { setErr(r ? c.needContact : x.bookingBad); return }
    setErr('')
    setFound({ ...r, email: email.trim().toLowerCase() })
    window.scrollTo({ top: 0 })
  }
  const beach = found ? beachByPrintId[found.print] || beaches.find((b) => b.id === found.print) : null
  const start = () => {
    goDesign({ type: 'redeem', booking: found })
  }
  const startDay = () => {
    goDesign({ type: 'redeem', booking: found }, '#/beach-day')
  }
  return (
    <div className="d4-page d4-redeem">
      <header className="d4-page-head"><p className="eyebrow">Raffa’s</p><h1>{x.redeemTitle}</h1><p>{x.redeemLede}</p></header>
      {found && found.gift ? (found.gift.kind === 'size' ? <SizeConfirm gift={found.gift} /> : <GiftRedeem gift={found.gift} />) : !found ? (
        <form className="d4-card d4-lookup d4-redeem-form" onSubmit={submit} noValidate>
          <fieldset className="d4-field d4-platforms">
            <legend>{x.platform}</legend>
            <div className="d4-choices" role="radiogroup" aria-label={x.platform}>
              {PLATFORMS.map((p) => (
                <button key={p} type="button" role="radio" aria-checked={platform === p} className={'d4-choice' + (platform === p ? ' is-selected' : '')} onClick={() => setPlatform(p)}><strong>{p}</strong></button>
              ))}
            </div>
          </fieldset>
          <label className="d4-field"><span>{x.bookingNo}</span><input type="text" value={booking} maxLength={12} autoComplete="off" onChange={(e) => setBooking(e.target.value)} placeholder="HMABCD1234" /></label>
          <label className="d4-field"><span>{c.email}</span><input type="email" value={email} autoComplete="email" onChange={(e) => setEmail(e.target.value)} /></label>
          {err && <p className="d4-error" role="alert">{err}</p>}
          <button type="submit" className="btn btn-terracotta">{x.redeemCta}</button>
        </form>
      ) : (
        <section className="d4-card d4-package">
          <div className="d4-package-photo">{beach && <img src={'./inspiration/c-praia-1400.webp'} alt="" />}</div>
          <div className="d4-package-copy">
            <p className="eyebrow">{x.yourPackage}</p>
            <h2>{found.pieces === 0 ? x.pkgTitleDay : found.pieces === 2 ? x.pkgTitleTwo : x.packageDefault}</h2>
            <p className="d4-package-meta">{format(x.bookedVia, { platform: found.platform })} · {found.booking}</p>
            <ul className="d4-package-list">
              <li><span>{format(x.pkgDay, { count: found.guests, beach: beach ? beach.name : '' })}</span><em>{x.includedBooking}</em></li>
              {found.pieces > 0 && <li><span>{found.pieces === 2 ? format(x.pkgPiecesTwo, { beach: beach ? beach.name : '' }) : format(x.pkgPiece, { beach: beach ? beach.name : '' })}</span><em>{x.includedBooking}</em></li>}
              <li><span>{x.pkgPostcard}</span><em>{x.includedBooking}</em></li>
            </ul>
            <p className="d4-extras-included">{x.extrasIncluded}</p>
            <button type="button" className="btn btn-terracotta" onClick={found.pieces === 0 ? startDay : start}>{found.pieces === 0 ? x.startDay : x.startDesign}</button>
          </div>
        </section>
      )}
    </div>
  )
}
