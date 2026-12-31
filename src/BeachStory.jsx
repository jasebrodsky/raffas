import { Photo, Reveal } from './ui'
import RioIcon from './RioIcons'
import { useI18n } from './i18n'
import { useVersion, isDVersion } from './version'

// Version C · three-step story: Choose your beach -> Pick your style -> Experience it.
const LINKS = { choose: '#top', wear: '#/design', live: '#/design' }
const STEPS = [
  { id: 'choose', photo: 'c-praia', insp: true, pos: '40% 45%' },
  { id: 'wear', photo: 'fitting-hands', pos: 'center 45%' },
  { id: 'live', photo: 'beach-day-chairs', pos: 'center 50%' },
]

export default function BeachStory() {
  const { t } = useI18n()
  const st = t.home.beaches.story
  const version = useVersion()
  const links = isDVersion(version) ? { choose: '#momentos', wear: '#pecas', live: '#dia-de-praia' } : LINKS
  const scrollTo = (e, href) => {
    if (!isDVersion(version) || !href.startsWith('#') || href.startsWith('#/')) return
    const el = document.querySelector(href)
    if (!el) return
    e.preventDefault()
    const header = document.querySelector('.site-header')
    const offset = (header ? header.getBoundingClientRect().height : 0) + 12
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: Math.max(0, window.scrollY + el.getBoundingClientRect().top - offset), behavior: reduce ? 'auto' : 'smooth' })
  }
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
                  ) : isDVersion(version) && s.id === 'wear' ? (
                    <img src="./images/hiw-fabric-pattern-800.webp" srcSet="./images/hiw-fabric-pattern-800.webp 800w, ./images/hiw-fabric-pattern-1400.webp 1400w" sizes="(min-width: 900px) 30vw, 92vw" alt={c.alt} loading="lazy" style={{ objectPosition: 'center 45%' }} />
                  ) : (
                    <Photo name={s.photo} alt={c.alt} sizes="(min-width: 900px) 30vw, 92vw" widths={[800, 1400]} objectPos={s.pos} />
                  )}
                  <span className="beach-story-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                </div>
                <h3>{c.title}</h3>
                <p>{c.text}</p>
                <a className="beach-story-link" href={links[s.id]} onClick={(e) => scrollTo(e, links[s.id])}>
                  {c.cta}
                </a>
              </Reveal>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
