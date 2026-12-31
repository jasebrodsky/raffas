import { GiftPage as GiftFlowPage } from './DGift'
import { useEffect, useState } from 'react'
import Home from './Home'
import Stepper from './Stepper'
import BeachesWizard from './BeachesWizard'
import { useVersion, isBeachVersion, isDVersion } from './version'
import MomentBuilder from './MomentBuilder'
import DFlow from './DFlow'
import { AccountPage, OrderPage, PolicyPage, GiftPage, RedeemPage } from './DPages'
import { SharedDesignPage, ContactPage } from './DSocial'
import { PlatformPage } from './DPlatform'
import { Layout } from './ui'
import { GBeachPage, GPiecePage, GBeachDayPage, beachBySlug } from './GPages'
import IntroAnimation from './IntroAnimation'

// Routes (hash-based so deep links work on GitHub Pages without server rewrites):
//   #/design            -> the design stepper
//   #/design/<section>  -> home, scrolled to <section> (used by nav links on the stepper page)
//   #/moment/<id>       -> the builder for one Rio moment (beach, samba, lapa)
export function parseRoute(hash = window.location.hash) {
  if (hash === '#/design' || hash === '#/design/' || hash.startsWith('#/design?')) return { page: 'design' }
  if (hash.startsWith('#/beach/')) {
    const [slug, piece] = hash.slice('#/beach/'.length).split('?')[0].split('/')
    return { page: 'gbeach', slug, piece: piece || null }
  }
  if (hash === '#/beach-day' || hash.startsWith('#/beach-day?') || hash.startsWith('#/beach-day/')) return { page: 'design', day: true, legacyDay: hash }
  if (hash.startsWith('#/design/')) return { page: 'home', anchor: hash.slice('#/design/'.length) }
  const dpage = hash.replace(/^#\//, '').split('?')[0].replace(/\/$/, '')
  if (['account', 'order', 'gift', 'shipping', 'exchanges', 'privacy', 'terms', 'redeem', 'contact'].includes(dpage)) return { page: 'dpage', dpage }
  if (hash.startsWith('#/platform/')) return { page: 'dpage', dpage: 'platform', platform: hash.slice(11).split('?')[0] }
  if (hash.startsWith('#/d/')) return { page: 'dpage', dpage: 'shared', code: hash.slice(4).split('?')[0] }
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
    if (route.page === 'dpage' || route.page === 'gbeach') window.scrollTo(0, 0)
  }, [route])

  useEffect(() => {
    if (route.page !== 'home') return
    if (route.anchor) {
      requestAnimationFrame(() => {
        const el = document.getElementById(route.anchor)
        if (el) {
          const header = document.querySelector('.site-header')
          const offset = (header ? header.getBoundingClientRect().height : 0) + 12
          const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
          window.scrollTo({ top: Math.max(0, window.scrollY + el.getBoundingClientRect().top - offset), behavior: reduce ? 'auto' : 'smooth' })
        }
        if (window.location.hash.startsWith('#/design/')) {
          history.replaceState(null, '', `${window.location.pathname}${window.location.search}#${route.anchor}`)
        }
      })
    }
  }, [route])

  const onDesign = route.page === 'design'
  const version = useVersion()
  const isC = isBeachVersion(version)

  // d6: the standalone beach-day flow is merged into the single wizard.
  useEffect(() => {
    if (!route.legacyDay || !isDVersion(version) || version === 'g') return
    const q = route.legacyDay.split('?')[1] || ''
    const next = '#/design?day=1' + (q ? '&' + q : '')
    window.history.replaceState(null, '', next)
    setRoute(parseRoute(next))
  }, [route, version])

  // Version C has no moment builder (beachwear only): moment links fall back to the home.
  const onMoment = route.page === 'moment' && !isC

  return (
    <>
    <IntroAnimation />
    <Layout page={onDesign ? 'design' : onMoment ? 'moment' : 'home'}>
      {route.page === 'gbeach' && version === 'g' ? (
        route.piece ? <GPiecePage key={route.slug + route.piece} slug={route.slug} piece={route.piece} /> : <GBeachPage key={route.slug} slug={route.slug} />
      ) : route.page === 'design' && route.day && version === 'g' ? (
        <GBeachDayPage key={window.location.hash} />
      ) : route.page === 'dpage' && isDVersion(version) ? (
        route.dpage === 'account' ? <AccountPage /> : route.dpage === 'order' ? <OrderPage /> : route.dpage === 'gift' ? <GiftFlowPage /> : route.dpage === 'platform' ? <PlatformPage platform={route.platform} /> : route.dpage === 'redeem' ? <RedeemPage /> : route.dpage === 'contact' ? <ContactPage /> : route.dpage === 'shared' ? <SharedDesignPage code={route.code} /> : <PolicyPage kind={route.dpage} />
      ) : onDesign ? (
        isDVersion(version) ? <DFlow key={window.location.hash} mode={route.day ? 'day' : 'shop'} /> : isC ? <BeachesWizard key={version + window.location.hash} /> : <Stepper key={window.location.hash} />
      ) : onMoment ? (
        <MomentBuilder key={route.momentId} momentId={route.momentId} />
      ) : (
        <Home />
      )}
    </Layout>
    </>
  )
}
