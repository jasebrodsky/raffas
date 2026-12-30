// Version D: "Booked elsewhere?" chooser and neutral marketplace-style listing pages for bookings made on other platforms.
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useI18n, format } from './i18n'
import { formatPrice, ECB_RATES } from './pricing'
import { qrMatrix, qrSvgPath } from './qr'
import './d4.css'

const BRL_PER_USD = ECB_RATES.brlPerEur / ECB_RATES.usdPerEur
const usd = (n) => n * BRL_PER_USD

export const PL = {
  en: { menu: 'Booked elsewhere?', title: 'Booked elsewhere?', lede: 'Booked with us on another platform? Choose where, and we will take you to your design.', airbnb: 'Airbnb Experiences', viator: 'Viator · Tripadvisor', code: 'I have a booking code', listed: 'Listed on {platform}', listingTitle: 'Design your own Rio swimwear + a local beach day', host: 'Hosted by Raffa · Ipanema, Rio de Janeiro', rating: '4.9 · 120+ reviews', about: 'Pick your beach, design a piece in its print with a local designer, and spend the day on the sand with a host who knows every barraca.', options: 'Choose your option', optDay: 'Beach day only', optPiece: 'Beach day + one piece', optTwo: 'Beach day + pieces for two', perPerson: 'per group', date: 'Date', reserve: 'Reserve', total: 'Total', confirmedTitle: 'Your booking is confirmed', bookingNo: 'Booking number', confirmedLede: 'We saved your spot for {date}.', cardTitle: 'At your session Raffa hands you your design card', cardText: 'Your printed design card carries your booking. Scan it to start designing your piece and choose your beach day.', cardFront: 'Your Rio design card', cardBack: 'Scan to design your piece', scan: 'Scan the card', msgTitle: 'Your confirmation message', msgText: 'Thank you for booking. When you are ready, open your design link to choose your beach and design what is included.', openLink: 'Open my design link', back: 'Back to Raffa’s', photos: 'Photos' },
  pt: { menu: 'Reservou em outro lugar?', title: 'Reservou em outro lugar?', lede: 'Reservou conosco em outra plataforma? Escolha onde, e levamos você ao seu design.', airbnb: 'Airbnb Experiences', viator: 'Viator · Tripadvisor', code: 'Tenho um código de reserva', listed: 'Anunciado no {platform}', listingTitle: 'Crie seu próprio moda praia do Rio + um dia de praia com um local', host: 'Com Raffa · Ipanema, Rio de Janeiro', rating: '4,9 · mais de 120 avaliações', about: 'Escolha sua praia, crie uma peça na estampa dela com uma designer local e passe o dia na areia com uma anfitriã que conhece cada barraca.', options: 'Escolha sua opção', optDay: 'Só o dia de praia', optPiece: 'Dia de praia + uma peça', optTwo: 'Dia de praia + peças para dois', perPerson: 'por grupo', date: 'Data', reserve: 'Reservar', total: 'Total', confirmedTitle: 'Sua reserva está confirmada', bookingNo: 'Número da reserva', confirmedLede: 'Guardamos seu lugar para {date}.', cardTitle: 'Na sua sessão, a Raffa entrega seu cartão de design', cardText: 'Seu cartão de design impresso traz sua reserva. Escaneie para começar a criar sua peça e escolher seu dia de praia.', cardFront: 'Seu cartão de design do Rio', cardBack: 'Escaneie para criar sua peça', scan: 'Escanear o cartão', msgTitle: 'Sua mensagem de confirmação', msgText: 'Obrigado por reservar. Quando quiser, abra seu link de design para escolher sua praia e criar o que está incluído.', openLink: 'Abrir meu link de design', back: 'Voltar para a Raffa’s', photos: 'Fotos' },
  es: { menu: '¿Reservaste en otro sitio?', title: '¿Reservaste en otro sitio?', lede: '¿Reservaste con nosotros en otra plataforma? Elige dónde y te llevamos a tu diseño.', airbnb: 'Airbnb Experiences', viator: 'Viator · Tripadvisor', code: 'Tengo un código de reserva', listed: 'Publicado en {platform}', listingTitle: 'Diseña tu propio traje de baño de Río + un día de playa con un local', host: 'Con Raffa · Ipanema, Río de Janeiro', rating: '4,9 · más de 120 reseñas', about: 'Elige tu playa, diseña una pieza con su estampado junto a una diseñadora local y pasa el día en la arena con una anfitriona que conoce cada barraca.', options: 'Elige tu opción', optDay: 'Solo día de playa', optPiece: 'Día de playa + una pieza', optTwo: 'Día de playa + piezas para dos', perPerson: 'por grupo', date: 'Fecha', reserve: 'Reservar', total: 'Total', confirmedTitle: 'Tu reserva está confirmada', bookingNo: 'Número de reserva', confirmedLede: 'Guardamos tu lugar para el {date}.', cardTitle: 'En tu sesión, Raffa te entrega tu tarjeta de diseño', cardText: 'Tu tarjeta de diseño impresa lleva tu reserva. Escanéala para empezar a diseñar tu pieza y elegir tu día de playa.', cardFront: 'Tu tarjeta de diseño de Río', cardBack: 'Escanea para diseñar tu pieza', scan: 'Escanear la tarjeta', msgTitle: 'Tu mensaje de confirmación', msgText: 'Gracias por reservar. Cuando quieras, abre tu enlace de diseño para elegir tu playa y diseñar lo incluido.', openLink: 'Abrir mi enlace de diseño', back: 'Volver a Raffa’s', photos: 'Fotos' },
  fr: { menu: 'Réservé ailleurs ?', title: 'Réservé ailleurs ?', lede: 'Vous avez réservé chez nous sur une autre plateforme ? Choisissez laquelle, nous vous guidons vers votre création.', airbnb: 'Airbnb Experiences', viator: 'Viator · Tripadvisor', code: 'J’ai un code de réservation', listed: 'Proposé sur {platform}', listingTitle: 'Créez votre maillot de bain de Rio + une journée de plage avec une locale', host: 'Avec Raffa · Ipanema, Rio de Janeiro', rating: '4,9 · plus de 120 avis', about: 'Choisissez votre plage, créez une pièce dans son imprimé avec une créatrice locale et passez la journée sur le sable avec une hôte qui connaît chaque barraca.', options: 'Choisissez votre option', optDay: 'Journée de plage seule', optPiece: 'Journée de plage + une pièce', optTwo: 'Journée de plage + pièces pour deux', perPerson: 'par groupe', date: 'Date', reserve: 'Réserver', total: 'Total', confirmedTitle: 'Votre réservation est confirmée', bookingNo: 'Numéro de réservation', confirmedLede: 'Votre place est gardée pour le {date}.', cardTitle: 'Lors de votre séance, Raffa vous remet votre carte de création', cardText: 'Votre carte de création imprimée porte votre réservation. Scannez-la pour commencer à créer votre pièce et choisir votre journée de plage.', cardFront: 'Votre carte de création de Rio', cardBack: 'Scannez pour créer votre pièce', scan: 'Scanner la carte', msgTitle: 'Votre message de confirmation', msgText: 'Merci pour votre réservation. Quand vous le souhaitez, ouvrez votre lien de création pour choisir votre plage et créer ce qui est inclus.', openLink: 'Ouvrir mon lien de création', back: 'Retour à Raffa’s', photos: 'Photos' },
  it: { menu: 'Prenotato altrove?', title: 'Prenotato altrove?', lede: 'Hai prenotato con noi su un’altra piattaforma? Scegli quale e ti portiamo al tuo design.', airbnb: 'Airbnb Experiences', viator: 'Viator · Tripadvisor', code: 'Ho un codice di prenotazione', listed: 'Pubblicato su {platform}', listingTitle: 'Disegna il tuo costume da bagno di Rio + una giornata in spiaggia con una locale', host: 'Con Raffa · Ipanema, Rio de Janeiro', rating: '4,9 · oltre 120 recensioni', about: 'Scegli la tua spiaggia, disegna un capo con la sua stampa insieme a una designer locale e passa la giornata sulla sabbia con una host che conosce ogni barraca.', options: 'Scegli la tua opzione', optDay: 'Solo giornata in spiaggia', optPiece: 'Giornata in spiaggia + un capo', optTwo: 'Giornata in spiaggia + capi per due', perPerson: 'per gruppo', date: 'Data', reserve: 'Prenota', total: 'Totale', confirmedTitle: 'La tua prenotazione è confermata', bookingNo: 'Numero di prenotazione', confirmedLede: 'Abbiamo tenuto il tuo posto per il {date}.', cardTitle: 'Durante la sessione Raffa ti consegna la tua carta di design', cardText: 'La tua carta di design stampata porta la tua prenotazione. Scansionala per iniziare a disegnare il tuo capo e scegliere la giornata in spiaggia.', cardFront: 'La tua carta di design di Rio', cardBack: 'Scansiona per disegnare il tuo capo', scan: 'Scansiona la carta', msgTitle: 'Il tuo messaggio di conferma', msgText: 'Grazie per la prenotazione. Quando vuoi, apri il tuo link di design per scegliere la spiaggia e disegnare ciò che è incluso.', openLink: 'Apri il mio link di design', back: 'Torna a Raffa’s', photos: 'Foto' },
  de: { menu: 'Woanders gebucht?', title: 'Woanders gebucht?', lede: 'Hast du bei uns über eine andere Plattform gebucht? Wähle, wo, und wir bringen dich zu deinem Design.', airbnb: 'Airbnb Experiences', viator: 'Viator · Tripadvisor', code: 'Ich habe einen Buchungscode', listed: 'Gelistet auf {platform}', listingTitle: 'Gestalte deine eigene Rio-Bademode + einen Strandtag mit einer Einheimischen', host: 'Mit Raffa · Ipanema, Rio de Janeiro', rating: '4,9 · über 120 Bewertungen', about: 'Wähle deinen Strand, gestalte mit einer lokalen Designerin ein Teil in seinem Muster und verbringe den Tag im Sand mit einer Gastgeberin, die jede Barraca kennt.', options: 'Wähle deine Option', optDay: 'Nur Strandtag', optPiece: 'Strandtag + ein Teil', optTwo: 'Strandtag + Teile für zwei', perPerson: 'pro Gruppe', date: 'Datum', reserve: 'Reservieren', total: 'Gesamt', confirmedTitle: 'Deine Buchung ist bestätigt', bookingNo: 'Buchungsnummer', confirmedLede: 'Wir haben deinen Platz für den {date} reserviert.', cardTitle: 'Bei deinem Termin überreicht dir Raffa deine Designkarte', cardText: 'Deine gedruckte Designkarte trägt deine Buchung. Scanne sie, um dein Teil zu gestalten und deinen Strandtag zu wählen.', cardFront: 'Deine Rio-Designkarte', cardBack: 'Scannen und dein Teil gestalten', scan: 'Karte scannen', msgTitle: 'Deine Bestätigungsnachricht', msgText: 'Danke für deine Buchung. Öffne jederzeit deinen Design-Link, um deinen Strand zu wählen und zu gestalten, was enthalten ist.', openLink: 'Meinen Design-Link öffnen', back: 'Zurück zu Raffa’s', photos: 'Fotos' },
}
export const pl = (lang) => PL[lang] || PL.en

const OPTIONS = {
  airbnb: [{ id: 'D', key: 'optDay', usd: 115 }, { id: 'P', key: 'optPiece', usd: 239 }, { id: 'T', key: 'optTwo', usd: 445 }],
  viator: [{ id: 'D', key: 'optDay', usd: 125 }, { id: 'P', key: 'optPiece', usd: 255 }, { id: 'T', key: 'optTwo', usd: 475 }],
}
const PLATFORM_NAME = { airbnb: 'Airbnb Experiences', viator: 'Viator · Tripadvisor' }
const REDEEM_PLATFORM = { airbnb: 'Airbnb', viator: 'Viator' }

function Qr({ text, size = 96 }) {
  let m = null
  try { m = qrMatrix(text) } catch { m = null }
  if (!m) return null
  return (
    <svg className="d4-qr" width={size} height={size} viewBox={'-2 -2 ' + (m.length + 4) + ' ' + (m.length + 4)} role="img" aria-label="QR" shapeRendering="crispEdges">
      <rect x="-2" y="-2" width={m.length + 4} height={m.length + 4} fill="#fff" />
      <path d={qrSvgPath(m)} fill="#1E1A18" />
    </svg>
  )
}

export function BookedElsewhere({ className = '', onOpen }) {
  const { lang } = useI18n()
  const p = pl(lang)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return undefined
    const k = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open])
  const go = (hash) => { setOpen(false); onOpen?.(); window.location.hash = hash }
  return (
    <>
      <button type="button" className={'d4-booked-link ' + className} onClick={() => setOpen(true)}>{p.menu}</button>
      {open && createPortal(
        <div className="d4-modal-backdrop" onClick={() => setOpen(false)}>
          <div className="d4-modal d4-booked" role="dialog" aria-modal="true" aria-label={p.title} onClick={(e) => e.stopPropagation()}>
            <button type="button" className="d4-x" aria-label="×" onClick={() => setOpen(false)}>×</button>
            <p className="eyebrow">Raffa’s</p>
            <h2>{p.title}</h2>
            <p>{p.lede}</p>
            <div className="d4-booked-options">
              <button type="button" onClick={() => go('#/platform/airbnb')}>{p.airbnb} <span aria-hidden="true">→</span></button>
              <button type="button" onClick={() => go('#/platform/viator')}>{p.viator} <span aria-hidden="true">→</span></button>
              <button type="button" onClick={() => go('#/redeem')}>{p.code} <span aria-hidden="true">→</span></button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}

export function PlatformPage({ platform }) {
  const { lang } = useI18n()
  const p = pl(lang)
  const pf = platform === 'viator' ? 'viator' : 'airbnb'
  const [opt, setOpt] = useState('P')
  const def = new Date(); def.setDate(def.getDate() + 7)
  const [date, setDate] = useState(def.toISOString().slice(0, 10))
  const [booking, setBooking] = useState(null)
  const chosen = OPTIONS[pf].find((o) => o.id === opt)
  const price = (n) => formatPrice(usd(n), lang)
  const dateLabel = (() => { try { return new Date(date + 'T12:00:00').toLocaleDateString(lang === 'pt' ? 'pt-BR' : lang, { day: 'numeric', month: 'long', year: 'numeric' }) } catch { return date } })()
  const reserve = () => {
    const rnd = Math.random().toString(36).slice(2, 8).toUpperCase()
    setBooking({ code: (pf === 'airbnb' ? 'A' : 'V') + opt + '-' + rnd, opt })
    window.scrollTo({ top: 0 })
  }
  const redeemHref = booking ? '#/redeem?platform=' + REDEEM_PLATFORM[pf] + '&code=' + encodeURIComponent(booking.code) : ''
  const photos = ['./inspiration/c-praia-1400.webp', './worn/praia.webp', './inspiration/c-arpoador-1400.webp', './worn/calcadao.webp', './inspiration/leblon-1400.webp']

  if (booking) {
    return (
      <div className="d4-platform d4-platform-confirm" data-platform={pf}>
        <a className="bw-link-btn" href="#/">{p.back}</a>
        <div className="d4-mk-confirm">
          <span className="d4-mk-pill">{format(p.listed, { platform: PLATFORM_NAME[pf] })}</span>
          <h1>{p.confirmedTitle}</h1>
          <p>{format(p.confirmedLede, { date: dateLabel })}</p>
          <dl className="d4-mk-booking"><dt>{p.bookingNo}</dt><dd>{booking.code}</dd><dt>{p.options}</dt><dd>{p[OPTIONS[pf].find((o) => o.id === booking.opt).key]}</dd></dl>
          {pf === 'airbnb' ? (
            <section className="d4-mk-card-step">
              <h2>{p.cardTitle}</h2>
              <p>{p.cardText}</p>
              <div className="d4-design-cards">
                <div className="d4-design-card is-front">
                  <img src="./patterns/praia.webp" alt="" />
                  <span>Raffa’s</span>
                  <strong>{p.cardFront}</strong>
                </div>
                <div className="d4-design-card is-back">
                  <Qr text={window.location.origin + window.location.pathname + '?v=d' + redeemHref} />
                  <strong>{p.cardBack}</strong>
                  <small>{booking.code}</small>
                </div>
              </div>
              <a className="btn btn-terracotta" href={redeemHref}>{p.scan}</a>
            </section>
          ) : (
            <section className="d4-mk-msg">
              <h2>{p.msgTitle}</h2>
              <p>{p.msgText}</p>
              <a className="d4-mk-link" href={redeemHref}>{window.location.origin + window.location.pathname}?v=d{redeemHref}</a>
              <a className="btn btn-terracotta" href={redeemHref}>{p.openLink}</a>
            </section>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="d4-platform" data-platform={pf}>
      <div className="d4-mk-top"><a className="bw-link-btn" href="#/">{p.back}</a><span className="d4-mk-pill">{format(p.listed, { platform: PLATFORM_NAME[pf] })}</span></div>
      <h1 className="d4-mk-title">{p.listingTitle}</h1>
      <p className="d4-mk-meta">{p.host} · ★ {p.rating}</p>
      <div className="d4-mk-photos" aria-label={p.photos}>
        {photos.map((src, i) => <img key={src} src={src} alt="" className={i === 0 ? 'is-main' : ''} loading={i ? 'lazy' : 'eager'} />)}
      </div>
      <div className="d4-mk-grid">
        <div className="d4-mk-about">
          <p>{p.about}</p>
          <h2>{p.options}</h2>
          <div className="d4-mk-options" role="radiogroup" aria-label={p.options}>
            {OPTIONS[pf].map((o) => (
              <button key={o.id} type="button" role="radio" aria-checked={opt === o.id} className={'d4-mk-option' + (opt === o.id ? ' is-selected' : '')} onClick={() => setOpt(o.id)}>
                <span>{p[o.key]}</span><strong>{price(o.usd)}</strong>
              </button>
            ))}
          </div>
        </div>
        <aside className="d4-mk-box">
          <p className="d4-mk-box-price"><strong>{price(chosen.usd)}</strong> <span>{p.perPerson}</span></p>
          <label className="d4-field"><span>{p.date}</span><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
          <div className="d4-mk-box-total"><span>{p.total}</span><strong>{price(chosen.usd)}</strong></div>
          <button type="button" className="btn btn-terracotta d4-mk-reserve" onClick={reserve}>{p.reserve}</button>
        </aside>
      </div>
    </div>
  )
}
