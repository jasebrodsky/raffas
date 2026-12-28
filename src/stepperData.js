// Options for the digital design stepper (concept preview).

export const pieces = [
  {
    id: 'bikini',
    pt: 'Biquíni',
    en: 'Bikini',
    who: 'Para ela · For her',
    text: 'Top and bottom, chosen separately.',
  },
  {
    id: 'sunga',
    pt: 'Sunga',
    en: 'Sunga',
    who: 'Para ele · For him',
    text: 'The classic Brazilian swim brief.',
  },
  {
    id: 'shorts',
    pt: 'Shorts de banho',
    en: 'Swim shorts',
    who: 'Para ele · For him',
    text: "Men's traditional swim shorts, longer and relaxed.",
  },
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
}

export const fabrics = [
  { id: 'matte', pt: 'Liso fosco', en: 'Smooth matte' },
  { id: 'textured', pt: 'Texturizado', en: 'Textured' },
  { id: 'ribbed', pt: 'Canelado', en: 'Ribbed' },
  { id: 'knit', pt: 'Malha macia', en: 'Soft knit' },
]

export const prints = [
  { id: 'solid', pt: 'Liso', en: 'Solid' },
  { id: 'stripes', pt: 'Listras', en: 'Stripes' },
  { id: 'waves', pt: 'Ondas', en: 'Waves' },
  { id: 'dots', pt: 'Poás', en: 'Dots' },
  { id: 'calcadao', pt: 'Calçadão', en: 'Copacabana wave' },
  { id: 'palmeiras', pt: 'Palmeiras', en: 'Palms & sun' },
  { id: 'brasil', pt: 'Brasil', en: 'Brazilian waves' },
]

export const stepperColors = [
  { id: 'cacau', name: 'Cacau', hex: '#30231F' },
  { id: 'terracota', name: 'Terracota', hex: '#B86F55' },
  { id: 'areia', name: 'Areia', hex: '#D8C8B4' },
  { id: 'oliva', name: 'Oliva', hex: '#77765D' },
  { id: 'oceano', name: 'Oceano', hex: '#2F7F95' },
  { id: 'ceu', name: 'Céu', hex: '#6FB7C4' },
  { id: 'offwhite', name: 'Off-white', hex: '#F3EBDD' },
  { id: 'sol', name: 'Sol', hex: '#E2B04A' },
  { id: 'verde', name: 'Verde', en: 'Green', hex: '#2E8B57' },
  { id: 'amarelo', name: 'Amarelo', en: 'Yellow', hex: '#F2C94C' },
  { id: 'azul', name: 'Azul', en: 'Blue', hex: '#1F5FA8' },
  { id: 'branco', name: 'Branco', en: 'White', hex: '#FFFFFF' },
]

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
      ['PP', '70–74 · 27.5–29', '86–90 · 34–35.5'],
      ['P', '75–79 · 29.5–31', '91–95 · 36–37.5'],
      ['M', '80–85 · 31.5–33.5', '96–101 · 38–40'],
      ['G', '86–91 · 34–36', '102–107 · 40–42'],
      ['GG', '92–98 · 36–38.5', '108–114 · 42.5–45'],
    ],
  },
}

export const measurementFields = {
  bikini: [
    { key: 'bust', pt: 'Busto', en: 'Bust', how: 'Around the fullest part of the bust, tape level.' },
    { key: 'underbust', pt: 'Sob o busto', en: 'Underbust', how: 'Around the ribcage, just under the bust.' },
    { key: 'waist', pt: 'Cintura', en: 'Waist', how: 'Around the narrowest part of the waist.' },
    { key: 'hip', pt: 'Quadril', en: 'Hip', how: 'Around the fullest part of the hips.' },
  ],
  men: [
    { key: 'waist', pt: 'Cintura', en: 'Waist', how: 'Around the waist where you wear the waistband.' },
    { key: 'hip', pt: 'Quadril', en: 'Hip', how: 'Around the fullest part of the hips.' },
    { key: 'inseam', pt: 'Entrepernas', en: 'Inseam', how: 'From the crotch down the inside of the leg. Optional.' , optional: true },
  ],
}

export const receiveOptions = [
  { id: 'studio', pt: 'Retirar no ateliê', en: 'Collect at the studio in Rio' },
  { id: 'hotel', pt: 'Entrega no hotel', en: 'Delivery to my hotel in Rio' },
  { id: 'fitting', pt: 'Decidir na prova', en: "Decide at the fitting" },
]

export const fittingSlots = [
  { id: 'morning', pt: 'Manhã', en: 'Morning' },
  { id: 'afternoon', pt: 'Tarde', en: 'Afternoon' },
  { id: 'late', pt: 'Fim de tarde', en: 'Late afternoon' },
]
