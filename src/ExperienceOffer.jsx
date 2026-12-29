import { Reveal } from './ui'
import { formatPrice } from './pricing'
import { useI18n } from './i18n'
import './experience-offer.css'

// Giftable local experience: a hosted beachwear class with a custom fitting.
// Concept prices, not approved. Draft only.
export const experiencePackages = [
  {
    id: 'gift-one',
    priceBrl: 780,
    guests: '1 guest',
  },
  {
    id: 'couples',
    priceBrl: 1390,
    guests: '2 guests',
  },
  {
    id: 'friends',
    priceBrl: 2480,
    guests: 'Up to 4 guests',
  },
]

export default function ExperienceOffer() {
  const { lang } = useI18n()
  const price = (n) => formatPrice(n, lang)
  return (
    <section className="experience-offer" id="experiencia-presente" aria-labelledby="experience-offer-title">
      <div className="experience-offer-intro">
        <Reveal as="p" className="eyebrow">A gift, and a local experience</Reveal>
        <Reveal as="h2" id="experience-offer-title" className="headline-pair" delay={60}>
          Give a custom Rio
          <em>beachwear experience.</em>
        </Reveal>
        <Reveal as="p" className="experience-offer-lede" delay={120}>
          A hosted class with a local Rio designer: choose the piece and the print, learn how a custom fit is made, and leave with beachwear fitted for the person who wears it. Buy it for yourself, or give it to someone else.
        </Reveal>
      </div>
      <div className="experience-offer-grid">
        <Reveal className="experience-offer-card">
          <p className="pillar-label">Gift for one</p>
          <h3>One guest</h3>
          <p>A private session: design the piece, try the fit, and take home one custom beachwear piece.</p>
          <p className="experience-offer-price">{price(780)}</p>
          <p className="experience-offer-note">Concept price, includes one piece</p>
        </Reveal>
        <Reveal className="experience-offer-card" delay={80}>
          <p className="pillar-label">Couples</p>
          <h3>Two guests</h3>
          <p>A shared session for two, each designing and fitting their own piece.</p>
          <p className="experience-offer-price">{price(1390)}</p>
          <p className="experience-offer-note">Concept price, includes two pieces</p>
        </Reveal>
        <Reveal className="experience-offer-card" delay={140}>
          <p className="pillar-label">Friends</p>
          <h3>Up to 4 guests</h3>
          <p>For a group in Rio who want this on the itinerary: one hosted class, a fitting for each guest, and a piece for each.</p>
          <p className="experience-offer-price">{price(2480)}</p>
          <p className="experience-offer-note">Concept price, includes up to four pieces</p>
        </Reveal>
      </div>
      <p className="experience-offer-foot">Concept site. This experience is not bookable yet.</p>
    </section>
  )
}
