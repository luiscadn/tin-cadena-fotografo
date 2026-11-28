// src/components/site/Constellation.tsx
//
// Constelación (Gregor Collienne): el nombre queda fijo al centro y columnas de
// obras atraviesan la pantalla a velocidades distintas, pasando por encima del
// nombre. Mucho aire, composición asimétrica.

import { useLayoutEffect, useMemo, useRef, type CSSProperties } from 'react'
import { ARTWORKS, type Artwork } from '../../lib/gallery'
import { useSite } from '../../hooks/useSite'
import { useI18n } from '../../i18n'
import { Picture } from '../fx/Picture'
import { gsap, prefersReducedMotion } from '../fx/motion'

// [left %, ancho vw, velocidad relativa]
const COLUMNS: [number, number, number][] = [
  [-2, 12, 1.5],
  [16, 17, 0.95],
  [41, 16, 1.25],
  [64, 17, 0.8],
  [86, 13, 1.4],
]

interface ConstellationProps {
  onOpen: (art: Artwork, opener: HTMLElement) => void
}

export const Constellation = ({ onOpen }: ConstellationProps) => {
  const { t } = useI18n()
  const { COPY } = useSite()
  const root = useRef<HTMLElement>(null)

  // reparte las obras entre columnas alternando colecciones
  const columns = useMemo(() => {
    const picks = ARTWORKS.filter((_, i) => i % 2 === 0).slice(0, 20)
    return COLUMNS.map((_, c) => picks.filter((__, i) => i % COLUMNS.length === c))
  }, [])

  useLayoutEffect(() => {
    if (!root.current || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-col]').forEach((col) => {
        const speed = Number(col.dataset.speed)
        gsap.fromTo(
          col,
          { yPercent: 18 * speed },
          {
            yPercent: -72 * speed,
            ease: 'none',
            scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: true },
          },
        )
      })
      gsap.fromTo(
        '[data-name]',
        { letterSpacing: '0.35em' },
        {
          letterSpacing: '0.02em',
          ease: 'none',
          scrollTrigger: { trigger: root.current, start: 'top 80%', end: 'center center', scrub: true },
        },
      )
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <section ref={root} className="relative h-[200vh] bg-[#f4efe4] text-[#0f0e0c] overflow-x-clip [overflow-y:clip]" aria-label={t('ui.constellation.label')}>
      {/* puente de color: del negro del manifiesto al marfil, sin corte duro */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[45vh] bg-gradient-to-b from-[#0f0e0c] via-[#0f0e0c]/40 to-transparent" />
      {/* sticky: overflow-clip (no hidden) para no crear un contenedor de scroll que anule el sticky.
          z-0 bajo las columnas: las fotos pasan por encima del nombre */}
      <div className="sticky top-0 z-0 h-[100svh] flex flex-col items-center justify-center pointer-events-none">
        <h2 data-name className="font-grotesk font-extrabold uppercase text-[clamp(2.6rem,9vw,9rem)] leading-none tracking-[0.02em] whitespace-nowrap">
          Tin Cadena
        </h2>
        <p className="mt-4 text-[10px] uppercase tracking-[0.35em] text-[#5c5448]">{COPY.constellation.caption}</p>
      </div>

      <div className="absolute inset-0 z-10 pointer-events-none">
        {COLUMNS.map(([left, width, speed], c) => (
          <div
            key={c}
            data-col
            data-speed={speed}
            className={`constellation-col absolute top-0 flex flex-col ${c === 0 || c === 4 ? 'hidden md:flex' : ''}`}
            style={
              {
                '--left': `${left}%`,
                '--w': `${width}vw`,
                '--mleft': `${[0, 3, 36, 68, 0][c]}%`,
                gap: `${18 + c * 6}vh`,
                paddingTop: `${20 + ((c * 37) % 60)}vh`,
              } as CSSProperties
            }
          >
            {columns[c].map((art) => (
              <button
                key={art.slug}
                type="button"
                data-cursor={t('ui.cursor.view')}
                onClick={(e) => onOpen(art, e.currentTarget)}
                className="block w-full group pointer-events-auto focus-ring"
                aria-label={t('ui.archive.viewArt', { title: art.title })}
              >
                <Picture
                  slug={art.slug}
                  sizes="(min-width: 768px) 18vw, 40vw"
                  style={{ aspectRatio: String(art.ratio) }}
                  className="w-full"
                  imgClassName="transition-transform duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
                />
              </button>
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}
