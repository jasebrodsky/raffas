import { useEffect, useRef, useState } from 'react'
import { credits, navLinks } from './data'

export const asset = (path) => `${import.meta.env.BASE_URL}${path}`

export function Pt({ as: Tag = 'span', className, children, ...rest }) {
  return (
    <Tag lang="pt-BR" className={className} {...rest}>
      {children}
    </Tag>
  )
}

export function Photo({
  name,
  alt,
  widths = [800, 1400, 2000],
  sizes,
  className,
  eager = false,
  objectPos,
}) {
  const srcSet = widths.map((w) => `${asset(`images/${name}-${w}.webp`)} ${w}w`).join(', ')
  return (
    <img
      className={className}
      src={asset(`images/${name}-1400.webp`)}
      srcSet={srcSet}
      sizes={sizes}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={eager ? 'high' : 'auto'}
      style={objectPos ? { objectPosition: objectPos } : undefined}
    />
  )
}

export function Reveal({ as: Tag = 'div', className = '', delay = 0, children, ...rest }) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true)
      return
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          io.disconnect()
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <Tag
      ref={ref}
      className={`reveal${visible ? ' is-in' : ''}${className ? ` ${className}` : ''}`}
      style={{ '--delay': `${delay}ms` }}
      {...rest}
    >
      {children}
    </Tag>
  )
}

export function Wordmark({ onClick, className = '', href = '#top' }) {
  return (
    <a className={`wordmark${className ? ` ${className}` : ''}`} href={href} onClick={onClick} aria-label="Raffa's, back to top">
      <span className="wordmark-name">
        Raffa<span className="wordmark-apos">&#8217;</span>s
      </span>
      <span className="wordmark-sub" lang="pt-BR">Experiência local · Rio</span>
    </a>
  )
}

export function Layout({ children, page = 'home' }) {
  const [navSolid, setNavSolid] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const hero = document.getElementById('top')
    if (!hero) {
      setNavSolid(true)
      return undefined
    }
    const io = new IntersectionObserver(
      ([entry]) => setNavSolid(!entry.isIntersecting),
      { threshold: 0, rootMargin: '-56px 0px 0px 0px' },
    )
    io.observe(hero)
    return () => io.disconnect()
  }, [page])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  const closeMenu = () => setMenuOpen(false)
  const sectionHref = (href) => (page === 'design' && href.startsWith('#') ? `#/design/${href.slice(1)}` : href)

  return (
    <>
      <a className="skip-link" href={page === 'design' ? '#design-stepper' : '#como-funciona'} lang="pt-BR">
        Ir para como funciona
      </a>

      <header className={`site-header${navSolid || menuOpen ? ' is-solid' : ''}${menuOpen ? ' is-open' : ''}`}>
        <div className="header-inner">
          <Wordmark onClick={closeMenu} href={sectionHref('#top')} />
          <nav className="nav-desktop" aria-label="Primary">
            {navLinks.map((link) => (
              <a key={link.label} href={sectionHref(link.href)} lang={link.lang}>
                {link.label}
              </a>
            ))}
            <a className={`nav-design${page === 'design' ? ' is-current' : ''}`} href="#/design" aria-current={page === 'design' ? 'page' : undefined}>
              <span lang="pt-BR">Desenhe o seu</span>
            </a>
            <a className="nav-cta" href={sectionHref('#visite')} lang="pt-BR">
              Reserve
            </a>
          </nav>
          <button
            type="button"
            className="menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span className="sr-only">{menuOpen ? 'Close menu' : 'Open menu'}</span>
            <span className="menu-line" aria-hidden="true" />
            <span className="menu-line" aria-hidden="true" />
          </button>
        </div>
        <div className="mobile-panel" id="mobile-menu" hidden={!menuOpen}>
          <nav className="nav-mobile" aria-label="Primary">
            {navLinks.map((link) => (
              <a key={link.label} href={sectionHref(link.href)} onClick={closeMenu} lang={link.lang}>
                {link.label}
              </a>
            ))}
            <a className="nav-mobile-design" href="#/design" onClick={closeMenu}>
              <span lang="pt-BR">Desenhe o seu</span> · Design yours
            </a>
          </nav>
        </div>
      </header>

      {children}

      <footer className="site-footer" id="credits">
        <div className="footer-top">
          <Wordmark />
          <p className="footer-tag" lang="pt-BR">Faça o seu, com uma carioca.</p>
        </div>
        <div className="footer-meta">
          <p>
            <span className="footer-label">Instagram</span>
            <span lang="pt-BR">Em breve</span>
          </p>
          <p>
            <span className="footer-label" lang="pt-BR">Onde</span>
            <span>Rio de Janeiro, Brasil</span>
          </p>
          <p>
            <span className="footer-label" lang="pt-BR">Nota</span>
            <span lang="pt-BR">Site conceito. A experiência ainda não está disponível para reserva.</span>
          </p>
        </div>
        <div className="footer-bottom">
          <p className="copyright">© 2026 Raffa&#8217;s · Concept</p>
          <details className="credits">
            <summary lang="pt-BR">Fotografia</summary>
            <ul>
              {credits.map((credit) => (
                <li key={credit.url + credit.work}>
                  {credit.url ? (
                    <a href={credit.url} target="_blank" rel="noopener noreferrer">
                      {credit.name}
                    </a>
                  ) : (
                    <span>{credit.name}</span>
                  )}
                  <span> — {credit.work}</span>
                </li>
              ))}
            </ul>
            <p className="credits-note" lang="pt-BR">
              Imagens de acervo sob licença Pexels, de uso comercial livre, hospedadas aqui com agradecimento. As fotos são ilustrativas e não mostram a designer nem uma sessão real.
            </p>
          </details>
        </div>
      </footer>
    </>
  )
}
