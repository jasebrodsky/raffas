// Version D: social proof, share my design, shared-design page, cookie notice, contact page.
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useI18n, format } from './i18n'
import { beachByPrintId } from './content'
import { pieceName } from './stepperShared'
import PiecePatternThumb from './PiecePatternThumb'
import BottleThumb from './Bottle'
import { d4 } from './d4copy'
import { dx } from './d4x'
import { GALLERY, REVIEWS, REVIEW_SUMMARY, wornFor } from './data/reviews'
import { WHATSAPP_NUMBER, setIntent } from './d4Store'
import './d4.css'

export const CONTACT_EMAIL = 'hello@raffas.example'
export const ATELIER_AREA = 'Ipanema, Rio de Janeiro'
const CONSENT_KEY = 'raffas.d4.consent.v1'

const beachName = (print) => (beachByPrintId[print] || {}).name || ''

function Stars({ n, label }) {
  return (
    <span className="d4-stars" role="img" aria-label={label}>
      {[1, 2, 3, 4, 5].map((i) => <span key={i} aria-hidden="true" className={i <= n ? 'is-on' : ''}>★</span>)}
    </span>
  )
}

export function ReviewCard({ r, lang }) {
  const x = dx(lang)
  return (
    <figure className="d4-review-card">
      {wornFor(r.beach) && <img className="d4-review-photo" src={wornFor(r.beach).src} alt="" loading="lazy" />}
      <Stars n={r.stars} label={format(x.starsAria, { n: r.stars })} />
      <blockquote>{r.text[lang] || r.text.en}</blockquote>
      <figcaption><strong>{r.name} · {r.country}</strong><span lang="pt-BR">{format(x.wornAt, { piece: pieceName(r.piece), beach: beachName(r.beach) })}</span></figcaption>
    </figure>
  )
}

export function ReviewsRow({ day = false, limit = 8 }) {
  const { lang } = useI18n()
  const x = dx(lang)
  const list = (day ? REVIEWS.filter((r) => r.day) : REVIEWS).slice(0, limit)
  const rating = lang === 'en' ? String(REVIEW_SUMMARY.rating) : String(REVIEW_SUMMARY.rating).replace('.', ',')
  return (
    <div className={'d4-reviews' + (day ? ' is-day' : '')}>
      <div className="d4-reviews-head">
        <h3>{day ? x.dayReviews : x.reviewsTitle}</h3>
        <span className="d4-reviews-summary"><Stars n={5} label={format(x.starsAria, { n: 5 })} /> {format(x.reviewsSummary, { rating, count: REVIEW_SUMMARY.count })}</span>
      </div>
      <div className="d4-reviews-row">{list.map((r) => <ReviewCard key={r.name + r.beach} r={r} lang={lang} />)}</div>
    </div>
  )
}

export function WornGallery() {
  const { lang } = useI18n()
  const x = dx(lang)
  return (
    <section className="d4-worn" aria-labelledby="d4-worn-title">
      <div className="d4-worn-head">
        <p className="eyebrow">Raffa’s · Rio de Janeiro</p>
        <h2 id="d4-worn-title">{x.wornTitle}</h2>
        <p>{x.wornLede}</p>
      </div>
      <ul className="d4-worn-grid">
        {GALLERY.map((g, i) => (
          <li key={g.src + i} className={'d4-worn-item' + (i % 5 === 0 ? ' is-tall' : '')}>
            <img src={g.src} alt={format(x.wears, { name: g.name, beach: beachName(g.print) })} loading="lazy" />
            <span>{format(x.wears, { name: g.name, beach: beachName(g.print) })}</span>
          </li>
        ))}
      </ul>
      <ReviewsRow />
    </section>
  )
}

export function InspirationStrip({ printId }) {
  const { lang } = useI18n()
  const x = dx(lang)
  const own = GALLERY.filter((g) => g.print === printId)
  const list = [...own, ...GALLERY.filter((g) => g.print !== printId)].slice(0, 4)
  const reviews = REVIEWS.filter((r) => r.beach === printId).slice(0, 2)
  return (
    <div className="d4-insp-strip">
      <p className="eyebrow">{x.wornTitle} · <span lang="pt-BR">{beachName(printId)}</span></p>
      <ul>{list.map((g, i) => <li key={g.src + i}><img src={g.src} alt={format(x.wears, { name: g.name, beach: beachName(g.print) })} loading="lazy" /><span>{format(x.wears, { name: g.name, beach: beachName(g.print) })}</span></li>)}</ul>
      {reviews.length > 0 && <div className="d4-insp-reviews">{reviews.map((r) => <ReviewCard key={r.name} r={r} lang={lang} />)}</div>}
    </div>
  )
}

// ---------- Share my design ----------
const b64url = (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const unb64url = (s) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))))
export function encodeDesign(d) {
  const o = { b: d.print, p: d.piece, d: d.details || {}, e: d.embroidery || '', t: d.embroideryThread || 'offwhite', c: d.matchCanga ? 1 : 0 }
  return b64url(JSON.stringify(o))
}
export function decodeDesign(code) {
  try {
    const o = JSON.parse(unb64url(code))
    if (!o || !beachByPrintId[o.b] || !o.p) return null
    return { print: o.b, piece: o.p, details: o.d || {}, embroidery: o.e || '', embroideryThread: o.t || 'offwhite', matchCanga: !!o.c }
  } catch {
    return null
  }
}
export const designLink = (d) => `${window.location.origin}${window.location.pathname}?v=d#/d/${encodeDesign(d)}`

export function ShareButton({ design, className = '' }) {
  const { lang } = useI18n()
  const x = dx(lang)
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  if (!design || !design.piece || !design.print) return null
  const link = designLink(design)
  const text = format(x.shareText, { beach: beachName(design.print) })
  const onClick = async () => {
    const mobile = window.matchMedia('(max-width: 900px)').matches || navigator.maxTouchPoints > 0
    if (mobile && navigator.share) {
      try { await navigator.share({ title: x.shareTitle, text, url: link }); return } catch { /* fall back to modal */ }
    }
    setCopied(false)
    setOpen(true)
  }
  return (
    <>
      <button type="button" className={'bw-link-btn d4-share-btn ' + className} onClick={onClick}>
        <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><circle cx="18" cy="5" r="2.6" fill="none" stroke="currentColor" strokeWidth="1.6" /><circle cx="6" cy="12" r="2.6" fill="none" stroke="currentColor" strokeWidth="1.6" /><circle cx="18" cy="19" r="2.6" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M8.3 10.8l7.4-4.4M8.3 13.2l7.4 4.4" stroke="currentColor" strokeWidth="1.6" /></svg>
        {x.share}
      </button>
      {open && createPortal(
        <div className="d4-modal-backdrop" onClick={() => setOpen(false)}>
          <div className="d4-modal d4-share-modal" role="dialog" aria-modal="true" aria-label={x.shareTitle} onClick={(e) => e.stopPropagation()}>
            <button type="button" className="d4-x" aria-label={x.close} onClick={() => setOpen(false)}>×</button>
            <h2>{x.shareTitle}</h2>
            <p>{text}</p>
            <div className="d4-share-link"><input type="text" readOnly value={link} aria-label={x.copyLink} onFocus={(e) => e.target.select()} />
              <button type="button" className="btn btn-outline" onClick={() => { navigator.clipboard?.writeText(link).catch(() => {}); setCopied(true) }}>{copied ? x.copied : x.copyLink}</button></div>
            <div className="d4-share-actions">
              <a className="btn btn-outline" href={'https://wa.me/?text=' + encodeURIComponent(text + ' ' + link)} target="_blank" rel="noopener noreferrer">{x.whatsapp}</a>
              <a className="btn btn-outline" href={'mailto:?subject=' + encodeURIComponent(x.shareTitle) + '&body=' + encodeURIComponent(text + '\n\n' + link)}>{x.emailShare}</a>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}

export function SharedDesignPage({ code }) {
  const { lang } = useI18n()
  const x = dx(lang)
  const c = d4(lang)
  const d = decodeDesign(code)
  if (!d) return <div className="d4-page"><p>{x.sharedMissing}</p><a className="btn btn-terracotta" href="#/design">{x.loveIt}</a></div>
  const beach = beachByPrintId[d.print]
  const makeMine = () => {
    setIntent({ type: 'shared', design: d })
    window.location.hash = '#/design'
    window.location.reload()
  }
  return (
    <div className="d4-page d4-shared">
      <div className="d4-shared-preview">
        {d.piece === 'bottle' ? <BottleThumb printId={beach.printId} alt={c.bottle} /> : <PiecePatternThumb pieceId={d.piece} patternSrc={beach.image} alt={pieceName(d.piece)} />}
      </div>
      <div className="d4-shared-copy">
        <p className="eyebrow">{x.sharedEyebrow}</p>
        <h1>{format(x.sharedTitle, { beach: beach.name })}</h1>
        <p>{format(x.sharedLede, { beach: beach.name })}</p>
        <p className="d4-shared-meta"><span lang="pt-BR">{d.piece === 'bottle' ? c.bottle : pieceName(d.piece)}</span> · <span lang="pt-BR">{beach.name}</span>{d.embroidery ? ' · “' + d.embroidery + '”' : ''}</p>
        <div className="d4-shared-actions">
          <button type="button" className="btn btn-terracotta" onClick={makeMine}>{x.makeMine}</button>
          <a className="btn btn-outline" href="#/design">{x.loveIt}</a>
        </div>
      </div>
    </div>
  )
}

// ---------- Cookie notice ----------
const readConsent = () => { try { return JSON.parse(localStorage.getItem(CONSENT_KEY) || 'null') } catch { return null } }
export function CookieNotice() {
  const { lang } = useI18n()
  const x = dx(lang)
  const [consent, setConsent] = useState(readConsent)
  const [open, setOpen] = useState(!readConsent())
  const [prefs, setPrefs] = useState(false)
  const [analytics, setAnalytics] = useState(false)
  const [marketing, setMarketing] = useState(false)
  useEffect(() => {
    const h = () => { const c = readConsent(); setAnalytics(!!c?.analytics); setMarketing(!!c?.marketing); setPrefs(true); setOpen(true) }
    window.addEventListener('raffas-cookie-settings', h)
    return () => window.removeEventListener('raffas-cookie-settings', h)
  }, [])
  useEffect(() => {
    if (!open) return undefined
    const el = document.querySelector('.d4-cookie')
    if (!el) return undefined
    const set = () => document.documentElement.style.setProperty('--d4-cookie-h', el.offsetHeight + 'px')
    set()
    const ro = new ResizeObserver(set)
    ro.observe(el)
    return () => ro.disconnect()
  }, [open, prefs])
  useEffect(() => {
    document.body.classList.toggle('d4-cookie-open', open)
    return () => document.body.classList.remove('d4-cookie-open')
  }, [open])
  const save = (a, m) => {
    const c = { essential: true, analytics: a, marketing: m, at: new Date().toISOString() }
    try { localStorage.setItem(CONSENT_KEY, JSON.stringify(c)) } catch { /* ignore */ }
    setConsent(c); setOpen(false); setPrefs(false)
  }
  if (!open) return null
  return createPortal(
    <div className="d4-cookie" role="region" aria-label={x.cookieSettings} data-saved={consent ? '1' : '0'}>
      <p>{x.cookieText} <a href="#/privacy">{x.cookiePolicy}</a></p>
      {prefs && (
        <div className="d4-cookie-prefs">
          <label><input type="checkbox" checked disabled /><span><strong>{x.essential}</strong> {x.essentialNote}</span></label>
          <label><input type="checkbox" checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} /><span><strong>{x.analytics}</strong> {x.analyticsNote}</span></label>
          <label><input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} /><span><strong>{x.marketing}</strong> {x.marketingNote}</span></label>
        </div>
      )}
      <div className="d4-cookie-actions">
        {prefs ? <button type="button" className="btn btn-terracotta" onClick={() => save(analytics, marketing)}>{x.savePrefs}</button> : <button type="button" className="btn btn-terracotta" onClick={() => save(true, true)}>{x.acceptAll}</button>}
        <button type="button" className="btn btn-outline" onClick={() => save(false, false)}>{x.essentialOnly}</button>
        {!prefs && <button type="button" className="bw-link-btn" onClick={() => setPrefs(true)}>{x.preferences}</button>}
      </div>
    </div>,
    document.body,
  )
}

// ---------- Contact ----------
export function ContactPage() {
  const { lang } = useI18n()
  const c = d4(lang)
  const x = dx(lang)
  const [f, setF] = useState({ name: '', email: '', topic: 'order', message: '' })
  const [sent, setSent] = useState(false)
  const [err, setErr] = useState('')
  const submit = (e) => {
    e.preventDefault()
    if (!f.name.trim() || !/^\S+@\S+\.\S+$/.test(f.email.trim()) || !f.message.trim()) { setErr(x.contactBad); return }
    setErr(''); setSent(true)
  }
  return (
    <div className="d4-page d4-contact">
      <header className="d4-page-head"><p className="eyebrow">Raffa’s</p><h1>{x.contactTitle}</h1><p>{x.contactLede}</p></header>
      <div className="d4-contact-grid">
        <section className="d4-card d4-contact-info">
          <dl>
            <div><dt>{x.contactWa}</dt><dd><a href={'https://wa.me/' + WHATSAPP_NUMBER} target="_blank" rel="noopener noreferrer">+55 21 99999-9999</a></dd></div>
            <div><dt>{x.contactEmail}</dt><dd><a href={'mailto:' + CONTACT_EMAIL}>{CONTACT_EMAIL}</a></dd></div>
            <div><dt>{x.atelier}</dt><dd>{ATELIER_AREA}</dd></div>
            <div><dt>{x.hours}</dt><dd>{x.hoursValue}</dd></div>
          </dl>
          <a className="bw-link-btn" href="./?v=d#faq" onClick={(e) => { e.preventDefault(); window.location.href = window.location.pathname + '?v=d#faq' }}>{x.miniFaq} →</a>
        </section>
        <section className="d4-card">
          {sent ? <p className="d4-news-ok" role="status">{x.sentOk}</p> : (
            <form className="d4-contact-form" onSubmit={submit} noValidate>
              <label className="d4-field"><span>{c.name}</span><input type="text" autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
              <label className="d4-field"><span>{c.email}</span><input type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
              <label className="d4-field"><span>{x.topic}</span>
                <select value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })}>{Object.entries(x.topics).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
              </label>
              <label className="d4-field"><span>{x.message}</span><textarea rows={5} maxLength={1200} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></label>
              {err && <p className="d4-error" role="alert">{err}</p>}
              <button type="submit" className="btn btn-terracotta">{x.send}</button>
            </form>
          )}
        </section>
      </div>
    </div>
  )
}
