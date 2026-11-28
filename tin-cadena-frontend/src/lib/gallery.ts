// src/lib/gallery.ts
//
// Capa de acceso al manifiesto de obras generado por scripts/optimize-photos.mjs.
// Las URLs se resuelven contra VITE_IMAGE_CDN (p. ej. un bucket de Cloudflare R2)
// o, si no está definido, contra /gallery servido por el propio hosting.

import manifest from '../data/gallery.json'
import { COLLECTIONS, type CollectionKey } from '../data/site'
import type { Photo } from '../types'

export interface Artwork {
  slug: string
  title: string
  collection: CollectionKey
  location: string | null
  width: number
  height: number
  ratio: number
  color: string
  lqip: string
}

export const WIDTHS: number[] = manifest.widths
export const ARTWORKS = manifest.photos as Artwork[]

const cdn = (import.meta.env.VITE_IMAGE_CDN as string | undefined)?.replace(/\/$/, '')
const base = cdn ?? `${(import.meta.env.BASE_URL || '/').replace(/\/$/, '')}/gallery`

export const imageUrl = (slug: string, width = 1280, ext: 'avif' | 'webp' = 'webp') =>
  `${base}/${slug}-${width}.${ext}`

export const srcSet = (slug: string, ext: 'avif' | 'webp') =>
  WIDTHS.map((w) => `${imageUrl(slug, w, ext)} ${w}w`).join(', ')

export const getArtwork = (slug: string) => ARTWORKS.find((a) => a.slug === slug)

export const getCollection = (key: CollectionKey) => COLLECTIONS.find((c) => c.key === key)!

export const byCollection = (key: CollectionKey) => ARTWORKS.filter((a) => a.collection === key)

/** Adaptador hacia el modelo Photo que usan carrito, favoritos y configurador. */
export const toPhoto = (art: Artwork): Photo => {
  const col = getCollection(art.collection)
  return {
    id: 5000 + ARTWORKS.findIndex((a) => a.slug === art.slug),
    title: art.title,
    description: col.story,
    price: col.priceFrom,
    edition: col.edition,
    status: 'AVAILABLE',
    photographerId: 1,
    categoryId: COLLECTIONS.findIndex((c) => c.key === art.collection) + 1,
    image: imageUrl(art.slug, 1280),
  }
}
