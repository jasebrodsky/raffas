import { useId } from 'react'
import { cutGroups, detailGroups, fabrics, fitOptions, fittingSlots, measurementFields, pieces, prints, receiveOptions, sizeCharts, stepperColors } from './stepperData'

export const find = (list, id) => list.find((x) => x.id === id)
export const label = (opt) => (opt ? `${opt.pt} · ${opt.en}` : '—')

export function pieceName(id) {
  const p = find(pieces, id)
  return p ? `${p.pt} · ${p.en}` : '—'
}

export function cutSummary(d) {
  if (!d.piece) return []
  return cutGroups[d.piece].map((g) => ({ title: `${g.pt} · ${g.en}`, value: label(find(g.options, d.cut[g.key])) }))
}

export function detailSummary(d) {
  if (!d.piece) return []
  return detailGroups[d.piece].map((g) => ({ title: `${g.pt} · ${g.en}`, value: label(find(g.options, d.details[g.key])) }))
}

export function fabricSummary(d) {
  const c = find(stepperColors, d.color)
  return [
    { title: 'Tecido · Fabric', value: label(find(fabrics, d.fabric)) },
    { title: 'Estampa · Print', value: label(find(prints, d.print)) },
    { title: 'Cor · Color', value: c ? c.name : '—' },
  ]
}

export function fitSummary(d) {
  const f = find(fitOptions, d.fit)
  if (!f) return '—'
  if (d.fit === 'size' && d.size) return `${f.pt} · ${f.en}: ${d.size}`
  if (d.fit === 'measurements') {
    const fields = measurementFields[d.piece === 'bikini' ? 'bikini' : 'men']
    const vals = fields.filter((m) => d.measurements[m.key]).map((m) => `${m.en.toLowerCase()} ${d.measurements[m.key]} ${d.unit}`)
    return vals.length ? `${f.pt} · ${f.en}: ${vals.join(', ')}` : `${f.pt} · ${f.en}`
  }
  if (d.fit === 'fitting') {
    const slot = find(fittingSlots, d.fittingSlot)
    const when = [d.fittingDate, slot ? slot.en.toLowerCase() : ''].filter(Boolean).join(', ')
    return when ? `${f.pt} · ${f.en} (${when})` : `${f.pt} · ${f.en}`
  }
  return `${f.pt} · ${f.en}`
}

export function reviewSummary(d) {
  return [
    { title: 'Receber · Receive', value: label(find(receiveOptions, d.receive)) },
    { title: 'Partida · Departure', value: d.departure || '—' },
  ]
}

export function chartFor(piece) {
  return piece === 'bikini' ? sizeCharts.bikini : sizeCharts.men
}

/* ---------- Garment illustration (drawn, not a photo) ---------- */

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16)
  const r = Math.max(0, Math.min(255, (n >> 16) + amt))
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt))
  const b = Math.max(0, Math.min(255, (n & 255) + amt))
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`
}

function Pattern({ id, print, color }) {
  const light = ['#D8C8B4', '#F3EBDD', '#E2B04A', '#6FB7C4'].includes(color.toUpperCase())
  const ink = light ? 'rgba(48,35,31,0.38)' : 'rgba(244,239,230,0.55)'
  if (print === 'stripes') {
    return (
      <pattern id={id} width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(0)">
        <rect width="14" height="14" fill={color} />
        <rect width="5" height="14" fill={ink} />
      </pattern>
    )
  }
  if (print === 'waves') {
    return (
      <pattern id={id} width="28" height="14" patternUnits="userSpaceOnUse">
        <rect width="28" height="14" fill={color} />
        <path d="M0 7 Q7 1 14 7 T28 7" fill="none" stroke={ink} strokeWidth="2" />
      </pattern>
    )
  }
  if (print === 'dots') {
    return (
      <pattern id={id} width="16" height="16" patternUnits="userSpaceOnUse">
        <rect width="16" height="16" fill={color} />
        <circle cx="8" cy="8" r="2.6" fill={ink} />
      </pattern>
    )
  }
  return null
}

const STROKE = 'rgba(48,35,31,0.55)'

function BikiniTop({ style, fill }) {
  const common = { fill, stroke: STROKE, strokeWidth: 1.6, strokeLinejoin: 'round' }
  if (style === 'bandeau') {
    return (
      <g>
        <path d="M62 62 Q120 50 178 62 L176 104 Q120 116 64 104 Z" {...common} />
        <path d="M70 70 Q120 60 170 70" fill="none" stroke={STROKE} strokeWidth="1" opacity="0.5" />
      </g>
    )
  }
  if (style === 'halter') {
    return (
      <g>
        <path d="M120 22 L112 40 M120 22 L128 40" stroke={STROKE} strokeWidth="2" fill="none" />
        <path d="M112 42 Q120 36 128 42 L172 78 Q150 112 120 112 Q90 112 68 78 Z" {...common} />
      </g>
    )
  }
  if (style === 'structured') {
    return (
      <g>
        <path d="M74 30 L80 58 M166 30 L160 58" stroke={STROKE} strokeWidth="2.4" fill="none" />
        <path d="M66 58 L104 58 Q110 100 84 104 Q62 100 66 58 Z" {...common} />
        <path d="M136 58 L174 58 Q178 100 156 104 Q130 100 136 58 Z" {...common} />
        <path d="M104 76 Q120 70 136 76" stroke={STROKE} strokeWidth="2" fill="none" />
      </g>
    )
  }
  if (style === 'ruched') {
    return (
      <g>
        <path d="M76 28 L84 56 M164 28 L156 56" stroke={STROKE} strokeWidth="2" fill="none" />
        <path d="M64 56 Q120 48 176 56 Q180 104 120 112 Q60 104 64 56 Z" {...common} />
        {[68, 78, 88].map((y) => (
          <path key={y} d={`M72 ${y} Q120 ${y - 6} 168 ${y}`} fill="none" stroke={STROKE} strokeWidth="0.9" opacity="0.45" />
        ))}
      </g>
    )
  }
  // triangle (default)
  return (
    <g>
      <path d="M84 26 L88 52 M156 26 L152 52" stroke={STROKE} strokeWidth="2" fill="none" />
      <path d="M88 52 L62 98 L112 98 Z" {...common} />
      <path d="M152 52 L128 98 L178 98 Z" {...common} />
      <path d="M62 98 L40 92 M178 98 L200 92" stroke={STROKE} strokeWidth="2" fill="none" />
      <path d="M112 98 L128 98" stroke={STROKE} strokeWidth="2" />
    </g>
  )
}

function BikiniBottom({ style, fill, coverage }) {
  const common = { fill, stroke: STROKE, strokeWidth: 1.6, strokeLinejoin: 'round' }
  const dip = coverage === 'more' ? 214 : coverage === 'less' ? 196 : 204
  if (style === 'tie') {
    return (
      <g>
        <path d="M66 150 Q60 140 78 140 M174 150 Q180 140 162 140" stroke={STROKE} strokeWidth="2" fill="none" />
        <path d="M56 150 L50 142 M56 150 L48 156 M184 150 L190 142 M184 150 L192 156" stroke={STROKE} strokeWidth="2" fill="none" />
        <path d={`M66 150 L174 150 Q170 190 120 ${dip + 8} Q70 190 66 150 Z`} {...common} />
      </g>
    )
  }
  if (style === 'highcut') {
    return <path d={`M70 160 Q64 146 86 146 L154 146 Q176 146 170 160 Q150 196 120 ${dip + 6} Q90 196 70 160 Z`} {...common} />
  }
  if (style === 'cheeky') {
    return <path d={`M72 150 L168 150 Q172 184 120 ${dip - 2} Q68 184 72 150 Z`} {...common} />
  }
  if (style === 'full') {
    return <path d="M62 148 L178 148 Q182 200 120 222 Q58 200 62 148 Z" {...common} />
  }
  return <path d={`M64 148 L176 148 Q178 196 120 ${dip + 10} Q62 196 64 148 Z`} {...common} />
}

function Sunga({ rise, leg, fill }) {
  const common = { fill, stroke: STROKE, strokeWidth: 1.6, strokeLinejoin: 'round' }
  const top = rise === 'high' ? 70 : rise === 'low' ? 104 : 86
  if (leg === 'trunk') {
    return (
      <g>
        <path d={`M66 ${top} L174 ${top} L178 ${top + 96} L128 ${top + 96} L120 ${top + 70} L112 ${top + 96} L62 ${top + 96} Z`} {...common} />
        <path d={`M66 ${top + 12} L174 ${top + 12}`} stroke={STROKE} strokeWidth="1" opacity="0.5" />
      </g>
    )
  }
  if (leg === 'square') {
    return (
      <g>
        <path d={`M62 ${top} L178 ${top} L180 ${top + 70} L130 ${top + 76} L120 ${top + 62} L110 ${top + 76} L60 ${top + 70} Z`} {...common} />
        <path d={`M62 ${top + 12} L178 ${top + 12}`} stroke={STROKE} strokeWidth="1" opacity="0.5" />
      </g>
    )
  }
  return (
    <g>
      <path d={`M64 ${top} L176 ${top} Q172 ${top + 60} 124 ${top + 104} L120 ${top + 96} L116 ${top + 104} Q68 ${top + 60} 64 ${top} Z`} {...common} />
      <path d={`M64 ${top + 12} L176 ${top + 12}`} stroke={STROKE} strokeWidth="1" opacity="0.5" />
    </g>
  )
}

function Shorts({ length, waist, hem, pockets, fill }) {
  const common = { fill, stroke: STROKE, strokeWidth: 1.6, strokeLinejoin: 'round' }
  const bottom = length === 'short' ? 176 : length === 'knee' ? 262 : 214
  const sideDip = hem === 'curved' ? 12 : 0
  return (
    <g>
      <path
        d={`M62 64 L178 64 L186 ${bottom - sideDip} Q186 ${bottom} 176 ${bottom} L128 ${bottom} L120 ${bottom - 52} L112 ${bottom} L64 ${bottom} Q54 ${bottom} 54 ${bottom - sideDip} Z`}
        {...common}
      />
      <path d="M62 80 L178 80" stroke={STROKE} strokeWidth="1.2" opacity="0.55" />
      {waist !== 'elastic' && (
        <g>
          <path d="M112 72 Q104 96 100 104 M128 72 Q136 96 140 104" stroke={STROKE} strokeWidth="2" fill="none" />
          <circle cx="100" cy="106" r="2.4" fill={STROKE} />
          <circle cx="140" cy="106" r="2.4" fill={STROKE} />
        </g>
      )}
      {pockets && pockets !== 'none' && (
        <g>
          <path d="M64 92 L80 104 M176 92 L160 104" stroke={STROKE} strokeWidth="1.2" opacity="0.7" />
        </g>
      )}
    </g>
  )
}

export function GarmentPreview({ d, compact = false }) {
  const uid = useId().replace(/:/g, '')
  const color = find(stepperColors, d.color)?.hex || '#D8C8B4'
  const patterned = d.print && d.print !== 'solid'
  const fill = patterned ? `url(#p${uid})` : color
  const piece = d.piece
  const name = piece ? find(pieces, piece) : null

  return (
    <figure className={`garment${compact ? ' garment-compact' : ''}`}>
      <svg viewBox="0 0 240 290" role="img" aria-label={name ? `Illustration of your ${name.en.toLowerCase()} design` : 'Illustration of a swimwear design'}>
        <defs>
          <Pattern id={`p${uid}`} print={d.print} color={color} />
        </defs>
        <rect x="0" y="0" width="240" height="290" fill="#EFE6D8" />
        <circle cx="120" cy="150" r="104" fill={shade('#E8D9C4', 6)} opacity="0.7" />
        {!piece && (
          <g opacity="0.55">
            <BikiniTop style="triangle" fill="#D8C8B4" />
            <BikiniBottom style="classic" fill="#D8C8B4" />
          </g>
        )}
        {piece === 'bikini' && (
          <g>
            <BikiniTop style={d.cut.top} fill={fill} />
            <BikiniBottom style={d.cut.bottom} fill={fill} coverage={d.details.coverage} />
          </g>
        )}
        {piece === 'sunga' && <Sunga rise={d.cut.rise} leg={d.cut.leg} fill={fill} />}
        {piece === 'shorts' && <Shorts length={d.cut.length} waist={d.cut.waist} hem={d.details.hem} pockets={d.details.pockets} fill={fill} />}
        {d.initials && piece && (
          <text x="196" y="262" textAnchor="middle" fontFamily="'Cormorant Garamond', serif" fontSize="20" fontStyle="italic" fill="#30231F">
            {d.initials}
          </text>
        )}
      </svg>
      {!compact && (
        <figcaption>
          <span lang="pt-BR">Prévia ilustrada</span> · Illustrated preview
          {name ? ` · ${name.pt}` : ''}
        </figcaption>
      )}
    </figure>
  )
}

/* A tasteful non-photo treatment for men's swim shorts (no suitable licensed photo yet). */
export function ShortsIllustration() {
  return (
    <div className="shorts-art" role="img" aria-label="Illustrated men's swim shorts in sand and ocean tones, with a drawstring waist.">
      <svg viewBox="0 0 400 320" aria-hidden="true">
        <rect width="400" height="320" fill="#E8D9C4" />
        <circle cx="300" cy="70" r="120" fill="#F4EFE6" opacity="0.55" />
        <path d="M0 262 Q60 246 120 262 T240 262 T360 262 T480 262" fill="none" stroke="#2F7F95" strokeWidth="2" opacity="0.45" />
        <path d="M0 282 Q60 266 120 282 T240 282 T360 282 T480 282" fill="none" stroke="#6FB7C4" strokeWidth="2" opacity="0.5" />
        <g transform="translate(96 44) scale(0.86)">
          <path d="M62 64 L178 64 L188 236 L128 236 L120 176 L112 236 L52 236 Z" fill="#2F7F95" stroke="rgba(48,35,31,0.55)" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M62 82 L178 82" stroke="rgba(244,239,230,0.7)" strokeWidth="1.4" />
          <path d="M112 73 Q102 100 98 112 M128 73 Q138 100 142 112" stroke="#F4EFE6" strokeWidth="2.2" fill="none" />
          <circle cx="98" cy="114" r="2.6" fill="#F4EFE6" />
          <circle cx="142" cy="114" r="2.6" fill="#F4EFE6" />
          <path d="M62 96 L80 110" stroke="rgba(244,239,230,0.6)" strokeWidth="1.4" />
        </g>
      </svg>
      <span className="shorts-art-label"><span lang="pt-BR">Ilustração</span> · Illustration</span>
    </div>
  )
}
