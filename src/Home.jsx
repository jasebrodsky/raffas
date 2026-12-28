import { steps, attributes, colorways, rioImages } from './data'
import { prints } from './stepperData'
import { Photo, Reveal, Pt } from './ui'

const rioPrints = prints.filter((p) => p.image)

export default function Home() {
  return (
    <main className="home-rio">
      {/* Hero */}
      <section className="hero" id="top" aria-label="Introduction">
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
            <Pt>Conceito</Pt> · Concept preview
          </p>
        </div>
        <div className="hero-content">
          <div className="hero-copy">
            <p className="eyebrow">
              <Pt>Raffa&#8217;s</Pt> · <Pt>Moda praia sob medida</Pt> · Rio de Janeiro
            </p>
            <h1>
              A custom beachwear
              <span>experience.</span>
            </h1>
            <p className="hero-pt" lang="pt-BR">Uma experiência de moda praia sob medida.</p>
          </div>
          <div className="hero-side">
            <p className="hero-lede">
              A custom beachwear experience with a local Rio designer, and a custom fitting for the best swimwear.
              Designing online is the easy way in: choose a bikini, sunga, swim shorts or canga, pick an
              original Rio print, and finish the accessories live.
              <span className="hero-lede-pt" lang="pt-BR">
                Uma experiência de moda praia sob medida, com uma designer carioca e uma prova personalizada
                para o melhor beachwear. Desenhar online é o jeito fácil de começar: escolha um biquíni,
                sunga, shorts de banho ou canga, uma estampa original do Rio, e finalize os acessórios ao vivo.
              </span>
            </p>
            <div className="hero-actions">
              <a className="btn btn-primary" href="#/design">
                <Pt>Desenhe o seu online</Pt> · Design yours online
              </a>
              <a className="btn btn-outline" href="#design">
                <Pt>Escolha sua peça</Pt> · Choose your piece
              </a>
              <a className="discover" href="#visite">
                <Pt>Prova com a Raffa</Pt> · Optional fitting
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
              <span lang="pt-BR">Biquínis, sungas &amp; cangas</span>
              <span lang="pt-BR">Feito no Rio</span>
              <span>Design yours online · Desenhe o seu online</span>
              <span lang="pt-BR">Estampas do Rio</span>
              <span lang="pt-BR">Não é souvenir. É origem.</span>
              <span>Custom embroidery · Made in Rio</span>
              <span lang="pt-BR">Faça o seu, com uma carioca</span>
              <span>Yours before you fly home</span>
            </p>
          ))}
        </div>
      </div>

      {/* What you can design — first stop after the hero */}
      <section className="design design-rio" id="design">
        <div className="section-intro">
          <Reveal as="p" className="eyebrow">
            <Pt>O que você desenha</Pt>
          </Reveal>
          <Reveal as="h2" className="headline-pair" delay={80}>
            Four signature Rio pieces,
            <em>styled by you.</em>
            <span className="headline-pt" lang="pt-BR">Quatro peças assinatura, com a sua cara.</span>
          </Reveal>
        </div>

        <div className="design-cards design-cards-four">
          <Reveal as="a" href="#/design?piece=bikini" className="design-card design-card-link">
            <div className="design-media design-media-pair">
              <Photo
                name="product-copacabana"
                alt="A woman seen from behind sits on driftwood in a terracotta bikini, looking out to a calm sea."
                sizes="(min-width: 900px) 24vw, 60vw"
                widths={[800, 1400]}
              />
              <Photo
                name="product-leblon-2"
                alt="An olive high-cut bikini brief, worn at the edge of the water."
                sizes="(min-width: 900px) 16vw, 40vw"
                widths={[800, 1400]}
              />
            </div>
            <div className="design-card-body">
              <p className="design-kicker"><Pt>Para ela</Pt> · For her</p>
              <h3><Pt>Biquíni</Pt></h3>
              <dl className="design-specs">
                <div>
                  <dt><Pt>Corte assinatura</Pt> · Cut</dt>
                  <dd>Classic Rio triangle top with tie-side Brazilian bottom.</dd>
                </div>
                <div>
                  <dt><Pt>Personalize</Pt></dt>
                  <dd>Rio print, hardware, tie ends &amp; optional embroidery · Sizes PP–GG.</dd>
                </div>
              </dl>
              <span className="design-card-cta">
                <Pt>Desenhar esta peça</Pt> · Design this piece →
              </span>
            </div>
          </Reveal>

          <Reveal as="a" href="#/design?piece=sunga" className="design-card design-card-link" delay={80}>
            <div className="design-media design-media-pair">
              <Photo
                name="sunga-front-gen"
                alt="A man in a terracotta sunga sits on driftwood, seen from behind, looking out to a calm sea."
                sizes="(min-width: 900px) 24vw, 60vw"
                widths={[800, 1400]}
                objectPos="center 40%"
              />
              <Photo
                name="sunga-back-gen"
                alt="A man in a sand-colored sunga walks toward the shoreline, with Rio mountains behind."
                sizes="(min-width: 900px) 16vw, 40vw"
                widths={[800, 1400]}
                objectPos="center 45%"
              />
            </div>
            <div className="design-card-body">
              <p className="design-kicker"><Pt>Para ele</Pt> · For him</p>
              <h3><Pt>Sunga</Pt></h3>
              <dl className="design-specs">
                <div>
                  <dt><Pt>Corte assinatura</Pt> · Cut</dt>
                  <dd>Iconic Brazilian swim brief in our tailored mid-rise cut.</dd>
                </div>
                <div>
                  <dt><Pt>Personalize</Pt></dt>
                  <dd>Rio print, drawcord &amp; tips, plus optional embroidery · Sizes PP–GG.</dd>
                </div>
              </dl>
              <span className="design-card-cta">
                <Pt>Desenhar esta peça</Pt> · Design this piece →
              </span>
            </div>
          </Reveal>

          <Reveal as="a" href="#/design?piece=shorts" className="design-card design-card-link" delay={140}>
            <div className="design-media">
              <Photo
                name="shorts-gen"
                alt="A man in terracotta swim shorts with a cream wave print stands on pale sand beside driftwood, the sea behind him."
                sizes="(min-width: 900px) 25vw, 90vw"
                widths={[800, 1400]}
              />
            </div>
            <div className="design-card-body">
              <p className="design-kicker"><Pt>Para ele</Pt> · For him</p>
              <h3><Pt>Shorts de banho</Pt></h3>
              <dl className="design-specs">
                <div>
                  <dt><Pt>Corte assinatura</Pt> · Cut</dt>
                  <dd>Tailored above-the-knee shorts with drawstring and mesh liner.</dd>
                </div>
                <div>
                  <dt><Pt>Personalize</Pt></dt>
                  <dd>Rio print, drawstring tips, pocket detail &amp; optional embroidery · Sizes PP–GG.</dd>
                </div>
              </dl>
              <span className="design-card-cta">
                <Pt>Desenhar esta peça</Pt> · Design this piece →
              </span>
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
              <p className="design-kicker"><Pt>Para a areia</Pt> · For the sand</p>
              <h3><Pt>Canga</Pt></h3>
              <dl className="design-specs">
                <div>
                  <dt><Pt>Tamanho único</Pt> · One size</dt>
                  <dd>Generous 1.15 × 1.75 m Rio beach wrap &amp; towel.</dd>
                </div>
                <div>
                  <dt><Pt>Personalize</Pt></dt>
                  <dd>Any Rio print, cotton fringe, pom-poms or rolled hem &amp; optional embroidery.</dd>
                </div>
              </dl>
              <span className="design-card-cta">
                <Pt>Desenhar esta peça</Pt> · Design this piece →
              </span>
            </div>
          </Reveal>
        </div>

        <Reveal className="design-online design-online-rio">
          <div>
            <p className="design-online-eyebrow"><Pt>Estúdio online</Pt> · Interactive Studio</p>
            <p>
              Three quick steps: pick your piece, choose one of seven original Rio prints, and customize
              accessories live on a zoomed-in preview — then choose your standard size and how to receive it.
            </p>
          </div>
          <a className="btn btn-primary" href="#/design"><Pt>Desenhe o seu</Pt> · Design yours →</a>
        </Reveal>

        <div className="attributes">
          <Reveal as="p" className="attributes-title">
            <Pt>Você escolhe</Pt> · What you customize
          </Reveal>
          <ul className="attributes-grid">
            {attributes.map((a, i) => (
              <Reveal as="li" className="attribute" delay={i * 50} key={a.en}>
                <p className="attribute-pt" lang="pt-BR">{a.pt}</p>
                <p className="attribute-en">{a.en}</p>
                <p className="attribute-text">{a.text}</p>
              </Reveal>
            ))}
          </ul>
          <Reveal as="p" className="design-note">
            Every piece comes with a care card in Portuguese and English, signature packaging, and optional
            custom embroidery. Options shown are a concept preview.
          </Reveal>
        </div>
      </section>

      {/* Floresta da Tijuca botanical pattern band */}
      <div className="rio-divider rio-divider-arpoador" aria-hidden="true" />

      {/* What you can design */}
      <section className="steps steps-rio" id="como-funciona">
        <div className="section-intro">
          <Reveal as="p" className="eyebrow">
            <Pt>Como funciona</Pt>
          </Reveal>
          <Reveal as="h2" className="headline-pair" delay={80}>
            From first click
            <em>to the flight home.</em>
            <span className="headline-pt" lang="pt-BR">Do primeiro clique até o embarque.</span>
          </Reveal>
        </div>
        <ol className="steps-list">
          {steps.map((step, i) => (
            <Reveal
              as="li"
              className="step step-linked"
              delay={i * 70}
              key={step.n}
              style={{ '--step-accent': step.accent }}
            >
              <a className="step-link" href={step.href}>
                <span className="step-n" aria-hidden="true">{step.n}</span>
                <h3 className="step-title">
                  <Pt>{step.pt}</Pt>
                  <span className="step-en">{step.en}</span>
                </h3>
                <p className="step-text">{step.text}</p>
                <span className="step-cta">{step.cta}</span>
              </a>
            </Reveal>
          ))}
        </ol>
        <Reveal as="p" className="steps-note">
          <Pt>Dica:</Pt> design yours early in your trip, so there is time to finish and embroider your piece before you leave.
          {' '}Afterwards, choose pickup in Ipanema, a Rio hotel drop-off, or shipping home.
        </Reveal>
      </section>

      {/* Arpoador sunset pattern band */}
      <div className="rio-divider rio-divider-calcadao" aria-hidden="true" />

      {/* Rio Print Library — brand centerpiece */}
      <section className="rio-prints-band" id="estampas">
        <div className="rio-prints-inner">
          <div className="section-intro rio-prints-intro">
            <Reveal as="p" className="eyebrow">
              <Pt>As Estampas do Rio</Pt> · The Rio Print Library
            </Reveal>
            <Reveal as="h2" className="headline-pair" delay={60}>
              Iconic Rio textures,
              <em>woven into every piece.</em>
              <span className="headline-pt" lang="pt-BR">
                Texturas e cores do Rio, feitas para vestir.
              </span>
            </Reveal>
            <Reveal as="p" className="rio-prints-lede" delay={120}>
              From Copacabana&#8217;s mosaic waves to Tijuca&#8217;s Atlantic canopy and Arpoador&#8217;s
              sunset umbrellas — tap any print to keep it, then choose the piece you want it on.
            </Reveal>
          </div>

          <div className="rio-print-showcase">
            {rioPrints.map((p, i) => (
              <Reveal
                as="a"
                href={`#/design?print=${p.id}`}
                className="rio-print-tile"
                delay={i * 45}
                key={p.id}
                style={{ '--tile-accent': p.accent }}
              >
                <div className="rio-print-tile-art">
                  <img src={p.image} alt={`${p.pt} — ${p.en}`} loading="lazy" />
                  <span className="rio-print-tile-cta">Usar esta estampa · Use this print →</span>
                </div>
                <div className="rio-print-tile-body">
                  <div className="rio-print-tile-head">
                    <span className="rio-print-dot" style={{ background: p.accent }} aria-hidden="true" />
                    <strong lang="pt-BR">{p.pt}</strong>
                  </div>
                  <span className="rio-print-tile-en">{p.en}</span>
                  <p>{p.story}</p>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal className="rio-palette-strip" delay={120}>
            <div className="rio-palette-copy">
              <p className="swatches-label"><Pt>Paleta Carioca</Pt> · Rio Color Palette</p>
              <p className="rio-palette-hint">Every Rio print is produced in its original palette and signature scale. <span lang="pt-BR">Cada estampa é produzida na sua paleta e escala originais.</span></p>
            </div>
            <ul className="rio-palette-chips">
              {colorways.map((c) => (
                <li key={c.name} className="rio-palette-chip">
                  <span className="rio-palette-dot" style={{ background: c.hex }} aria-hidden="true" />
                  <span lang="pt-BR">{c.name}</span>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* How it works */}
      <section className="intro" id="experiencia">
        <div className="intro-grid">
          <Reveal as="p" className="eyebrow">
            <Pt>A Experiência</Pt>
          </Reveal>
          <div className="intro-body">
            <Reveal as="h2" className="headline-pair" delay={60}>
              Not a souvenir.
              <em>A piece of Rio, made for you.</em>
              <span className="headline-pt" lang="pt-BR">Não é souvenir. É um pedaço do Rio, feito para você.</span>
            </Reveal>
            <Reveal as="p" className="intro-lede" delay={120}>
              Most visitors buy swimwear off the rack, or pack one from home. At Raffa&#8217;s, every piece
              starts from a signature <Pt>carioca</Pt> silhouette and comes alive through our original Rio
              prints, signature accessories, and optional stitched embroidery.
            </Reveal>
          </div>
        </div>
        <div className="process-strip">
          <Reveal as="figure" className="process-item">
            <Photo
              name="fabric-swatches"
              alt="Fabric swatches in warm earth tones laid out on a table."
              sizes="(min-width: 900px) 30vw, 80vw"
              widths={[800, 1400]}
            />
            <figcaption><Pt>A escolha</Pt> · The Rio print library</figcaption>
          </Reveal>
          <Reveal as="figure" className="process-item" delay={80}>
            <Photo
              name="fitting-hands"
              alt="Hands holding black fabric beside gold scissors, a measuring tape and a dish of pins on a white table."
              sizes="(min-width: 900px) 30vw, 80vw"
              widths={[800, 1400]}
              objectPos="center 40%"
            />
            <figcaption><Pt>Os detalhes</Pt> · Hardware &amp; embroidery</figcaption>
          </Reveal>
          <Reveal as="figure" className="process-item" delay={160}>
            <Photo
              name="sewing-hands"
              alt="Hands guiding dark blue fabric under the needle of a sewing machine."
              sizes="(min-width: 900px) 30vw, 80vw"
              widths={[800, 1400]}
              objectPos="center 45%"
            />
            <figcaption><Pt>Feito no Rio</Pt> · Finished in Rio</figcaption>
          </Reveal>
        </div>
      </section>

      {/* Calçadão mosaic architectural divider */}
      <div className="rio-divider rio-divider-floresta" aria-hidden="true" />

      {/* Designer */}
      <section className="founder founder-rio" id="designer">
        <div className="founder-grid founder-grid-text">
          <Reveal className="founder-media founder-mark founder-mark-rio" aria-hidden="true">
            <div className="founder-mark-inner">
              <span className="founder-mark-tag">Estampas autorais · Rio</span>
              <p className="founder-wordmark" lang="pt-BR">Raffa</p>
              <p className="media-caption">Recreio dos Bandeirantes, Rio de Janeiro.</p>
            </div>
          </Reveal>
          <div className="founder-copy">
            <Reveal as="p" className="eyebrow">
              <Pt>A Designer</Pt>
            </Reveal>
            <Reveal as="h2" className="headline-pair" delay={80}>
              Raffaela &#8220;Raffa&#8221; Sanches
              <em lang="pt-BR">Designer de moda, carioca.</em>
            </Reveal>
            <Reveal as="div" className="founder-body" delay={140}>
              <p>
                <Pt>Raffaela &#8220;Raffa&#8221; Sanches</Pt> is a fashion designer from Recreio dos Bandeirantes, Rio de Janeiro.
              </p>
              <p>
                She trained in Fashion Design at SENAI CETIQT, <Pt>no Rio</Pt>. Her graduation project, <Pt>Dominando Formas</Pt>, explored engineered prints.
              </p>
              <p>
                <Pt>Como estilista da marca carioca Peepou,</Pt> she works on collections, prints and garments. She also co-created JOMO, a line of <Pt>moda praia</Pt>.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Rio */}
      <section className="rio rio-textured" id="rio">
        <div className="section-intro rio-intro">
          <Reveal as="p" className="eyebrow">
            Rio de Janeiro
          </Reveal>
          <Reveal as="h2" className="headline-pair" delay={80}>
            Inspired by a place.
            <em>Made for everywhere.</em>
            <span className="headline-pt" lang="pt-BR">Inspirada num lugar. Feita para qualquer lugar.</span>
          </Reveal>
          <Reveal as="p" className="intro-note" delay={140}>
            <Pt>Do Arpoador ao Recreio, o Rio é o ateliê.</Pt>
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
              <figcaption>{item.caption}</figcaption>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Calçadão mosaic divider before Visit */}
      <div className="rio-divider rio-divider-praia" aria-hidden="true" />

      {/* Optional fitting with Raffa — the premium best-fit service, not a requirement */}
      <section className="visit visit-rio" id="visite">
        <div className="visit-grid">
          <div className="visit-copy">
            <Reveal as="p" className="eyebrow">
              <Pt>Prova com a Raffa</Pt> · Optional fitting
            </Reveal>
            <Reveal as="h2" className="headline-pair" delay={80}>
              Come in for a fitting
              <em>for the best custom fit.</em>
              <span className="headline-pt" lang="pt-BR">Venha para uma prova, para o melhor caimento sob medida.</span>
            </Reveal>
            <Reveal as="p" className="visit-lede" delay={140}>
              Come in for a fitting for the best custom fit. If you are not in Rio, use our online tool to
              help with the fitting. A personal fitting with Raffa is optional, and never required.
              Designing online stays the easy way in.
              <span className="visit-lede-pt" lang="pt-BR">
                Venha para uma prova e tenha o melhor caimento sob medida. Se você não estiver no Rio, use
                nossa ferramenta online para ajudar na prova. A prova pessoal com a Raffa é opcional, e
                nunca obrigatória. Desenhar online continua sendo o jeito fácil de começar.
              </span>
            </Reveal>

            <Reveal className="visit-ways" delay={180}>
              <div className="visit-way">
                <p className="pillar-label"><Pt>Não está no Rio?</Pt> · Not in Rio?</p>
                <p>The online tool and size guide help with the fitting. Then receive your piece by pickup in Ipanema, at a Rio hotel, or shipped home.</p>
              </div>
              <div className="visit-way">
                <p className="pillar-label"><Pt>Prova com a Raffa</Pt> · In Rio</p>
                <p>A personal fitting with Raffa in Ipanema. Optional, and separate from picking up your finished piece.</p>
              </div>
            </Reveal>

            <Reveal as="dl" className="visit-facts" delay={220}>
              <div>
                <dt><Pt>Onde</Pt> · Where</dt>
                <dd>Ipanema, Rio de Janeiro <span className="soft">(location to be confirmed)</span></dd>
              </div>
              <div>
                <dt><Pt>Idiomas</Pt> · Languages</dt>
                <dd>English &amp; <Pt>português</Pt></dd>
              </div>
              <div>
                <dt><Pt>Você leva</Pt> · You take home</dt>
                <dd>Bikini, sunga, swim shorts or canga — in your Rio print &amp; embroidery</dd>
              </div>
              <div>
                <dt><Pt>Valor</Pt> · Price</dt>
                <dd>Announced before the service opens</dd>
              </div>
            </Reveal>

            <Reveal className="visit-cta" delay={260}>
              <div className="visit-cta-row">
                <a className="btn btn-primary" href="#/design">
                  <Pt>Desenhe o seu online</Pt> · Design yours
                </a>
                <span className="btn btn-disabled" role="link" aria-disabled="true">
                  <Pt>Prova com a Raffa em breve</Pt> · Fitting soon
                </span>
              </div>
              <p className="visit-concept" lang="pt-BR">
                Site conceito. Ainda não é possível reservar ou finalizar pedidos por aqui.
              </p>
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
            <p className="media-caption" lang="pt-BR">Ipanema, um dia de sol.</p>
          </Reveal>
        </div>
      </section>

      {/* Rio Color Palette Bar crowning the footer */}
      <div className="rio-footer-ribbon" aria-hidden="true">
        <span style={{ background: '#2F7F95' }} />
        <span style={{ background: '#B86F55' }} />
        <span style={{ background: '#265C42' }} />
        <span style={{ background: '#5FA648' }} />
        <span style={{ background: '#D96B52' }} />
        <span style={{ background: '#DECBA8' }} />
      </div>
    </main>
  )
}
