import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import en from './locales/en'
import pt from './locales/pt'
import es from './locales/es'
import fr from './locales/fr'
import it from './locales/it'
import de from './locales/de'
import { applyContentToTranslations } from '../content'

export const LANG_STORAGE_KEY = 'raffas.lang'

export const LANGUAGES = [
  { code: 'en', short: 'EN', label: 'English', htmlLang: 'en' },
  { code: 'pt', short: 'PT', label: 'Português', htmlLang: 'pt-BR' },
  { code: 'es', short: 'ES', label: 'Español', htmlLang: 'es' },
  { code: 'fr', short: 'FR', label: 'Français', htmlLang: 'fr' },
  { code: 'it', short: 'IT', label: 'Italiano', htmlLang: 'it' },
  { code: 'de', short: 'DE', label: 'Deutsch', htmlLang: 'de' },
]

const TRANSLATIONS = applyContentToTranslations({ en, pt, es, fr, it, de })
// Only English and Portuguese are exposed for now; es/fr/it/de data stays but is hidden.
export const VISIBLE_LANGUAGES = LANGUAGES.filter((l) => l.code === 'en' || l.code === 'pt')
const SUPPORTED = new Set(VISIBLE_LANGUAGES.map((l) => l.code))

export function detectInitialLang() {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY)
    if (saved && SUPPORTED.has(saved)) return saved
  } catch {
    /* storage unavailable */
  }
  if (typeof navigator !== 'undefined') {
    const candidates = Array.isArray(navigator.languages) && navigator.languages.length
      ? navigator.languages
      : navigator.language
        ? [navigator.language]
        : []
    for (const raw of candidates) {
      if (!raw) continue
      const primary = String(raw).toLowerCase().split(/[-_]/)[0]
      if (SUPPORTED.has(primary)) return primary
    }
  }
  return 'en'
}

export function format(template, vars = {}) {
  return String(template).replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : ''))
}

const I18nContext = createContext({
  lang: 'en',
  setLang: () => {},
  t: en,
  languages: VISIBLE_LANGUAGES,
  activeLanguage: LANGUAGES[0],
})

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(detectInitialLang)

  const setLang = (next) => {
    if (!SUPPORTED.has(next)) return
    setLangState(next)
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next)
    } catch {
      /* storage unavailable */
    }
  }

  const activeLanguage = useMemo(
    () => LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0],
    [lang],
  )

  useEffect(() => {
    document.documentElement.lang = activeLanguage.htmlLang
  }, [activeLanguage])

  const value = useMemo(
    () => ({
      lang,
      setLang,
      t: TRANSLATIONS[lang] || en,
      languages: VISIBLE_LANGUAGES,
      activeLanguage,
    }),
    [lang, activeLanguage],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  return useContext(I18nContext)
}
