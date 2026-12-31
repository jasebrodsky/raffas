// Keeps the last two words of a text block together so no line ends with a single word alone.
const SEL = 'h1,h2,h3,h4,h5,h6,p,li,button,a,legend,summary,figcaption,dt,dd,blockquote,label,span,strong,small,em'
const BLOCKISH = new Set(['block', 'inline-block', 'flex', 'inline-flex', 'grid', 'inline-grid', 'list-item', 'flow-root'])

function textNodes(el) {
  const out = []
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  let n
  while ((n = w.nextNode())) out.push(n)
  return out
}

function isLeafText(el) {
  for (const c of el.children) {
    const d = getComputedStyle(c).display
    if (d !== 'inline' && d !== 'contents' && c.tagName !== 'BR' && !(d === 'block' && c.parentElement && /^H[1-6]$/.test(c.parentElement.tagName))) return false
    if (!isLeafText(c)) return false
  }
  return true
}

function fixEl(el) {
  if (!BLOCKISH.has(getComputedStyle(el).display)) {
    // inline element: only if it is the whole content of a block parent
    const par = el.parentElement
    if (!par || !BLOCKISH.has(getComputedStyle(par).display)) return
  }
  if (!isLeafText(el)) return
  const nodes = textNodes(el)
  // last whitespace that separates two words, scanning from the end
  for (let i = nodes.length - 1; i >= 0; i--) {
    const n = nodes[i]
    const t = n.textContent
    for (let j = t.length - 1; j >= 0; j--) {
      if (t[j] !== ' ') continue
      const after = t.slice(j + 1) + nodes.slice(i + 1).map((x) => x.textContent).join('')
      const before = nodes.slice(0, i).map((x) => x.textContent).join('') + t.slice(0, j)
      if (!/\S/.test(after) || !/\S/.test(before)) continue
      n.textContent = t.slice(0, j) + '\u00a0' + t.slice(j + 1)
      for (const c of el.querySelectorAll('em')) if (getComputedStyle(c).display === 'block') c.style.display = 'inline'
      el.dataset.orphanFixed = '1'
      return
    }
  }
  const em = el.querySelector(':scope > em')
  if (em && getComputedStyle(em).display === 'block') {
    em.style.display = 'inline'
    const prev = em.previousSibling
    if (prev && prev.nodeType === 3) prev.textContent = prev.textContent.replace(/\s*$/, '') + '\u00a0'
    else el.insertBefore(document.createTextNode('\u00a0'), em)
    el.dataset.orphanFixed = '1'
  }
}

function lastLineSingle(el) {
  const words = []
  for (const n of textNodes(el)) {
    const t = n.textContent
    const re = /\S+/g
    let m
    while ((m = re.exec(t))) {
      const rg = document.createRange()
      rg.setStart(n, m.index)
      rg.setEnd(n, m.index + m[0].length)
      const rc = rg.getBoundingClientRect()
      if (rc.width) words.push({ top: rc.top, w: m[0] })
    }
  }
  if (words.length < 2) return false
  const lines = []
  for (const wd of words) {
    const L = lines.find((l) => Math.abs(l.top - wd.top) < 6)
    if (L) L.n++
    else lines.push({ top: wd.top, n: 1 })
  }
  if (lines.length < 2) return false
  lines.sort((a, b) => a.top - b.top)
  return lines[lines.length - 1].n === 1
}

let timer = 0
export function fixOrphans(root = document.body) {
  if (!root) return
  const els = root.querySelectorAll(SEL)
  for (const el of els) {
    if (el.dataset.orphanFixed) continue
    if (!el.getClientRects().length) continue
    try {
      if (lastLineSingle(el)) fixEl(el)
    } catch { /* ignore */ }
  }
}

export function startOrphanFix() {
  const run = () => { clearTimeout(timer); timer = setTimeout(() => fixOrphans(), 120) }
  run()
  const mo = new MutationObserver(run)
  mo.observe(document.body, { childList: true, subtree: true, characterData: true })
  window.addEventListener('resize', run)
  window.addEventListener('hashchange', run)
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(run)
}
