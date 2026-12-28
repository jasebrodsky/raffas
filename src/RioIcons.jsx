// Custom Rio-inspired line marks for Raffa's.
// Drawn for this site: Copacabana calçadão waves, Pão de Açúcar with the bondinho,
// Dois Irmãos, a beach umbrella, a palm, the sea, and a fringed canga.
// Decorative by default (aria-hidden). Pass a label to expose the mark to assistive tech.

const STROKE = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
}

const MARKS = {
  // Copacabana / Ipanema calçadão: three rows of Portuguese-pavement waves.
  calcadao: (
    <g {...STROKE} strokeWidth="2.4">
      <path d="M3 11c3.6-4.6 7.4-4.6 11 0s7.4 4.6 11 0 7.4-4.6 11 0 6.4 4.2 9 1.6" />
      <path d="M3 19c3.6-4.6 7.4-4.6 11 0s7.4 4.6 11 0 7.4-4.6 11 0 6.4 4.2 9 1.6" />
      <path d="M3 27c3.6-4.6 7.4-4.6 11 0s7.4 4.6 11 0 7.4-4.6 11 0 6.4 4.2 9 1.6" />
    </g>
  ),
  // Pão de Açúcar: the steep rounded loaf, Morro da Urca lower in front, the bay below.
  paodeacucar: (
    <g {...STROKE}>
      <path d="M15 32.5C15.5 25 17 17.5 20.5 12.5c2.6-3.7 7-4.2 9.6-1.2 3.4 3.9 5.2 13 5.9 21.2" />
      <path d="M4 32.5c1.2-4.8 3.6-9 7.2-9.6 3.4-.6 5.6 3.6 6.6 9.6" />
      <path d="M33 25.5c2.4-1.4 5-1 6.8 1.2 1.4 1.7 2.4 3.8 3.4 5.8" opacity="0.7" />
      <path d="M3 37c2.5-1.2 5-1.2 7.5 0s5 1.2 7.5 0 5-1.2 7.5 0 5 1.2 7.5 0 5-1.2 7.5 0 4.5 1 6.5.2" />
    </g>
  ),
  // Bondinho do Pão de Açúcar: the rounded cable car on its line.
  bondinho: (
    <g {...STROKE}>
      <path d="M3 10 45 4.5" />
      <path d="M23.6 7.3v3.2" />
      <path d="M15.5 15.5c0-3 1.8-5 4.2-5h7.6c2.4 0 4.2 2 4.2 5v6.2c0 2.6-1.8 4.3-4.2 4.3h-7.6c-2.4 0-4.2-1.7-4.2-4.3z" />
      <path d="M15.8 16.8h15.4" />
      <path d="M23.5 16.8V26" strokeWidth="1.2" opacity="0.7" />
      <path d="M3 37c2.5-1.2 5-1.2 7.5 0s5 1.2 7.5 0 5-1.2 7.5 0 5 1.2 7.5 0 5-1.2 7.5 0 4.5 1 6.5.2" />
    </g>
  ),
  // Dois Irmãos seen from Ipanema: two peaks side by side above the ridge.
  doisirmaos: (
    <g {...STROKE}>
      <path d="M3 33c4-1.5 7-4 10-8.5 2.5-3.8 4.5-8.5 7.2-9.3 2.4-.7 3.6 2.6 5 5.2" />
      <path d="M25.2 20.4c1.6-3.6 3.2-8.6 6-9.2 3-.6 5.2 6.4 7.6 11.2 2 4 4 7.6 6.2 9.6" />
      <path d="M3 37c2.5-1.2 5-1.2 7.5 0s5 1.2 7.5 0 5-1.2 7.5 0 5 1.2 7.5 0 5-1.2 7.5 0 4.5 1 6.5.2" />
    </g>
  ),
  // Beach umbrella on the sand, with a short cast shadow line.
  umbrella: (
    <g {...STROKE}>
      <path d="M7 21.5C8 12.5 14.5 7 23.5 7S39 12.5 40 21.5" />
      <path d="M7 21.5c1.6-2.4 3.8-2.4 5.5 0 1.6-2.4 3.8-2.4 5.5 0 1.6-2.4 3.8-2.4 5.5 0 1.6-2.4 3.8-2.4 5.5 0 1.6-2.4 3.8-2.4 5.5 0 1.7-2.4 3.4-2.4 5 0" />
      <path d="M23.5 7c-3 3.5-4.6 8.6-5 14.5M23.5 7c3 3.5 4.6 8.6 5 14.5" strokeWidth="1.1" opacity="0.7" />
      <path d="M23.5 4.6V7" />
      <path d="M23.5 21.5 22 39" />
      <path d="M12 40.5h22" />
    </g>
  ),
  // Palm: curved trunk and arching fronds.
  palm: (
    <g {...STROKE}>
      <path d="M25.5 40c-.6-8-.2-15.5 1.5-22" />
      <path d="M27 18c-3.5-4.5-9-5.6-14.5-2.6 3.4-.4 6.4.6 8.8 3" />
      <path d="M27 18c-1.2-5.4-5-8.8-10.6-9.4 3.2 1.6 5.4 4 6.6 7.2" />
      <path d="M27 18c1.6-5 5.4-7.6 10.8-7.2-3.4 1.2-5.8 3.4-7.2 6.4" />
      <path d="M27 18c4.2-3 9.4-2.6 13.8 1.4-3.4-1.2-6.6-.8-9.4 1.2" />
      <path d="M27 18c-4 .2-7.6 2.4-10 6.2" />
      <path d="M18 41h16" />
    </g>
  ),
  // The sea: a low sun over rolling lines of water.
  sea: (
    <g {...STROKE}>
      <circle cx="33" cy="12" r="4.2" />
      <path d="M3 22c3-2.6 6-2.6 9 0s6 2.6 9 0 6-2.6 9 0 6 2.6 9 0" opacity="0.6" />
      <path d="M3 29c3.4-3 6.8-3 10.2 0s6.8 3 10.2 0 6.8-3 10.2 0 6.8 3 10.4 0" />
      <path d="M3 36c3.4-3 6.8-3 10.2 0s6.8 3 10.2 0 6.8-3 10.2 0 6.8 3 10.4 0" />
    </g>
  ),
  // Canga: a beach wrap laid flat, with fringe on both short ends.
  canga: (
    <g {...STROKE}>
      <path d="M11 10.5h26v23H11z" />
      <path d="M12 16.5h24M12 31.5h24" strokeWidth="1.1" opacity="0.7" />
      <path d="M12 13.5 8 12M12 17.5 7.5 17M12 21.5 7 21.5M12 25.5 7.5 26.5M12 29.5 8 31.5M12 33.5 8.5 36" strokeWidth="1.2" />
      <path d="M36 13.5 40 12M36 17.5l4.5-.5M36 21.5h5M36 25.5l4.5 1M36 29.5l4 2M36 33.5l3.5 2.5" strokeWidth="1.2" />
    </g>
  ),
}

export default function RioIcon({ name, className = '', label, size }) {
  const mark = MARKS[name]
  if (!mark) return null
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true', focusable: 'false' }
  return (
    <svg
      className={`rio-icon rio-icon-${name}${className ? ` ${className}` : ''}`}
      viewBox="0 0 48 44"
      width={size}
      height={size ? (size * 44) / 48 : undefined}
      {...a11y}
    >
      {mark}
    </svg>
  )
}
