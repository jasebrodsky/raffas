import { useId } from 'react'
// Small inline SVG flags for the market selector. Decorative: the language
// name next to each flag is the accessible label.

function Flag({ children, id, className = '' }) {
  const uid = useId().replace(/:/g, '')
  const clipId = `market-flag-clip-${id}-${uid}`
  return (
    <svg
      className={`market-flag${className ? ` ${className}` : ''}`}
      viewBox="0 0 24 16"
      width="21"
      height="14"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <clipPath id={clipId}>
          <rect width="24" height="16" rx="2" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>{children}</g>
      <rect x="0.4" y="0.4" width="23.2" height="15.2" rx="1.8" fill="none" stroke="rgba(30, 26, 24,0.28)" strokeWidth="0.8" />
    </svg>
  )
}

const FLAGS = {
  // United States
  us: (
    <Flag id="us">
      <rect width="24" height="16" fill="#fff" />
      {[0, 2, 4, 6, 8, 10, 12].map((i) => (
        <rect key={i} y={(i * 16) / 13} width="24" height={16 / 13} fill="#B22234" />
      ))}
      <rect width="10.4" height={(16 / 13) * 7} fill="#3C3B6E" />
      {[1.6, 4.3, 7, 9.6].map((y) =>
        [1.4, 3.6, 5.8, 8].map((x) => <circle key={`${x}-${y}`} cx={x + (y === 4.3 || y === 9.6 ? 1.1 : 0)} cy={y} r="0.55" fill="#fff" />),
      )}
    </Flag>
  ),
  // Brazil
  br: (
    <Flag id="br">
      <rect width="24" height="16" fill="#009C3B" />
      <path d="M12 1.9 21.6 8 12 14.1 2.4 8Z" fill="#FFDF00" />
      <circle cx="12" cy="8" r="3.3" fill="#002776" />
      <path d="M8.9 7.1c2.2-.6 4.6-.2 6.3 1.2" fill="none" stroke="#fff" strokeWidth="0.7" />
    </Flag>
  ),
  // Spain
  es: (
    <Flag id="es">
      <rect width="24" height="16" fill="#AA151B" />
      <rect y="4" width="24" height="8" fill="#F1BF00" />
    </Flag>
  ),
  // France
  fr: (
    <Flag id="fr">
      <rect width="24" height="16" fill="#fff" />
      <rect width="8" height="16" fill="#0055A4" />
      <rect x="16" width="8" height="16" fill="#EF4135" />
    </Flag>
  ),
  // Italy
  it: (
    <Flag id="it">
      <rect width="24" height="16" fill="#fff" />
      <rect width="8" height="16" fill="#009246" />
      <rect x="16" width="8" height="16" fill="#CE2B37" />
    </Flag>
  ),
  // Germany
  de: (
    <Flag id="de">
      <rect width="24" height="16" fill="#000" />
      <rect y="5.33" width="24" height="5.34" fill="#DD0000" />
      <rect y="10.67" width="24" height="5.33" fill="#FFCE00" />
    </Flag>
  ),
}

export const LANG_FLAG = { en: 'us', pt: 'br', es: 'es', fr: 'fr', it: 'it', de: 'de' }

export default function MarketFlag({ lang }) {
  return FLAGS[LANG_FLAG[lang]] || null
}
