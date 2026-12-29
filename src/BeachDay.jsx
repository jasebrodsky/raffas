import { Reveal, Photo } from './ui'
import RioIcon from './RioIcons'
import { formatPrice } from './pricing'
import { beachDay, beachDayTiers, fairPriceGuide, pick } from './content'
import { useI18n, format } from './i18n'
import './beach-day.css'

// PROPOSED product (draft only): "Beach day with a local" / "Dia de praia com um local".
// Prices, tier prices and the fair-price guide live in src/content/beach-day.json.
// Concept preview: nothing here is bookable and checkout is not open.
export default function BeachDay() {
  const { t, lang } = useI18n()
  const c = t.home.beachDay
  const price = (v) => formatPrice(v, lang)
  // The fair-price guide always shows Brazilian reais: these are the prices on the sand,
  // and small BRL amounts would collapse into $1–$1 when converted.
  const brl = (v) => formatPrice(v, 'pt')
  const name = pick(beachDay.name, lang)

  return (
    <section className="beach-day" id="dia-de-praia" aria-labelledby="beach-day-title">
      <div className="beach-day-hero">
        <div className="beach-day-intro">
          <Reveal as="p" className="eyebrow">
            <RioIcon name="umbrella" className="rio-icon-eyebrow" />
            {c.eyebrow}
          </Reveal>
          <Reveal as="h2" className="headline-pair" delay={60} id="beach-day-title">
            {c.titleLine1}
            <em>{c.titleLine2}</em>
          </Reveal>
          <Reveal as="p" className="beach-day-name" delay={90}>
            <span lang={lang === 'pt' ? 'pt-BR' : undefined}>{name}</span>
            <span className="beach-day-duration">{format(c.duration, { hours: beachDay.durationHours })}</span>
          </Reveal>
          <Reveal as="p" className="beach-day-lede" delay={120}>
            {c.lede}
          </Reveal>
          <Reveal delay={160}>
            <a className="beach-day-bundle-link" href="#experiencia-presente">{c.bundleLink}</a>
          </Reveal>
        </div>
        <Reveal as="figure" className="beach-day-media" delay={100}>
          <Photo
            name="beach-day-chairs"
            alt={c.images.chairsAlt}
            sizes="(min-width: 960px) 52vw, 100vw"
            widths={[800, 1400, 2000]}
            objectPos="center 60%"
          />
          <figcaption className="media-caption">{c.images.chairsCaption}</figcaption>
        </Reveal>
      </div>

      <div className="beach-day-details">
        <Reveal className="beach-day-included">
          <h3>{c.includedTitle}</h3>
          <ol className="beach-day-steps">
            {c.included.map((item, i) => (
              <li key={item.title}>
                <span className="beach-day-step-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <p className="beach-day-step-title">{item.title}</p>
                  <p className="beach-day-step-text">{item.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </Reveal>

        <Reveal className="beach-day-guide" delay={80}>
          <h3>{c.guideTitle}</h3>
          <p className="beach-day-guide-lede">{c.guideLede}</p>
          <table className="beach-day-guide-table">
            <thead>
              <tr>
                <th scope="col">{c.guideItem}</th>
                <th scope="col">{c.guideRange}</th>
              </tr>
            </thead>
            <tbody>
              {fairPriceGuide.map((row) => (
                <tr key={row.id}>
                  <th scope="row">{pick(row.item, lang)}</th>
                  <td>{brl(row.lowBrl)}–{brl(row.highBrl)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="beach-day-guide-note">{c.guideNote}</p>
        </Reveal>
      </div>

      <div className="beach-day-photos">
        <Reveal as="figure" className="beach-day-photo">
          <Photo name="beach-day-host" alt={c.images.hostAlt} sizes="(min-width: 800px) 46vw, 100vw" widths={[800, 1400, 2000]} />
          <figcaption className="media-caption">{c.images.hostCaption}</figcaption>
        </Reveal>
        <Reveal as="figure" className="beach-day-photo" delay={80}>
          <Photo name="beach-day-food" alt={c.images.foodAlt} sizes="(min-width: 800px) 46vw, 100vw" widths={[800, 1400, 2000]} objectPos="center 55%" />
          <figcaption className="media-caption">{c.images.foodCaption}</figcaption>
        </Reveal>
      </div>

      <Reveal className="beach-day-spots">
        <h3>{c.spotsTitle}</h3>
        <ul>
          {c.spots.map((s) => (
            <li key={s.place}>
              <p className="pillar-label">{s.place}</p>
              <p>{s.text}</p>
            </li>
          ))}
        </ul>
      </Reveal>

      <div className="beach-day-pricing">
        <Reveal as="h3" className="beach-day-pricing-title">{c.tiersTitle}</Reveal>
        <div className="beach-day-options">
          <Reveal className="beach-day-option">
            <p className="pillar-label">{c.hostedLabel}</p>
            <p>{c.hostedText}</p>
          </Reveal>
          <Reveal className="beach-day-option" delay={60}>
            <p className="pillar-label">{c.allSetLabel}</p>
            <p>{c.allSetText}</p>
          </Reveal>
        </div>
        <ul className="beach-day-tiers">
          {beachDayTiers.map((tier, i) => {
            const copy = c.tiers[tier.id]
            return (
              <Reveal as="li" className="beach-day-tier" delay={i * 60} key={tier.id}>
                <p className="pillar-label">{copy.label}</p>
                <h4>{copy.title}</h4>
                <p className="beach-day-tier-text">{copy.text}</p>
                <dl className="beach-day-tier-prices">
                  <div>
                    <dt>{c.hostedLabel}</dt>
                    <dd>{price(tier.priceBrl)}</dd>
                  </div>
                  <div className="beach-day-tier-allset">
                    <dt>{c.allSetLabel}</dt>
                    <dd>{price(tier.allSetPriceBrl)}</dd>
                  </div>
                </dl>
                <p className="beach-day-tier-note">{c.conceptPrice}</p>
              </Reveal>
            )
          })}
        </ul>
        <Reveal className="beach-day-foot">
          <p>{c.costNote}</p>
          <p>{c.conceptNote}</p>
        </Reveal>
      </div>
    </section>
  )
}
