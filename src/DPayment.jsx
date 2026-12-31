// Version D checkout payment: card, Apple Pay and Pix. Front-end only.
// Card values live only in this component's state, are never stored or sent, and are cleared on submit.
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { qrMatrix, qrSvgPath } from './qr'
import { currencyForLang } from './pricing'

export const PAY = {
  en: { confirmed: 'Payment confirmed', title: 'Payment', card: 'Card', apple: 'Apple Pay', pix: 'Pix', number: 'Card number', expiry: 'Expiry (MM/YY)', cvc: 'CVC', holder: 'Name on card', secure: 'Encrypted & secure', cardBad: 'Check the card number.', expBad: 'Check the expiry date.', cvcBad: 'Check the CVC.', holderBad: 'Enter the name on the card.', pay: 'Pay {total}', processing: 'Processing…', applePay: 'Pay', appleHint: 'Confirm with Face ID or double-click the side button', appleDone: 'Done', pixScan: 'Scan the QR code with your bank app, or copy the Pix code.', pixCopy: 'Pix copia e cola', copy: 'Copy', copied: 'Copied', expires: 'This code expires in {time}', paid: "I've paid", confirming: 'Confirming your Pix…', pixDone: 'Pix received', featured: 'Instant' },
  pt: { confirmed: 'Pagamento confirmado', title: 'Pagamento', card: 'Cartão', apple: 'Apple Pay', pix: 'Pix', number: 'Número do cartão', expiry: 'Validade (MM/AA)', cvc: 'CVC', holder: 'Nome no cartão', secure: 'Criptografado e seguro', cardBad: 'Confira o número do cartão.', expBad: 'Confira a validade.', cvcBad: 'Confira o CVC.', holderBad: 'Digite o nome no cartão.', pay: 'Pagar {total}', processing: 'Processando…', applePay: 'Pagar', appleHint: 'Confirme com o Face ID ou clique duas vezes no botão lateral', appleDone: 'Concluído', pixScan: 'Escaneie o QR code no app do seu banco ou copie o código Pix.', pixCopy: 'Pix copia e cola', copy: 'Copiar', copied: 'Copiado', expires: 'Este código expira em {time}', paid: 'Já paguei', confirming: 'Confirmando seu Pix…', pixDone: 'Pix recebido', featured: 'Na hora' },
  es: { confirmed: 'Pago confirmado', title: 'Pago', card: 'Tarjeta', apple: 'Apple Pay', pix: 'Pix', number: 'Número de tarjeta', expiry: 'Vencimiento (MM/AA)', cvc: 'CVC', holder: 'Nombre en la tarjeta', secure: 'Cifrado y seguro', cardBad: 'Revisa el número de tarjeta.', expBad: 'Revisa la fecha de vencimiento.', cvcBad: 'Revisa el CVC.', holderBad: 'Escribe el nombre en la tarjeta.', pay: 'Pagar {total}', processing: 'Procesando…', applePay: 'Pagar', appleHint: 'Confirma con Face ID o pulsa dos veces el botón lateral', appleDone: 'Listo', pixScan: 'Escanea el código QR con la app de tu banco o copia el código Pix.', pixCopy: 'Pix copia y pega', copy: 'Copiar', copied: 'Copiado', expires: 'Este código vence en {time}', paid: 'Ya pagué', confirming: 'Confirmando tu Pix…', pixDone: 'Pix recibido', featured: 'Al instante' },
  fr: { confirmed: 'Paiement confirmé', title: 'Paiement', card: 'Carte', apple: 'Apple Pay', pix: 'Pix', number: 'Numéro de carte', expiry: 'Expiration (MM/AA)', cvc: 'CVC', holder: 'Nom sur la carte', secure: 'Chiffré et sécurisé', cardBad: 'Vérifiez le numéro de carte.', expBad: 'Vérifiez la date d’expiration.', cvcBad: 'Vérifiez le CVC.', holderBad: 'Indiquez le nom sur la carte.', pay: 'Payer {total}', processing: 'Traitement…', applePay: 'Payer', appleHint: 'Confirmez avec Face ID ou double-cliquez sur le bouton latéral', appleDone: 'Terminé', pixScan: 'Scannez le QR code avec l’app de votre banque ou copiez le code Pix.', pixCopy: 'Pix copier-coller', copy: 'Copier', copied: 'Copié', expires: 'Ce code expire dans {time}', paid: 'J’ai payé', confirming: 'Confirmation de votre Pix…', pixDone: 'Pix reçu', featured: 'Instantané' },
  it: { confirmed: 'Pagamento confermato', title: 'Pagamento', card: 'Carta', apple: 'Apple Pay', pix: 'Pix', number: 'Numero della carta', expiry: 'Scadenza (MM/AA)', cvc: 'CVC', holder: 'Nome sulla carta', secure: 'Crittografato e sicuro', cardBad: 'Controlla il numero della carta.', expBad: 'Controlla la scadenza.', cvcBad: 'Controlla il CVC.', holderBad: 'Inserisci il nome sulla carta.', pay: 'Paga {total}', processing: 'Elaborazione…', applePay: 'Paga', appleHint: 'Conferma con Face ID o premi due volte il tasto laterale', appleDone: 'Fatto', pixScan: 'Scansiona il QR code con l’app della tua banca o copia il codice Pix.', pixCopy: 'Pix copia e incolla', copy: 'Copia', copied: 'Copiato', expires: 'Questo codice scade tra {time}', paid: 'Ho pagato', confirming: 'Conferma del tuo Pix…', pixDone: 'Pix ricevuto', featured: 'Istantaneo' },
  de: { confirmed: 'Zahlung bestätigt', title: 'Zahlung', card: 'Karte', apple: 'Apple Pay', pix: 'Pix', number: 'Kartennummer', expiry: 'Gültig bis (MM/JJ)', cvc: 'CVC', holder: 'Name auf der Karte', secure: 'Verschlüsselt & sicher', cardBad: 'Prüfe die Kartennummer.', expBad: 'Prüfe das Ablaufdatum.', cvcBad: 'Prüfe den CVC.', holderBad: 'Gib den Namen auf der Karte ein.', pay: '{total} bezahlen', processing: 'Wird verarbeitet…', applePay: 'Zahlen', appleHint: 'Mit Face ID oder Doppelklick auf die Seitentaste bestätigen', appleDone: 'Fertig', pixScan: 'Scanne den QR-Code mit deiner Banking-App oder kopiere den Pix-Code.', pixCopy: 'Pix kopieren und einfügen', copy: 'Kopieren', copied: 'Kopiert', expires: 'Dieser Code läuft in {time} ab', paid: 'Ich habe bezahlt', confirming: 'Dein Pix wird bestätigt…', pixDone: 'Pix erhalten', featured: 'Sofort' },
}
export const payCopy = (lang) => PAY[lang] || PAY.en

export function luhn(num) {
  const d = num.replace(/\D/g, '')
  if (d.length < 13) return false
  let sum = 0
  let alt = false
  for (let i = d.length - 1; i >= 0; i--) {
    let n = +d[i]
    if (alt) { n *= 2; if (n > 9) n -= 9 }
    sum += n
    alt = !alt
  }
  return sum % 10 === 0
}
export function brandOf(num) {
  const d = num.replace(/\D/g, '')
  if (/^3[47]/.test(d)) return 'Amex'
  if (/^(4011|4312|4389|4514|4576|5041|5066|5067|509|6277|6362|6363|650|6516|6550)/.test(d)) return 'Elo'
  if (/^4/.test(d)) return 'Visa'
  if (/^(5[1-5]|2[2-7])/.test(d)) return 'Mastercard'
  return ''
}
function formatNumber(v, brand) {
  const d = v.replace(/\D/g, '').slice(0, 19)
  if (brand === 'Amex') return d.replace(/^(\d{0,4})(\d{0,6})(\d{0,5}).*/, (m, a, b, c) => [a, b, c].filter(Boolean).join(' '))
  return d.replace(/(\d{4})(?=\d)/g, '$1 ')
}
function expiryOk(v) {
  const m = /^(\d{2})\/(\d{2})$/.exec(v)
  if (!m) return false
  const mm = +m[1]
  if (mm < 1 || mm > 12) return false
  const now = new Date()
  const yy = 2000 + +m[2]
  return yy > now.getFullYear() || (yy === now.getFullYear() && mm >= now.getMonth() + 1)
}

const Lock = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
)

function BrandBadge({ brand }) {
  if (!brand) return null
  return <span className={'d4-brand d4-brand-' + brand.toLowerCase()}>{brand}</span>
}

export function PaymentSection({ lang, method, setMethod, totalLabel, onPaid, register }) {
  const p = payCopy(lang)
  const pixFirst = lang === 'pt' && currencyForLang(lang) === 'BRL'
  const methods = pixFirst ? ['pix', 'card', 'apple'] : ['card', 'apple']
  useEffect(() => { if (!pixFirst && method === 'pix') setMethod('card') }, [pixFirst, method])
  const [num, setNum] = useState('4242 4242 4242 4242')
  const [exp, setExp] = useState('12/30')
  const [cvc, setCvc] = useState('123')
  const [holder, setHolder] = useState('Alex Rivera')
  const [errs, setErrs] = useState({})
  const [busy, setBusy] = useState(false)
  const [success, setSuccess] = useState(false)
  const [sheet, setSheet] = useState(null) // apple: 'confirm' | 'face' | 'done'
  const [pixState, setPixState] = useState('idle') // idle | confirming | done
  const [copied, setCopied] = useState(false)
  const [left, setLeft] = useState(30 * 60)
  const brand = brandOf(num)

  useEffect(() => {
    if (method !== 'pix') return undefined
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(id)
  }, [method])

  const clearCard = () => { setNum(''); setExp(''); setCvc(''); setHolder('') }
  const finish = (info) => {
    clearCard()
    setSuccess(true)
    later(() => { setSuccess(false); onPaid(info) }, 1100)
  }

  const payCard = () => {
    const e = {}
    const digits = num.replace(/\D/g, '')
    if (digits.length < 13 || digits.length > 19) e.num = p.cardBad
    if (!expiryOk(exp)) e.exp = p.expBad
    if (!/^\d{3,4}$/.test(cvc)) e.cvc = p.cvcBad
    if (!holder.trim()) e.holder = p.holderBad
    setErrs(e)
    if (Object.keys(e).length) return
    const info = { method: 'card', brand: brand || 'Card', last4: digits.slice(-4) }
    setBusy(true)
    setTimeout(() => { setBusy(false); finish(info) }, 1100)
  }

  useEffect(() => {
    register?.(() => {
      if (method === 'card') payCard()
      else if (method === 'apple') setSheet('confirm')
      else payPix()
    })
  })

  const payPix = () => {
    if (pixState !== 'idle') return
    setPixState('confirming')
    setTimeout(() => { setPixState('done'); setTimeout(() => finish({ method: 'pix' }), 700) }, 1800)
  }

  const pixCode = useMemo(() => '00020126360014BR.GOV.BCB.PIX0114+55219999999995204000053039865802BR5906RAFFAS6003RIO62070503REF6304A1B2', [])
  const qr = useMemo(() => { try { return qrMatrix(pixCode) } catch { return null } }, [pixCode])
  const mm = String(Math.floor(left / 60)).padStart(2, '0')
  const ss = String(left % 60).padStart(2, '0')

  // Safety net: if this payment UI unmounts while a sheet/success overlay is open, make sure no
  // portaled backdrop or scroll lock is left behind on the confirmation page.
  useEffect(() => () => {
    if (document.body.style.overflow === 'hidden') document.body.style.overflow = ''
  }, [])
  const timers = useRef([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const later = (fn, ms) => { timers.current.push(setTimeout(fn, ms)) }

  const appleConfirm = () => {
    setSheet('face')
    later(() => setSheet('done'), 1800)
    later(() => { setSheet(null); finish({ method: 'apple' }) }, 2900)
  }

  return (
    <fieldset className="d4-fieldset d4-payment">
      <legend>{p.title}</legend>
      <div className="d4-pay-methods" role="radiogroup" aria-label={p.title}>
        {methods.map((id) => (
          <button key={id} type="button" role="radio" aria-checked={method === id} className={'d4-pay-method' + (method === id ? ' is-selected' : '') + (id === 'pix' && pixFirst ? ' is-featured' : '')} onClick={() => setMethod(id)}>
            {id === 'apple' ? <span className="d4-apple-word"> Apple Pay</span> : id === 'pix' ? 'Pix' : p.card}
            {id === 'pix' && pixFirst && <em>{p.featured}</em>}
          </button>
        ))}
      </div>

      {method === 'card' && (<div className="d4-pay-panel" key="card">
        <div className="d4-card-form" autoComplete="off">
          <label className="d4-span d4-card-number">
            <span>{p.number}</span>
            <span className="d4-input-wrap">
              <input type="text" inputMode="numeric" autoComplete="off" name="raffas-card-number" value={num} maxLength={23} placeholder="1234 5678 9012 3456" aria-invalid={errs.num ? 'true' : undefined}
                onChange={(e) => { const b = brandOf(e.target.value); setNum(formatNumber(e.target.value, b)); setErrs((x) => ({ ...x, num: null })) }} />
              <BrandBadge brand={brand} />
            </span>
            {errs.num && <em className="d4-error">{errs.num}</em>}
          </label>
          <div className="d4-card-row">
            <label><span>{p.expiry}</span>
              <input type="text" inputMode="numeric" autoComplete="off" name="raffas-card-expiry" value={exp} maxLength={5} placeholder="MM/YY" aria-invalid={errs.exp ? 'true' : undefined}
                onChange={(e) => { let d = e.target.value.replace(/\D/g, '').slice(0, 4); if (d.length > 2) d = d.slice(0, 2) + '/' + d.slice(2); setExp(d); setErrs((x) => ({ ...x, exp: null })) }} />
              {errs.exp && <em className="d4-error">{errs.exp}</em>}
            </label>
            <label><span>{p.cvc}</span>
              <input type="text" inputMode="numeric" autoComplete="off" name="raffas-card-cvc" value={cvc} maxLength={4} placeholder={'123'} aria-invalid={errs.cvc ? 'true' : undefined}
                onChange={(e) => { setCvc(e.target.value.replace(/\D/g, '')); setErrs((x) => ({ ...x, cvc: null })) }} />
              {errs.cvc && <em className="d4-error">{errs.cvc}</em>}
            </label>
          </div>
          <label className="d4-span"><span>{p.holder}</span>
            <input type="text" autoComplete="off" name="raffas-card-holder" value={holder} maxLength={60} aria-invalid={errs.holder ? 'true' : undefined} onChange={(e) => { setHolder(e.target.value); setErrs((x) => ({ ...x, holder: null })) }} />
            {errs.holder && <em className="d4-error">{errs.holder}</em>}
          </label>
          <p className="d4-secure"><Lock /> {p.secure}</p>
        </div>
      </div>)}

      {method === 'apple' && (<div className="d4-pay-panel" key="apple">
        <div className="d4-apple-box">
          <button type="button" className="d4-apple-btn" onClick={() => setSheet('confirm')}><span className="d4-apple-word"> {p.applePay}</span></button>
          <p className="d4-secure"><Lock /> {p.secure}</p>
        </div>
      </div>)}

      {method === 'pix' && (<div className="d4-pay-panel" key="pix">
        <div className="d4-pix">
          <p>{p.pixScan}</p>
          <div className="d4-pix-grid">
            {qr && (
              <svg className="d4-qr" viewBox={'-2 -2 ' + (qr.length + 4) + ' ' + (qr.length + 4)} role="img" aria-label="QR Pix" shapeRendering="crispEdges">
                <rect x="-2" y="-2" width={qr.length + 4} height={qr.length + 4} fill="#fff" />
                <path d={qrSvgPath(qr)} fill="#1E1A18" />
              </svg>
            )}
            <div className="d4-pix-copy">
              <span className="field-label">{p.pixCopy}</span>
              <code>{pixCode}</code>
              <button type="button" className="btn btn-outline" onClick={() => { navigator.clipboard?.writeText(pixCode).catch(() => {}); setCopied(true) }}>{copied ? p.copied : p.copy}</button>
              <span className="d4-pix-timer">{p.expires.replace('{time}', mm + ':' + ss)}</span>
            </div>
          </div>
          <button type="button" className="btn btn-outline d4-pix-paid" onClick={payPix} disabled={pixState !== 'idle'}>
            {pixState === 'idle' ? p.paid : pixState === 'confirming' ? <><span className="d4-spinner" aria-hidden="true" /> {p.confirming}</> : '✓ ' + p.pixDone}
          </button>
        </div>
      </div>)}

      {sheet && createPortal(
        <div className="d4-apple-sheet-backdrop" onClick={() => sheet === 'confirm' && setSheet(null)}>
          <div className="d4-apple-sheet" role="dialog" aria-modal="true" aria-label="Apple Pay" onClick={(e) => e.stopPropagation()}>
            <div className="d4-apple-sheet-head"><span className="d4-apple-word"> Apple Pay</span><button type="button" className="d4-x" aria-label="×" onClick={() => setSheet(null)}>×</button></div>
            <div className="d4-apple-row"><span>Raffa's</span><strong>{totalLabel}</strong></div>
            {sheet === 'confirm' && <button type="button" className="d4-apple-btn" onClick={appleConfirm}><span className="d4-apple-word"> {p.applePay}</span></button>}
            {sheet === 'face' && <div className="d4-face" aria-live="polite"><span className="d4-face-icon" aria-hidden="true" /><span>{p.appleHint}</span></div>}
            {sheet === 'done' && <div className="d4-face is-done" aria-live="polite"><span className="d4-face-check" aria-hidden="true">✓</span><span>{p.appleDone}</span></div>}
          </div>
        </div>,
        document.body,
      )}
      {busy && <p className="d4-processing" role="status"><span className="d4-spinner" aria-hidden="true" /> {p.processing}</p>}
      {success && createPortal(
        <div className="d4-success" role="status" aria-live="polite">
          <div className="d4-success-card">
            <span className="d4-success-check" aria-hidden="true"><svg viewBox="0 0 52 52" width="64" height="64"><circle cx="26" cy="26" r="24" fill="none" stroke="#3F5532" strokeWidth="2.5" /><path d="M15 27l7 7 15-15" fill="none" stroke="#3F5532" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
            <strong>{p.confirmed}</strong>
          </div>
        </div>,
        document.body,
      )}
    </fieldset>
  )
}
