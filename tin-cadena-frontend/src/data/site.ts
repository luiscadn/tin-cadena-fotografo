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
    cover: 'ascenso-nocturno',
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

// Los textos (copy, nombres y relatos de colecciones) viven en src/i18n/{es,en}.json;
// los componentes los leen en el idioma activo con useSite().
