import { useState } from 'react'
import { Photo, Reveal } from './ui'
import RioIcon from './RioIcons'
import { moments, fairPriceGuide, pick } from './content'
import { formatPrice } from './pricing'
import { useI18n, format } from './i18n'
import './moments.css'
import './moments-classic.css'

const GUEST_COUNTS = [1, 2, 3, 4]

// Version A: the live (0c46985) home moments section, with the three-column
// price cards per moment, guests selector, gift note and wizard deep links.
// The three Rio moments: moments are the main item.
// Inside each moment guests can buy the piece (made to measure in any Rio print,
// fitting included), the experience (all-inclusive day/night with a local),
// or the full moment (both, ~10% off).
// Concept preview: proposed per-person prices only; checkout is not open.
export default function MomentsClassic({ onOpenInspiration }) {
  const { t, lang } = useI18n()
  const c = { ...t.home.moments, ...t.home.moments.classic }
  const [guests, setGuests] = useState(2)
  const [giftingId, setGiftingId] = useState(null)

  const price = (brl) => formatPrice(brl, lang)
  const brl = (v) => formatPrice(v, 'pt')

  return (
    <section className="moments moments-classic" id="momentos" aria-labelledby="moments-title">
      <div className="moments-header">
        <div className="moments-header-copy">
          <Reveal as="p" className="eyebrow">
            <RioIcon name="calcadao" className="rio-icon-eyebrow" />
            {c.eyebrow}
          </Reveal>
          <Reveal as="h2" className="headline-pair" delay={60} id="moments-title">
            {c.titleLine1}
            <em>{c.titleLine2}</em>
          </Reveal>
          <Reveal as="p" className="moments-lede" delay={110}>
            {c.lede}
          </Reveal>
        </div>

        <Reveal className="moments-ways-card" delay={140}>
          <div className="moments-ways-list">
            <div className="moments-way-item">
              <p className="pillar-label">{c.wayPieceTitle}</p>
              <p>{c.wayPieceText}</p>
            </div>
            <div className="moments-way-item">
              <p className="pillar-label">{c.wayExpTitle}</p>
              <p>{c.wayExpText}</p>
            </div>
            <div className="moments-way-item">
              <p className="pillar-label">{c.wayFullTitle}</p>
              <p>{c.wayFullText}</p>
            </div>
          </div>

          <div className="moments-guests" role="group" aria-label={c.guestsAria}>
            <span className="moments-guests-label">{c.guestsLabel}</span>
            <div className="moments-guests-pills">
              {GUEST_COUNTS.map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`moments-guest-pill${guests === n ? ' is-active' : ''}`}
                  aria-pressed={guests === n}
                  onClick={() => setGuests(n)}
                >
                  {n === 4 ? '4+' : n}
                </button>
              ))}
            </div>
          </div>
        </Reveal>
      </div>

      <div className="moments-list">
        {moments.map((moment) => {
          const mc = c.items[moment.id]
          const isGiftOpen = giftingId === moment.id
          const altPiece = moment.pieces.length > 1 ? moment.pieces[moment.pieces.length - 1] : null
          const defaultPrint = moment.prints[0]
          const totalExp = moment.experiencePerPersonBrl * guests
          const totalFullFrom = moment.fullMomentFromBrl * guests

          return (
            <article
              key={moment.id}
              id={`momento-${moment.id}`}
              className={`moment-card${moment.featured ? ' is-featured' : ''}`}
              aria-labelledby={`moment-title-${moment.id}`}
            >
              <div className="moment-top">
                <div className="moment-meta">
                  <p className="moment-kicker">
                    <span className="moment-number">{moment.number}</span>
                    {moment.featured && <span className="moment-badge">{c.signatureBadge}</span>}
                    <span className="moment-place">{mc.place}</span>
                    <span className="moment-sep" aria-hidden="true">·</span>
                    <span className="moment-duration">{format(c.duration, { hours: moment.durationHours })}</span>
                  </p>
                  <h3 id={`moment-title-${moment.id}`} className="moment-title">
                    {mc.title}
                  </h3>
                  <p className="moment-summary">{mc.summary}</p>
                </div>

                <div className="moment-prints" aria-label={c.printsAria}>
                  <span className="moment-prints-label">
                    {defaultPrint
                      ? format(c.anyPrintNote, { print: defaultPrint.pt })
                      : c.matchingPrint}
                  </span>
                  <div className="moment-print-pills">
                    {moment.prints.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        className="moment-print-pill"
                        onClick={(e) => onOpenInspiration?.(p.id, e.currentTarget)}
                      >
                        <img
                          src={p.image}
                          alt=""
                          className="moment-print-swatch"
                          loading="lazy"
                        />
                        <span className="moment-print-text">
                          <span className="moment-print-name">{p.pt}</span>
                          <span className="moment-print-sub">{pick(p.subtitle, lang) || p.en}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="moment-media">
                <Reveal as="figure" className="moment-photo moment-photo-main">
                  <Photo
                    name={moment.heroImage}
                    alt={mc.heroAlt}
                    sizes="(min-width: 960px) 56vw, 100vw"
                    widths={[800, 1400, 2000]}
                    objectPos={moment.id === 'beach' ? 'center 60%' : 'center 35%'}
                  />
                  <figcaption className="media-caption">{mc.heroCaption}</figcaption>
                </Reveal>
                <Reveal as="figure" className="moment-photo moment-photo-side" delay={80}>
                  <Photo
                    name={moment.secondaryImage}
                    alt={mc.secondaryAlt}
                    sizes="(min-width: 960px) 34vw, 100vw"
                    widths={[800, 1400]}
                    objectPos="center 32%"
                  />
                  <figcaption className="media-caption">{mc.secondaryCaption}</figcaption>
                </Reveal>
              </div>

              <div className="moment-options moment-options-3">
                {/* Option 1: The piece */}
                <div className="moment-option">
                  <div className="moment-option-head">
                    <span className="moment-option-tag">{c.optionPieceLabel}</span>
                    <p className="moment-option-price">
                      <span className="moment-from">{c.fromLabel}</span>{' '}
                      <strong>{price(moment.pieceFromBrl)}</strong>
                    </p>
                  </div>
                  <p className="moment-option-desc">{mc.pieceDesc}</p>
                  <ul className="moment-piece-list">
                    {moment.pieces.map((pc) => (
                      <li key={pc.id}>
                        <span>{mc.pieceNames[pc.id]}</span>
                        <span className="moment-piece-price">{price(pc.priceBrl)}</span>
                      </li>
                    ))}
                    {moment.addon && (
                      <li className="moment-addon-row">
                        <span>{mc.addonLabel}</span>
                        <span className="moment-piece-price">+{price(moment.addon.priceBrl)}</span>
                      </li>
                    )}
                  </ul>
                  <p className="moment-option-footnote">{c.fittingIncludedNote}</p>
                </div>

                {/* Option 2: The experience */}
                <div className="moment-option">
                  <div className="moment-option-head">
                    <span className="moment-option-tag">{c.optionExpLabel}</span>
                    <p className="moment-option-price">
                      <strong>{price(moment.experiencePerPersonBrl)}</strong>
                      <span className="moment-per-person"> / {c.perPerson}</span>
                    </p>
                  </div>
                  <p className="moment-option-desc">{mc.expDesc}</p>
                  <ul className="moment-full-details">
                    {guests > 1 && (
                      <li className="moment-group-total">
                        <span>
                          {format(guests === 4 ? c.groupTotalPlus : c.groupTotal, { count: guests })}
                        </span>
                        <span className="moment-piece-price">{price(totalExp)}</span>
                      </li>
                    )}
                  </ul>
                  <p className="moment-option-footnote">{mc.hostCoversNote}</p>
                </div>

                {/* Option 3: The full moment */}
                <div className="moment-option is-full">
                  <div className="moment-option-head">
                    <span className="moment-option-tag">
                      {c.optionFullLabel}
                      <span className="moment-save-tag">{c.saveTenTag}</span>
                    </span>
                    <p className="moment-option-price">
                      <span className="moment-from">{c.fromLabel}</span>{' '}
                      <strong>{price(moment.fullMomentFromBrl)}</strong>
                      <span className="moment-per-person"> / {c.perPerson}</span>
                    </p>
                  </div>
                  <p className="moment-option-desc">{mc.fullDesc}</p>
                  <ul className="moment-full-details">
                    {altPiece && altPiece.fullMomentPerPersonBrl !== moment.fullMomentFromBrl && (
                      <li>
                        <span>
                          {format(c.withPieceLine, { piece: mc.pieceNames[altPiece.id] })}
                        </span>
                        <span className="moment-piece-price">
                          {price(altPiece.fullMomentPerPersonBrl)} / {c.perPerson}
                        </span>
                      </li>
                    )}
                    {guests > 1 && (
                      <li className="moment-group-total">
                        <span>
                          {format(guests === 4 ? c.groupTotalPlus : c.groupTotal, { count: guests })}
                        </span>
                        <span className="moment-piece-price">
                          {c.fromLabel} {price(totalFullFrom)}
                        </span>
                      </li>
                    )}
                  </ul>
                  <p className="moment-option-footnote">{c.fullSaveNote}</p>
                </div>
              </div>

              {moment.id === 'beach' && (
                <details className="moment-fair-guide">
                  <summary className="moment-fair-guide-summary">
                    <span>{c.fairGuideTitle}</span>
                    <span className="moment-fair-guide-hint">{c.fairGuideHint}</span>
                  </summary>
                  <div className="moment-fair-guide-body">
                    <p className="moment-fair-guide-lede">{c.fairGuideLede}</p>
                    <dl className="moment-fair-guide-grid">
                      {fairPriceGuide.map((row) => (
                        <div className="moment-fair-guide-row" key={row.id}>
                          <dt>{pick(row.item, lang)}</dt>
                          <dd>
                            {brl(row.lowBrl)}–{brl(row.highBrl)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </details>
              )}

              <div className="moment-actions">
                <a className="btn btn-primary" href={moment.designHref}>
                  {c.designCta}
                </a>
                <button
                  type="button"
                  className={`btn btn-outline moment-gift-btn${isGiftOpen ? ' is-open' : ''}`}
                  aria-expanded={isGiftOpen}
                  onClick={() => setGiftingId(isGiftOpen ? null : moment.id)}
                >
                  {c.giftCta}
                </button>
              </div>

              {isGiftOpen && (
                <div className="moment-gift-note" role="status">
                  <p>
                    <strong>{c.giftNoteTitle}</strong> {c.giftNoteBody}
                  </p>
                </div>
              )}
            </article>
          )
        })}
      </div>

      <p className="moments-concept-note">{c.conceptNote}</p>
    </section>
  )
}
