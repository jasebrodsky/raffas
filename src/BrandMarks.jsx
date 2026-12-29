// Raffa's brand marks, approved by Jason:
//   H2 "Arpoador R" — primary mark (header, footer, mobile menu, favicon, intro)
//   H3 "Rio Crest Seal" — secondary round badge (used sparingly)
// Inline SVG so the ink follows currentColor (themeable); the half-sun keeps its terracotta.

export const R_STEM =
  'M 14 14 L 34 14 L 34 16.8 C 29.8 17.4, 28.8 19.2, 28.8 23 L 28.8 73 C 28.8 76.8, 29.8 78.6, 34.5 79.2 L 34.5 82 L 14 82 L 14 79.2 C 18.2 78.6, 19.2 76.8, 19.2 73 L 19.2 23 C 19.2 19.2, 18.2 17.4, 14 16.8 Z'
export const R_BOWL =
  'M 23.5 14 L 47.5 14 C 64.5 14, 74 22.8, 74 34.5 C 74 46.2, 65 54, 48 54.5 L 25 54.5 L 25 50.4 L 46 50.4 C 58 50.4, 64.2 44.2, 64.2 34.5 C 64.2 24.8, 57.8 18.4, 46 18.4 L 23.5 18.4 Z'
export const R_LEG_WAVE =
  'M 44 51.5 C 51.5 52, 55.5 58, 59 66 C 62 72.8, 65.5 76.2, 70.5 76.2 C 76 76.2, 79.2 66.2, 86.5 66.2 C 93.8 66.2, 97 76.2, 104.5 76.2 C 112 76.2, 115.2 66.2, 122.5 66.2 C 129.8 66.2, 133 76.2, 140.5 76.2 L 140.5 83.4 C 131.5 83.4, 128 73.4, 122.5 73.4 C 117 73.4, 113.5 83.4, 104.5 83.4 C 95.5 83.4, 92 73.4, 86.5 73.4 C 81 73.4, 77.5 83.4, 69.5 83.4 C 60.5 83.4, 55.2 76.5, 51.2 67.8 C 48 60.8, 45 56, 39.5 54 Z'
export const R_LOWER_WAVE =
  'M 68.50 93.10 C 75.06 93.10, 79.94 83.10, 86.50 83.10 C 93.06 83.10, 97.94 93.10, 104.50 93.10 C 111.06 93.10, 115.94 83.10, 122.50 83.10 C 129.06 83.10, 133.94 93.10, 140.50 93.10 L 140.50 99.90 C 133.94 99.90, 129.06 89.90, 122.50 89.90 C 115.94 89.90, 111.06 99.90, 104.50 99.90 C 97.94 99.90, 93.06 89.90, 86.50 89.90 C 79.94 89.90, 75.06 99.90, 68.50 99.90 Z'
export const R_SUN = 'M 83.5 58 A 21 21 0 0 1 125.5 58 Z'

// Centre lines of the two calçadão waves, used by the intro to "draw" them with stroke-dash.
export const WAVE_UPPER_LINE =
  'M 42 53 C 50 55, 55 62, 58.5 68 C 62 74, 65.5 79.8, 70 79.8 C 76.5 79.8, 80 69.8, 86.5 69.8 C 93 69.8, 96.5 79.8, 104.5 79.8 C 112.5 79.8, 116 69.8, 122.5 69.8 C 129 69.8, 132.5 79.8, 140.5 79.8'
export const WAVE_LOWER_LINE =
  'M 68.5 96.5 C 75 96.5, 80 86.5, 86.5 86.5 C 93 86.5, 98 96.5, 104.5 96.5 C 111 96.5, 116 86.5, 122.5 86.5 C 129 86.5, 134 96.5, 140.5 96.5'

export function ArpoadorR({ className = '', ...rest }) {
  return (
    <svg className={'brand-r ' + className} viewBox="10 10 134 94" aria-hidden="true" focusable="false" {...rest}>
      <path className="brand-sun" d={R_SUN} fill="var(--terracotta, #C0664A)" />
      <g fill="currentColor">
        <path d={R_STEM} />
        <path d={R_BOWL} />
        <path d={R_LEG_WAVE} />
        <path d={R_LOWER_WAVE} />
      </g>
    </svg>
  )
}

const SEAL_WAVE_1 =
  'M 10.00 75.30 C 17.83 75.30, 23.67 65.70, 31.50 65.70 C 39.33 65.70, 45.17 75.30, 53.00 75.30 C 60.83 75.30, 66.67 65.70, 74.50 65.70 C 82.33 65.70, 88.17 75.30, 96.00 75.30 C 103.83 75.30, 109.67 65.70, 117.50 65.70 L 117.50 72.70 C 109.67 72.70, 103.83 82.30, 96.00 82.30 C 88.17 82.30, 82.33 72.70, 74.50 72.70 C 66.67 72.70, 60.83 82.30, 53.00 82.30 C 45.17 82.30, 39.33 72.70, 31.50 72.70 C 23.67 72.70, 17.83 82.30, 10.00 82.30 Z'
const SEAL_WAVE_2 =
  'M 10.00 91.30 C 17.83 91.30, 23.67 81.70, 31.50 81.70 C 39.33 81.70, 45.17 91.30, 53.00 91.30 C 60.83 91.30, 66.67 81.70, 74.50 81.70 C 82.33 81.70, 88.17 91.30, 96.00 91.30 C 103.83 91.30, 109.67 81.70, 117.50 81.70 L 117.50 88.70 C 109.67 88.70, 103.83 98.30, 96.00 98.30 C 88.17 98.30, 82.33 88.70, 74.50 88.70 C 66.67 88.70, 60.83 98.30, 53.00 98.30 C 45.17 98.30, 39.33 88.70, 31.50 88.70 C 23.67 88.70, 17.83 98.30, 10.00 98.30 Z'
const SEAL_LEG =
  'M 43 51.5 C 51 52, 56 59, 61.5 70 C 65 77, 69 81, 75 82 L 62 82 C 56 79, 52 72, 47.5 63.5 C 44.5 58, 41.5 55, 37.5 53.5 Z'

import { useId } from 'react'

export function RioCrestSeal({ className = '', ...rest }) {
  const id = 'seal-clip-' + useId().replace(/[^a-zA-Z0-9]/g, '')
  return (
    <svg className={'brand-seal ' + className} viewBox="4 4 112 112" aria-hidden="true" focusable="false" {...rest}>
      <defs>
        <clipPath id={id}>
          <circle cx="60" cy="60" r="46.5" />
        </clipPath>
      </defs>
      <circle cx="60" cy="60" r="52.5" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <g clipPath={'url(#' + id + ')'}>
        <path className="brand-sun" d="M 60 61 A 20 20 0 0 1 100 61 Z" fill="var(--terracotta, #C0664A)" />
        <g transform="translate(18, 15) scale(0.55)" fill="currentColor">
          <path d={R_STEM} />
          <path d={R_BOWL} />
          <path d={SEAL_LEG} />
        </g>
        <path d={SEAL_WAVE_1} fill="currentColor" />
        <path d={SEAL_WAVE_2} fill="currentColor" />
      </g>
    </svg>
  )
}
