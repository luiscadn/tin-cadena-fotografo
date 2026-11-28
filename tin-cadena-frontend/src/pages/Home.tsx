// src/pages/Home.tsx
//
// Sitio público de Tin Cadena. Recorrido:
//   Intro → Índice de colecciones → Manifiesto → Constelación → Archivo
//   → Promesa → Retratos → Bodas → Sala → Estudio / Contacto
//
// Referencias de movimiento: ethanwong.photography (índice, letter-roll, menú),
// hollywoodexhibit2026.com/esquire (intro con blur, grano, cursor, mosaico numerado),
// gregorcollienne.com (constelación en paralaje, visor con riel magnético).

import { useCallback, useEffect, useState } from 'react'
import { useAuth, useCart } from '../hooks'
import { useI18n } from '../i18n'
import { ARTWORKS, getArtwork, type Artwork } from '../lib/gallery'
import type { CollectionKey } from '../data/site'
import { startSmoothScroll, ScrollTrigger } from '../components/fx/motion'
import { Preloader } from '../components/fx/Preloader'
import { Cursor } from '../components/fx/Cursor'
import { SiteNav } from '../components/site/SiteNav'
import { HeroIndex } from '../components/site/HeroIndex'
import { Manifesto } from '../components/site/Manifesto'
import { Constellation } from '../components/site/Constellation'
import { Archive } from '../components/site/Archive'
import { ArtworkViewer } from '../components/site/ArtworkViewer'
import { Portraits, Promise3, RoomCallout, StudioAndFooter, Weddings } from '../components/site/Sections'

export const Home = () => {
  const { isAuthenticated, user } = useAuth()
  const { items } = useCart()
  const cartCount = items.reduce((acc, item) => acc + item.quantity, 0)

  const [ready, setReady] = useState(false)
  const [filter, setFilter] = useState<CollectionKey | 'all'>('all')
  const [viewing, setViewing] = useState<{ art: Artwork; opener: HTMLElement | null } | null>(null)
  const open = useCallback((art: Artwork, opener: HTMLElement) => setViewing({ art, opener }), [])

  const { dict } = useI18n()
  useEffect(() => {
    document.title = dict.meta.title
  }, [dict])

  useEffect(() => startSmoothScroll(), [])

  // tras la intro, recalcula posiciones (fuentes e imágenes ya cargadas)
  useEffect(() => {
    if (!ready) return
    const t = window.setTimeout(() => ScrollTrigger.refresh(), 200)
    return () => window.clearTimeout(t)
  }, [ready])

  const onReady = useCallback(() => setReady(true), [])
  const onCollection = useCallback((key: string) => setFilter(key as CollectionKey), [])

  return (
    <div className="site min-h-screen">
      <Preloader onDone={onReady} />
      <Cursor />
      <div className="grain" aria-hidden="true" />

      <SiteNav cartCount={cartCount} isAuthenticated={isAuthenticated} username={user?.username} onCollection={onCollection} />

      <main>
        <HeroIndex ready={ready} onCollection={onCollection} />
        <Manifesto />
        <Constellation onOpen={open} />
        <Archive filter={filter} setFilter={setFilter} onOpen={open} />
        <Promise3 />
        <Portraits />
        <Weddings />
        <RoomCallout art={getArtwork('azul-sobre-rosa') ?? ARTWORKS[0]} />
      </main>

      <StudioAndFooter />

      {viewing && <ArtworkViewer art={viewing.art} returnFocusTo={viewing.opener} onClose={() => setViewing(null)} />}
    </div>
  )
}
