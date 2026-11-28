// src/data/site.ts
//
// Copy y datos editoriales del sitio público de Tin Cadena.
// Todo lo marcado con TODO es un dato de negocio que debe confirmar el estudio.

export type CollectionKey = 'lunas' | 'plumaje' | 'ciudad' | 'horizontes'

export interface Collection {
  key: CollectionKey
  index: string
  name: string
  tagline: string
  story: string
  /** Precio base en USD del formato Classic (el configurador escala por tamaño/material). TODO: confirmar */
  priceFrom: number
  /** Tiraje de cada obra de la colección. TODO: confirmar */
  edition: number
  /** Obra que representa a la colección en el índice del hero */
  cover: string
}

export const STUDIO = {
  name: 'Tin Cadena',
  location: 'Design District · Miami',
  coords: '25.8133° N, 80.1925° W',
  email: 'estudio@tincadena.com', // TODO: correo real del estudio
  instagram: 'https://instagram.com/', // TODO: perfil real
  agenda: 'Agenda 2027 abierta',
}

export const COLLECTIONS: Collection[] = [
  {
    key: 'lunas',
    index: '01',
    name: 'Lunas de Miami',
    tagline: 'La noche, cuando la luna roza la ciudad',
    story:
      'Hay noches en que la luna sale enorme, roja, y durante cuatro minutos se apoya en los edificios de Brickell como si fuera parte del skyline. Calculo el ángulo, la hora y el lugar con semanas de anticipación. Después, solo queda esperar que el cielo coopere.',
    priceFrom: 2400,
    edition: 12,
    cover: 'luna-roja-sobre-brickell',
  },
  {
    key: 'plumaje',
    index: '02',
    name: 'Plumaje',
    tagline: 'Fauna salvaje, a un parpadeo de distancia',
    story:
      'Un colibrí bate sus alas ochenta veces por segundo. Para atrapar una sola, hay que quedarse quieto horas, sin prisa, con la paciencia de quien sabe que el instante llega cuando quiere. Cada pieza de esta serie es una de esas esperas.',
    priceFrom: 1800,
    edition: 15,
    cover: 'danza-de-fuego',
  },
  {
    key: 'ciudad',
    index: '03',
    name: 'Ciudad Nocturna',
    tagline: 'Miami, Nueva York, Lisboa — cuando se encienden',
    story:
      'Las ciudades tienen una segunda vida que empieza cuando se apaga el sol. Puentes que se vuelven líneas de luz, bahías que copian cada ventana. Las fotografío como retratos: buscando el gesto que las hace únicas.',
    priceFrom: 2100,
    edition: 12,
    cover: 'bayfront',
  },
  {
    key: 'horizontes',
    index: '04',
    name: 'Horizontes',
    tagline: 'Mar, piedra y luz del Mediterráneo al Atlántico',
    story:
      'El horizonte es el único lugar donde todo se calma. Faros, veleros solitarios, un árbol en medio de la llanura. Imágenes para mirar despacio, pensadas para respirar en una pared.',
    priceFrom: 1900,
    edition: 15,
    cover: 'chateau-d-if',
  },
]

export const COPY = {
  preloader: [
    'Hay un instante que no vuelve.',
    'Llego un segundo antes,',
    'y me quedo un segundo después.',
  ],
  hero: {
    eyebrow: 'Fotografía de autor · Ediciones limitadas',
    services: [
      { label: 'Retratos', note: 'Nuevo', href: '#retratos' },
      { label: 'Bodas', note: 'Agenda 2027', href: '#bodas' },
    ],
  },
  manifesto:
    'El ala que se abre. La luna que se apoya sobre un rascacielos. La mirada que nadie más vio. No fotografío lugares: fotografío el momento presente, ese que ocurre una sola vez. Cada obra de este archivo es ese segundo, impreso para quedarse contigo.',
  constellation: {
    caption: 'Cazador del instante presente — Miami, FL',
  },
  archive: {
    eyebrow: 'El Archivo',
    title: 'Obras en edición limitada',
    body: 'Numeradas, firmadas y acompañadas de certificado de autenticidad. Cuando una edición se agota, la obra no vuelve a imprimirse.',
  },
  promise: [
    {
      n: 'I',
      title: 'Edición limitada',
      body: 'Cada obra se imprime un número fijo de veces. Firmada a mano, numerada y con certificado a nombre del coleccionista.',
    },
    {
      n: 'II',
      title: 'Impresión de museo',
      body: 'Acrílico TruLife® antirreflejo o metal ChromaLuxe®, con pigmentos de archivo pensados para durar generaciones.',
    },
    {
      n: 'III',
      title: 'Véala en su pared',
      body: 'Antes de decidir, pruebe la obra a escala real en una sala. O visítenos en el Design District y véala en persona.',
    },
  ],
  portraits: {
    eyebrow: 'Nuevo · Retratos',
    title: 'Retratos',
    body: 'Fotografío personas como fotografío a un ave en su rama: sin forzar la pose, esperando el gesto verdadero. Sesiones en el estudio del Design District o en la ciudad, con luz natural y tiempo, sin prisa.',
    detail: 'Individuales · Familia · Editorial',
  },
  weddings: {
    eyebrow: 'Nuevo · Bodas',
    title: 'Bodas',
    body: 'Una boda es un día entero de instantes que no se repiten: la mano que tiembla, la risa que nadie esperaba, la luz exacta del atardecer. Los persigo con la misma paciencia con la que espero a un colibrí, sin interrumpir, documentando lo que de verdad pasó.',
    detail: 'Cobertura documental · Miami y destino',
  },
  studio: {
    eyebrow: 'El Estudio',
    title: 'Design District, Miami',
    body: 'Entre galerías y arquitectura, el estudio es donde las obras se revisan, se firman y se entregan. Si prefiere ver una pieza en persona antes de llevarla a casa, escríbanos y coordinamos una visita privada.',
  },
  contact: {
    title: 'Hablemos de su pared, su retrato o su boda.',
    cta: 'Escribir al estudio',
  },
}
