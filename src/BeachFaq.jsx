import { Reveal } from './ui'
import { useI18n } from './i18n'
import { priceCopy } from './priceCopy'
import { useVersion } from './version'
import { d4 } from './d4copy'
import { formatPrice } from './pricing'
import { BOTTLE_BRL, ENGRAVE_BRL } from './d4Store'
import { format } from './i18n'

// Version C · short accordion FAQ.
export default function BeachFaq() {
  const { t, lang } = useI18n()
  const isD = useVersion() === 'd'
  const bc = d4(lang)
  const f0 = t.home.beaches.faq
  const f = f0 && isD ? { ...f0, items: [...f0.items, { id: 'bottle', q: bc.bottleFaqQ, a: format(bc.bottleFaqA, { bottle: formatPrice(BOTTLE_BRL, lang), engrave: formatPrice(ENGRAVE_BRL, lang) }) }] } : f0
  if (!f) return null
  return (
    <section className="beach-faq" id="faq" aria-labelledby="faq-title">
      <div className="beach-faq-inner">
        <div className="section-intro">
          <Reveal as="p" className="eyebrow">{f.eyebrow}</Reveal>
          <Reveal as="h2" className="headline-pair" delay={60} id="faq-title">
            {f.titleLine1}
            <em>{f.titleLine2}</em>
          </Reveal>
        </div>
        <div className="beach-faq-list">
          {f.items.map((it) => (
            <details className="beach-faq-item" key={it.id} id={'faq-' + it.id}>
              <summary>{it.q}</summary>
              <p>{priceCopy(it.a, lang)}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
