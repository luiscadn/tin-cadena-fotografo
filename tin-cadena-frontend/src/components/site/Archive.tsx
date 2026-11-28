// src/components/site/Archive.tsx
//
// El Archivo:
//  · Mosaico (Esquire): retícula asimétrica con índices [01] junto a cada obra;
//    las imágenes se abren con clip-path desde una línea horizontal al entrar en pantalla.
//  · Lista (Gregor): filas tipográficas; al pasar el cursor una vista previa flota y lo sigue.
//  · Filtro por colección con transición escalonada.

import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { ARTWORKS, type Artwork } from '../../lib/gallery'
import { minPrice, formatUSD } from '../../lib/pricing'
import { type CollectionKey } from '../../data/site'
import { useSite } from '../../hooks/useSite'
import { useI18n } from '../../i18n'
import { Picture } from '../fx/Picture'
import { gsap, isTouch, prefersReducedMotion } from '../fx/motion'

// patrón de colocación en una retícula de 12 columnas: [colStart, span, offsetTop(rem)]
const PATTERN: [number, number, number][] = [
  [2, 4, 0],
  [7, 5, 7],
  [1, 5, 2],
  [7, 3, 0],
  [9, 4, 9],
  [2, 4, 3],
  [6, 6, 0],
  [10, 3, 10],
]

interface ArchiveProps {
  filter: CollectionKey | 'all'
  setFilter: (f: CollectionKey | 'all') => void
  onOpen: (art: Artwork, opener: HTMLElement) => void
}

export const Archive = ({ filter, setFilter, onOpen }: ArchiveProps) => {
  const { t } = useI18n()
  const { COLLECTIONS, COPY, getCollection } = useSite()
  const root = useRef<HTMLElement>(null)
  const preview = useRef<HTMLLIElement>(null)
  const [view, setView] = useState<'mosaic' | 'list'>('mosaic')
  const [hover, setHover] = useState<Artwork | null>(null)

  const items = filter === 'all' ? ARTWORKS : ARTWORKS.filter((a) => a.collection === filter)

  useLayoutEffect(() => {
    if (!root.current || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-tile]').forEach((tile) => {
        const meta = tile.parentElement?.querySelector('[data-tile-meta]')
        gsap
          .timeline({ scrollTrigger: { trigger: tile, start: 'top 92%', toggleActions: 'play none none none' } })
          .fromTo(tile, { clipPath: 'inset(49.9% 0% 49.9% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'power4.inOut', clearProps: 'clipPath' })
          .fromTo(tile.querySelector('img'), { scale: 1.2 }, { scale: 1, duration: 1.4, ease: 'expo.out', clearProps: 'transform' }, 0.1)
          .fromTo(meta ?? [], { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power2.out', clearProps: 'all' }, 0.6)
      })
      gsap.fromTo('[data-row]', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.8, ease: 'expo.out', stagger: 0.03, clearProps: 'all' })
    }, root)
    return () => ctx.revert()
  }, [filter, view])

  // vista previa flotante en la lista
  useLayoutEffect(() => {
    if (view !== 'list' || !preview.current || isTouch()) return
    const el = preview.current
    const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' })
    const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3' })
    const move = (e: PointerEvent) => {
      xTo(e.clientX + 24)
      yTo(e.clientY - 120)
    }
    window.addEventListener('pointermove', move)
    return () => window.removeEventListener('pointermove', move)
  }, [view])

  const tabBtn = (active: boolean) =>
    `min-h-[44px] whitespace-nowrap flex items-center gap-2 transition-colors focus-ring ${active ? 'text-[#f4efe4]' : 'text-[#a49c8e] hover:text-[#f4efe4]'}`

  return (
    <section id="archivo" data-testid="archive" ref={root} className="relative bg-[#0f0e0c] text-[#f4efe4] px-5 sm:px-8 pt-28 pb-32">
      <header className="max-w-6xl mx-auto grid md:grid-cols-12 gap-6 mb-16">
        <div className="md:col-span-5">
          <p className="text-[10px] uppercase tracking-[0.35em] text-[#e0633a] mb-4">{COPY.archive.eyebrow}</p>
          <h2 className="font-display text-[clamp(2.4rem,5vw,4.5rem)] leading-[0.95] uppercase">{COPY.archive.title}</h2>
        </div>
        <p className="md:col-span-5 md:col-start-8 self-end text-[#c9c2b4] leading-relaxed font-serif-text text-lg">{COPY.archive.body}</p>
      </header>

      {/* Barra de filtros + vista */}
      <div className="sticky top-[64px] z-20 -mx-5 sm:-mx-8 px-5 sm:px-8 py-1 mb-14 bg-[#0f0e0c]/90 backdrop-blur-md border-y border-[#f4efe4]/10 flex items-center justify-between gap-6">
        <div className="flex items-center gap-5 overflow-x-auto no-scrollbar text-[10px] sm:text-[11px] uppercase tracking-[0.2em]" role="group" aria-label={t('ui.archive.filter')}>
          {[{ key: 'all' as const, name: t('ui.archive.all'), index: '00' }, ...COLLECTIONS].map((c) => (
            <button
              key={c.key}
              type="button"
              data-testid="archive-filter"
              data-collection={c.key}
              aria-pressed={filter === c.key}
              onClick={() => setFilter(c.key)}
              className={tabBtn(filter === c.key)}
            >
              <span aria-hidden="true" className="font-mono text-[9px] text-[#e0633a]">
                {filter === c.key ? '●' : c.index}
              </span>
              {c.name}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-4 text-[10px] uppercase tracking-[0.2em] shrink-0">
          <div className="hidden sm:flex items-center gap-4" role="group" aria-label={t('ui.archive.view')}>
            {(['mosaic', 'list'] as const).map((v) => (
              <button key={v} type="button" onClick={() => setView(v)} aria-pressed={view === v} className={tabBtn(view === v)}>
                {v === 'mosaic' ? t('ui.archive.mosaic') : t('ui.archive.list')}
              </button>
            ))}
          </div>
          <span className="font-mono text-[#a49c8e]">
            <span className="sr-only">{t('ui.archive.works')}</span>
            <span data-testid="archive-count">{items.length}</span>
          </span>
        </div>
      </div>

      {view === 'mosaic' ? (
        <ul className="max-w-[1400px] mx-auto grid grid-cols-2 md:grid-cols-12 gap-x-4 md:gap-x-6 gap-y-12 md:gap-y-24">
          {items.map((art, i) => {
            const [col, span, offset] = PATTERN[i % PATTERN.length]
            const n = ARTWORKS.indexOf(art) + 1
            return (
              <li
                key={art.slug}
                className="archive-tile"
                style={{ '--col': col, '--span': span, '--offset': `${offset}rem` } as CSSProperties}
              >
                <button
                  type="button"
                  data-testid="artwork-tile"
                  data-slug={art.slug}
                  data-collection={art.collection}
                  data-cursor={t('ui.cursor.view')}
                  onClick={(e) => onOpen(art, e.currentTarget)}
                  className="block w-full text-left group focus-ring"
                  aria-label={t('ui.archive.viewArt', { title: art.title })}
                >
                  <div data-tile className="overflow-hidden">
                    <Picture
                      slug={art.slug}
                      imgTestId="artwork-image"
                      sizes="(min-width: 768px) 33vw, 50vw"
                      style={{ aspectRatio: String(art.ratio) }}
                      imgClassName="transition-transform duration-[1400ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05]"
                    />
                  </div>
                  <span data-tile-meta className="mt-3 flex items-baseline justify-between gap-3 text-[10px] uppercase tracking-[0.2em]">
                    <span className="text-[#e9e3d6] group-hover:text-[#e0633a] transition-colors">{art.title}</span>
                    <span className="font-mono text-[#a49c8e]">[{String(n).padStart(2, '0')}]</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <ul className="max-w-6xl mx-auto border-t border-[#f4efe4]/10" onMouseLeave={() => setHover(null)}>
          {items.map((art) => {
            const col = getCollection(art.collection)
            const n = ARTWORKS.indexOf(art) + 1
            return (
              <li key={art.slug} data-row data-testid="artwork-row" data-slug={art.slug} className="border-b border-[#f4efe4]/10">
                <button
                  type="button"
                  onMouseEnter={() => setHover(art)}
                  onFocus={() => setHover(art)}
                  onClick={(e) => onOpen(art, e.currentTarget)}
                  className="w-full grid grid-cols-12 items-baseline gap-4 py-5 text-left group hover:bg-[#f4efe4]/[0.03] transition-colors focus-ring"
                >
                  <span className="col-span-1 font-mono text-[10px] text-[#a49c8e]">{String(n).padStart(2, '0')}</span>
                  <span className="col-span-11 md:col-span-5 font-display uppercase text-2xl md:text-4xl leading-none group-hover:italic group-hover:translate-x-3 transition-transform duration-500">
                    {art.title}
                  </span>
                  <span className="hidden md:block col-span-2 text-[10px] uppercase tracking-[0.2em] text-[#c9c2b4]">{col.name}</span>
                  <span className="hidden md:block col-span-2 text-[10px] uppercase tracking-[0.2em] text-[#a49c8e]">{art.location ?? '—'}</span>
                  <span className="hidden md:block col-span-2 text-right font-mono text-xs text-[#c9c2b4]">
                    {t('ui.archive.from')} <span data-testid="price-from">{formatUSD(minPrice(col.priceFrom))}</span>
                  </span>
                </button>
              </li>
            )
          })}
          <li
            ref={preview}
            aria-hidden="true"
            className={`list-none pointer-events-none fixed left-0 top-0 z-30 w-[260px] transition-opacity duration-300 ${hover ? 'opacity-100' : 'opacity-0'}`}
          >
            {hover && <Picture key={hover.slug} slug={hover.slug} alt="" sizes="260px" style={{ aspectRatio: String(hover.ratio) }} />}
          </li>
        </ul>
      )}
    </section>
  )
}
