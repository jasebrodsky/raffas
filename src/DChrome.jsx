import { dx } from './d4x'
// Version D store chrome: header account + bag, mini bag, sign-in, size guide, promo field,
// footer links + newsletter, first-visit offer, WhatsApp button, and the D-only pages.
import { useEffect, useState, useRef } from 'react'
import { createPortal } from 'react-dom'
import { g as gCopy } from './gCopy'
import { useVersion } from './version'
import { useI18n, format } from './i18n'
import { piecePrices, formatPrice } from './pricing'
import { beachByPrintId } from './content'
import { pieceName } from './stepperShared'
import PiecePatternThumb from './PiecePatternThumb'
import { sizeCharts, standardSizes } from './stepperData'
import { d4 } from './d4copy'
import { BookedElsewhere } from './DPlatform'
import {
  useBag, updateBag, bagTotals, itemPrice, setAccount, useAccount, loadOrders, setIntent, uid,
  SHIPPING_BRL, GIFT_TIERS_BRL, BEACH_DAY_BRL, PROMO_CODE, WHATSAPP_NUMBER, FITTING_BRL,
} from './d4Store'
import { BagLines } from './DFlow'
import './d4.css'

export function openSignIn() {
  window.dispatchEvent(new Event('raffas-signin'))
}
const goDesign = (intent) => {
  if (intent) setIntent(intent)
  if (window.location.hash.startsWith('#/design')) window.dispatchEvent(new HashChangeEvent('hashchange'))
  window.location.hash = '#/design'
  if (intent) window.location.reload()
}

export function SignInForm({ inline = false, onDone }) {
  const { lang } = useI18n()
  const c = d4(lang)
  const email0 = useAccount()
  const [email, setEmail] = useState('')
  const [stage, setStage] = useState('email')
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  if (email0) {
    return (
      <div className={'d4-signin' + (inline ? ' is-inline' : '')}>
        <p>{c.signedInAs} <strong>{email0}</strong></p>
        <div className="d4-row">
          <a className="btn btn-outline" href="#/account">{c.account}</a>
          <button type="button" className="bw-link-btn" onClick={() => setAccount(null)}>{c.signOut}</button>
        </div>
      </div>
    )
  }
  return (
    <form className={'d4-signin' + (inline ? ' is-inline' : '')} onSubmit={(e) => {
      e.preventDefault()
      if (stage === 'email') {
        if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setErr(c.emailBad); return }
        setErr(''); setStage('code')
      } else {
        if (!/^\d{6}$/.test(code.trim())) { setErr(c.codeBad); return }
        setAccount({ email: email.trim().toLowerCase(), since: new Date().toISOString() })
        setErr('')
        onDone?.()
      }
    }}>
      {stage === 'email' ? (
        <>
          {!inline && <h2>{c.signInTitle}</h2>}
          <p>{c.signInLede}</p>
          <label className="d4-field"><span>{c.email}</span><input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <button type="submit" className="btn btn-terracotta">{inline ? c.keepCta : c.sendCode}</button>
        </>
      ) : (
        <>
          <h2>{c.codeTitle}</h2>
          <p>{format(c.codeLede, { email })}</p>
          <label className="d4-field"><span>{c.codeLabel}</span><input type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} className="d4-code" /></label>
          <button type="submit" className="btn btn-terracotta">{c.verify}</button>
          <button type="button" className="bw-link-btn" onClick={() => { setStage('email'); setCode('') }}>{c.resend}</button>
        </>
      )}
      {err && <p className="d4-error" role="alert">{err}</p>}
    </form>
  )
}

export function PromoField() {
  const { lang } = useI18n()
  const c = d4(lang)
  const bag = useBag()
  const [val, setVal] = useState('')
  const [msg, setMsg] = useState(null)
  if (bag.promo === PROMO_CODE) {
    return (
      <div className="d4-promo is-ok">
        <span>{c.promoOk}</span>
        <button type="button" className="bw-link-btn" onClick={() => updateBag({ promo: '' })}>{c.promoRemove}</button>
      </div>
    )
  }
  return (
    <form className="d4-promo" onSubmit={(e) => {
      e.preventDefault()
      if (val.trim().toUpperCase() === PROMO_CODE) { updateBag({ promo: PROMO_CODE }); setMsg(null) }
      else setMsg(c.promoBad)
    }}>
      <label className="d4-field"><span>{c.promo}</span>
        <span className="d4-promo-row">
          <input type="text" value={val} onChange={(e) => { setVal(e.target.value); setMsg(null) }} autoCapitalize="characters" />
          <button type="submit" className="btn btn-outline">{c.apply}</button>
        </span>
      </label>
      {msg && <p className="d4-error" role="alert">{msg}</p>}
    </form>
  )
}

const GUIDE = {
  en: { title: 'Size guide', cm: 'cm', inch: 'in', how: 'How to measure', tips: ['Bust: measure around the fullest part, keeping the tape level.', 'Waist: measure around the narrowest part, just above the navel.', 'Hip: measure around the fullest part, about 20 cm below the waist.'], fit: 'Prefer a piece fitted to your exact measurements? Add the private fitting with Raffa.', fitCta: 'Add the fitting', oneSize: 'The canga is one size: 1.15 × 1.75 m.', note: 'Between sizes? Choose the larger one, or ask Raffa.' },
  pt: { title: 'Guia de tamanhos', cm: 'cm', inch: 'pol', how: 'Como medir', tips: ['Busto: meça ao redor da parte mais larga, com a fita reta.', 'Cintura: meça ao redor da parte mais fina, logo acima do umbigo.', 'Quadril: meça ao redor da parte mais larga, cerca de 20 cm abaixo da cintura.'], fit: 'Prefere uma peça ajustada às suas medidas? Adicione a prova privada com a Raffa.', fitCta: 'Adicionar a prova', oneSize: 'A canga tem tamanho único: 1,15 × 1,75 m.', note: 'Entre dois tamanhos? Escolha o maior ou pergunte à Raffa.' },
  es: { title: 'Guía de tallas', cm: 'cm', inch: 'in', how: 'Cómo medir', tips: ['Busto: mide alrededor de la parte más amplia, con la cinta recta.', 'Cintura: mide alrededor de la parte más estrecha, justo encima del ombligo.', 'Cadera: mide alrededor de la parte más amplia, unos 20 cm por debajo de la cintura.'], fit: '¿Prefieres una pieza ajustada a tus medidas? Añade la prueba privada con Raffa.', fitCta: 'Añadir la prueba', oneSize: 'La canga es de talla única: 1,15 × 1,75 m.', note: '¿Entre dos tallas? Elige la mayor o pregunta a Raffa.' },
  fr: { title: 'Guide des tailles', cm: 'cm', inch: 'po', how: 'Comment mesurer', tips: ['Poitrine : mesurez au niveau le plus fort, le mètre bien horizontal.', 'Taille : mesurez au plus creux, juste au-dessus du nombril.', 'Hanches : mesurez au plus fort, environ 20 cm sous la taille.'], fit: 'Vous préférez une pièce ajustée à vos mesures ? Ajoutez l’essayage privé avec Raffa.', fitCta: 'Ajouter l’essayage', oneSize: 'La canga est en taille unique : 1,15 × 1,75 m.', note: 'Entre deux tailles ? Choisissez la plus grande ou demandez à Raffa.' },
  it: { title: 'Guida alle taglie', cm: 'cm', inch: 'in', how: 'Come misurare', tips: ['Seno: misura sul punto più ampio, tenendo il metro orizzontale.', 'Vita: misura sul punto più stretto, appena sopra l’ombelico.', 'Fianchi: misura sul punto più ampio, circa 20 cm sotto la vita.'], fit: 'Preferisci un capo sulle tue misure esatte? Aggiungi la prova privata con Raffa.', fitCta: 'Aggiungi la prova', oneSize: 'La canga è in taglia unica: 1,15 × 1,75 m.', note: 'Tra due taglie? Scegli la più grande o chiedi a Raffa.' },
  de: { title: 'Größentabelle', cm: 'cm', inch: 'in', how: 'So misst du', tips: ['Brust: an der weitesten Stelle messen, das Maßband waagerecht halten.', 'Taille: an der schmalsten Stelle messen, knapp über dem Bauchnabel.', 'Hüfte: an der weitesten Stelle messen, etwa 20 cm unter der Taille.'], fit: 'Lieber ein Teil nach deinen genauen Maßen? Füge die private Anprobe mit Raffa hinzu.', fitCta: 'Anprobe hinzufügen', oneSize: 'Die Canga ist Einheitsgröße: 1,15 × 1,75 m.', note: 'Zwischen zwei Größen? Nimm die größere oder frag Raffa.' },
}

function toIn(text) {
  return text.replace(/(\d+(?:[.,]\d+)?)(?:–(\d+(?:[.,]\d+)?))?\s*cm/g, (m, a, b) => {
    const f = (x) => (parseFloat(x.replace(',', '.')) / 2.54).toFixed(1)
    return f(a) + (b ? '–' + f(b) : '') + ' in'
  }).replace(/·[^·]*"/g, '').trim()
}

export function SizeGuide({ piece, onClose, onFitting }) {
  const { t, lang } = useI18n()
  const c = d4(lang)
  const g = GUIDE[lang] || GUIDE.en
  const [unit, setUnit] = useState(lang === 'en' ? 'in' : 'cm')
  const [tab, setTab] = useState(piece === 'canga' ? 'canga' : piece || 'bikini')
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  const chart = tab === 'bikini' ? sizeCharts.bikini : sizeCharts.men
  const br = t.stepper.size.primaryIsBr
  const tabs = ['bikini', 'sunga', 'shorts', 'canga']
  return (
    <div className="d4-modal-backdrop" onClick={onClose}>
      <div className="d4-modal d4-guide" role="dialog" aria-modal="true" aria-label={g.title} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="d4-x" aria-label={c.close} onClick={onClose}>×</button>
        <h2>{g.title}</h2>
        <div className="d4-guide-bar">
          <div className="d4-tabs" role="tablist">
            {tabs.map((id) => <button key={id} type="button" role="tab" aria-selected={tab === id} className={'d4-tab' + (tab === id ? ' is-selected' : '')} onClick={() => setTab(id)} lang="pt-BR">{pieceName(id)}</button>)}
          </div>
          {tab !== 'canga' && (
            <div className="d4-unit" role="group">
              <button type="button" className={unit === 'cm' ? 'is-selected' : ''} onClick={() => setUnit('cm')}>{g.cm}</button>
              <button type="button" className={unit === 'in' ? 'is-selected' : ''} onClick={() => setUnit('in')}>{g.inch}</button>
            </div>
          )}
        </div>
        {tab === 'canga' ? <p>{g.oneSize}</p> : (
          <table className="d4-table">
            <thead><tr><th>{t.stepper.size.tableSizeCol}</th>{chart.columns.map((col) => <th key={col}>{col.split(' · ')[br ? 0 : 1] || col}</th>)}</tr></thead>
            <tbody>
              {chart.rows.map((r) => (
                <tr key={r[0]}>
                  <td>{br ? r[0] : r[1]}</td>
                  {r.slice(2).map((cell, i) => <td key={i}>{unit === 'cm' ? cell.split(' · ')[0] : (cell.split(' · ')[1] || toIn(cell))}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <h3>{g.how}</h3>
        <ul className="d4-tips">{g.tips.map((x) => <li key={x}>{x}</li>)}</ul>
        <p className="opt-group-hint">{g.note}</p>
        {tab !== 'canga' && (
          <div className="d4-guide-fit">
            <p>{g.fit} <strong>+ {formatPrice(FITTING_BRL, lang)}</strong></p>
            {onFitting && <button type="button" className="btn btn-outline" onClick={onFitting}>{g.fitCta}</button>}
          </div>
        )}
      </div>
    </div>
  )
}

function MiniBag({ onClose }) {
  const version = useVersion()
  const { t, lang } = useI18n()
  const c = d4(lang)
  const bag = useBag()
  const price = (v) => formatPrice(v, lang)
  const totals = bagTotals(bag, piecePrices)
  const active = bag.requested ? { ...bag, items: [] } : bag
  return (
    <div className="d4-drawer-backdrop" onClick={onClose}>
      <aside className="d4-drawer" role="dialog" aria-modal="true" aria-label={c.bag} onClick={(e) => e.stopPropagation()}>
        <header className="d4-drawer-head"><h2>{c.bag}</h2><button type="button" className="d4-x" aria-label={c.close} onClick={onClose}>×</button></header>
        {active.items.length === 0 ? <p className="d4-empty">{c.bagEmpty}</p> : <BagLines bag={active} c={c} t={t} price={price} />}
        {active.items.length > 0 && active.beachDayChoice === 'add' && (
          <div className="d4-day-line"><span>{c.dayTitle} · {format(c.guestsN, { count: totals.guests })}</span><span>{bag.redeem ? dx(lang).included : price(totals.day)}</span></div>
        )}
        {active.items.length > 0 && (
          <>
            <PromoField />
            <dl className="d4-lines">
              <div><dt>{c.subtotal}</dt><dd>{bag.redeem ? dx(lang).included : price(totals.subtotal)}</dd></div>
              {totals.discount > 0 && <div><dt>{c.discount} · RIO10</dt><dd>− {price(totals.discount)}</dd></div>}
              <div className="d4-lines-sum"><dt>{c.total}</dt><dd>{bag.redeem ? dx(lang).included : price(totals.subtotal - totals.discount)}</dd></div>
            </dl>
            <GiftToggle bag={active} c={c} />
          </>
        )}
        <div className="d4-drawer-actions">
          {active.items.length > 0 && <a className="btn btn-terracotta" href="#/design" onClick={(e) => { e.preventDefault(); onClose(); goDesign({ type: 'review' }) }}>{c.reviewBag}</a>}
          <a className="btn btn-outline" href={version === 'g' ? '#momentos' : '#/design'} onClick={(e) => { if (version === 'g') { onClose(); return } e.preventDefault(); onClose(); goDesign({ type: 'another' }) }}>{active.items.length ? c.designAnother : c.choosePiece}</a>
          <a className="d4-gift-mini" href="#/gift" onClick={onClose}>{c.giftBeach} →</a>
        </div>
      </aside>
    </div>
  )
}

function GiftToggle({ bag, c }) {
  const pieces = bag.items.filter((i) => i.kind !== 'gift')
  if (!pieces.length) return null
  const on = pieces.some((i) => i.gift)
  const first = pieces.find((i) => i.gift) || pieces[0]
  const setAll = (patch) => updateBag((b) => ({ ...b, items: b.items.map((i) => (i.kind === 'gift' ? i : { ...i, ...patch })) }))
  return (
    <div className="d4-gift-toggle">
      <label className="d4-check"><input type="checkbox" checked={on} onChange={(e) => setAll({ gift: e.target.checked })} /><span>{c.giftToggle}</span></label>
      {on && (
        <div className="d4-form-grid">
          <label><span>{c.giftRecipient}</span><input type="text" value={first.giftName || ''} onChange={(e) => setAll({ giftName: e.target.value })} /></label>
          <label><span>{c.giftEmail}</span><input type="email" value={first.giftEmail || ''} onChange={(e) => setAll({ giftEmail: e.target.value })} /></label>
          <label className="d4-span"><span>{c.giftMessage}</span><textarea rows={2} value={first.giftMessage || ''} onChange={(e) => setAll({ giftMessage: e.target.value })} /></label>
          <label className="d4-check d4-span"><input type="checkbox" checked={!!first.hidePrices} onChange={(e) => setAll({ hidePrices: e.target.checked })} /><span>{c.hidePrices}</span></label>
        </div>
      )}
    </div>
  )
}

export function DHeaderTools({ mobile = false }) {
  const { lang } = useI18n()
  const c = d4(lang)
  const bag = useBag()
  const email = useAccount()
  const [mini, setMini] = useState(false)
  const [signin, setSignin] = useState(false)
  useEffect(() => {
    const open = () => setSignin(true)
    const closeMini = () => setMini(false)
    const openBag = () => setMini(true)
    window.addEventListener('raffas-open-bag', openBag)
    window.addEventListener('raffas-signin', open)
    window.addEventListener('hashchange', closeMini)
    return () => { window.removeEventListener('raffas-open-bag', openBag); window.removeEventListener('raffas-signin', open); window.removeEventListener('hashchange', closeMini) }
  }, [])
  const count = bag.requested ? 0 : bag.items.length
  return (
    <div className={'d4-tools' + (mobile ? ' is-mobile' : '')}>
      <button type="button" className={'d4-icon' + (email ? ' is-signed' : '')} aria-label={email ? c.account : c.signIn} onClick={() => (email ? (window.location.hash = '#/account') : setSignin(true))}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M4.5 20c1.2-4 4-6 7.5-6s6.3 2 7.5 6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
      </button>
      <button type="button" className="d4-icon d4-bag-icon" aria-label={c.bag + (count ? ' · ' + count : '')} onClick={() => setMini(true)}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 8h14l-1 12H6L5 8z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
        {count > 0 && <span className="d4-badge">{count}</span>}
      </button>
      {mini && createPortal(<MiniBag onClose={() => setMini(false)} />, document.body)}
      {signin && createPortal(
        <div className="d4-modal-backdrop" onClick={() => setSignin(false)}>
          <div className="d4-modal d4-signin-modal" role="dialog" aria-modal="true" aria-label={c.signInTitle} onClick={(e) => e.stopPropagation()}>
            <button type="button" className="d4-x" aria-label={c.close} onClick={() => setSignin(false)}>×</button>
            <SignInForm onDone={() => setSignin(false)} />
          </div>
        </div>,
        document.body,
      )}
    </div>
  )
}

export function DFooter() {
  const version = useVersion()
  const { lang } = useI18n()
  const c = d4(lang)
  const [email, setEmail] = useState('')
  const [ok, setOk] = useState(false)
  return (
    <div className="d4-footer">
      <nav className="d4-footer-nav" aria-label={c.footerNav}>
        <span className="footer-label">{c.footerNav}</span>
        <a href="#/order">{c.trackOrder}</a>
        <a href="#/gift">{c.giftLink}</a>
        {version === 'g' && <a href="#/beach-day">{gCopy(lang).beachDays}</a>}
        {version !== 'g' && <a href="#dia-de-praia" onClick={(e) => { const el = document.getElementById('dia-de-praia'); if (!el) return; e.preventDefault(); const header = document.querySelector('.site-header'); const offset = (header ? header.getBoundingClientRect().height : 0) + 12; const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; window.scrollTo({ top: Math.max(0, window.scrollY + el.getBoundingClientRect().top - offset), behavior: reduce ? 'auto' : 'smooth' }) }}>{dx(lang).beachDays}</a>}
        <a href="#/redeem">{dx(lang).redeemLink}</a>
        <BookedElsewhere className="d4-footer-booked" />
        <a href="#/contact">{dx(lang).contact}</a>
        <button type="button" className="bw-link-btn d4-cookie-link" onClick={() => window.dispatchEvent(new Event('raffas-cookie-settings'))}>{dx(lang).cookieSettings}</button>
        <a href="#/account">{c.accountLink}</a>
        <a href="#/shipping">{c.policies.shipping}</a>
        <a href="#/exchanges">{c.policies.exchanges}</a>
        <a href="#/privacy">{c.policies.privacy}</a>
        <a href="#/terms">{c.policies.terms}</a>
      </nav>
      <form className="d4-news" onSubmit={(e) => { e.preventDefault(); if (/^\S+@\S+\.\S+$/.test(email.trim())) setOk(true) }}>
        <span className="footer-label">{c.newsTitle}</span>
        <p>{c.newsLede}</p>
        {ok ? <p className="d4-news-ok" role="status">{c.newsOk}</p> : (
          <span className="d4-promo-row">
            <input type="email" aria-label={c.email} placeholder={c.email} value={email} onChange={(e) => setEmail(e.target.value)} />
            <button type="submit" className="btn btn-outline">{c.newsCta}</button>
          </span>
        )}
      </form>
    </div>
  )
}

export function DFloating() {
  const { lang } = useI18n()
  const c = d4(lang)
  const [offer, setOffer] = useState(false)
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    let dismissed = false
    try { dismissed = localStorage.getItem('raffas.d4.offer') === 'dismissed' } catch { /* ignore */ }
    if (dismissed) return
    const onScroll = () => { if (window.scrollY > 420) { setOffer(true); window.removeEventListener('scroll', onScroll) } }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  const dismiss = () => { setOffer(false); try { localStorage.setItem('raffas.d4.offer', 'dismissed') } catch { /* ignore */ } }
  const offerRef = useRef(null)
  // Track the height of any fixed bottom bar (wizard step bar) and of the offer bar.
  useEffect(() => {
    const root = document.documentElement
    let raf = 0
    const measure = () => {
      raf = 0
      let h = 0
      document.querySelectorAll('.flow-d .step-actions').forEach((el) => {
        const cs = getComputedStyle(el)
        if (cs.position !== 'fixed' || cs.display === 'none') return
        const r = el.getBoundingClientRect()
        if (r.height > 0 && r.bottom >= window.innerHeight - 2) h = Math.max(h, window.innerHeight - r.top)
      })
      root.style.setProperty('--d4-bar-h', Math.round(h) + 'px')
    }
    const schedule = () => { if (!raf) raf = requestAnimationFrame(measure) }
    measure()
    const mo = new MutationObserver(schedule)
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] })
    window.addEventListener('resize', schedule)
    window.addEventListener('hashchange', schedule)
    const iv = setInterval(measure, 800)
    return () => { mo.disconnect(); clearInterval(iv); window.removeEventListener('resize', schedule); window.removeEventListener('hashchange', schedule); root.style.setProperty('--d4-bar-h', '0px') }
  }, [])
  useEffect(() => {
    const root = document.documentElement
    const el = offerRef.current
    document.body.classList.toggle('d4-offer-open', !!el)
    if (!el) { root.style.setProperty('--d4-offer-h', '0px'); return undefined }
    const set = () => root.style.setProperty('--d4-offer-h', el.offsetHeight + 'px')
    set()
    const ro = new ResizeObserver(set)
    ro.observe(el)
    return () => { ro.disconnect(); document.body.classList.remove('d4-offer-open'); root.style.setProperty('--d4-offer-h', '0px') }
  }, [offer])
  return (
    <>
      <a className="d4-wa" href={'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(c.waMsg)} target="_blank" rel="noopener noreferrer" aria-label={c.waLabel}>
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.4-3c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.9.9-.9 2.1-.1 3.4a10 10 0 0 0 4.3 3.9c1.6.7 2.2.7 3 .6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.1-.2z" /></svg>
      </a>
      {offer && (
        <div className="d4-offer" role="status" ref={offerRef}>
          <span>{c.offerText}</span>
          <button type="button" className="bw-link-btn" onClick={() => { navigator.clipboard?.writeText(PROMO_CODE).catch(() => {}); setCopied(true) }}>{copied ? c.offerCopied : c.offerUse}</button>
          <button type="button" className="d4-offer-x" aria-label={c.close} onClick={dismiss}>×</button>
        </div>
      )}
    </>
  )
}
