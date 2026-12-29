import { Photo, Reveal } from './ui'
import RioIcon from './RioIcons'
import { moments } from './content'
import { formatPrice } from './pricing'
import { useI18n, format } from './i18n'
import './moments.css'

// The three Rio moments. Each moment is the product: a big photo card that opens
// that moment's builder (#/moment/<id>), where guests add the hosted experience,
// the made-to-measure piece, or both.
// Concept preview: proposed per-person prices only; checkout is not open.
export default function Moments() {
  const { t, lang } = useI18n()
  const c = t.home.moments

  return (
    <section className="moments" id="momentos" aria-labelledby="moments-title">
      <div className="moments-header moments-header-simple">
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
      </div>

      <div className="moment-photo-cards">
        {moments.map((moment, idx) => {
          const mc = c.items[moment.id]
          const fromBrl = Math.min(moment.experiencePerPersonBrl, moment.pieceFromBrl)
          return (
            <Reveal
              as="a"
              key={moment.id}
              href={`#/moment/${moment.id}`}
              className={`moment-photo-card${moment.featured ? ' is-featured' : ''}`}
              delay={idx * 80}
              aria-labelledby={`moment-card-title-${moment.id}`}
            >
              <div className="moment-photo-card-media">
                <Photo
                  name={moment.heroImage}
                  alt={mc.heroAlt}
                  sizes="(min-width: 960px) 31vw, 100vw"
                  widths={[800, 1400]}
                  objectPos={moment.id === 'beach' ? 'center 60%' : 'center 35%'}
                />
                <p className="moment-photo-card-meta">
                  <span className="moment-number">{moment.number}</span>
                  {moment.featured && <span className="moment-badge">{c.signatureBadge}</span>}
                  <span>{mc.place}</span>
                  <span aria-hidden="true">·</span>
                  <span>{format(c.duration, { hours: moment.durationHours })}</span>
                </p>
              </div>
              <div className="moment-photo-card-body">
                <h3 id={`moment-card-title-${moment.id}`} className="moment-photo-card-title">
                  {mc.title}
                </h3>
                <p className="moment-photo-card-hook">{mc.hook}</p>
                <p className="moment-photo-card-foot">
                  <span className="moment-photo-card-price">
                    <span className="moment-from">{c.fromLabel}</span> <strong>{formatPrice(fromBrl, lang)}</strong>
                    <span className="moment-per-person"> / {c.perPerson}</span>
                  </span>
                  <span className="moment-photo-card-cta">{c.builder.cardCta}</span>
                </p>
              </div>
            </Reveal>
          )
        })}
      </div>

      <p className="moments-concept-note">{c.conceptNote}</p>
    </section>
  )
}
