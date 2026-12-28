import { steps, attributes, colorways, rioImages } from './data'
import { Photo, Reveal, Pt } from './ui'

export default function Home() {
  return (
    <main>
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
              <Pt>Raffa&#8217;s</Pt> · <Pt>Uma experiência local de design</Pt> · Rio de Janeiro
            </p>
            <h1>
              Make it yours,
              <span>with a local.</span>
            </h1>
            <p className="hero-pt" lang="pt-BR">Faça o seu, com uma carioca.</p>
          </div>
          <div className="hero-side">
            <p className="hero-lede">
              Design your own bikini, sunga or swim shorts with a Rio designer. Start online, or come in. Choose the fabric, the print and the cut,
              get fitted in person, and take home a piece made for you before you fly home.
            </p>
            <div className="hero-actions">
              <a className="btn btn-primary" href="#/design">
                <Pt>Desenhe o seu online</Pt> · Design yours online
              </a>
              <a className="btn btn-outline" href="#visite">
                <Pt>Visite no Rio</Pt> · Visit us in Rio
              </a>
              <a className="discover" href="#como-funciona" lang="pt-BR">
                Como funciona
                <span className="discover-line" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {Array.from({ length: 2 }, (_, loop) => (
            <p className="marquee-group" key={loop}>
              <span lang="pt-BR">Biquínis &amp; sungas</span>
              <span lang="pt-BR">Feito no Rio</span>
              <span>Make it yours, with a local</span>
              <span lang="pt-BR">Sob medida</span>
              <span lang="pt-BR">Não é souvenir. É origem.</span>
              <span>Fitted in Rio</span>
              <span lang="pt-BR">Faça o seu, com uma carioca</span>
              <span>Yours before you fly home</span>
            </p>
          ))}
        </div>
      </div>

      {/* Intro */}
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
              Most visitors buy a bikini or sunga off the rack, or pack one from home. At Raffa&#8217;s, you sit
              down with a local designer who knows the cuts, the fabrics and how <Pt>cariocas</Pt> wear them.
              Together you design a piece, it is fitted to your body, and it is made here in Rio.
            </Reveal>
          </div>
        </div>
        <div className="process-strip">
          <Reveal as="figure" className="process-item">
            <Photo
              name="fabric-swatches"
              alt="Light-colored fabric swatches in white, cream and sand, hanging in a row against a pale wall."
              sizes="(min-width: 900px) 30vw, 80vw"
              widths={[800, 1400]}
            />
            <figcaption><Pt>A escolha</Pt> · The fabric library</figcaption>
          </Reveal>
          <Reveal as="figure" className="process-item" delay={80}>
            <Photo
              name="fitting-hands"
              alt="Hands holding black fabric beside gold scissors, a measuring tape and a dish of pins on a white table."
              sizes="(min-width: 900px) 30vw, 80vw"
              widths={[800, 1400]}
              objectPos="center 40%"
            />
            <figcaption><Pt>A prova</Pt> · Measured and fitted</figcaption>
          </Reveal>
          <Reveal as="figure" className="process-item" delay={160}>
            <Photo
              name="sewing-hands"
              alt="Hands guiding dark blue fabric under the needle of a sewing machine."
              sizes="(min-width: 900px) 30vw, 80vw"
              widths={[800, 1400]}
              objectPos="center 45%"
            />
            <figcaption><Pt>Feito no Rio</Pt> · Cut and sewn for you</figcaption>
          </Reveal>
        </div>
      </section>

      {/* How it works */}
      <section className="steps" id="como-funciona">
        <div className="section-intro">
          <Reveal as="p" className="eyebrow">
            <Pt>Como funciona</Pt>
          </Reveal>
          <Reveal as="h2" className="headline-pair" delay={80}>
            From first hello
            <em>to the flight home.</em>
            <span className="headline-pt" lang="pt-BR">Do primeiro olá até o embarque.</span>
          </Reveal>
        </div>
        <ol className="steps-list">
          {steps.map((step, i) => (
            <Reveal as="li" className="step" delay={i * 70} key={step.n}>
              <span className="step-n" aria-hidden="true">{step.n}</span>
              <h3 className="step-title">
                <Pt>{step.pt}</Pt>
                <span className="step-en">{step.en}</span>
              </h3>
              <p className="step-text">{step.text}</p>
            </Reveal>
          ))}
        </ol>
        <Reveal as="p" className="steps-note">
          <Pt>Dica:</Pt> book early in your trip, so there is time to make your piece before you leave.
        </Reveal>
      </section>

      {/* What you can design */}
      <section className="design" id="design">
        <div className="section-intro">
          <Reveal as="p" className="eyebrow">
            <Pt>O que você desenha</Pt>
          </Reveal>
          <Reveal as="h2" className="headline-pair" delay={80}>
            Bikinis, sungas and swim shorts,
            <em>made to your measure.</em>
            <span className="headline-pt" lang="pt-BR">Biquínis, sungas e shorts de banho, feitos sob medida.</span>
          </Reveal>
        </div>

        <div className="design-cards">
          <Reveal as="article" className="design-card">
            <div className="design-media design-media-pair">
              <Photo
                name="product-copacabana"
                alt="A woman seen from behind sits on driftwood in a terracotta bikini, looking out to a calm sea."
                sizes="(min-width: 900px) 28vw, 60vw"
                widths={[800, 1400]}
              />
              <Photo
                name="product-leblon-2"
                alt="An olive high-cut bikini brief, worn at the edge of the water."
                sizes="(min-width: 900px) 18vw, 40vw"
                widths={[800, 1400]}
              />
            </div>
            <div className="design-card-body">
              <p className="design-kicker"><Pt>Para ela</Pt> · For her</p>
              <h3><Pt>Biquíni</Pt></h3>
              <dl className="design-specs">
                <div>
                  <dt><Pt>Top</Pt></dt>
                  <dd>Triangle, bandeau, halter, structured or ruched.</dd>
                </div>
                <div>
                  <dt><Pt>Bottom</Pt> · Calcinha</dt>
                  <dd>Tie-side, classic brief, high-cut, cheeky or fuller coverage.</dd>
                </div>
              </dl>
            </div>
          </Reveal>

          <Reveal as="article" className="design-card" delay={100}>
            <div className="design-media design-media-pair">
              <Photo
                name="sunga-front-gen"
                alt="A man in a terracotta sunga sits on driftwood, seen from behind, looking out to a calm sea."
                sizes="(min-width: 900px) 28vw, 60vw"
                widths={[800, 1400]}
                objectPos="center 40%"
              />
              <Photo
                name="sunga-back-gen"
                alt="A man in a sand-colored sunga walks toward the shoreline, with Rio mountains behind."
                sizes="(min-width: 900px) 18vw, 40vw"
                widths={[800, 1400]}
                objectPos="center 45%"
              />
            </div>
            <div className="design-card-body">
              <p className="design-kicker"><Pt>Para ele</Pt> · For him</p>
              <h3><Pt>Sunga</Pt></h3>
              <dl className="design-specs">
                <div>
                  <dt><Pt>Corte</Pt> · Cut</dt>
                  <dd>Brief, square-cut or a shorter trunk.</dd>
                </div>
                <div>
                  <dt><Pt>Ajuste</Pt> · Fit</dt>
                  <dd>Waistband, leg line and rise, adjusted at the fitting.</dd>
                </div>
              </dl>
            </div>
          </Reveal>

          <Reveal as="article" className="design-card" delay={200}>
            <div className="design-media">
              <Photo
                name="shorts-gen"
                alt="A man in terracotta swim shorts with a cream wave print stands on pale sand beside driftwood, the sea behind him."
                sizes="(min-width: 900px) 30vw, 90vw"
                widths={[800, 1400]}
              />
            </div>
            <div className="design-card-body">
              <p className="design-kicker"><Pt>Para ele</Pt> · For him</p>
              <h3><Pt>Shorts de banho</Pt></h3>
              <dl className="design-specs">
                <div>
                  <dt><Pt>Comprimento</Pt> · Length</dt>
                  <dd>Short, classic above the knee, or longer at the knee.</dd>
                </div>
                <div>
                  <dt><Pt>Cós e forro</Pt> · Waistband &amp; liner</dt>
                  <dd>Drawstring or elastic waistband, with or without a liner.</dd>
                </div>
              </dl>
            </div>
          </Reveal>
        </div>

        <Reveal className="design-online">
          <p>
            <Pt>Comece online</Pt> · Design yours online first, then come in for a fitting if you like, or choose your own size.
          </p>
          <a className="btn btn-primary" href="#/design"><Pt>Desenhe o seu</Pt> · Design yours</a>
        </Reveal>

        <div className="attributes">
          <Reveal as="p" className="attributes-title">
            <Pt>Você escolhe</Pt> · You choose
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
          <Reveal className="swatches">
            <p className="swatches-label"><Pt>Paleta</Pt> · Starting colors</p>
            <ul className="swatch-list">
              {colorways.map((c) => (
                <li key={c.name}>
                  <span className="swatch" style={{ background: c.hex }} aria-hidden="true" />
                  <span lang="pt-BR">{c.name}</span>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal as="p" className="design-note">
            Every piece comes with a design sheet you sign off, a fit check, a care card in Portuguese and English, and packaging.
            Options shown are a starting point for the concept.
          </Reveal>
        </div>
      </section>

      {/* Designer */}
      <section className="founder" id="designer">
        <div className="founder-grid founder-grid-text">
          <Reveal className="founder-media founder-mark" aria-hidden="true">
            <p className="founder-wordmark" lang="pt-BR">Raffa</p>
            <p className="media-caption">Recreio dos Bandeirantes, Rio de Janeiro.</p>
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
      <section className="rio" id="rio">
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

      {/* Visit / booking concept */}
      <section className="visit" id="visite">
        <div className="visit-grid">
          <div className="visit-copy">
            <Reveal as="p" className="eyebrow">
              <Pt>Visite</Pt> · Visit
            </Reveal>
            <Reveal as="h2" className="headline-pair" delay={80}>
              Come design yours
              <em>in Rio.</em>
              <span className="headline-pt" lang="pt-BR">Venha desenhar o seu, no Rio.</span>
            </Reveal>
            <Reveal as="p" className="visit-lede" delay={140}>
              Two ways in: book a design session ahead of time, or walk in on Ipanema and ask for the next open slot.
            </Reveal>

            <Reveal className="visit-ways" delay={180}>
              <div className="visit-way">
                <p className="pillar-label"><Pt>Reserve</Pt> · Book ahead</p>
                <p>Choose a date and share your departure date, language and party size, so there is time to make your piece.</p>
              </div>
              <div className="visit-way">
                <p className="pillar-label"><Pt>Passe aqui</Pt> · Walk in</p>
                <p>On Ipanema? Stop by and ask for the next open slot.</p>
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
                <dd>One bikini set, one sunga or one pair of swim shorts, made for you</dd>
              </div>
              <div>
                <dt><Pt>Valor</Pt> · Price</dt>
                <dd>Announced when booking opens</dd>
              </div>
            </Reveal>

            <Reveal className="visit-cta" delay={260}>
              <span className="btn btn-primary btn-disabled" role="link" aria-disabled="true">
                <Pt>Reservas em breve</Pt> · Booking opening soon
              </span>
              <p className="visit-concept" lang="pt-BR">
                Site conceito. Ainda não é possível reservar por aqui.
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
    </main>
  )
}
