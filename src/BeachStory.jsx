import { Photo, Reveal } from './ui'
import RioIcon from './RioIcons'
import { useI18n } from './i18n'

// Version C · three-step story: Choose your beach -> Wear it -> Live it.
const STEPS = [
  { id: 'choose', photo: 'c-praia', insp: true, pos: '40% 45%' },
  { id: 'wear', photo: 'fitting-hands', pos: 'center 45%' },
  { id: 'live', photo: 'beach-day-chairs', pos: 'center 50%' },
]

export default function BeachStory() {
  const { t } = useI18n()
  const st = t.home.beaches.story
  if (!st) return null
  return (
    <section className="how-moments beach-story" id="como-funciona" aria-labelledby="how-title">
      <div className="how-moments-inner">
        <div className="section-intro">
          <Reveal as="p" className="eyebrow">
            <RioIcon name="doisirmaos" className="rio-icon-eyebrow" />
            {st.eyebrow}
          </Reveal>
          <Reveal as="h2" className="headline-pair" delay={60} id="how-title">
            {st.titleLine1}
            <em>{st.titleLine2}</em>
          </Reveal>
          <Reveal as="p" className="intro-note" delay={110}>
            {st.lede}
          </Reveal>
        </div>
        <ol className="beach-story-grid">
          {STEPS.map((s, i) => {
            const c = st.steps[s.id]
            return (
              <Reveal as="li" className="beach-story-step" delay={i * 80} key={s.id}>
                <div className="beach-story-media">
                  {s.insp ? (
                    <img src={'./inspiration/' + s.photo + '-800.webp'} srcSet={'./inspiration/' + s.photo + '-800.webp 800w, ./inspiration/' + s.photo + '-1400.webp 1400w'} sizes="(min-width: 900px) 30vw, 92vw" alt={c.alt} loading="lazy" style={{ objectPosition: s.pos }} />
                  ) : (
                    <Photo name={s.photo} alt={c.alt} sizes="(min-width: 900px) 30vw, 92vw" widths={[800, 1400]} objectPos={s.pos} />
                  )}
                  <span className="beach-story-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                </div>
                <h3>{c.title}</h3>
                <p>{c.text}</p>
                {c.cta && (
                  <a className="beach-story-link" href={s.id === 'choose' ? '#top' : '#/design'}>
                    {c.cta}
                  </a>
                )}
                {s.id === 'wear' && st.process && (
                  <details className="beach-process">
                    <summary>{st.process.summary}</summary>
                    <ol>
                      {st.process.steps.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ol>
                  </details>
                )}
              </Reveal>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
