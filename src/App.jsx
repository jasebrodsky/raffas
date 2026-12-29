import { useEffect, useState } from 'react'
import Home from './Home'
import ExperienceOffer from './ExperienceOffer'
import Stepper from './Stepper'
import { Layout } from './ui'

// Routes (hash-based so deep links work on GitHub Pages without server rewrites):
//   #/design            -> the design stepper
//   #/design/<section>  -> home, scrolled to <section> (used by nav links on the stepper page)
export function parseRoute(hash = window.location.hash) {
  if (hash === '#/design' || hash === '#/design/' || hash.startsWith('#/design?')) return { page: 'design' }
  if (hash.startsWith('#/design/')) return { page: 'home', anchor: hash.slice('#/design/'.length) }
  return { page: 'home', anchor: hash.startsWith('#') && !hash.startsWith('#/') ? hash.slice(1) : '' }
}

export default function App() {
  const [route, setRoute] = useState(() => parseRoute())

  useEffect(() => {
    const onHash = () => setRoute(parseRoute())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    if (route.page !== 'home') return
    if (route.anchor) {
      // wait a frame so the home sections exist
      requestAnimationFrame(() => {
        const el = document.getElementById(route.anchor)
        if (el) el.scrollIntoView({ behavior: 'auto', block: 'start' })
        if (window.location.hash.startsWith('#/design/')) {
          history.replaceState(null, '', `${window.location.pathname}${window.location.search}#${route.anchor}`)
        }
      })
    }
  }, [route])

  const onDesign = route.page === 'design'

  return (
    <Layout page={onDesign ? 'design' : 'home'}>
      {onDesign ? <Stepper key={window.location.hash} /> : <><Home /><ExperienceOffer /></>}
    </Layout>
  )
}
