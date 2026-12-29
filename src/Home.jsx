import { useCallback, useEffect, useRef, useState } from 'react'
import { stepLinks, colorways, rioImages } from './data'
import { piecePrices, beachSets, formatPrice } from './pricing'
import { prints } from './stepperData'
import { productById, beachSets as contentSets } from './content'
import { useI18n, format } from './i18n'
import { Photo, Reveal, Pt } from './ui'
import RioIcon from './RioIcons'
import { useHomepageParallax } from './parallax'
import InspirationModal, { InspirationButton, InspirationCorner } from './InspirationModal'
import DesignerVisit from './DesignerVisit'
import BeachDay from './BeachDay'
import RioNights from './RioNights'

const rioPrints = prints.filter((p) => p.image)

export default function Home() {
  const { t, lang } = useI18n()
  const price = (v) => formatPrice(v, lang)
  useHomepageParallax()
  const [inspirationId, setInspirationId] = useState(null)
  const inspirationReturnRef = useRef(null)
  const openInspiration = useCallback((id, trigger) => {
    inspirationReturnRef.current = trigger
    setInspirationId(id)
  }, [])
  const closeInspiration = useCallback(() => setInspirationId(null), [])
  const h = t.home

  useEffect(() => {
    document.title = t.meta.homeTitle
  }, [t.meta.homeTitle])

  return (
    <main className="home-rio">
      {/* Hero */}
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
          <p className="hero-badge">
            <span className="hero-badge-dot" aria-hidden="true" />
            {h.hero.badge}
          </p>
        </div>
        <div className="hero-content">
          <div className="hero-copy">
            <p className="eyebrow"><RioIcon name="calcadao" className="rio-icon-eyebrow" />{h.hero.eyebrow}</p>
            <h1>
              {h.hero.titleLine1}
              <span>{h.hero.titleLine2}</span>
            </h1>
            <p className="hero-made-in-rio">{h.hero.madeInRioLine}</p>
          </div>
          <div className="hero-side">
            <p className="hero-lede">{h.hero.lede}</p>
            <div className="hero-actions">
              <a className="btn btn-primary" href="#/design">
                {h.hero.ctaDesign}
              </a>
              <a className="btn btn-outline" href="#design">
                {h.hero.ctaPieces}
              </a>
              <a className="discover" href="#visite">
                {h.hero.ctaFitting}
                <span className="discover-line" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <div className="marquee marquee-calcadao" aria-hidden="true">
        <div className="marquee-track">
          {Array.from({ length: 2 }, (_, loop) => (
            <p className="marquee-group" key={loop}>
              {h.marquee.map((item, idx) => (
                <span key={`${loop}-${idx}`}>{item}</span>
              ))}
            </p>
          ))}
        </div>
      </div>

      {/* What you can design — first stop after the hero */}
      <section className="design design-rio" id="design">
        <div className="section-intro">
          <Reveal as="p" className="eyebrow">
            <RioIcon name="canga" className="rio-icon-eyebrow" />
            {h.pieces.eyebrow}
          </Reveal>
          <Reveal as="h2" className="headline-pair" delay={80}>
            {h.pieces.titleLine1}
            <em>{h.pieces.titleLine2}</em>
          </Reveal>
        </div>

        <div className="design-cards design-cards-four">
          <Reveal as="a" href="#/design?piece=bikini" className="design-card design-card-link">
            <div className="design-media design-media-pair">
              <Photo
                name={productById.bikini.homeImages[0].photo}
                alt={productById.bikini.homeImages[0].alt}
                sizes="(min-width: 900px) 24vw, 60vw"
                widths={[800, 1400]}
              />
              <Photo
                name={productById.bikini.homeImages[1].photo}
                alt={productById.bikini.homeImages[1].alt}
                sizes="(min-width: 900px) 16vw, 40vw"
                widths={[800, 1400]}
              />
            </div>
            <div className="design-card-body">
              <p className="design-kicker"><RioIcon name="sea" className="rio-icon-kicker" />{h.pieces.forHer}</p>
              <h3><Pt>{productById.bikini.name}</Pt></h3>
              <dl className="design-specs">
                <div>
                  <dt>{h.pieces.cutLabel}</dt>
                  <dd>{h.pieces.cards.bikini.cut}</dd>
                </div>
                <div>
                  <dt>{h.pieces.customizeLabel}</dt>
                  <dd>{h.pieces.cards.bikini.customize}</dd>
                </div>
              </dl>
              <p className="design-card-price">
                <span className="design-card-price-label">{h.pieces.conceptPriceLabel}</span>
                <span className="design-card-price-value">{price(piecePrices.bikini)}</span>
              </p>
              <span className="design-card-cta">{h.pieces.cardCta}</span>
            </div>
          </Reveal>

          <Reveal as="a" href="#/design?piece=sunga" className="design-card design-card-link" delay={80}>
            <div className="design-media design-media-pair">
              <Photo
                name={productById.sunga.homeImages[0].photo}
                alt={productById.sunga.homeImages[0].alt}
                sizes="(min-width: 900px) 24vw, 60vw"
                widths={[800, 1400]}
                objectPos="center 40%"
              />
              <Photo
                name={productById.sunga.homeImages[1].photo}
                alt={productById.sunga.homeImages[1].alt}
                sizes="(min-width: 900px) 16vw, 40vw"
                widths={[800, 1400]}
                objectPos="center 45%"
              />
            </div>
            <div className="design-card-body">
              <p className="design-kicker"><RioIcon name="doisirmaos" className="rio-icon-kicker" />{h.pieces.forHim}</p>
              <h3><Pt>{productById.sunga.name}</Pt></h3>
              <dl className="design-specs">
                <div>
                  <dt>{h.pieces.cutLabel}</dt>
                  <dd>{h.pieces.cards.sunga.cut}</dd>
                </div>
                <div>
                  <dt>{h.pieces.customizeLabel}</dt>
                  <dd>{h.pieces.cards.sunga.customize}</dd>
                </div>
              </dl>
              <p className="design-card-price">
                <span className="design-card-price-label">{h.pieces.conceptPriceLabel}</span>
                <span className="design-card-price-value">{price(piecePrices.sunga)}</span>
              </p>
              <span className="design-card-cta">{h.pieces.cardCta}</span>
            </div>
          </Reveal>

          <Reveal as="a" href="#/design?piece=shorts" className="design-card design-card-link" delay={140}>
            <div className="design-media">
              <Photo
                name={productById.shorts.homeImages[0].photo}
                alt={productById.shorts.homeImages[0].alt}
                sizes="(min-width: 900px) 25vw, 90vw"
                widths={[800, 1400]}
              />
            </div>
            <div className="design-card-body">
              <p className="design-kicker"><RioIcon name="palm" className="rio-icon-kicker" />{h.pieces.forHim}</p>
              <h3><Pt>{productById.shorts.name}</Pt></h3>
              <dl className="design-specs">
                <div>
                  <dt>{h.pieces.cutLabel}</dt>
                  <dd>{h.pieces.cards.shorts.cut}</dd>
                </div>
                <div>
                  <dt>{h.pieces.customizeLabel}</dt>
                  <dd>{h.pieces.cards.shorts.customize}</dd>
                </div>
              </dl>
              <p className="design-card-price">
                <span className="design-card-price-label">{h.pieces.conceptPriceLabel}</span>
                <span className="design-card-price-value">{price(piecePrices.shorts)}</span>
              </p>
              <span className="design-card-cta">{h.pieces.cardCta}</span>
            </div>
          </Reveal>

          <Reveal as="a" href="#/design?piece=canga" className="design-card design-card-link" delay={200}>
            <div className="design-media design-media-canga">
              <img
                src="./patterns/arpoador.webp"
                alt="Arpoador Rio sunset and beach umbrellas pattern on a beach canga"
                className="canga-card-bg"
                loading="lazy"
              />
              <img
                src="./customizer/canga-base.webp"
                alt="Classic Rio beach canga towel"
                className="canga-card-fg"
                loading="lazy"
              />
            </div>
            <div className="design-card-body">
              <p className="design-kicker"><RioIcon name="canga" className="rio-icon-kicker" />{h.pieces.forSand}</p>
              <h3><Pt>{productById.canga.name}</Pt></h3>
              <dl className="design-specs">
                <div>
                  <dt>{h.pieces.oneSizeLabel}</dt>
                  <dd>{h.pieces.cards.canga.cut}</dd>
                </div>
                <div>
                  <dt>{h.pieces.customizeLabel}</dt>
                  <dd>{h.pieces.cards.canga.customize}</dd>
                </div>
              </dl>
              <p className="design-card-price">
                <span className="design-card-price-label">{h.pieces.conceptPriceLabel}</span>
                <span className="design-card-price-value">{price(piecePrices.canga)}</span>
              </p>
              <span className="design-card-cta">{h.pieces.cardCta}</span>
            </div>
          </Reveal>
        </div>

        <Reveal className="design-online design-online-rio">
          <div>
            <p className="design-online-eyebrow">{h.pieces.onlineEyebrow}</p>
            <p>{h.pieces.onlineText}</p>
          </div>
          <a className="btn btn-primary" href="#/design">{h.pieces.onlineCta}</a>
        </Reveal>

        <div className="attributes">
          <Reveal as="p" className="attributes-title">
            {h.pieces.attributesTitle}
          </Reveal>
          <ul className="attributes-grid">
            {h.pieces.attributes.map((a, i) => (
              <Reveal as="li" className="attribute" delay={i * 50} key={a.title}>
                <p className="attribute-pt">{a.title}</p>
                <p className="attribute-text">{a.text}</p>
              </Reveal>
            ))}
          </ul>
          <Reveal as="p" className="design-note">
            {h.pieces.designNote}
          </Reveal>
        </div>
      </section>


      {/* Beach sets — concept pricing */}
      <section className="beach-sets" id="conjuntos" aria-labelledby="beach-sets-title">
        <div className="section-intro">
          <Reveal as="p" className="eyebrow">
            <RioIcon name="umbrella" className="rio-icon-eyebrow" />
            {h.packages.eyebrow}
          </Reveal>
          <Reveal as="h2" className="headline-pair" delay={80} id="beach-sets-title">
            {h.packages.titleLine1}
            <em>{h.packages.titleLine2}</em>
          </Reveal>
          <Reveal as="p" className="beach-sets-lede" delay={120}>
            {h.packages.lede}
          </Reveal>
        </div>
        <ul className="beach-sets-grid">
          {beachSets.map((set, i) => (
            <Reveal as="li" className="beach-set" delay={i * 60} key={set.id}>
              <RioIcon name="umbrella" className="rio-icon-set" />
              <h3 lang="pt-BR">{set.pieces.join(' + ')}</h3>
              <dl className="beach-set-prices">
                <div className="beach-set-separate">
                  <dt>{h.packages.separately}</dt>
                  <dd><s>{price(set.separate)}</s></dd>
                </div>
                <div className="beach-set-price">
                  <dt>{h.packages.setPrice}</dt>
                  <dd>{price(set.set)}</dd>
                </div>
              </dl>
              <p className="beach-set-save">{format(h.packages.save, { amount: price(set.save) })}</p>
            </Reveal>
          ))}
        </ul>
        <Reveal className="beach-sets-foot">
          <p className="beach-sets-note">{h.packages.note}</p>
          <a className="btn btn-primary" href="#/design">{h.packages.cta}</a>
        </Reveal>
      </section>

      {/* Arpoador sunset pattern band */}
      <div className="rio-divider rio-divider-arpoador" aria-hidden="true" />

      {/* How it works */}
      <section className="steps steps-rio" id="como-funciona">
        <div className="section-intro">
          <Reveal as="p" className="eyebrow">
            <RioIcon name="bondinho" className="rio-icon-eyebrow" />
            {h.steps.eyebrow}
          </Reveal>
          <Reveal as="h2" className="headline-pair" delay={80}>
            {h.steps.titleLine1}
            <em>{h.steps.titleLine2}</em>
          </Reveal>
        </div>
        <ol className="steps-list">
          {stepLinks.map((step, i) => {
            const item = h.steps.items[i]
            return (
              <Reveal
                as="li"
                className="step step-linked"
                delay={i * 70}
                key={step.n}
                style={{ '--step-accent': step.accent }}
              >
                <a className="step-link" href={step.href}>
                  <span className="step-n" aria-hidden="true">
                    {step.n}
                    <RioIcon name={['canga', 'calcadao', 'umbrella'][i]} className="rio-icon-step" />
                  </span>
                  <h3 className="step-title">{item.title}</h3>
                  <p className="step-text">{item.text}</p>
                  <span className="step-cta">{item.cta}</span>
                </a>
              </Reveal>
            )
          })}
        </ol>
        <Reveal as="p" className="steps-note">
          <strong>{h.steps.tipLabel}</strong> {h.steps.tipText}
        </Reveal>
      </section>

      {/* Calçadão mosaic divider */}
      <div className="rio-divider rio-divider-calcadao" aria-hidden="true" />

      {/* Rio Print Library — brand centerpiece */}
      <section className="rio-prints-band" id="estampas">
        <div className="rio-prints-inner">
          <div className="section-intro rio-prints-intro">
            <Reveal as="p" className="eyebrow">
              <RioIcon name="calcadao" className="rio-icon-eyebrow" />
              {h.prints.eyebrow}
            </Reveal>
            <Reveal as="h2" className="headline-pair" delay={60}>
              {h.prints.titleLine1}
              <em>{h.prints.titleLine2}</em>
            </Reveal>
            <Reveal as="p" className="rio-prints-lede" delay={120}>
              {h.prints.lede}
            </Reveal>
          </div>

          <div className="rio-print-showcase">
            {rioPrints.map((p, i) => {
              const meta = h.prints.printMeta[p.id]
              return (
                <Reveal
                  as="article"
                  className="rio-print-tile"
                  delay={i * 45}
                  key={p.id}
                  style={{ '--tile-accent': p.accent }}
                >
                  <a className="rio-print-tile-link" href={`#/design?print=${p.id}`} aria-label={`${p.pt} — ${meta.subtitle}`} />
                  <div className="rio-print-tile-art">
                    <img src={p.image} alt={`${p.pt} — ${meta.subtitle}`} loading="lazy" />
                    <InspirationCorner printId={p.id} onOpen={openInspiration} />
                    <span className="rio-print-tile-cta">{h.prints.tileCta}</span>
                  </div>
                  <div className="rio-print-tile-body">
                    <div className="rio-print-tile-head">
                      <span className="rio-print-dot" style={{ background: p.accent }} aria-hidden="true" />
                      <strong lang="pt-BR">{p.pt}</strong>
                    </div>
                    <span className="rio-print-tile-en">{meta.subtitle}</span>
                    <p>{meta.story}</p>
                    <InspirationButton printId={p.id} onOpen={openInspiration} />
                  </div>
                </Reveal>
              )
            })}
          </div>

          <Reveal className="rio-palette-strip" delay={120}>
            <div className="rio-palette-copy">
              <p className="swatches-label">{h.prints.paletteLabel}</p>
              <p className="rio-palette-hint">{h.prints.paletteHint}</p>
            </div>
            <ul className="rio-palette-chips">
              {colorways.map((c) => (
                <li key={c.id} className="rio-palette-chip">
                  <span className="rio-palette-dot" style={{ background: c.hex }} aria-hidden="true" />
                  <span>{h.prints.colorways[c.id]}</span>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* The Experience */}
      <section className="intro" id="experiencia">
        <div className="intro-grid">
          <Reveal as="p" className="eyebrow">
            <RioIcon name="sea" className="rio-icon-eyebrow" />
            {h.experience.eyebrow}
          </Reveal>
          <div className="intro-body">
            <Reveal as="h2" className="headline-pair" delay={60}>
              {h.experience.titleLine1}
              <em>{h.experience.titleLine2}</em>
            </Reveal>
            <Reveal as="p" className="intro-lede" delay={120}>
              {h.experience.lede}
            </Reveal>
          </div>
        </div>
        <div className="process-strip">
          <Reveal as="figure" className="process-item">
            <Photo
              name="fabric-swatches"
              alt="Hands with warm brown skin resting on rolls of printed swimwear fabric, including the black-and-white Copacabana wave print, on a cream linen table."
              sizes="(min-width: 900px) 30vw, 80vw"
              widths={[800, 1400]}
            />
            <figcaption>{h.experience.process.choice}</figcaption>
          </Reveal>
          <Reveal as="figure" className="process-item" delay={80}>
            <Photo
              name="fitting-hands"
              alt="Hands with warm brown skin attaching a small gold ring to the strap of a terracotta bikini, beside an embroidered hoop and a dish of gold hardware."
              sizes="(min-width: 900px) 30vw, 80vw"
              widths={[800, 1400]}
              objectPos="center 40%"
            />
            <figcaption>{h.experience.process.details}</figcaption>
          </Reveal>
          <Reveal as="figure" className="process-item" delay={160}>
            <Photo
              name="sewing-hands"
              alt="Hands with warm brown skin hand-stitching a terracotta bikini on a wooden table, with Sugarloaf Mountain and the Rio bay through the window."
              sizes="(min-width: 900px) 30vw, 80vw"
              widths={[800, 1400]}
              objectPos="center 45%"
            />
            <figcaption>{h.experience.process.madeInRio}</figcaption>
          </Reveal>
        </div>
      </section>

      {/* Floresta da Tijuca divider */}
      <div className="rio-divider rio-divider-floresta" aria-hidden="true" />

      {/* Designer */}
      <section className="founder founder-rio" id="designer">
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
              <RioIcon name="palm" className="rio-icon-eyebrow" />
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

      {/* Rio */}
      <section className="rio rio-textured" id="rio">
        <div className="section-intro rio-intro">
          <Reveal as="p" className="eyebrow">
            <RioIcon name="paodeacucar" className="rio-icon-eyebrow" />
            Rio de Janeiro
          </Reveal>
          <Reveal as="h2" className="headline-pair" delay={80}>
            {h.rio.titleLine1}
            <em>{h.rio.titleLine2}</em>
          </Reveal>
          <Reveal as="p" className="intro-note" delay={140}>
            {h.rio.note}
          </Reveal>
        </div>
        <div className="rio-mosaic">
          {rioImages.map((item, index) => (
            <Reveal
              as="figure"
              className={`rio-item rio-${item.shape} ${item.image}`}
              delay={index * 50}
              key={item.image}
            >
              <Photo
                name={item.image}
                alt={item.alt}
                sizes={item.shape === 'wide' ? '(min-width: 900px) 66vw, 100vw' : '(min-width: 900px) 33vw, 100vw'}
                widths={item.shape === 'wide' ? [800, 1400, 2000] : [800, 1400]}
              />
              <figcaption>{item.captionKey ? h.rio[item.captionKey] : item.caption}</figcaption>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Praia divider before Visit */}
      <div className="rio-divider rio-divider-praia" aria-hidden="true" />

      {/* Optional fitting with Raffa */}
      <section className="visit visit-rio" id="visite">
        <div className="visit-grid">
          <div className="visit-copy">
            <Reveal as="p" className="eyebrow">
              <RioIcon name="doisirmaos" className="rio-icon-eyebrow" />
              {h.visit.eyebrow}
            </Reveal>
            <Reveal as="h2" className="headline-pair" delay={80}>
              {h.visit.titleLine1}
              <em>{h.visit.titleLine2}</em>
            </Reveal>
            <Reveal as="p" className="visit-lede" delay={140}>
              {h.visit.lede}
            </Reveal>

            <Reveal className="visit-ways" delay={180}>
              <div className="visit-way">
                <p className="pillar-label">{h.visit.notInRioTitle}</p>
                <p>{h.visit.notInRioText}</p>
              </div>
              <div className="visit-way">
                <p className="pillar-label">{h.visit.inRioTitle}</p>
                <p>{h.visit.inRioText}</p>
              </div>
            </Reveal>

            <Reveal delay={200}>
              <DesignerVisit />
            </Reveal>

            <Reveal as="dl" className="visit-facts" delay={220}>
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
              <div>
                <dt>{h.visit.facts.priceLabel}</dt>
                <dd>
                  {format(h.visit.facts.priceValue, { canga: price(piecePrices.canga), sunga: price(piecePrices.sunga), shorts: price(piecePrices.shorts), bikini: price(piecePrices.bikini), from: price(Math.min(...contentSets.map((s) => s.set))) })}{' '}
                  <a className="visit-price-link" href="#conjuntos">{h.visit.facts.priceLink}</a>
                </dd>
              </div>
            </Reveal>

            <Reveal className="visit-cta" delay={260}>
              <div className="visit-cta-row">
                <a className="btn btn-primary" href="#/design">
                  {h.visit.ctaDesign}
                </a>
                <span className="btn btn-disabled" role="link" aria-disabled="true">
                  {h.visit.ctaFittingSoon}
                </span>
              </div>
              <p className="visit-concept">{h.visit.conceptNote}</p>
            </Reveal>
          </div>
          <Reveal className="visit-media" delay={120}>
            <Photo
              name="story-ipanema"
              alt="Ipanema Beach on a clear sunny day, with colorful umbrellas, white sand, turquoise water, and Dois Irmãos in the distance."
              className="story-image"
              sizes="(min-width: 900px) 45vw, 100vw"
              widths={[800, 1400, 2000]}
              objectPos="center 42%"
            />
            <p className="media-caption">{h.visit.mediaCaption}</p>
          </Reveal>
        </div>
      </section>

      {/* PROPOSED: Beach day with a local (draft) */}
      <BeachDay />

      <RioNights onOpenInspiration={openInspiration} />

      {/* Rio Color Palette Bar crowning the footer */}
      <div className="rio-footer-ribbon" aria-hidden="true">
        <span style={{ background: '#2F7F95' }} />
        <span style={{ background: '#B86F55' }} />
        <span style={{ background: '#265C42' }} />
        <span style={{ background: '#5FA648' }} />
        <span style={{ background: '#D96B52' }} />
        <span style={{ background: '#DECBA8' }} />
      </div>
      <InspirationModal printId={inspirationId} onClose={closeInspiration} returnFocusRef={inspirationReturnRef} />
    </main>
  )
}
