import { useEffect, useRef, useState } from 'react'
import { credits, navLinks } from './data'
import { useI18n } from './i18n'
import MarketFlag from './Flags'
import { currencyForLang } from './pricing'
import { useVersion, setVersion } from './version'
import './version-switch.css'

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
      <svg className="wordmark-crown" viewBox="0 0 180 180" aria-hidden="true" focusable="false">
        <g fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="90" cy="16" r="5" />
          <path d="M56 30h68" />
          <path d="M90 22v20" />
          <path d="M82 42h16" />
          <path d="M60 116 C62 88 69 64 80 50 C84 45 87 43 90 43 C93 43 96 45 100 50 C111 64 118 88 120 116" />
          <path d="M38 118 C22 100 22 76 36 66 C48 58 60 68 64 86" />
          <path d="M142 118 C158 100 158 76 144 66 C132 58 120 68 116 86" />
          <path d="M36 118 C62 132 118 132 144 118" />
          <path d="M46 134 C68 146 112 146 134 134" />
        </g>
      </svg>
      <span className="wordmark-text">
        <span className="wordmark-name">
          Raffa<span className="wordmark-apos">&#8217;</span>s
        </span>
        <span className="wordmark-sub">{t.header.wordmarkSub}</span>
      </span>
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
        <MarketFlag lang={lang} />
        <span className="lang-picker-code">{activeLanguage.short}</span>
        <span className="lang-picker-currency">{currencyForLang(lang)}</span>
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
                  <MarketFlag lang={item.code} />
                  <span className="lang-option-name">{item.label}</span>
                  <span className="lang-option-currency">{currencyForLang(item.code)}</span>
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
              <MarketFlag lang={item.code} />
              <span className="mobile-lang-name">{item.label}</span>
              <span className="mobile-lang-currency">{currencyForLang(item.code)}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}


// Segmented control to compare Version A (live moments) and Version B (moment builder).
function VersionSwitch({ mobile = false }) {
  const { t } = useI18n()
  const version = useVersion()
  const v = t.header.version
  return (
    <div className={`version-switch${mobile ? ' is-mobile' : ''}`} role="group" aria-label={v.aria}>
      {mobile && <span className="version-switch-label">{v.label}</span>}
      <div className="version-switch-options">
        {['a', 'b', 'c'].map((id) => (
          <button
            key={id}
            type="button"
            className={`version-switch-btn${version === id ? ' is-active' : ''}`}
            aria-pressed={version === id}
            aria-label={v[id]}
            title={v[id]}
            onClick={() => setVersion(id)}
          >
            <span className="version-switch-full">{v[id]}</span>
            <span className="version-switch-short" aria-hidden="true">
              {id.toUpperCase()}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

export function Layout({ children, page = 'home' }) {
  const { t } = useI18n()
  const version = useVersion()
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
                {link.key === 'moments' && version === 'c' ? t.home.beaches.nav : t.header.nav[link.key]}
              </a>
            ))}
            <VersionSwitch />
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
                {link.key === 'moments' && version === 'c' ? t.home.beaches.nav : t.header.nav[link.key]}
              </a>
            ))}
            <a className="nav-mobile-design nav-mobile-design-cta" href="#/design" onClick={closeMenu}>
              {t.header.designCta}
            </a>
            <VersionSwitch mobile />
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
