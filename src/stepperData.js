import { products, prints } from './content'

// Options for the Raffa's digital design stepper (concept preview).
// Streamlined 3-step flow: Piece -> Rio Pattern -> Accessories (+ optional embroidery & standard size).
// Patterns are printed in their original Rio artwork palette and signature scale.

// Pieces: names and designer thumbnails come from src/content/products.json (editable in Pages CMS).
export const pieces = products.map((p) => ({ id: p.id, pt: p.name, thumb: p.designerImage }))

// Iconic Rio de Janeiro patterns — rendered in their authentic artwork palette & signature scale.
// Rio patterns: names, images, colours and stories come from src/content/prints.json (editable in Pages CMS).
export { prints }

// Scalable accessories & finishing per piece (rendered live on the zoomed preview).
export const accessoryGroups = {
  bikini: [
    {
      key: 'hardware',
      pt: 'Metal',
      en: 'Hardware finish',
      hint: 'Center clasp and strap rings in salt-resistant finish.',
      options: [
        { id: 'gold', pt: 'Dourado', en: 'Gold' },
        { id: 'silver', pt: 'Prata', en: 'Silver' },
        { id: 'none', pt: 'Sem metal', en: 'No metal' },
      ],
    },
    {
      key: 'tieAccent',
      pt: 'Pontas das amarrações',
      en: 'Tie ends',
      hint: 'Finishing detail on the tie-side cords.',
      options: [
        { id: 'tips', pt: 'Ponteira metálica', en: 'Metal cord tips' },
        { id: 'beads', pt: 'Miçangas cariocas', en: 'Coastal beads' },
        { id: 'clean', pt: 'Nó simples', en: 'Clean knot' },
      ],
    },
  ],
  sunga: [
    {
      key: 'hardware',
      pt: 'Cordão & ponteiras',
      en: 'Drawcord & tips',
      hint: 'Salt-resistant eyelets, cord tips and hip bar.',
      options: [
        { id: 'gold', pt: 'Dourado', en: 'Gold' },
        { id: 'silver', pt: 'Prata', en: 'Silver' },
        { id: 'none', pt: 'Sem metal', en: 'No metal' },
      ],
    },
    {
      key: 'sideDetail',
      pt: 'Detalhe lateral',
      en: 'Side detail',
      hint: 'The finish along the sides of the Sunga. No zip.',
      options: [
        { id: 'plain', pt: 'Lateral lisa', en: 'Clean side' },
        { id: 'piping', pt: 'Vivo contrastante', en: 'Contrast piping' },
      ],
    },
  ],
  shorts: [
    {
      key: 'hardware',
      pt: 'Ponteiras do cordão',
      en: 'Drawstring tips',
      hint: 'Salt-resistant eyelets & tips on the waist drawstring.',
      options: [
        { id: 'gold', pt: 'Dourado', en: 'Gold' },
        { id: 'silver', pt: 'Prata', en: 'Silver' },
        { id: 'none', pt: 'Sem metal', en: 'No metal' },
      ],
    },
    {
      key: 'pocketZip',
      pt: 'Detalhe do bolso',
      en: 'Pocket detail',
      hint: 'Keep keys or cards secure on the beach.',
      options: [
        { id: 'zip', pt: 'Com zíper discreto', en: 'Hidden zip' },
        { id: 'eyelet', pt: 'Clássico com ilhós', en: 'Classic drain eyelet' },
      ],
    },
  ],
  canga: [
    {
      key: 'edge',
      pt: 'Acabamento da borda',
      en: 'Edge trim',
      hint: 'Framed along both short edges of the canga.',
      options: [
        { id: 'fringe', pt: 'Franjas de algodão', en: 'Cotton fringe' },
        { id: 'pompoms', pt: 'Pompons', en: 'Pom-pom trim' },
        { id: 'hem', pt: 'Barra simples', en: 'Clean rolled hem' },
      ],
    },
  ],
  dress: [
    {
      key: 'silhouette',
      pt: 'Modelagem',
      en: 'Cut',
      hint: 'Tailored to your measurements at your fitting with Raffa.',
      options: [
        { id: 'midi', pt: 'Midi fluido', en: 'Flowy midi' },
        { id: 'slip', pt: 'Slip dress', en: 'Bias-cut slip' },
      ],
    },
  ],
  shirt: [
    {
      key: 'buttons',
      pt: 'Botões',
      en: 'Buttons',
      hint: 'Natural finishing details for breezy Rio nights.',
      options: [
        { id: 'motherofpearl', pt: 'Madrepérola', en: 'Mother-of-pearl' },
        { id: 'coconut', pt: 'Coco natural', en: 'Natural coconut' },
      ],
    },
  ],
}

// Keep only the accessory choices that exist for this piece, and only valid option ids.
// Older saved drafts (or drafts from another piece) can carry removed or foreign keys.
export function sanitizeDetails(pieceId, details) {
  const groups = accessoryGroups[pieceId] || []
  const src = details && typeof details === 'object' ? details : {}
  const out = {}
  for (const g of groups) {
    const v = src[g.key]
    out[g.key] = g.options.some((o) => o.id === v) ? v : g.options[0]?.id
  }
  return out
}

export const embroideryPresets = [
  { id: 'made_in_rio', text: 'Made in Rio', label: 'Made in Rio' },
  { id: 'rio_26', text: "Rio '26", label: "Rio '26" },
  { id: 'ipanema', text: 'Ipanema', label: 'Ipanema' },
  { id: 'carioca', text: 'Carioca', label: 'Carioca' },
]

export const embroideryThreads = [
  { id: 'offwhite', name: 'Off-white', hex: '#F4EFE6' },
  { id: 'gold', name: 'Dourado', hex: '#C79B4B' },
  { id: 'terracota', name: 'Terracota', hex: '#B86F55' },
  { id: 'espresso', name: 'Espresso', hex: '#30231F' },
  { id: 'oceano', name: 'Oceano', hex: '#2F7F95' },
]

export const standardSizes = [
  { id: 'PP', pt: 'PP', en: 'XS' },
  { id: 'P', pt: 'P', en: 'S' },
  { id: 'M', pt: 'M', en: 'M' },
  { id: 'G', pt: 'G', en: 'L' },
  { id: 'GG', pt: 'GG', en: 'XL' },
]

export const sizeCharts = {
  bikini: {
    columns: ['Busto · Bust', 'Cintura · Waist', 'Quadril · Hip'],
    rows: [
      ['PP', 'XS', '78–82 cm · 30.5–32"', '60–64 cm · 23.5–25"', '86–90 cm · 34–35.5"'],
      ['P', 'S', '83–87 cm · 32.5–34"', '65–69 cm · 25.5–27"', '91–95 cm · 36–37.5"'],
      ['M', 'M', '88–93 cm · 34.5–36.5"', '70–75 cm · 27.5–29.5"', '96–101 cm · 38–40"'],
      ['G', 'L', '94–99 cm · 37–39"', '76–81 cm · 30–32"', '102–107 cm · 40–42"'],
      ['GG', 'XL', '100–106 cm · 39.5–41.5"', '82–88 cm · 32.5–34.5"', '108–114 cm · 42.5–45"'],
    ],
  },
  men: {
    columns: ['Cintura · Waist', 'Quadril · Hip'],
    rows: [
      ['PP', 'XS', '72–76 cm · 28.5–30"', '88–92 cm · 34.5–36"'],
      ['P', 'S', '77–82 cm · 30.5–32"', '93–98 cm · 36.5–38.5"'],
      ['M', 'M', '83–88 cm · 32.5–34.5"', '99–104 cm · 39–41"'],
      ['G', 'L', '89–95 cm · 35–37.5"', '105–111 cm · 41.5–43.5"'],
      ['GG', 'XL', '96–103 cm · 38–40.5"', '112–119 cm · 44–47"'],
    ],
  },
}

export const receiveOptions = [
  { id: 'pickup', pt: 'Retirar em Ipanema', en: 'Pick up in Ipanema' },
  { id: 'hotel', pt: 'Hotel no Rio', en: 'Rio hotel drop-off' },
  { id: 'ship', pt: 'Enviar para casa', en: 'Ship home' },
]
