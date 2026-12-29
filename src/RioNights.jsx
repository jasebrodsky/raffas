import { Photo, Reveal } from './ui'
import RioIcon from './RioIcons'
import { useI18n, format } from './i18n'
import { rioNights, prints, pick } from './content'
import { formatPrice } from './pricing'
import './rio-nights.css'

// Rio nights: two made-to-measure clothing capsules (each guest picks one piece, a dress or a shirt) matched to Rio prints
// + two all-inclusive hosted night experiences (sold separately or as full packages
// with in-hotel fitting & styling from Raffa).
// Editable prices and fair-price ranges live in src/content/rio-nights.json.

export default function RioNights({ onOpenInspiration }) {
  const { t, lang } = useI18n()
  const brl = (v) => formatPrice(v, 'pt')
  const c = t.home.rioNights
  const price = (brl) => formatPrice(brl, lang)

  return (
    <section className="rio-nights" id="noites-no-rio" aria-labelledby="rio-nights-title">
      <div className="rio-nights-header">
        <Reveal as="p" className="eyebrow">
          <RioIcon name="calcadao" className="rio-icon-eyebrow" />
          {c.eyebrow}
        </Reveal>
        <Reveal as="h2" className="headline-pair" delay={60} id="rio-nights-title">
          {c.title} <em>{c.titleEm}</em>
        </Reveal>
        <Reveal as="p" className="rio-nights-lede" delay={100}>
          {c.lede}
        </Reveal>
        <Reveal as="ul" className="rio-nights-ways" delay={140} aria-label={c.waysAria}>
          {c.ways.map((way) => (
            <li key={way}>{way}</li>
          ))}
        </Reveal>
      </div>

      <div className="rio-nights-chapters">
        {rioNights.map((night) => {
          const nc = c.nights[night.id]
          const printObj = prints.find((p) => p.id === night.printId)
          return (
            <article className="rio-night-chapter" key={night.id} aria-labelledby={`rio-night-${night.id}`}>
              <div className="rio-night-top">
                <div className="rio-night-meta">
                  <p className="pillar-label">{nc.place}</p>
                  <h3 id={`rio-night-${night.id}`}>{nc.title}</h3>
                  <p className="rio-night-schedule">
                    {nc.schedule} · {format(c.duration, { hours: night.durationHours })}
                  </p>
                  <p className="rio-night-summary">{nc.summary}</p>
                </div>
                {printObj && (
                  <button
                    type="button"
                    className="rio-night-print-pill"
                    onClick={(e) => onOpenInspiration?.(printObj.id, e.currentTarget)}
                  >
                    <img
                      src={printObj.img || printObj.patternImage || `./patterns/${printObj.id}.webp`}
                      alt=""
                      className="rio-night-print-swatch"
                      loading="lazy"
                    />
                    <span className="rio-night-print-text">
                      <span className="rio-night-print-kicker">{c.matchingPrint}</span>
                      <span className="rio-night-print-name">
                        {printObj.pt} · {pick(printObj.subtitle, lang) || printObj.en}
                      </span>
                    </span>
                  </button>
                )}
              </div>

              <div className="rio-night-media">
                <Reveal as="figure" className="rio-night-photo">
                  <Photo
                    name={night.lifestyleImage}
                    alt={nc.lifestyleAlt}
                    sizes="(min-width: 820px) 46vw, 100vw"
                    widths={[800, 1400, 2000]}
                    objectPos="center 35%"
                  />
                  <figcaption className="media-caption">{nc.lifestyleCaption}</figcaption>
                </Reveal>
                <Reveal as="figure" className="rio-night-photo" delay={70}>
                  <Photo
                    name={night.capsuleImage}
                    alt={nc.capsuleAlt}
                    sizes="(min-width: 820px) 46vw, 100vw"
                    widths={[800, 1400, 2000]}
                    objectPos="center 50%"
                  />
                  <figcaption className="media-caption">{nc.capsuleCaption}</figcaption>
                </Reveal>
              </div>

              <div className="rio-night-split">
                <Reveal className="rio-night-capsule">
                  <p className="pillar-label">{c.capsuleHeading}</p>
                  <h4>{nc.capsuleTitle}</h4>
                  <p className="rio-night-box-lede">{nc.capsuleLede}</p>
                  <ul className="rio-night-garments">
                    {night.capsule.map((item) => {
                      const gc = nc.garments[item.id]
                      return (
                        <li key={item.id}>
                          <div className="rio-night-garment-info">
                            <span className="rio-night-garment-name">{gc.name}</span>
                            <span className="rio-night-garment-detail">{gc.detail}</span>
                          </div>
                          <span className="rio-night-garment-price">{price(item.priceBrl)}</span>
                        </li>
                      )
                    })}
                  </ul>
                  <p className="rio-night-box-note">{c.soldSeparatelyNote}</p>
                </Reveal>

                <Reveal className="rio-night-experience" delay={70}>
                  <p className="pillar-label">{c.experienceHeading}</p>
                  <h4>{nc.experienceTitle}</h4>
                  <p className="rio-night-box-lede">{nc.experienceLede}</p>
                  <ul className="rio-night-highlights">
                    {nc.highlights.map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ul>
                  <div className="rio-night-fair-prices">
                    <p className="rio-night-fair-title">{c.realPricesLabel}</p>
                    <dl className="rio-night-fair-list">
                      {night.fairPrices.map((row) => (
                        <div key={row.id}>
                          <dt>{nc.fairPrices[row.id]}</dt>
                          <dd>
                            {row.lowBrl === 0 && row.highBrl === 0
                              ? c.freeEntry
                              : `${brl(row.lowBrl)}–${brl(row.highBrl)}`}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </Reveal>
              </div>

              <div className="rio-night-tiers-wrap">
                <p className="pillar-label">{c.tiersHeading}</p>
                <p className="rio-night-tiers-note">{c.packagePriceNote}</p>
                <ul className="rio-night-tiers">
                  {night.tiers.map((tier, idx) => {
                    const tc = c.tiers[tier.id]
                    return (
                      <Reveal as="li" className="rio-night-tier" delay={idx * 60} key={tier.id}>
                        <div className="rio-night-tier-head">
                          <p className="pillar-label">{tc.label}</p>
                          <h5>{tc.title}</h5>
                        </div>
                        <dl className="rio-night-tier-prices">
                          <div className="rio-night-price-row">
                            <dt>{c.nightOnlyLabel}</dt>
                            <dd>{price(tier.nightBrl)}</dd>
                          </div>
                          <div className="rio-night-price-row is-full">
                            <dt>
                              <span>{c.fullPackageLabel}</span>
                              <span className="rio-night-save">{c.saveBadge}</span>
                            </dt>
                            <dd className="rio-night-package-prices">
                              <span className="rio-night-package-from">
                                {format(c.fromPrice, { amount: price(tier.packageShirtsBrl) })}
                              </span>
                              <span className="rio-night-package-sub">{c.withShirtsLabel}</span>
                              <span className="rio-night-package-alt">
                                {format(c.withDressesLabel, { amount: price(tier.packageDressesBrl) })}
                              </span>
                            </dd>
                          </div>
                        </dl>
                        <p className="rio-night-tier-includes">{nc.tierIncludes[tier.id]}</p>
                      </Reveal>
                    )
                  })}
                </ul>
              </div>
            </article>
          )
        })}
      </div>

      <Reveal className="rio-nights-foot">
        <p>{c.fittingNote}</p>
        <p>{c.conceptNote}</p>
      </Reveal>
    </section>
  )
}
