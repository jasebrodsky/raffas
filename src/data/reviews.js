// PLACEHOLDER – replace with real reviews before launch
// Social proof for version D. Photos are existing brand images of models on Rio beaches.
// Text is per locale: { en, pt, es, fr, it, de }. `day: true` reviews also appear on the beach-day step.

export const REVIEW_SUMMARY = { rating: 4.9, count: 120 }

export const GALLERY = [
  { src: './images/product-ipanema-1400.webp', print: 'praia', piece: 'bikini' },
  { src: './images/product-copacabana-1400.webp', print: 'calcadao', piece: 'bikini' },
  { src: './images/product-arpoador-1400.webp', print: 'arpoador', piece: 'bikini' },
  { src: './images/product-leblon-1400.webp', print: 'leblon', piece: 'bikini' },
  { src: './images/sunga-front-1400.webp', print: 'praia', piece: 'sunga' },
  { src: './images/product-ipanema-2-1400.webp', print: 'praia', piece: 'bikini' },
  { src: './images/product-mare-1400.webp', print: 'leblon', piece: 'bikini' },
  { src: './images/shorts-gen-1400.webp', print: 'barra', piece: 'shorts' },
  { src: './images/product-copacabana-2-1400.webp', print: 'calcadao', piece: 'bikini' },
  { src: './images/product-sol-1400.webp', print: 'arpoador', piece: 'bikini' },
  { src: './images/product-arpoador-2-1400.webp', print: 'arpoador', piece: 'bikini' },
  { src: './images/product-leblon-2-1400.webp', print: 'leblon', piece: 'canga' },
]

export const REVIEWS = [
  {
    name: 'Camila', country: 'BR', beach: 'praia', piece: 'bikini', stars: 5,
    text: {
      en: 'The print looks exactly like the calçadão at Posto 9. Raffa adjusted the straps at my stay and it fit perfectly.',
      pt: 'A estampa é igualzinha ao calçadão do Posto 9. A Raffa ajustou as alças no meu apartamento e ficou perfeito.',
      es: 'El estampado es igualito al calçadão del Posto 9. Raffa ajustó los tirantes en mi alojamiento y quedó perfecto.',
      fr: 'L’imprimé est exactement comme le calçadão du Posto 9. Raffa a ajusté les bretelles à mon logement, parfait.',
      it: 'La stampa è identica al calçadão del Posto 9. Raffa ha sistemato le spalline dove alloggiavo ed è perfetto.',
      de: 'Der Print sieht genauso aus wie der Calçadão am Posto 9. Raffa hat die Träger bei mir angepasst, perfekt.',
    },
  },
  {
    name: 'Lucas', country: 'AR', beach: 'calcadao', piece: 'sunga', stars: 5,
    text: {
      en: 'Great fabric, dries fast, and the wave print gets compliments every time I walk the Copacabana promenade.',
      pt: 'Tecido ótimo, seca rápido, e a estampa das ondas rende elogios toda vez que caminho pelo calçadão de Copacabana.',
      es: 'Tela genial, se seca rápido, y el estampado de olas recibe elogios cada vez que camino por el paseo de Copacabana.',
      fr: 'Très bon tissu, sèche vite, et l’imprimé vagues fait des compliments à chaque balade sur la promenade de Copacabana.',
      it: 'Tessuto ottimo, si asciuga in fretta, e la stampa a onde riceve complimenti ogni volta sul lungomare di Copacabana.',
      de: 'Toller Stoff, trocknet schnell, und der Wellenprint bekommt Komplimente bei jedem Spaziergang an der Copacabana.',
    },
  },
  {
    name: 'Sophie', country: 'FR', beach: 'arpoador', piece: 'bikini', stars: 5, day: true,
    text: {
      en: 'We booked the beach day at Arpoador and stayed for the sunset. The host knew everyone, no hassle at all.',
      pt: 'Reservamos o dia de praia no Arpoador e ficamos para o pôr do sol. O anfitrião conhecia todo mundo, sem nenhuma preocupação.',
      es: 'Reservamos el día de playa en Arpoador y nos quedamos al atardecer. El anfitrión conocía a todos, sin complicaciones.',
      fr: 'Nous avons réservé la journée plage à Arpoador et sommes restés pour le coucher du soleil. L’hôte connaissait tout le monde.',
      it: 'Abbiamo prenotato la giornata in spiaggia ad Arpoador e siamo rimasti per il tramonto. L’host conosceva tutti.',
      de: 'Wir haben den Strandtag am Arpoador gebucht und sind bis zum Sonnenuntergang geblieben. Der Gastgeber kannte alle.',
    },
  },
  {
    name: 'Marina', country: 'PT', beach: 'leblon', piece: 'canga', stars: 4,
    text: {
      en: 'The canga is light and the colors are beautiful. Took it home and it still feels like Leblon.',
      pt: 'A canga é leve e as cores são lindas. Levei para casa e ainda parece Leblon.',
      es: 'La canga es ligera y los colores son preciosos. Me la llevé a casa y sigue sabiendo a Leblon.',
      fr: 'La canga est légère et les couleurs sont superbes. Je l’ai ramenée et elle sent encore Leblon.',
      it: 'La canga è leggera e i colori sono bellissimi. L’ho portata a casa e sa ancora di Leblon.',
      de: 'Die Canga ist leicht und die Farben sind wunderschön. Zu Hause fühlt sie sich immer noch nach Leblon an.',
    },
  },
  {
    name: 'Daniel', country: 'US', beach: 'barra', piece: 'shorts', stars: 5,
    text: {
      en: 'Ordered shorts with the coordinates embroidered. Arrived at the hotel in Barra two days later.',
      pt: 'Pedi um shorts com as coordenadas bordadas. Chegou no hotel na Barra dois dias depois.',
      es: 'Pedí un shorts con las coordenadas bordadas. Llegó al hotel en Barra dos días después.',
      fr: 'J’ai commandé un short avec les coordonnées brodées. Livré à l’hôtel à Barra deux jours plus tard.',
      it: 'Ho ordinato uno shorts con le coordinate ricamate. Arrivato in hotel a Barra due giorni dopo.',
      de: 'Ich habe Shorts mit gestickten Koordinaten bestellt. Zwei Tage später im Hotel in Barra angekommen.',
    },
  },
  {
    name: 'Aline', country: 'BR', beach: 'praia', piece: 'bikini', stars: 5, day: true,
    text: {
      en: 'The beach day was the best part of our trip: chairs, cold drinks and a mate, all set up before we arrived.',
      pt: 'O dia de praia foi a melhor parte da viagem: cadeiras, bebidas geladas e um mate, tudo pronto antes de chegarmos.',
      es: 'El día de playa fue lo mejor del viaje: sillas, bebidas frías y un mate, todo listo antes de llegar.',
      fr: 'La journée plage a été le meilleur moment du voyage : chaises, boissons fraîches et un maté, tout était prêt.',
      it: 'La giornata in spiaggia è stata la parte migliore del viaggio: sedie, bevande fresche e un mate, tutto pronto.',
      de: 'Der Strandtag war das Beste der Reise: Stühle, kalte Getränke und ein Mate, alles bereit vor unserer Ankunft.',
    },
  },
  {
    name: 'Jonas', country: 'DE', beach: 'leme', piece: 'sunga', stars: 5,
    text: {
      en: 'Lovely quality and a very personal service. The postcard from Leme arrived home before I did.',
      pt: 'Qualidade linda e um atendimento muito pessoal. O cartão-postal do Leme chegou em casa antes de mim.',
      es: 'Calidad preciosa y un trato muy personal. La postal de Leme llegó a casa antes que yo.',
      fr: 'Belle qualité et un service très personnel. La carte postale de Leme est arrivée à la maison avant moi.',
      it: 'Qualità splendida e un servizio molto personale. La cartolina di Leme è arrivata a casa prima di me.',
      de: 'Schöne Qualität und ein sehr persönlicher Service. Die Postkarte von Leme war vor mir zu Hause.',
    },
  },
  {
    name: 'Beatriz', country: 'BR', beach: 'botafogo', piece: 'bikini', stars: 4, day: true,
    text: {
      en: 'Loved the fitting with Raffa. Small changes made the bikini feel made for me.',
      pt: 'Amei a prova com a Raffa. Pequenos ajustes fizeram o biquíni parecer feito para mim.',
      es: 'Me encantó la prueba con Raffa. Pequeños cambios hicieron que el biquíni pareciera hecho para mí.',
      fr: 'J’ai adoré l’essayage avec Raffa. De petits ajustements ont rendu le bikini comme fait pour moi.',
      it: 'Ho adorato la prova con Raffa. Piccole modifiche hanno reso il bikini come fatto per me.',
      de: 'Die Anprobe mit Raffa war toll. Kleine Änderungen ließen den Bikini wie für mich gemacht wirken.',
    },
  },
]
