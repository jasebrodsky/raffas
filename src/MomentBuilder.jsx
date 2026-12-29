import { useEffect, useMemo, useRef, useState } from 'react'
import { Photo } from './ui'
import { moments, prints, fairPriceGuide, pick, momentsDiscountRate } from './content'
import { formatPrice } from './pricing'
import { useI18n, format } from './i18n'
import './moment-builder.css'

const MAX_GUESTS = 12

// Wizard piece ids for each moment piece.
const wizardPieceId = (moment, pc) => (moment.id === 'beach' ? pc.id : pc.kind)

const roundTen = (v) => Math.round(v / 10) * 10

// Moment builder (#/moment/<id>): the moment is the product; the hosted experience
// and the made-to-measure piece are add-ons. Sections appear one at a time as the
// guest chooses, and earlier choices stay visible as compact editable summaries.
// Concept preview: proposed prices only; requests are not sent.
export default function MomentBuilder({ momentId }) {
  const { t, lang } = useI18n()
  const c = t.home.moments
  const b = c.builder
  const moment = moments.find((m) => m.id === momentId)
  const mc = moment ? c.items[moment.id] : null

  const [experience, setExperience] = useState(false)
  const [piece, setPiece] = useState(false)
  const [liveConfirmed, setLiveConfirmed] = useState(false)
  const [guests, setGuests] = useState(2)
  const [pieceId, setPieceId] = useState(null)
  const [canga, setCanga] = useState(false)
  const defaultPrint = moment?.printIds[0] || 'calcadao'
  const [printId, setPrintId] = useState(defaultPrint)
  const [gift, setGift] = useState(false)
  const [pieceConfirmed, setPieceConfirmed] = useState(false)
  const [editing, setEditing] = useState(null) // 'live' | 'guests' | 'piece' | null
  const [requested, setRequested] = useState(false)

  const price = (brl) => formatPrice(brl, lang)
  const brl = (v) => formatPrice(v, 'pt')

  useEffect(() => {
    document.title = moment ? `${mc.title} — Raffa's` : t.meta.homeTitle
    window.scrollTo(0, 0)
  }, [moment, mc, t.meta.homeTitle])

  const selectedPiece = moment?.pieces.find((p) => p.id === pieceId) || null
  const chosen = experience || piece
  const pieceDone = !piece || !!selectedPiece
  const stage2 = chosen && liveConfirmed
  const showBar = stage2 && (experience || piece)
  const showGift = showBar && pieceDone && (!piece || pieceConfirmed)

  // Scroll newly revealed sections into view gently.
  const stage2Ref = useRef(null)
  const giftRef = useRef(null)
  const prevStage = useRef({ stage2: false, showGift: false })
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const behavior = reduce ? 'auto' : 'smooth'
    if (stage2 && !prevStage.current.stage2) stage2Ref.current?.scrollIntoView({ behavior, block: 'start' })
    else if (showGift && !prevStage.current.showGift && piece) giftRef.current?.scrollIntoView({ behavior, block: 'nearest' })
    prevStage.current = { stage2, showGift }
  }, [stage2, showGift, piece])

  const totals = useMemo(() => {
    if (!moment) return null
    const cangaBrl = piece && canga && moment.addon ? moment.addon.priceBrl : 0
    const pieceBrl = piece && selectedPiece ? selectedPiece.priceBrl : 0
    const expBrl = experience ? moment.experiencePerPersonBrl : 0
    const separate = pieceBrl + cangaBrl + expBrl
    let perPerson = separate
    if (experience && piece && selectedPiece) {
      perPerson = selectedPiece.fullMomentPerPersonBrl + roundTen(cangaBrl * (1 - momentsDiscountRate))
    }
    return { perPerson, separate, savings: separate - perPerson, total: perPerson * guests, ready: chosen && pieceDone }
  }, [moment, piece, canga, selectedPiece, experience, guests, chosen, pieceDone])

  if (!moment) {
    return (
      <main className="moment-builder">
        <p>
          <a href="#momentos">{b.backToMoments}</a>
        </p>
      </main>
    )
  }

  const isNight = moment.id !== 'beach'
  const printObj = prints.find((p) => p.id === printId) || prints[0]
  const pieceName = selectedPiece ? mc.pieceNames[selectedPiece.id] : null

  const toggleExperience = () => {
    setExperience((v) => !v)
    setRequested(false)
  }
  const togglePiece = () => {
    setPiece((v) => !v)
    setRequested(false)
  }
  const confirmLive = () => {
    if (!chosen) return
    setLiveConfirmed(true)
    setEditing(null)
  }

  const liveSummary = [experience && b.experienceTitle, piece && b.pieceTitle].filter(Boolean).join(' + ')
  const designHref = `#/design?moment=${moment.id}&print=${printId}${
    selectedPiece ? `&piece=${wizardPieceId(moment, selectedPiece)}` : ''
  }`

  const liveOpen = !liveConfirmed || editing === 'live'
  const guestsOpen = editing === 'guests'
  const pieceOpen = editing === 'piece' || !pieceConfirmed

  return (
    <main className={`moment-builder${showBar ? ' has-summary' : ''}`}>
      <div className="mb-hero">
        <Photo
          name={moment.heroImage}
          alt={mc.heroAlt}
          sizes="100vw"
          widths={[800, 1400, 2000]}
          eager
          objectPos={moment.id === 'beach' ? 'center 60%' : 'center 35%'}
        />
        <div className="mb-hero-shade" aria-hidden="true" />
        <div className="mb-hero-copy">
          <a className="mb-back" href="#momentos">
            ← {b.backToMoments}
          </a>
          <p className="mb-meta">
            <span className="moment-number">{moment.number}</span>
            {moment.featured && <span className="moment-badge">{c.signatureBadge}</span>}
            <span>{mc.place}</span>
            <span aria-hidden="true">·</span>
            <span>{format(c.duration, { hours: moment.durationHours })}</span>
          </p>
          <h1 className="mb-title">{mc.title}</h1>
          <p className="mb-hook">{mc.hook}</p>
        </div>
      </div>

      <div className="mb-flow">
        {/* a. How do you want to live it? */}
        {liveOpen ? (
          <section className="mb-step mb-reveal" aria-labelledby="mb-live-title">
            <p className="mb-step-kicker">{b.stepLabel} 1</p>
            <h2 id="mb-live-title" className="mb-step-title">
              {b.liveTitle}
            </h2>
            <p className="mb-step-hint">{b.liveHint}</p>
            <div className="mb-toggle-grid">
              <button
                type="button"
                className={`mb-toggle${experience ? ' is-on' : ''}`}
                aria-pressed={experience}
                onClick={toggleExperience}
              >
                <span className="mb-toggle-check" aria-hidden="true">
                  {experience ? '✓' : '+'}
                </span>
                <span className="mb-toggle-title">{b.experienceTitle}</span>
                <span className="mb-toggle-text">{mc.expDesc}</span>
                <span className="mb-toggle-price">
                  {price(moment.experiencePerPersonBrl)} <small>/ {c.perPerson}</small>
                </span>
              </button>
              <button
                type="button"
                className={`mb-toggle${piece ? ' is-on' : ''}`}
                aria-pressed={piece}
                onClick={togglePiece}
              >
                <span className="mb-toggle-check" aria-hidden="true">
                  {piece ? '✓' : '+'}
                </span>
                <span className="mb-toggle-title">{b.pieceTitle}</span>
                <span className="mb-toggle-text">{mc.pieceDesc}</span>
                <span className="mb-toggle-price">
                  <small>{c.fromLabel}</small> {price(moment.pieceFromBrl)} <small>/ {c.perPerson}</small>
                </span>
              </button>
            </div>
            {experience && piece && (
              <p className="mb-full-note mb-reveal" role="status">
                <strong>{c.optionFullLabel}</strong> · {c.saveTenTag}
              </p>
            )}
            <div className="mb-step-actions">
              <button type="button" className="btn btn-primary" disabled={!chosen} onClick={confirmLive}>
                {b.continueCta}
              </button>
              {!chosen && <span className="mb-step-hint">{b.pickOneHint}</span>}
            </div>
          </section>
        ) : (
          <SummaryRow
            label={b.liveTitle}
            value={liveSummary}
            extra={experience && piece ? `${c.optionFullLabel} · ${c.saveTenTag}` : null}
            editLabel={b.edit}
            onEdit={() => setEditing('live')}
          />
        )}

        <div ref={stage2Ref} className="mb-anchor" />

        {/* b. Experience: guests + what's included */}
        {stage2 && experience && !liveOpen && (
          guestsOpen ? (
            <section className="mb-step mb-reveal" aria-labelledby="mb-guests-title">
              <p className="mb-step-kicker">{b.experienceTitle}</p>
              <h2 id="mb-guests-title" className="mb-step-title">
                {b.guestsTitle}
              </h2>
              <GuestStepper guests={guests} setGuests={setGuests} b={b} />
              <button type="button" className="btn btn-outline mb-done" onClick={() => setEditing(null)}>
                {b.done}
              </button>
            </section>
          ) : (
            <SummaryRow
              label={b.experienceTitle}
              value={format(guests === 1 ? b.guestOne : guests >= 4 ? b.guestCountPlus : b.guestCount, { count: guests })}
              editLabel={b.edit}
              onEdit={() => setEditing('guests')}
            >
              <details className="mb-included">
                <summary>{b.includedTitle}</summary>
                <p>{mc.hostCoversNote}</p>
                {moment.id === 'beach' && (
                  <>
                    <p className="mb-included-lede">{c.fairGuideLede}</p>
                    <dl className="mb-fair-grid">
                      {fairPriceGuide.map((row) => (
                        <div key={row.id}>
                          <dt>{pick(row.item, lang)}</dt>
                          <dd>
                            {brl(row.lowBrl)}–{brl(row.highBrl)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </>
                )}
              </details>
            </SummaryRow>
          )
        )}

        {/* When only the piece is chosen, guests still matter for the group total. */}
        {stage2 && !experience && piece && !liveOpen && (
          guestsOpen ? (
            <section className="mb-step mb-reveal" aria-labelledby="mb-guests-title">
              <h2 id="mb-guests-title" className="mb-step-title">
                {b.guestsTitle}
              </h2>
              <GuestStepper guests={guests} setGuests={setGuests} b={b} />
              <button type="button" className="btn btn-outline mb-done" onClick={() => setEditing(null)}>
                {b.done}
              </button>
            </section>
          ) : (
            <SummaryRow
              label={b.guestsTitle}
              value={format(guests === 1 ? b.guestOne : guests >= 4 ? b.guestCountPlus : b.guestCount, { count: guests })}
              editLabel={b.edit}
              onEdit={() => setEditing('guests')}
            />
          )
        )}

        {/* c. Piece: type, print, fitting */}
        {stage2 && piece && !liveOpen && editing !== 'guests' && (
          pieceOpen ? (
            <section className="mb-step mb-reveal" aria-labelledby="mb-piece-title">
              <p className="mb-step-kicker">{b.pieceTitle}</p>
              <h2 id="mb-piece-title" className="mb-step-title">
                {isNight ? b.pieceTypeNight : b.pieceTypeBeach}
              </h2>
              <div className="mb-piece-grid" role="radiogroup" aria-label={b.pieceTypeAria}>
                {moment.pieces.map((pc) => (
                  <button
                    key={pc.id}
                    type="button"
                    role="radio"
                    aria-checked={pieceId === pc.id}
                    className={`mb-piece${pieceId === pc.id ? ' is-selected' : ''}`}
                    onClick={() => {
                      setPieceId(pc.id)
                      setRequested(false)
                    }}
                  >
                    <span className="mb-piece-name" lang="pt-BR">
                      {isNight ? (pc.kind === 'dress' ? 'Vestido' : 'Camisa') : mc.pieceNames[pc.id]}
                    </span>
                    {isNight && <span className="mb-piece-sub">{mc.pieceNames[pc.id]}</span>}
                    <span className="mb-piece-price">{price(pc.priceBrl)}</span>
                  </button>
                ))}
              </div>

              {moment.addon && (
                <button
                  type="button"
                  className={`mb-addon${canga ? ' is-on' : ''}`}
                  aria-pressed={canga}
                  onClick={() => setCanga((v) => !v)}
                >
                  <span className="mb-toggle-check" aria-hidden="true">
                    {canga ? '✓' : '+'}
                  </span>
                  <span>{b.cangaAddon}</span>
                  <span className="mb-piece-price">+{price(moment.addon.priceBrl)}</span>
                </button>
              )}

              {selectedPiece && (
                <div className="mb-prints mb-reveal">
                  <h3 className="mb-subtitle">{b.printTitle}</h3>
                  <p className="mb-step-hint">{b.printHint}</p>
                  <div className="mb-print-grid" role="radiogroup" aria-label={b.printTitle}>
                    {prints.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        role="radio"
                        aria-checked={printId === p.id}
                        className={`mb-print${printId === p.id ? ' is-selected' : ''}`}
                        onClick={() => setPrintId(p.id)}
                      >
                        <img src={p.image} alt="" loading="lazy" />
                        <span>{p.pt}</span>
                      </button>
                    ))}
                  </div>
                  <p className="mb-fitting-note">✓ {b.fittingIncluded}</p>
                  <div className="mb-step-actions">
                    <button type="button" className="btn btn-primary" onClick={() => {
                        setPieceConfirmed(true)
                        setEditing(null)
                      }}>
                      {b.continueCta}
                    </button>
                    <a className="mb-detail-link" href={designHref}>
                      {b.designInDetail}
                    </a>
                  </div>
                </div>
              )}
            </section>
          ) : (
            <SummaryRow
              label={b.pieceTitle}
              value={[pieceName, canga && moment.addon ? b.cangaShort : null, printObj.pt].filter(Boolean).join(' · ')}
              extra={b.fittingIncluded}
              editLabel={b.edit}
              onEdit={() => setEditing('piece')}
            >
              <a className="mb-detail-link" href={designHref}>
                {b.designInDetail}
              </a>
            </SummaryRow>
          )
        )}

        {/* d. Gift */}
        {showGift && !liveOpen && !(piece && pieceOpen) && editing !== 'guests' && (
          <section className="mb-step mb-gift mb-reveal" ref={giftRef} aria-labelledby="mb-gift-title">
            <button
              type="button"
              id="mb-gift-title"
              className={`mb-gift-toggle${gift ? ' is-on' : ''}`}
              aria-pressed={gift}
              onClick={() => setGift((v) => !v)}
            >
              <span className="mb-switch" aria-hidden="true" />
              <span>{c.giftCta}</span>
            </button>
            {gift && (
              <p className="mb-gift-note mb-reveal" role="status">
                {c.giftNoteBody}
              </p>
            )}
          </section>
        )}
      </div>

      {/* e. Sticky summary */}
      {showBar && (
        <div className="mb-summary-bar" role="region" aria-label={b.summaryAria}>
          <div className="mb-summary-inner">
            <div className="mb-summary-prices">
              {totals.ready ? (
                <>
                  <p className="mb-summary-pp">
                    {experience && piece && <span className="mb-summary-full">{c.optionFullLabel} · </span>}
                    <strong>{price(totals.perPerson)}</strong> <span>/ {c.perPerson}</span>
                    {totals.savings > 0 && (
                      <s className="mb-summary-was">{price(totals.separate)}</s>
                    )}
                  </p>
                  <p className="mb-summary-total">
                    {format(guests >= 4 ? c.groupTotalPlus : c.groupTotal, { count: guests })}:{' '}
                    <strong>{price(totals.total)}</strong>
                    {gift && <span className="mb-summary-gift"> · {b.giftTag}</span>}
                  </p>
                </>
              ) : (
                <p className="mb-summary-pp">{b.choosePieceHint}</p>
              )}
              <p className="mb-summary-concept">{b.conceptNotice}</p>
            </div>
            <button
              type="button"
              className="btn btn-primary mb-request"
              disabled={!totals.ready}
              onClick={() => setRequested(true)}
            >
              {b.requestCta}
            </button>
          </div>
          {requested && (
            <p className="mb-requested mb-reveal" role="status">
              {b.requestedNote}
            </p>
          )}
        </div>
      )}
    </main>
  )
}

function SummaryRow({ label, value, extra, editLabel, onEdit, children }) {
  return (
    <div className="mb-summary-row mb-reveal">
      <div className="mb-summary-row-main">
        <span className="mb-summary-row-label">{label}</span>
        <span className="mb-summary-row-value">{value}</span>
        {extra && <span className="mb-summary-row-extra">{extra}</span>}
        {children}
      </div>
      <button type="button" className="mb-edit" onClick={onEdit}>
        {editLabel}
      </button>
    </div>
  )
}

function GuestStepper({ guests, setGuests, b }) {
  return (
    <div className="mb-stepper" role="group" aria-label={b.guestsTitle}>
      <button
        type="button"
        className="mb-stepper-btn"
        aria-label={b.fewerGuests}
        disabled={guests <= 1}
        onClick={() => setGuests((g) => Math.max(1, g - 1))}
      >
        −
      </button>
      <output className="mb-stepper-value" aria-live="polite">
        {guests}
      </output>
      <button
        type="button"
        className="mb-stepper-btn"
        aria-label={b.moreGuests}
        disabled={guests >= MAX_GUESTS}
        onClick={() => setGuests((g) => Math.min(MAX_GUESTS, g + 1))}
      >
        +
      </button>
    </div>
  )
}
