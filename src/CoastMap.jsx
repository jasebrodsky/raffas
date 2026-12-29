import { useId } from 'react'

// Illustrated, schematic coastline of Rio from the Aterro (Flamengo) to Recreio,
// traced from OpenStreetMap coastline data and simplified. The long Barra stretch is
// compressed. Sugarloaf, Dois Irmãos and Pedra do Pontal are landmarks only (no pins).

const COAST_LINE =
  'M84 30 L52 54 L74 96 C86 110 98 112 104 98 C110 96 118 100 112 82 C118 76 134 76 144 96 C140 102 128 92 124 106 C130 118 136 124 150 130 L184 158 C194 170 192 180 190 186 C190 196 196 202 214 208 L238 210 L256 192 L278 210 C270 232 262 250 250 261 C236 264 214 262 198 256 C190 250 176 246 164 256 C150 250 130 248 120 252 C120 262 132 264 146 262 C156 268 162 278 154 292 C148 304 152 316 166 314 C180 312 196 298 214 294 C226 294 234 300 224 316 C220 328 230 334 232 346 C236 356 250 356 258 344 C262 334 270 330 286 328 C320 322 360 322 392 330 C414 336 432 350 440 368 C444 378 432 386 424 388 C440 386 458 384 470 390 C476 392 472 384 474 376 C484 362 494 352 512 340 C540 322 566 300 590 288 C606 280 620 272 636 273 C650 270 664 270 674 276 C676 284 684 282 690 282 C704 286 716 292 726 290 C728 282 732 274 740 268 C770 262 790 262 804 270 C814 270 830 276 838 282 C844 292 852 304 856 312 C858 306 862 300 870 304 C876 300 876 294 884 288 C892 284 900 276 908 262 C920 244 940 222 962 204 C990 186 1040 164 1106 147 C1140 140 1180 139 1228 141 C1246 146 1262 154 1268 162 C1272 172 1276 182 1278 183 C1281 180 1278 174 1274 166 C1268 158 1266 152 1270 143 C1290 141 1312 141 1330 144 L1346 155'

const COAST_LAND = COAST_LINE + ' L1400 0 L0 0 Z'

// Pin positions on the coastline, in coastal order.
const COAST_PINS = {
  flamengo: [168, 141],
  botafogo: [273, 196],
  leme: [287, 324],
  copacabana: [401, 328],
  arpoador: [474, 386],
  ipanema: [518, 329],
  leblon: [614, 272],
  barra: [909, 255],
  recreio: [1236, 141],
}

const Sugarloaf = () => (
  <g className="coast-landmark" aria-hidden="true">
    <path d="M196 326 C202 314 208 302 215 296 C219 293 222 296 224 301 C229 310 233 320 238 330" />
    <path d="M186 332 C189 324 193 319 198 318 C202 322 204 327 206 332" />
  </g>
)
const DoisIrmaos = () => (
  <g className="coast-landmark" aria-hidden="true">
    <path d="M612 256 C620 244 626 232 632 226 C636 232 638 236 641 238 C645 230 650 222 656 218 C664 228 672 244 680 254" />
  </g>
)
const Pontal = () => (
  <g className="coast-landmark coast-landmark-rock" aria-hidden="true">
    <path d="M1262 196 C1265 187 1272 183 1280 185 C1287 187 1290 193 1288 198 C1280 202 1269 202 1262 196 Z" />
  </g>
)

export default function CoastMap({
  beaches,
  activeId,
  selectedId,
  onSelect,
  onPreview,
  labelFor,
  ariaLabel,
  landmarkLabels = {},
  orientation = 'horizontal',
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const vertical = orientation === 'vertical'
  // Vertical (mobile): rotate the drawing so the coast runs top (Flamengo) to bottom (Recreio).
  const tf = vertical ? 'translate(300 0) rotate(90)' : undefined
  const viewBox = '0 0 1400 440'
  const pt = ([x, y]) => (vertical ? [300 - y, x] : [x, y])

  return (
    <div className={'coast-map' + (vertical ? ' is-vertical' : '')}>
      <svg viewBox={viewBox} className="coast-map-svg" role="group" aria-label={ariaLabel}>
        <defs>
          <clipPath id={'coast-clip-' + uid}>
            <rect x="0" y="0" width="1400" height="440" />
          </clipPath>
        </defs>
        <rect className="coast-sea" x="0" y="0" width="1400" height="440" />
        <g transform={tf}>
          <path className="coast-land" d={COAST_LAND} />
          <path className="coast-line" d={COAST_LINE} />
          <Sugarloaf />
          <DoisIrmaos />
          <Pontal />
          {/* sea tint lines */}
          <path className="coast-sea-line" d="M60 330 C80 336 96 332 104 320" />
          <path className="coast-sea-line" d="M330 372 C380 380 430 376 470 366" />
          <path className="coast-sea-line" d="M760 350 C840 356 920 340 980 312" />
        </g>
        {/* landmark labels, kept upright */}
        {[
          ['sugarloaf', [178, 292]],
          ['doisirmaos', [652, 222]],
          ['pontal', [1276, 216]],
        ].map(([key, pos]) => {
          if (!landmarkLabels[key]) return null
          const [x, y] = pt(pos)
          return (
            <text key={key} className="coast-landmark-label" x={x} y={y} textAnchor="middle">
              {landmarkLabels[key]}
            </text>
          )
        })}
        {beaches.map((b) => {
          const pos = COAST_PINS[b.id]
          if (!pos) return null
          const [x, y] = pt(pos)
          const active = activeId === b.id
          const selected = selectedId === b.id
          // Label placement chosen per beach so labels never overlap pins or each other.
          let lx = x
          let ly = y
          let anchor = 'middle'
          const place = {
            flamengo: [-14, 5, 'end'],
            botafogo: [0, -16, 'middle'],
            leme: [-14, 6, 'end'],
            copacabana: [0, -16, 'middle'],
            arpoador: [16, 8, 'start'],
            ipanema: [0, 28, 'middle'],
            leblon: [0, -16, 'middle'],
            barra: [0, -16, 'middle'],
            recreio: [0, -16, 'middle'],
          }[b.id]
          if (place) {
            lx = x + place[0]
            ly = y + place[1]
            anchor = place[2]
          }
          return (
            <g
              key={b.id}
              className={'coast-pin' + (active ? ' is-active' : '') + (selected ? ' is-selected' : '')}
              role="button"
              tabIndex={0}
              aria-pressed={selected}
              aria-label={labelFor(b)}
              onClick={() => onSelect(b.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onSelect(b.id)
                }
              }}
              onMouseEnter={() => onPreview?.(b.id)}
              onMouseLeave={() => onPreview?.(null)}
              onFocus={() => onPreview?.(b.id)}
              onBlur={() => onPreview?.(null)}
            >
              <circle className="coast-pin-hit" cx={x} cy={y} r="20" />
              <circle className="coast-pin-halo" cx={x} cy={y} r="14" />
              <circle className="coast-pin-dot" cx={x} cy={y} r={selected ? 7 : 5.5} />
              <text className="coast-pin-label" x={lx} y={ly} textAnchor={anchor}>
                {b.name.replace(' · Posto 9', '')}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
