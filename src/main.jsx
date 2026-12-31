import { StrictMode } from 'react'
import './d4-pattern.css'
import './d4-motion.css'
import { createRoot } from 'react-dom/client'
import './index.css'
import { startOrphanFix } from './orphanFix.js'
import './rio-brand.css'
import { I18nProvider } from './i18n'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </StrictMode>,
)

if (typeof window !== 'undefined') window.addEventListener('load', () => startOrphanFix())
