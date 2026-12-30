import { useEffect, useState } from 'react'
import Home from './Home'
import Stepper from './Stepper'
import BeachesWizard from './BeachesWizard'
import { useVersion, isBeachVersion } from './version'
import MomentBuilder from './MomentBuilder'
import { Layout } from './ui'
import IntroAnimation from './IntroAnimation'

// Routes (hash-based so deep links work on GitHub Pages without server rewrites):
//   #/design            -> the design stepper
//   #/design/<section>  -> home, scrolled to <section> (used by nav links on the stepper page)
//   #/moment/<id>       -> the builder for one Rio moment (beach, samba, lapa)
export function parseRoute(hash = window.location.hash) {
  if (hash === '#/design' || hash === '#/design/' || hash.startsWith('#/design?')) return { page: 'design' }
  if (hash.startsWith('#/design/')) return { page: 'home', anchor: hash.slice('#/design/'.length) }
  if (hash.startsWith('#/moment/')) return { page: 'moment', momentId: hash.slice('#/moment/'.length).split('?')[0] }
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
  const version = useVersion()
  const isC = isBeachVersion(version)
  // Version C has no moment builder (beachwear only): moment links fall back to the home.
  const onMoment = route.page === 'moment' && !isC

  return (
    <>
    <IntroAnimation />
    <Layout page={onDesign ? 'design' : onMoment ? 'moment' : 'home'}>
      {onDesign ? (
        isC ? <BeachesWizard key={version + window.location.hash} /> : <Stepper key={window.location.hash} />
      ) : onMoment ? (
        <MomentBuilder key={route.momentId} momentId={route.momentId} />
      ) : (
        <Home />
      )}
    </Layout>
    </>
  )
}
