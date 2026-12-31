import { PatternStrip, useDPatternSystem } from './DPattern'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useI18n } from './i18n'
import { Photo, Reveal } from './ui'
import RioIcon from './RioIcons'
import { useHomepageParallax } from './parallax'
import InspirationModal from './InspirationModal'
import Moments from './Moments'
import MomentsClassic from './MomentsClassic'
import { useVersion, isBeachVersion, isDVersion } from './version'
import BeachesHome from './BeachesHome'
import { RioCrestSeal } from './BrandMarks'
import DesignerVisit from './DesignerVisit'
import BeachPanorama from './BeachPanorama'
import { setChosenBeach } from './beachMemory'
import BeachStory from './BeachStory'
import BeachFaq from './BeachFaq'
import LookbookHero from './LookbookHero'
import GBrandHero from './GBrandHero'
import { GHomeSections, GComingToRio } from './GPages'
import { WornGallery } from './DSocial'

export default function Home() {
  useDPatternSystem()
  const { t } = useI18n()
  const version = useVersion()
  useHomepageParallax()
  const [inspirationId, setInspirationId] = useState(null)
  const inspirationReturnRef = useRef(null)
  const openInspiration = useCallback((id, trigger) => {
    inspirationReturnRef.current = trigger
    setInspirationId(id)
  }, [])
  const closeInspiration = useCallback(() => setInspirationId(null), [])
  useEffect(() => {
    const onOpen = (e) => {
      const d = e.detail || {}
      if (d.trigger) inspirationReturnRef.current = d.trigger
      if (d.printId) setInspirationId(d.printId)
    }
    window.addEventListener('raffas-open-inspiration', onOpen)
    return () => window.removeEventListener('raffas-open-inspiration', onOpen)
  }, [])
  const isC = isBeachVersion(version)
  const h = isC
    ? {
        ...t.home,
        hero: { ...t.home.hero, ...t.home.beaches.hero },
        marquee: t.home.beaches.marquee,
        howItWorks: { ...t.home.howItWorks, ...t.home.beaches.howItWorks },
        designer: { ...t.home.designer, ...(t.home.beaches.designer || {}) },
      }
    : t.home

  useEffect(() => {
    document.title = isC && t.home.beaches.metaTitle ? t.home.beaches.metaTitle : t.meta.homeTitle
  }, [t.meta.homeTitle, isC, t.home.beaches.metaTitle])

  return (
    <main className="home-rio">
      {/* Hero — brand promise (version C: the beach panorama) */}
      {version === 'g' ? (
        <GBrandHero />
      ) : version === 'f' ? (
        <LookbookHero onSeePrint={(printId) => setInspirationId(printId)} />
      ) : isC ? (
        <BeachPanorama variant="hero" onActiveChange={setChosenBeach} onPick={setChosenBeach} />
      ) : (
        <section className="hero" id="top" aria-label={h.hero.ariaLabel}>
          <div className="hero-media">
            <Photo
              name="hero-ipanema"
              alt="Ipanema Beach at midday, seen from the rocks of Arpoador: turquoise water, white sand, and Dois Irmãos under a clear blue sky."
              className="hero-image"
              sizes="100vw"
              widths={[800, 1400, 2000]}
              eager
              objectPos="center 58%"
            />
          </div>
          <div className="hero-content">
            <div className="hero-copy hero-enter">
              <p className="eyebrow">
                <RioIcon name="calcadao" className="rio-icon-eyebrow" />
                {h.hero.eyebrow}
              </p>
              <h1>
                {h.hero.titleLine1}
                <span>{h.hero.titleLine2}</span>
              </h1>
              <p className="hero-made-in-rio">{h.hero.madeInRioLine}</p>
            </div>
            <div className="hero-side hero-enter">
              <p className="hero-lede">{h.hero.lede}</p>
              <div className="hero-actions">
                <a className="btn btn-primary" href="#momentos">
                  {isC ? h.hero.ctaBeaches : h.hero.ctaMoments}
                </a>
                <a className="btn btn-outline" href="#/design">
                  {h.hero.ctaDesign}
                </a>
              </div>
            </div>
          </div>
        </section>

      )}

      {!isC && <div className="marquee marquee-calcadao" aria-hidden="true">
        <div className="marquee-track">
          {Array.from({ length: 2 }, (_, loop) => (
            <p className="marquee-group" key={loop}>
              {h.marquee.map((item, idx) => (
                <span key={`${loop}-${idx}`}>{item}</span>
              ))}
            </p>
          ))}
        </div>
      </div>}

      {/* The three Rio moments (version C: the story comes first, the beach grid follows Meet Raffa) */}
      {isDVersion(version) && <PatternStrip print="calcadao" dir={1} />}
      {version === 'g' && <GHomeSections />}
      {isC ? (
        version === 'g' ? null : <BeachStory />
      ) : version === 'b' ? (
        <Moments />
      ) : (
        <MomentsClassic onOpenInspiration={openInspiration} />
      )}

      {/* How it works + Designer comes to you fitting */}
      {isC ? null : (
      <section className="how-moments" id="como-funciona" aria-labelledby="how-title">
        <div className="how-moments-inner">
          <div className="section-intro">
            <Reveal as="p" className="eyebrow">
              <RioIcon name="doisirmaos" className="rio-icon-eyebrow" />
              {h.howItWorks.eyebrow}
            </Reveal>
            <Reveal as="h2" className="headline-pair" delay={60} id="how-title">
              {h.howItWorks.titleLine1}
              <em>{h.howItWorks.titleLine2}</em>
            </Reveal>
            <Reveal as="p" className="intro-note" delay={110}>
              {h.howItWorks.lede}
            </Reveal>
          </div>

          <ol className="how-moments-steps">
            {h.howItWorks.steps.map((step, idx) => (
              <Reveal as="li" className="how-moments-step" delay={idx * 60} key={step.title}>
                <span className="how-step-num" aria-hidden="true">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </Reveal>
            ))}
          </ol>

          <div className="how-fitting-grid" id="visite">
            <div>
              <DesignerVisit />
            </div>
            <Reveal className="how-fitting-media" delay={100}>
              <Photo
                name="fitting-hands"
                alt={h.howItWorks.fittingPhotoAlt}
                sizes="(min-width: 960px) 44vw, 100vw"
                widths={[800, 1400]}
                objectPos="center 45%"
              />
              <p className="media-caption">{h.howItWorks.fittingPhotoCaption}</p>
              <dl className="visit-facts" style={{ marginTop: '1.25rem' }}>
                <div>
                  <dt>{h.visit.facts.whereLabel}</dt>
                  <dd>{h.visit.facts.whereChosen || 'A Rio location you choose'}</dd>
                </div>
                <div>
                  <dt>{h.visit.facts.languagesLabel}</dt>
                  <dd>{h.visit.facts.languagesValue}</dd>
                </div>
                <div>
                  <dt>{h.visit.facts.takeHomeLabel}</dt>
                  <dd>{h.visit.facts.takeHomeValue}</dd>
                </div>
              </dl>
            </Reveal>
          </div>
        </div>
      </section>
      )}

      {/* Meet Raffa (version C: short, photo plus a few lines) */}
      {isC ? (
        <section className="founder founder-rio founder-short" id="raffa">
          <div className="founder-grid founder-grid-text">
            <Reveal className="founder-media founder-portrait founder-portrait-rio">
              <Photo
                name="raffa-designer"
                alt="A woman seen from behind, wearing a pink bikini and a cream canga, standing on a wooden pier and looking toward Sugarloaf Mountain in Rio de Janeiro."
                sizes="(min-width: 900px) 30vw, 80vw"
                widths={[800, 1400]}
                objectPos="center 28%"
              />
            </Reveal>
            <div className="founder-copy">
              <Reveal as="p" className="eyebrow">
                <RioCrestSeal className="founder-seal" />
                {h.designer.eyebrow}
              </Reveal>
              <Reveal as="h2" className="headline-pair" delay={80}>
                Raffaela &#8220;Raffa&#8221; Sanches
                <em>{h.designer.role}</em>
              </Reveal>
              <Reveal as="div" className="founder-body" delay={140}>
                <p>{h.designer.bio1}</p>
                <p>{h.designer.shortBio || h.designer.bio2}</p>
                <p className="founder-made-in-rio">{h.designer.madeInRioNote}</p>
              </Reveal>
            </div>
          </div>
        </section>
      ) : (
      <section className="founder founder-rio" id="raffa">
        <div className="founder-grid founder-grid-text">
          <Reveal className="founder-media founder-portrait founder-portrait-rio">
            <Photo
              name="raffa-designer"
              alt="A woman seen from behind, wearing a pink bikini and a cream canga, standing on a wooden pier and looking toward Sugarloaf Mountain in Rio de Janeiro."
              sizes="(min-width: 900px) 36vw, 88vw"
              widths={[800, 1400]}
              objectPos="center 28%"
            />
            <p className="media-caption">Recreio dos Bandeirantes, Rio de Janeiro.</p>
          </Reveal>
          <div className="founder-copy">
            <Reveal as="p" className="eyebrow">
              <RioCrestSeal className="founder-seal" />
              {h.designer.eyebrow}
            </Reveal>
            <Reveal as="h2" className="headline-pair" delay={80}>
              Raffaela &#8220;Raffa&#8221; Sanches
              <em>{h.designer.role}</em>
            </Reveal>
            <Reveal as="div" className="founder-body" delay={140}>
              <p>{h.designer.bio1}</p>
              <p>{h.designer.bio2}</p>
              <p>{h.designer.bio3}</p>
              <p className="founder-made-in-rio">{h.designer.madeInRioNote}</p>
            </Reveal>
          </div>
        </div>
      </section>

      )}

      {isDVersion(version) && <PatternStrip print="arpoador" dir={1} />}
      {isC && version !== 'g' && <BeachesHome />}
      {version === 'g' && <GComingToRio />}
      {version === 'g' && <WornGallery />}
      {isC && <BeachFaq />}
      {isDVersion(version) && <PatternStrip print="calcadao" dir={-1} />}

      {/* Rio Color Palette Bar crowning the footer */}
      <div className="rio-footer-ribbon" aria-hidden="true">
        <span style={{ background: '#2F7F95' }} />
        <span style={{ background: '#c0664a' }} />
        <span style={{ background: '#265C42' }} />
        <span style={{ background: '#5FA648' }} />
        <span style={{ background: '#D96B52' }} />
        <span style={{ background: '#DECBA8' }} />
      </div>
      <InspirationModal printId={inspirationId} onClose={closeInspiration} returnFocusRef={inspirationReturnRef} />
    </main>
  )
}
