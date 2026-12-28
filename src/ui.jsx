import { useEffect, useRef, useState } from 'react'
import { credits, navLinks } from './data'
import { useI18n } from './i18n'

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
  const { t } = useI18n()
  return (
    <a className={`wordmark${className ? ` ${className}` : ''}`} href={href} onClick={onClick} aria-label={t.header.wordmarkAria}>
      <span className="wordmark-name">
        Raffa<span className="wordmark-apos">&#8217;</span>s
      </span>
      <span className="wordmark-sub">{t.header.wordmarkSub}</span>
    </a>
  )
}

function LanguagePicker() {
  const { lang, setLang, t, languages, activeLanguage } = useI18n()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="lang-picker" ref={ref}>
      <button
        type="button"
        className={`lang-picker-btn${open ? ' is-open' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${t.header.chooseLanguage}: ${activeLanguage.label}`}
        onClick={() => setOpen((o) => !o)}
      >
        <svg className="lang-picker-icon" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
          <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <ellipse cx="8" cy="8" rx="3.1" ry="6.5" fill="none" stroke="currentColor" strokeWidth="1.1" />
          <path d="M1.8 6h12.4M1.8 10h12.4" fill="none" stroke="currentColor" strokeWidth="1.1" />
        </svg>
        <span className="lang-picker-code">{activeLanguage.short}</span>
        <span className="lang-picker-caret" aria-hidden="true">▾</span>
      </button>
      {open && (
        <ul className="lang-picker-menu" role="listbox" aria-label={t.header.chooseLanguage}>
          {languages.map((item) => {
            const active = item.code === lang
            return (
              <li key={item.code} role="option" aria-selected={active}>
                <button
                  type="button"
                  lang={item.htmlLang}
                  className={`lang-picker-option${active ? ' is-active' : ''}`}
                  onClick={() => {
                    setLang(item.code)
                    setOpen(false)
                  }}
                >
                  <span className="lang-option-code">{item.short}</span>
                  <span className="lang-option-name">{item.label}</span>
                  {active && <span className="lang-option-check" aria-hidden="true">✓</span>}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function MobileLanguagePicker({ onSelect }) {
  const { lang, setLang, t, languages } = useI18n()
  return (
    <div className="mobile-lang-picker" role="group" aria-label={t.header.chooseLanguage}>
      <span className="mobile-lang-label">{t.header.languageLabel}</span>
      <div className="mobile-lang-grid">
        {languages.map((item) => {
          const active = item.code === lang
          return (
            <button
              key={item.code}
              type="button"
              lang={item.htmlLang}
              aria-pressed={active}
              className={`mobile-lang-btn${active ? ' is-active' : ''}`}
              onClick={() => {
                setLang(item.code)
                onSelect?.()
              }}
            >
              <span className="mobile-lang-code">{item.short}</span>
              <span>{item.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function Layout({ children, page = 'home' }) {
  const { t } = useI18n()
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
      <a className="skip-link" href={page === 'design' ? '#design-stepper' : '#como-funciona'}>
        {page === 'design' ? t.header.skipToStudio : t.header.skipToHow}
      </a>

      <header className={`site-header${navSolid || menuOpen ? ' is-solid' : ''}${menuOpen ? ' is-open' : ''}`}>
        <div className="header-inner">
          <Wordmark onClick={closeMenu} href={sectionHref('#top')} />
          <nav className="nav-desktop" aria-label={t.header.primaryNavAria}>
            {navLinks.map((link) => (
              <a key={link.key} href={sectionHref(link.href)}>
                {t.header.nav[link.key]}
              </a>
            ))}
            <LanguagePicker />
            <a
              className={`nav-cta nav-design-cta${page === 'design' ? ' is-current' : ''}`}
              href="#/design"
              aria-current={page === 'design' ? 'page' : undefined}
            >
              {t.header.designCta}
            </a>
          </nav>
          <button
            type="button"
            className="menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span className="sr-only">{menuOpen ? t.header.closeMenu : t.header.openMenu}</span>
            <span className="menu-line" aria-hidden="true" />
            <span className="menu-line" aria-hidden="true" />
          </button>
        </div>
        <div className="mobile-panel" id="mobile-menu" hidden={!menuOpen}>
          <nav className="nav-mobile" aria-label={t.header.primaryNavAria}>
            {navLinks.map((link) => (
              <a key={link.key} href={sectionHref(link.href)} onClick={closeMenu}>
                {t.header.nav[link.key]}
              </a>
            ))}
            <a className="nav-mobile-design nav-mobile-design-cta" href="#/design" onClick={closeMenu}>
              {t.header.designCta}
            </a>
            <MobileLanguagePicker onSelect={closeMenu} />
          </nav>
        </div>
      </header>

      {children}

      <footer className="site-footer" id="credits">
        <div className="footer-top">
          <Wordmark />
          <p className="footer-tag">{t.footer.tagline}</p>
        </div>
        <div className="footer-meta">
          <p>
            <span className="footer-label">{t.footer.instagramLabel}</span>
            <span>{t.footer.comingSoon}</span>
          </p>
          <p>
            <span className="footer-label">{t.footer.whereLabel}</span>
            <span>{t.footer.whereValue}</span>
          </p>
          <p>
            <span className="footer-label">{t.footer.noteLabel}</span>
            <span>{t.footer.noteValue}</span>
          </p>
        </div>
        <div className="footer-bottom">
          <p className="copyright">{t.footer.copyright}</p>
          <details className="credits">
            <summary>{t.footer.photography}</summary>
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
            <p className="credits-note">{t.footer.creditsNote}</p>
          </details>
        </div>
      </footer>
    </>
  )
}
