import { Reveal } from './ui'
import { formatPrice } from './pricing'
import { experiencePrice, experiencePackages, beachDayBundles } from './content'
import { useI18n, format } from './i18n'
import './experience-offer.css'

// Giftable local experience: a hosted beachwear class with a custom fitting.
// Concept prices, not approved. Draft only.
// Package prices come from src/content/experiences.json (editable in Pages CMS).
// PROPOSED add-on: "Fitting + beach day" bundles (src/content/beach-day.json).
export { experiencePackages }


export default function ExperienceOffer() {
  const { t, lang } = useI18n()
  const c = t.home.experienceOffer
  const price = (n) => formatPrice(n, lang)
  return (
    <section className="experience-offer" id="experiencia-presente" aria-labelledby="experience-offer-title">
      <div className="experience-offer-intro">
        <Reveal as="p" className="eyebrow">{c.eyebrow}</Reveal>
        <Reveal as="h2" id="experience-offer-title" className="headline-pair" delay={60}>
          {c.titleLine1}
          <em>{c.titleLine2}</em>
        </Reveal>
        <Reveal as="p" className="experience-offer-lede" delay={120}>
          {c.lede}
        </Reveal>
      </div>
      <div className="experience-offer-grid">
        {experiencePackages.map((pkg, i) => {
          const card = c.cards[pkg.id]
          return (
            <Reveal className="experience-offer-card" delay={i * 80} key={pkg.id}>
              <p className="pillar-label">{card.label}</p>
              <h3>{card.title}</h3>
              <p>{card.text}</p>
              <p className="experience-offer-price">{price(experiencePrice[pkg.id])}</p>
              <p className="experience-offer-note">{card.note}</p>
            </Reveal>
          )
        })}
      </div>

      <Reveal className="experience-bundle" delay={80}>
        <p className="pillar-label">{c.bundle.label}</p>
        <h3>{c.bundle.title}</h3>
        <p className="experience-bundle-lede">{c.bundle.lede}</p>
        <ul className="experience-bundle-grid">
          {beachDayBundles.map((b) => (
            <li className="experience-bundle-card" key={b.id}>
              <h4>
                {c.cards[b.id].label} + {c.bundle.shortName}
              </h4>
              <dl>
                <div className="experience-bundle-separate">
                  <dt>{c.bundle.separate}</dt>
                  <dd><s>{price(b.separate)}</s></dd>
                </div>
                <div className="experience-bundle-price">
                  <dt>{c.bundle.bundlePrice}</dt>
                  <dd>{price(b.bundle)}</dd>
                </div>
              </dl>
              <p className="experience-bundle-save">{format(c.bundle.save, { amount: price(b.save) })}</p>
            </li>
          ))}
        </ul>
        <p className="experience-bundle-note">{c.bundle.note}</p>
      </Reveal>

      <p className="experience-offer-foot">{c.foot}</p>
    </section>
  )
}
