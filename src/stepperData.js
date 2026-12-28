// Options for the Raffa's digital design stepper (concept preview).
// Streamlined 3-step flow: Piece -> Rio Pattern -> Accessories (+ optional embroidery & standard size).
// Patterns are printed in their original Rio artwork palette and signature scale.

export const pieces = [
  {
    id: 'bikini',
    pt: 'Biquíni',
    en: 'Bikini',
    who: 'Para ela · For her',
    cutNote: 'Corte assinatura · Triângulo + calcinha lacinho',
    cutNoteEn: 'Signature cut · Triangle top & tie-side bottom',
    text: 'Our classic Rio triangle bikini with tie-side Brazilian bottom.',
    thumb: './customizer/bikini-base.webp',
  },
  {
    id: 'sunga',
    pt: 'Sunga',
    en: 'Sunga',
    who: 'Para ele · For him',
    cutNote: 'Corte assinatura · Cintura média clássica',
    cutNoteEn: 'Signature cut · Classic mid-rise Rio brief',
    text: 'The iconic Brazilian swim brief in our signature tailored mid-rise cut.',
    thumb: './customizer/sunga-base.webp',
  },
  {
    id: 'shorts',
    pt: 'Shorts de banho',
    en: 'Swim shorts',
    who: 'Para ele · For him',
    cutNote: 'Corte assinatura · Acima do joelho, cordão e forro',
    cutNoteEn: 'Signature cut · Above-the-knee, drawstring & liner',
    text: 'Tailored Rio beach shorts with quick-dry mesh liner and drawstring waist.',
    thumb: './customizer/shorts-base.webp',
  },
  {
    id: 'canga',
    pt: 'Canga',
    en: 'Beach towel',
    who: 'Para a areia · For the sand',
    cutNote: 'Tamanho único · 1,15 × 1,75 m',
    cutNoteEn: 'One size · 1.15 × 1.75 m',
    text: 'Classic Rio beach wrap & towel, generously sized to carry the print.',
    thumb: './customizer/canga-base.webp',
  },
]

// Iconic Rio de Janeiro patterns — rendered in their authentic artwork palette & signature scale.
export const prints = [
  {
    id: 'calcadao',
    pt: 'Calçadão',
    en: 'Copacabana Waves',
    story: "Copacabana's iconic black-and-cream mosaic sidewalk waves.",
    image: './patterns/calcadao.webp',
    accent: '#2B2320',
    mood: {
      washA: '#D9CEBE',
      washB: '#EAE2D5',
      glow: '#3B302B',
      badge: '#2B2320',
    },
  },
  {
    id: 'praia',
    pt: 'Praia & Posto 9',
    en: 'Ipanema Tide',
    story: 'Sun-drenched Ipanema beach stripes, turquoise tide, golden sand.',
    image: './patterns/praia.webp',
    accent: '#2F7F95',
    mood: {
      washA: '#B8DDE6',
      washB: '#F2DFC0',
      glow: '#2F7F95',
      badge: '#1F6478',
    },
  },
  {
    id: 'floresta',
    pt: 'Floresta da Tijuca',
    en: 'Atlantic Jungle',
    story: 'Deep Atlantic rainforest palms, ferns, and monstera leaves.',
    image: './patterns/floresta.webp',
    accent: '#265C42',
    mood: {
      washA: '#BFD5C6',
      washB: '#E2E8D8',
      glow: '#265C42',
      badge: '#265C42',
    },
  },
  {
    id: 'tucano',
    pt: 'Tucano & Arara',
    en: 'Tropical Birds',
    story: 'Vibrant Rio toucans, scarlet macaws, and botanical feathers.',
    image: './patterns/tucano.webp',
    accent: '#C95B42',
    mood: {
      washA: '#F1CCB9',
      washB: '#C7DEC8',
      glow: '#C95B42',
      badge: '#B44B34',
    },
  },
  {
    id: 'samba',
    pt: 'Roda de Samba',
    en: 'Rio Rhythm',
    story: 'Warm rhythmic brass, pandeiros, and acoustic guitar motifs.',
    image: './patterns/samba.webp',
    accent: '#B86F55',
    mood: {
      washA: '#E9CCB7',
      washB: '#F3DFBE',
      glow: '#B86F55',
      badge: '#9E583F',
    },
  },
  {
    id: 'caipirinha',
    pt: 'Caipirinha',
    en: 'Lime & Ice',
    story: 'Fresh Tahitian lime slices, ice crystals, and cane-sugar botanicals.',
    image: './patterns/caipirinha.webp',
    accent: '#5FA648',
    mood: {
      washA: '#CFE5BF',
      washB: '#EFEFD5',
      glow: '#5FA648',
      badge: '#478434',
    },
  },
  {
    id: 'arpoador',
    pt: 'Arpoador / Carioca',
    en: 'Sunset & Umbrellas',
    story: "Festive beach umbrellas, sunset coral, and the warmth of Rio's people.",
    image: './patterns/arpoador.webp',
    accent: '#D96B52',
    mood: {
      washA: '#F3C8B6',
      washB: '#C5E0E4',
      glow: '#D96B52',
      badge: '#C2553C',
    },
  },
]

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
