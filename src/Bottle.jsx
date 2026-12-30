// Version D · Beach bottle: product image in a beach's print.
export const bottleSrc = (printId) => './bottle/' + (printId || 'calcadao') + '.webp'
export const bottleCutSrc = (printId) => './bottle/cut/' + (printId || 'calcadao') + '.webp'
export const printFromSrc = (src) => {
  const m = /([a-z]+)\.webp$/.exec(src || '')
  return m ? m[1] : 'calcadao'
}

// studio: the full studio shot (large product view). Default: transparent cut-out.
export default function BottleThumb({ printId, patternSrc, alt = '', className = '', studio = false }) {
  const id = printId || printFromSrc(patternSrc)
  return <img className={'d4-bottle-img ' + (studio ? 'is-studio ' : 'is-cut ') + className} src={studio ? bottleSrc(id) : bottleCutSrc(id)} alt={alt} loading="lazy" />
}

// Renders the bottle photo for bottles, the composed piece otherwise.
export function ItemThumb({ item, patternSrc, Thumb, alt = '' }) {
  if (item && item.piece === 'bottle') return <BottleThumb printId={item.print} alt={alt} />
  return <Thumb pieceId={item ? item.piece : null} patternSrc={patternSrc} alt={alt} />
}
