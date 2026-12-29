import { beaches, beachByPrintId } from './content'

const byId = Object.fromEntries(beaches.map((b) => [b.id, b]))

// Small coordinate line for a version C beach (by beach id or by its print id).
export default function BeachCoords({ id, printId, className = '' }) {
  const beach = (id && byId[id]) || (printId && beachByPrintId[printId])
  if (!beach || !beach.coords) return null
  return <span className={'beach-coords ' + className}>{beach.coords}</span>
}
