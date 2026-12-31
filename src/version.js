import { useSyncExternalStore } from 'react'

// Site version for comparing the two home moments experiences:
//   a = the live version (0c46985): three-column price cards per moment (default)
//   b = the moment builder: photo cards + #/moment/<id> builder
//   c = beaches: 11 Zona Sul beach prints, beachwear only, beaches wizard
// Priority: ?v=a|b|c in the URL (before or inside the hash) > localStorage > 'a'.
const KEY = 'raffas.version'
const ALL = ['a', 'b', 'c', 'd', 'e', 'f', 'g']
// Versions that share the Version C beaches homepage and wizard shell (D and E differ only in the wizard flow).
export const isBeachVersion = (v) => v === 'c' || v === 'd' || v === 'e' || v === 'f' || v === 'g'
// Version F is Version D plus the lookbook hero and the guided piece step.
// Version G is Version F, beachwear first.
export const isDVersion = (v) => v === 'd' || v === 'f' || v === 'g'
export const isLookbookVersion = (v) => v === 'f' || v === 'g'
const listeners = new Set()

function fromParams(search) {
  const v = new URLSearchParams(search).get('v')
  return ALL.includes(v) ? v : null
}

function urlVersion() {
  const fromSearch = fromParams(window.location.search)
  if (fromSearch) return fromSearch
  const hash = window.location.hash
  const q = hash.indexOf('?')
  return q >= 0 ? fromParams(hash.slice(q + 1)) : null
}

function stored() {
  try {
    const v = localStorage.getItem(KEY)
    return ALL.includes(v) ? v : null
  } catch {
    return null
  }
}

function store(v) {
  try {
    localStorage.setItem(KEY, v)
  } catch {
    /* ignore */
  }
}

let current = (() => {
  const u = urlVersion()
  if (u) store(u)
  return u || stored() || 'a'
})()

function emit() {
  listeners.forEach((fn) => fn())
}

function syncFromUrl() {
  const u = urlVersion()
  if (u && u !== current) {
    current = u
    store(u)
    emit()
  }
}
window.addEventListener('hashchange', syncFromUrl)
window.addEventListener('popstate', syncFromUrl)

export function setVersion(v) {
  if (!ALL.includes(v)) return
  current = v
  store(v)
  // Keep the address bar shareable: reflect the choice in ?v=
  const url = new URL(window.location.href)
  url.searchParams.set('v', v)
  const hash = url.hash
  const q = hash.indexOf('?')
  if (q >= 0) {
    const hp = new URLSearchParams(hash.slice(q + 1))
    if (hp.has('v')) {
      hp.set('v', v)
      url.hash = `${hash.slice(0, q)}?${hp.toString()}`
    }
  }
  history.replaceState(history.state, '', url.toString())
  emit()
}

function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function useVersion() {
  return useSyncExternalStore(subscribe, () => current, () => 'a')
}
