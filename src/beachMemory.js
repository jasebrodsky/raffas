import { useEffect, useState } from 'react'
import { beaches } from './content'

// Version C: the beach showing or picked in the hero is remembered across the home page and the wizard.
const KEY = 'raffas.beaches.chosen.v1'
const EVENT = 'raffas:beach-chosen'
const valid = (id) => beaches.some((b) => b.id === id)

export function getChosenBeach() {
  try {
    const id = localStorage.getItem(KEY)
    return valid(id) ? id : null
  } catch {
    return null
  }
}

export function setChosenBeach(id) {
  if (!valid(id)) return
  try {
    if (localStorage.getItem(KEY) === id) return
    localStorage.setItem(KEY, id)
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: id }))
}

export function useChosenBeach() {
  const [id, setId] = useState(() => (typeof window === 'undefined' ? null : getChosenBeach()))
  useEffect(() => {
    const on = (e) => setId(e.detail)
    window.addEventListener(EVENT, on)
    return () => window.removeEventListener(EVENT, on)
  }, [])
  return id
}

// "22°59′12″S 43°12′15″W" -> "22°59′S 43°12′W" (degrees and minutes, for embroidery)
export function shortCoords(coords) {
  if (!coords) return ''
  return coords.replace(/(\d+°\d+′)\d+″/g, '$1')
}
