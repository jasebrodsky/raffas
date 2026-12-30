import { Reveal } from './ui'
import { useI18n } from './i18n'
import { priceCopy } from './priceCopy'

// Version C · short accordion FAQ.
export default function BeachFaq() {
  const { t, lang } = useI18n()
  const f = t.home.beaches.faq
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
