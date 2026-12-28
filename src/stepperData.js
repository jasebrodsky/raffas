// Options for the digital design stepper (concept preview).

export const pieces = [
  {
    id: 'bikini',
    pt: 'Biquíni',
    en: 'Bikini',
    who: 'Para ela · For her',
    text: 'Top and bottom, chosen separately.',
    thumb: './customizer/bikini-base.webp',
  },
  {
    id: 'sunga',
    pt: 'Sunga',
    en: 'Sunga',
    who: 'Para ele · For him',
    text: 'The classic Brazilian swim brief.',
    thumb: './customizer/sunga-base.webp',
  },
  {
    id: 'shorts',
    pt: 'Shorts de banho',
    en: 'Swim shorts',
    who: 'Para ele · For him',
    text: "Men's traditional tailored swim shorts.",
    thumb: './customizer/shorts-base.webp',
  },
  {
    id: 'canga',
    pt: 'Canga',
    en: 'Beach towel',
    who: 'Para a areia · For the sand',
    text: 'Rio beach wrap & towel, made to carry the print.',
    thumb: './customizer/canga-base.webp',
  },
]

// Iconic Rio de Janeiro vibes — big visual pattern cards in Step 2.
export const prints = [
  {
    id: 'calcadao',
    pt: 'Calçadão',
    en: 'Copacabana Waves',
    story: "Copacabana's iconic black-and-cream mosaic sidewalk waves.",
    image: './patterns/calcadao.webp',
    accent: '#2B2320',
  },
  {
    id: 'praia',
    pt: 'Praia & Posto 9',
    en: 'Ipanema Tide',
    story: 'Sun-drenched Ipanema beach stripes, turquoise tide, golden sand.',
    image: './patterns/praia.webp',
    accent: '#2F7F95',
  },
  {
    id: 'floresta',
    pt: 'Floresta da Tijuca',
    en: 'Atlantic Jungle',
    story: 'Deep Atlantic rainforest palms, ferns, and monstera leaves.',
    image: './patterns/floresta.webp',
    accent: '#265C42',
  },
  {
    id: 'tucano',
    pt: 'Tucano & Arara',
    en: 'Tropical Birds',
    story: 'Vibrant Rio toucans, scarlet macaws, and botanical feathers.',
    image: './patterns/tucano.webp',
    accent: '#C95B42',
  },
  {
    id: 'samba',
    pt: 'Roda de Samba',
    en: 'Rio Rhythm',
    story: 'Warm rhythmic brass, pandeiros, and acoustic guitar motifs.',
    image: './patterns/samba.webp',
    accent: '#B86F55',
  },
  {
    id: 'caipirinha',
    pt: 'Caipirinha',
    en: 'Lime & Ice',
    story: 'Fresh Tahitian lime slices, ice crystals, and cane-sugar botanicals.',
    image: './patterns/caipirinha.webp',
    accent: '#5FA648',
  },
  {
    id: 'arpoador',
    pt: 'Arpoador / Carioca',
    en: 'Sunset & Umbrellas',
    story: "Festive beach umbrellas, sunset coral, and the warmth of Rio's people.",
    image: './patterns/arpoador.webp',
    accent: '#D96B52',
  },
  {
    id: 'solid',
    pt: 'Liso · Solid Rio',
    en: 'Signature Solid',
    story: "Clean solid fabric in Rio's signature coastal colors.",
    image: null,
    accent: '#2F7F95',
  },
]

export const stepperColors = [
  { id: 'oceano', name: 'Oceano', en: 'Ocean', hex: '#2F7F95' },
  { id: 'terracota', name: 'Terracota', en: 'Terracotta', hex: '#B86F55' },
  { id: 'mata', name: 'Mata Atlântica', en: 'Jungle', hex: '#265C42' },
  { id: 'limao', name: 'Limão', en: 'Lime', hex: '#5FA648' },
  { id: 'pordosol', name: 'Pôr do Sol', en: 'Sunset', hex: '#D96B52' },
  { id: 'areia', name: 'Areia', en: 'Sand', hex: '#DECBA8' },
  { id: 'calcadao_preto', name: 'Calçadão Preto', en: 'Charcoal', hex: '#2B2320' },
  { id: 'offwhite', name: 'Off-white', en: 'Off-white', hex: '#F4EFE6' },
]

export const patternScales = [
  { id: 'subtle', pt: 'Sutil', en: 'Subtle' },
  { id: 'classic', pt: 'Clássica', en: 'Classic' },
  { id: 'bold', pt: 'Marcante', en: 'Bold' },
]

export const fabrics = [
  { id: 'matte', pt: 'Liso fosco', en: 'Smooth matte' },
  { id: 'textured', pt: 'Texturizado', en: 'Textured' },
  { id: 'ribbed', pt: 'Canelado', en: 'Ribbed' },
]

export const cutGroups = {
  bikini: [
    {
      key: 'top',
      pt: 'Top',
      en: 'Top style',
      options: [
        { id: 'triangle', pt: 'Triângulo', en: 'Triangle' },
        { id: 'bandeau', pt: 'Tomara que caia', en: 'Bandeau' },
        { id: 'halter', pt: 'Frente única', en: 'Halter' },
        { id: 'structured', pt: 'Estruturado', en: 'Structured' },
        { id: 'ruched', pt: 'Franzido', en: 'Ruched' },
      ],
    },
    {
      key: 'bottom',
      pt: 'Calcinha',
      en: 'Bottom style',
      options: [
        { id: 'tie', pt: 'Lacinho', en: 'Tie-side' },
        { id: 'classic', pt: 'Clássica', en: 'Classic brief' },
        { id: 'highcut', pt: 'Asa-delta', en: 'High-cut' },
        { id: 'cheeky', pt: 'Cheeky', en: 'Cheeky' },
        { id: 'full', pt: 'Mais cobertura', en: 'Fuller coverage' },
      ],
    },
  ],
  sunga: [
    {
      key: 'rise',
      pt: 'Cintura',
      en: 'Rise',
      options: [
        { id: 'low', pt: 'Baixa', en: 'Low rise' },
        { id: 'mid', pt: 'Média', en: 'Mid rise' },
        { id: 'high', pt: 'Alta', en: 'High rise' },
      ],
    },
    {
      key: 'leg',
      pt: 'Perna',
      en: 'Leg cut',
      options: [
        { id: 'brief', pt: 'Cavada', en: 'Brief' },
        { id: 'square', pt: 'Quadrada', en: 'Square-cut' },
        { id: 'trunk', pt: 'Shortinho', en: 'Shorter trunk' },
      ],
    },
  ],
  shorts: [
    {
      key: 'length',
      pt: 'Comprimento',
      en: 'Length',
      options: [
        { id: 'short', pt: 'Curto', en: 'Short · mid-thigh' },
        { id: 'mid', pt: 'Médio', en: 'Classic · above the knee' },
        { id: 'knee', pt: 'No joelho', en: 'Longer · at the knee' },
      ],
    },
    {
      key: 'waist',
      pt: 'Cós',
      en: 'Waistband',
      options: [
        { id: 'drawstring', pt: 'Cordão', en: 'Drawstring' },
        { id: 'elastic', pt: 'Elástico', en: 'Elastic' },
      ],
    },
    {
      key: 'liner',
      pt: 'Forro',
      en: 'Liner',
      options: [
        { id: 'liner', pt: 'Com forro', en: 'With liner' },
        { id: 'noliner', pt: 'Sem forro', en: 'No liner' },
      ],
    },
  ],
  canga: [
    {
      key: 'format',
      pt: 'Formato',
      en: 'Size & format',
      options: [
        { id: 'classic', pt: 'Clássica', en: 'Classic · 1.15 × 1.75 m' },
        { id: 'couple', pt: 'Grande de casal', en: 'Oversized for two · 1.50 × 2.00 m' },
        { id: 'terry', pt: 'Toalha atoalhada', en: 'Terry-lined beach towel' },
      ],
    },
    {
      key: 'weight',
      pt: 'Caimento',
      en: 'Drape',
      options: [
        { id: 'light', pt: 'Viscose leve', en: 'Light breezy wrap' },
        { id: 'plush', pt: 'Algodão macio', en: 'Plush woven cotton' },
      ],
    },
  ],
}

export const detailGroups = {
  bikini: [
    {
      key: 'ties',
      pt: 'Amarrações',
      en: 'Ties',
      options: [
        { id: 'self', pt: 'Amarração no tecido', en: 'Self-fabric ties' },
        { id: 'rings', pt: 'Argolas', en: 'Rings' },
        { id: 'sliders', pt: 'Reguladores', en: 'Sliders' },
      ],
    },
    {
      key: 'hardware',
      pt: 'Metal',
      en: 'Hardware finish',
      options: [
        { id: 'gold', pt: 'Dourado', en: 'Gold' },
        { id: 'silver', pt: 'Prata', en: 'Silver' },
        { id: 'none', pt: 'Sem metal', en: 'No metal' },
      ],
    },
    {
      key: 'coverage',
      pt: 'Cobertura',
      en: 'Coverage',
      options: [
        { id: 'less', pt: 'Menos', en: 'Less' },
        { id: 'classic', pt: 'Clássica', en: 'Classic' },
        { id: 'more', pt: 'Mais', en: 'More' },
      ],
    },
  ],
  sunga: [
    {
      key: 'waistband',
      pt: 'Cós',
      en: 'Waistband',
      options: [
        { id: 'flat', pt: 'Cós liso', en: 'Flat waistband' },
        { id: 'drawcord', pt: 'Cordão interno', en: 'Inner drawcord' },
      ],
    },
    {
      key: 'hardware',
      pt: 'Ponteiras',
      en: 'Cord tips',
      options: [
        { id: 'gold', pt: 'Dourado', en: 'Gold' },
        { id: 'silver', pt: 'Prata', en: 'Silver' },
        { id: 'none', pt: 'Sem metal', en: 'No metal' },
      ],
    },
    {
      key: 'coverage',
      pt: 'Cobertura atrás',
      en: 'Back coverage',
      options: [
        { id: 'less', pt: 'Menos', en: 'Less' },
        { id: 'classic', pt: 'Clássica', en: 'Classic' },
        { id: 'more', pt: 'Mais', en: 'More' },
      ],
    },
  ],
  shorts: [
    {
      key: 'pockets',
      pt: 'Bolsos',
      en: 'Pockets',
      options: [
        { id: 'side', pt: 'Laterais', en: 'Side pockets' },
        { id: 'back', pt: 'Lateral + traseiro', en: 'Side + back pocket' },
        { id: 'none', pt: 'Sem bolsos', en: 'No pockets' },
      ],
    },
    {
      key: 'cord',
      pt: 'Ponteiras do cordão',
      en: 'Cord tips',
      options: [
        { id: 'gold', pt: 'Dourado', en: 'Gold' },
        { id: 'silver', pt: 'Prata', en: 'Silver' },
        { id: 'none', pt: 'Sem metal', en: 'No metal' },
      ],
    },
    {
      key: 'hem',
      pt: 'Barra',
      en: 'Hem',
      options: [
        { id: 'straight', pt: 'Reta', en: 'Straight' },
        { id: 'curved', pt: 'Curva lateral', en: 'Curved side slit' },
      ],
    },
  ],
  canga: [
    {
      key: 'edge',
      pt: 'Acabamento',
      en: 'Edge trim',
      options: [
        { id: 'fringe', pt: 'Franjas de algodão', en: 'Cotton fringe' },
        { id: 'pompoms', pt: 'Pompons', en: 'Pom-pom trim' },
        { id: 'hem', pt: 'Barra simples', en: 'Clean rolled hem' },
      ],
    },
    {
      key: 'pocket',
      pt: 'Bolso',
      en: 'Corner pocket',
      options: [
        { id: 'hidden', pt: 'Bolso discreto', en: 'Hidden zip pocket for keys' },
        { id: 'none', pt: 'Sem bolso', en: 'No pocket' },
      ],
    },
  ],
}

export const fitOptions = [
  {
    id: 'fitting',
    pt: 'Vir para a prova',
    en: 'Come in for a fitting',
    text: 'Book a time in Rio. Your online choices are saved, so the visit starts from your design.',
    recommended: true,
  },
  {
    id: 'size',
    pt: 'Usar meu tamanho',
    en: 'Use my size',
    text: 'Pick a size from the chart, in centimeters and inches.',
  },
  {
    id: 'measurements',
    pt: 'Enviar minhas medidas',
    en: 'Send my measurements',
    text: 'Enter a few measurements, with a short guide on how to take them.',
  },
]

export const cangaFitOptions = [
  {
    id: 'pickup_ipanema',
    pt: 'Retirar em Ipanema',
    en: 'Pick up in Ipanema',
    text: 'One-size beach canga — no fitting needed. Stop by the studio in Ipanema to feel the fabric and pick it up.',
    recommended: true,
  },
  {
    id: 'hotel_rio',
    pt: 'Entregar no hotel no Rio',
    en: 'Hotel drop-off in Rio',
    text: 'One-size — we send your finished canga directly to your hotel or Airbnb before you hit the beach.',
  },
  {
    id: 'ship_home',
    pt: 'Enviar para o meu endereço',
    en: 'Ship home',
    text: 'One-size — folded and shipped anywhere after your Rio trip.',
  },
]

export const sizeCharts = {
  bikini: {
    columns: ['Busto · Bust', 'Cintura · Waist', 'Quadril · Hip'],
    rows: [
      ['PP', '78–82 · 30.5–32', '60–64 · 23.5–25', '86–90 · 34–35.5'],
      ['P', '83–87 · 32.5–34', '65–69 · 25.5–27', '91–95 · 36–37.5'],
      ['M', '88–93 · 34.5–36.5', '70–75 · 27.5–29.5', '96–101 · 38–40'],
      ['G', '94–99 · 37–39', '76–81 · 30–32', '102–107 · 40–42'],
      ['GG', '100–106 · 39.5–41.5', '82–88 · 32.5–34.5', '108–114 · 42.5–45'],
    ],
  },
  men: {
    columns: ['Cintura · Waist', 'Quadril · Hip'],
    rows: [
      ['PP', '72–76 · 28.5–30', '88–92 · 34.5–36'],
      ['P', '77–82 · 30.5–32', '93–98 · 36.5–38.5'],
      ['M', '83–88 · 32.5–34.5', '99–104 · 39–41'],
      ['G', '89–95 · 35–37.5', '105–111 · 41.5–43.5'],
      ['GG', '96–103 · 38–40.5', '112–119 · 44–47'],
    ],
  },
}

export const measurementFields = {
  bikini: [
    { key: 'bust', pt: 'Busto', en: 'Bust', guide: 'Around the fullest part of the bust, tape level.' },
    { key: 'underbust', pt: 'Abaixo do busto', en: 'Underbust', guide: 'Snugly right under the bust.' },
    { key: 'waist', pt: 'Cintura', en: 'Waist', guide: 'Around the natural narrowest part of the waist.' },
    { key: 'hip', pt: 'Quadril', en: 'Hip', guide: 'Around the fullest part of the hips.' },
    { key: 'torso', pt: 'Tronco (opcional)', en: 'Torso (optional)', guide: 'From shoulder, through the legs, back up to the shoulder.', optional: true },
  ],
  men: [
    { key: 'waist', pt: 'Cintura', en: 'Waist', guide: 'Where the waistband sits, comfortably snug.' },
    { key: 'hip', pt: 'Quadril', en: 'Hip', guide: 'Around the fullest part of the seat.' },
    { key: 'outseam', pt: 'Comprimento lateral (opcional)', en: 'Outseam (optional)', guide: 'From the waistband down the outside of the leg.', optional: true },
  ],
}

export const fittingSlots = [
  { id: 'morning', pt: 'Manhã', en: 'Morning' },
  { id: 'afternoon', pt: 'Tarde', en: 'Afternoon' },
  { id: 'late', pt: 'Final de tarde', en: 'Late afternoon' },
]

export const receiveOptions = [
  { id: 'pickup', pt: 'Retirar em Ipanema', en: 'Pick up in Ipanema' },
  { id: 'hotel', pt: 'Entregar no hotel no Rio', en: 'Deliver to my hotel in Rio' },
  { id: 'ship', pt: 'Enviar para casa', en: 'Ship home' },
]
