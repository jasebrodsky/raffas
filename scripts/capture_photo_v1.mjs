import { chromium } from '/usr/local/lib/pnpm/5/.pnpm/playwright@1.63.0-alpha-2026-08-31/node_modules/playwright/index.mjs'
import { spawn } from 'node:child_process'

const vite = spawn('npx', ['vite', 'preview', '--port', '4232', '--strictPort'], {
  cwd: '/workspace/raffas',
  stdio: 'pipe',
})

await new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('Vite preview timeout')), 15000)
  vite.stdout.on('data', (d) => {
    if (d.toString().includes('4232')) {
      clearTimeout(timer)
      resolve()
    }
  })
  vite.stderr.on('data', (d) => process.stderr.write(d))
})

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})

const ERRORS = []

const SHOTS = [
  {
    file: 'photo-v1-step1-desktop.png',
    vp: { width: 1360, height: 920 },
    state: { step: 0, piece: 'bikini', print: 'calcadao', color: 'original', patternScale: 'classic', fabric: 'matte' },
  },
  {
    file: 'photo-v1-bikini-calcadao-desktop.png',
    vp: { width: 1360, height: 920 },
    state: { step: 1, piece: 'bikini', print: 'calcadao', color: 'original', patternScale: 'classic', fabric: 'matte' },
  },
  {
    file: 'photo-v1-bikini-jungle-desktop.png',
    vp: { width: 1360, height: 920 },
    state: { step: 1, piece: 'bikini', print: 'floresta', color: 'original', patternScale: 'classic', fabric: 'ribbed' },
  },
  {
    file: 'photo-v1-sunga-caipirinha-desktop.png',
    vp: { width: 1360, height: 920 },
    state: { step: 1, piece: 'sunga', print: 'caipirinha', color: 'original', patternScale: 'classic', fabric: 'matte' },
  },
  {
    file: 'photo-v1-sunga-solid-desktop.png',
    vp: { width: 1360, height: 920 },
    state: { step: 1, piece: 'sunga', print: 'solid', color: 'terracota', patternScale: 'classic', fabric: 'textured' },
  },
  {
    file: 'photo-v1-shorts-samba-desktop.png',
    vp: { width: 1360, height: 920 },
    state: { step: 1, piece: 'shorts', print: 'samba', color: 'original', patternScale: 'classic', fabric: 'matte' },
  },
  {
    file: 'photo-v1-shorts-beach-desktop.png',
    vp: { width: 1360, height: 920 },
    state: { step: 1, piece: 'shorts', print: 'praia', color: 'original', patternScale: 'classic', fabric: 'matte' },
  },
  {
    file: 'photo-v1-canga-arpoador-desktop.png',
    vp: { width: 1360, height: 920 },
    state: { step: 1, piece: 'canga', print: 'arpoador', color: 'original', patternScale: 'bold', fabric: 'textured' },
  },
  {
    file: 'photo-v1-review-desktop.png',
    vp: { width: 1360, height: 920 },
    state: {
      step: 5,
      piece: 'bikini',
      print: 'arpoador',
      color: 'original',
      patternScale: 'classic',
      fabric: 'matte',
      cut: { top: 'triangle', bottom: 'tie' },
      details: { ties: 'self', hardware: 'gold', coverage: 'classic' },
      initials: 'R.S',
      fit: 'fitting',
      fittingDate: '2027-01-16',
      fittingSlot: 'afternoon',
      receive: 'pickup',
    },
  },
  {
    file: 'photo-v1-mobile-bikini.png',
    vp: { width: 390, height: 844 },
    state: { step: 1, piece: 'bikini', print: 'tucano', color: 'original', patternScale: 'classic', fabric: 'matte' },
  },
  {
    file: 'photo-v1-mobile-sunga.png',
    vp: { width: 390, height: 844 },
    state: { step: 1, piece: 'sunga', print: 'calcadao', color: 'oceano', patternScale: 'classic', fabric: 'matte' },
  },
]

try {
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 920 }, deviceScaleFactor: 1.5 })
  const page = await ctx.newPage()
  let currentFile = ''
  page.on('pageerror', (e) => ERRORS.push(`[${currentFile}] pageerror: ${e.message}`))
  page.on('console', (m) => {
    if (m.type() === 'error') ERRORS.push(`[${currentFile}] console.error: ${m.text()}`)
  })

  await page.goto('http://localhost:4232/#/design', { waitUntil: 'networkidle' })

  for (const s of SHOTS) {
    currentFile = s.file
    await page.setViewportSize(s.vp)
    await page.evaluate((st) => {
      localStorage.setItem('raffas.design.v2', JSON.stringify(st))
    }, s.state)
    await page.reload({ waitUntil: 'networkidle' })
    await page.waitForSelector('.photo-customizer-canvas canvas', { state: 'attached', timeout: 10000 })
    await page.waitForTimeout(700)
    await page.screenshot({ path: `/workspace/raffas/screens/${s.file}`, fullPage: false })
    console.log('Captured', s.file)
  }
  await ctx.close()
} finally {
  await browser.close()
  vite.kill()
}

console.log('TOTAL ERRORS:', ERRORS.length)
if (ERRORS.length) {
  console.log(ERRORS.join('\n'))
  process.exit(1)
}
