import { useEffect, useRef, useState } from 'react'
import { useI18n, format } from './i18n'
import { formatPrice } from './pricing'
import { beaches, beachByPrintId } from './content'
import { d4 } from './d4copy'
import { setIntent, updateBag, emptyBag } from './d4Store'
import { qrMatrix, qrSvgPath } from './qr'
import './d4.css'

export const GIFTS_KEY = 'raffas.d4.gifts.v1'
export const GIFT_PACKAGES = { piece: 420, set: 890, day: 1930 }
export const loadGifts = () => { try { const v = JSON.parse(localStorage.getItem(GIFTS_KEY) || '[]'); return Array.isArray(v) ? v : [] } catch { return [] } }
const saveGifts = (g) => { try { localStorage.setItem(GIFTS_KEY, JSON.stringify(g)) } catch { /* ignore */ } }
const DEMO = { code: 'GIFT-DEMO-0001', pkg: 'set', print: 'praia', to: 'Marina', from: 'Lucas', message: 'For the summer we keep talking about. Pick your beach, make it yours. Beijos!', delivery: 'digital', redeemed: false, demo: true }
export function lookupGift(code) {
  const c = (code || '').trim().toUpperCase()
  if (!c) return null
  if (c === DEMO.code) return loadGifts().find((g) => g.code === DEMO.code) || DEMO
  return loadGifts().find((g) => g.code === c) || null
}
export function markGiftRedeemed(code) {
  const c = (code || '').toUpperCase()
  const all = loadGifts()
  const i = all.findIndex((g) => g.code === c)
  if (i >= 0) all[i] = { ...all[i], redeemed: true }
  else if (c === DEMO.code) all.push({ ...DEMO, redeemed: true })
  saveGifts(all)
}
const newCode = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const r = () => Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join(''); return 'RIO-' + r() + '-' + r() }

function Qr({ text, size = 84 }) {
  const m = qrMatrix(text)
  return <svg className="d4-gift-qr" viewBox={'0 0 ' + m.length + ' ' + m.length} width={size} height={size} role="img" aria-label="QR"><path d={qrSvgPath(m)} fill="#1E1A18" /></svg>
}

export function GiftPostcard({ gift, lang, side = 'front' }) {
  const G = d4(lang).giftFlow
  const b = gift.print && gift.print !== 'any' ? beachByPrintId[gift.print] : null
  const prints = beaches.map((x) => x.printId)
  if (side === 'front') {
    return (
      <div className="d4-giftcard is-front">
        {b ? <img className="d4-giftcard-photo" src={'./inspiration/' + (['calcadao', 'arpoador', 'praia'].includes(b.printId) ? 'c-' : '') + b.printId + '-1400.webp'} alt="" /> : <div className="d4-giftcard-mosaic">{prints.map((p) => <img key={p} src={'./patterns/' + p + '.webp'} alt="" />)}</div>}
        {b && <img className="d4-giftcard-strip" src={'./patterns/' + b.printId + '.webp'} alt="" />}
        <div className="d4-giftcard-front-copy"><span className="eyebrow">Raffa’s · Rio de Janeiro</span><strong>{G.front}</strong>{b && <em lang="pt-BR">{b.name}</em>}</div>
      </div>
    )
  }
  const url = location.origin + location.pathname + '#/redeem?code=' + gift.code
  return (
    <div className="d4-giftcard is-back">
      <div className="d4-giftcard-msg"><span>{gift.to ? gift.to + ',' : ''}</span><p>{gift.message}</p><span className="d4-giftcard-from">{gift.from ? '— ' + gift.from : ''}</span></div>
      <div className="d4-giftcard-side">
        <span className="d4-giftcard-stamp" aria-hidden="true"><img src={'./patterns/' + (b ? b.printId : 'calcadao') + '.webp'} alt="" /></span>
        <Qr text={url} />
        <span className="d4-giftcard-code">{gift.code}</span>
      </div>
    </div>
  )
}

export function GiftPage() {
  const { lang } = useI18n()
  const G = d4(lang).giftFlow
  const price = (v) => formatPrice(v, lang)
  const [step, setStep] = useState(0)
  const [pkg, setPkg] = useState('set')
  const [print, setPrint] = useState('praia')
  const [to, setTo] = useState('')
  const [from, setFrom] = useState('')
  const [message, setMessage] = useState('')
  const [delivery, setDelivery] = useState('mail')
  const [addr, setAddr] = useState({ address: '', city: '', country: '' })
  const [contact, setContact] = useState('')
  const [sendDate, setSendDate] = useState('')
  const [method, setMethod] = useState('card')
  const [gift, setGift] = useState(null)
  const [side, setSide] = useState('front')
  const cardRef = useRef(null)
  useEffect(() => { window.scrollTo({ top: 0 }) }, [step, gift])
  const pay = () => {
    const g = { code: newCode(), pkg, print, to, from, message, delivery, addr, contact, sendDate, redeemed: false, created: new Date().toISOString() }
    saveGifts([g, ...loadGifts()])
    setGift(g)
  }
  if (gift) {
    return (
      <div className="d4-page d4-gift">
        <header className="d4-page-head"><p className="eyebrow">Raffa’s</p><h1>{G.confirmTitle}</h1><p>{G.code}: <strong>{gift.code}</strong></p></header>
        <div className="d4-giftcard-wrap" ref={cardRef}><GiftPostcard gift={gift} lang={lang} side={side} /></div>
        <div className="d4-gift-actions">
          <button type="button" className="btn btn-outline" onClick={() => setSide(side === 'front' ? 'back' : 'front')}>{G.flip}</button>
          <button type="button" className="btn btn-outline" onClick={() => window.print()}>{G.save}</button>
          <button type="button" className="btn btn-terracotta" onClick={() => { const url = location.origin + location.pathname + '#/redeem?code=' + gift.code; if (navigator.share) navigator.share({ title: 'Raffa’s', text: G.front, url }).catch(() => {}); else navigator.clipboard?.writeText(url) }}>{G.share}</button>
        </div>
        <p className="d4-gift-demo">{G.demoNote} <a href={'#/redeem?code=' + gift.code}>#/redeem?code={gift.code}</a></p>
      </div>
    )
  }
  const canNext = step !== 2 || (to.trim() && message.trim())
  return (
    <div className="d4-page d4-gift">
      <header className="d4-page-head"><p className="eyebrow">Raffa’s</p><h1>{G.title}</h1><p>{G.lede}</p></header>
      <div className="d4-gift-modes"><div className="d4-gift-mode is-primary"><strong>{G.modeA}</strong><span>{G.modeAText}</span></div><a className="d4-textlink" href="#/design?gift=1">{G.modeB}</a></div>
      <ol className="d4-gift-steps">{G.step.map((s, i) => <li key={s} className={(i === step ? 'is-current' : '') + (i < step ? ' is-done' : '')}><button type="button" disabled={i > step} onClick={() => setStep(i)}><span className="d4-steps-seg" /><span>{s}</span></button></li>)}</ol>
      <section className="d4-card d4-gift-panel">
        {step === 0 && (
          <div className="d4-choices d4-gift-packages" role="radiogroup" aria-label={G.step[0]}>
            {Object.keys(GIFT_PACKAGES).map((k) => (
              <button key={k} type="button" role="radio" aria-checked={pkg === k} className={'d4-choice d4-gift-package' + (pkg === k ? ' is-selected' : '')} onClick={() => setPkg(k)}>
                <strong>{G.packages[k][0]}</strong><span>{G.packages[k][1]}</span><em>{price(GIFT_PACKAGES[k])}</em>
              </button>
            ))}
          </div>
        )}
        {step === 1 && (
          <>
            <h2>{G.beachTitle}</h2>
            <div className="d4-gift-beaches" role="radiogroup" aria-label={G.beachTitle}>
              {beaches.map((b) => (
                <button key={b.id} type="button" role="radio" aria-checked={print === b.printId} className={'d4-gift-beach' + (print === b.printId ? ' is-selected' : '')} onClick={() => setPrint(b.printId)}>
                  <img src={'./patterns/' + b.printId + '.webp'} alt="" /><span lang="pt-BR">{b.name}</span>
                </button>
              ))}
              <button type="button" role="radio" aria-checked={print === 'any'} className={'d4-gift-beach is-any' + (print === 'any' ? ' is-selected' : '')} onClick={() => setPrint('any')}>
                <span className="d4-gift-any-mosaic">{beaches.map((b) => <img key={b.id} src={'./patterns/' + b.printId + '.webp'} alt="" />)}</span><span>{G.letChoose}</span>
              </button>
            </div>
          </>
        )}
        {step === 2 && (
          <div className="d4-gift-msg">
            <div className="d4-form-grid">
              <label><span>{G.to}</span><input type="text" value={to} maxLength={40} onChange={(e) => setTo(e.target.value)} /></label>
              <label><span>{G.from}</span><input type="text" value={from} maxLength={40} onChange={(e) => setFrom(e.target.value)} /></label>
              <label className="d4-span"><span>{G.message}</span><textarea rows={4} maxLength={240} value={message} onChange={(e) => setMessage(e.target.value)} /></label>
            </div>
            <div className="d4-giftcard is-back d4-gift-preview"><div className="d4-giftcard-msg"><span>{to ? to + ',' : ''}</span><p>{message}</p><span className="d4-giftcard-from">{from ? '— ' + from : ''}</span></div></div>
          </div>
        )}
        {step === 3 && (
          <div className="d4-choices d4-gift-delivery" role="radiogroup" aria-label={G.deliveryTitle}>
            <button type="button" role="radio" aria-checked={delivery === 'mail'} className={'d4-choice' + (delivery === 'mail' ? ' is-selected' : '')} onClick={() => setDelivery('mail')}><strong>{G.mail}</strong><span>{G.mailNote}</span></button>
            <button type="button" role="radio" aria-checked={delivery === 'digital'} className={'d4-choice' + (delivery === 'digital' ? ' is-selected' : '')} onClick={() => setDelivery('digital')}><strong>{G.digital}</strong><span>{G.digitalNote}</span></button>
            {delivery === 'mail' ? (
              <div className="d4-form-grid d4-span">
                <label className="d4-span"><span>{G.address}</span><input type="text" value={addr.address} onChange={(e) => setAddr({ ...addr, address: e.target.value })} /></label>
                <label><span>{G.city}</span><input type="text" value={addr.city} onChange={(e) => setAddr({ ...addr, city: e.target.value })} /></label>
                <label><span>{G.country}</span><input type="text" value={addr.country} onChange={(e) => setAddr({ ...addr, country: e.target.value })} /></label>
              </div>
            ) : (
              <div className="d4-form-grid d4-span">
                <label><span>{G.contact}</span><input type="text" value={contact} onChange={(e) => setContact(e.target.value)} /></label>
                <label><span>{G.sendDate}</span><input type="date" value={sendDate} onChange={(e) => setSendDate(e.target.value)} /></label>
              </div>
            )}
          </div>
        )}
        {step === 4 && (
          <div className="d4-gift-pay">
            <h2>{G.payTitle}</h2>
            <p>{G.packages[pkg][0]} · <strong>{price(GIFT_PACKAGES[pkg])}</strong></p>
            <div className="d4-choices" role="radiogroup" aria-label={G.payTitle}>
              {(lang === 'pt' ? ['pix', 'card', 'apple'] : ['card', 'apple']).map((m) => <button key={m} type="button" role="radio" aria-checked={method === m} className={'d4-choice' + (method === m ? ' is-selected' : '')} onClick={() => setMethod(m)}><strong>{m === 'card' ? 'Card' : m === 'pix' ? 'Pix' : 'Apple Pay'}</strong></button>)}
            </div>
            <p className="d4-gift-demo">{G.demoNote}</p>
          </div>
        )}
        <div className="d4-gift-nav">
          {step > 0 && <button type="button" className="btn btn-outline" onClick={() => setStep(step - 1)}>←</button>}
          {step < 4 ? <button type="button" className="btn btn-terracotta" disabled={!canNext} onClick={() => setStep(step + 1)}>→</button> : <button type="button" className="btn btn-terracotta" onClick={pay}>{G.pay.replace('{total}', price(GIFT_PACKAGES[pkg]))}</button>}
        </div>
      </section>
    </div>
  )
}

export function GiftRedeem({ gift }) {
  const { lang } = useI18n()
  const G = d4(lang).giftFlow
  const b = gift.print && gift.print !== 'any' ? beachByPrintId[gift.print] : null
  const start = () => {
    setIntent({ type: 'redeem', booking: { platform: 'Gift', gift: true, code: gift.code, from: gift.from, message: gift.message, pkg: gift.pkg, print: b ? b.printId : beaches[0].printId, anyBeach: !b, pieces: 1, guests: gift.pkg === 'day' ? 2 : 1, day: gift.pkg === 'day' } })
    window.location.hash = '#/design'
    window.location.reload()
  }
  return (
    <section className="d4-card d4-package d4-gift-redeem">
      <div className="d4-package-photo"><GiftPostcard gift={gift} lang={lang} side="front" /></div>
      <div className="d4-package-copy">
        <p className="eyebrow">{G.code} · {gift.code}</p>
        <h2>{G.giftFrom.replace('{name}', gift.from || 'Raffa’s')}</h2>
        {gift.message && <p className="d4-gift-redeem-msg">“{gift.message}”</p>}
        <ul className="d4-package-list">
          <li><span>{G.packages[gift.pkg][0]}{b ? ' · ' + b.name : ' · ' + G.letChoose}</span><em>{G.included}</em></li>
        </ul>
        <p className="d4-extras-included">{G.difference}</p>
        <button type="button" className="btn btn-terracotta" onClick={start}>{G.startDesign}</button>
      </div>
    </section>
  )
}

export function SizeConfirm({ gift }) {
  const { lang } = useI18n()
  const G = d4(lang).giftFlow
  const GB = d4(lang).giftB || d4('en').giftB
  const [size, setSize] = useState(gift.size || 'M')
  const [done, setDone] = useState(!!gift.confirmedSize)
  const sizes = ['PP', 'P', 'M', 'G', 'GG']
  const confirm = () => {
    try { const all = loadGifts(); const i = all.findIndex((g) => g.code === gift.code); if (i >= 0) { all[i] = { ...all[i], confirmedSize: size, redeemed: true }; localStorage.setItem(GIFTS_KEY, JSON.stringify(all)) } } catch { /* ignore */ }
    setDone(true)
  }
  return (
    <section className="d4-card d4-size-confirm">
      <p className="eyebrow">{G.sizeOnly} · {gift.code}</p>
      <h2>{G.sizeTitle}</h2>
      <p>{G.sizeText.replace('{name}', gift.from || 'Raffa’s')}</p>
      {gift.message && <p className="d4-gift-redeem-msg">“{gift.message}”</p>}
      <div className="size-pills" role="radiogroup" aria-label={G.sizeTitle}>
        {sizes.map((z) => <button key={z} type="button" role="radio" aria-checked={size === z} className={'size-pill' + (size === z ? ' is-selected' : '')} onClick={() => { setSize(z); setDone(false) }}>{z}</button>)}
      </div>
      {done ? <p className="d4-paid" role="status">{GB.confirmed} · {size}</p> : <button type="button" className="btn btn-terracotta" onClick={confirm}>{G.confirmSize}</button>}
    </section>
  )
}
