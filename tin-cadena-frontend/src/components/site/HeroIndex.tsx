// src/components/site/HeroIndex.tsx
//
// Hero-índice (Ethan W.):
//  · fondo a sangre con una obra por colección, fundido cruzado + Ken Burns lento
//  · nombres de colección gigantes, escalonados; al pasar el cursor las letras "ruedan"
//  · sin interacción, avanza solo cada 6 s y una línea fina marca el tiempo de permanencia
//  · entrada: cada letra sube desde una máscara con stagger (expo.out)

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { COLLECTIONS } from '../../data/site'
import { useSite } from '../../hooks/useSite'
import { useI18n } from '../../i18n'
import { byCollection } from '../../lib/gallery'
import { Picture } from '../fx/Picture'
import { RollText } from '../fx/Chars'
import { gsap, prefersReducedMotion, scrollToHash } from '../fx/motion'

const DWELL = 6000
const FADE = 1400
const INDENTS = ['md:pl-[8vw]', 'md:pl-[20vw]', 'md:pl-[4vw]', 'md:pl-[26vw]']

interface HeroIndexProps {
  ready: boolean
  onCollection: (key: string) => void
}

export const HeroIndex = ({ ready, onCollection }: HeroIndexProps) => {
  const { t } = useI18n()
  const site = useSite()
  const { COPY, STUDIO } = site
  const root = useRef<HTMLElement>(null)
  const [active, setActive] = useState(0)
  const [hovering, setHovering] = useState(false)
  const [cycle, setCycle] = useState(0) // reinicia la animación de la línea de permanencia
  // cada colección rota entre sus obras cada vez que vuelve a estar activa
  const [poolIdx, setPoolIdx] = useState<number[]>(() => COLLECTIONS.map(() => 0))

  const pools = useMemo(
    () =>
      COLLECTIONS.map((c) => {
        const items = byCollection(c.key)
        const cover = items.findIndex((a) => a.slug === c.cover)
        return cover > 0 ? [items[cover], ...items.filter((_, i) => i !== cover)] : items
      }),
    [],
  )

  // al salir del hero el índice se congela: el cambio de obra nunca coincide con el scroll
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (hovering || scrolled || prefersReducedMotion()) return
    const t = window.setTimeout(() => {
      const leaving = active
      setActive((a) => (a + 1) % COLLECTIONS.length)
      // la obra de la colección saliente se rota cuando ya es invisible (tras el fundido),
      // no durante: así cada cambio es un único crossfade
      window.setTimeout(
        () => setPoolIdx((p) => p.map((v, i) => (i === leaving ? (v + 1) % Math.min(pools[i].length, 4) : v))),
        FADE + 100,
      )
      setCycle((c) => c + 1)
    }, DWELL)
    return () => window.clearTimeout(t)
  }, [active, hovering, scrolled, cycle, pools])

  useLayoutEffect(() => {
    if (!root.current) return
    const ctx = gsap.context(() => {
      gsap.set('.hero-word', { yPercent: 110 })
      gsap.set('[data-hero-char]', { filter: 'blur(10px)' })
      gsap.set('[data-hero-fade]', { opacity: 0, y: 14 })
    }, root)
    return () => ctx.revert()
  }, [])

  useEffect(() => {
    if (!ready || !root.current) return
    const ctx = gsap.context(() => {
      // la palabra entera sube desde su máscara (nunca se desalinea),
      // y las letras se revelan en cascada con opacidad + desenfoque
      gsap.utils.toArray<HTMLElement>('[data-hero-line]').forEach((line, i) => {
        gsap.to(line.querySelector('.hero-word'), { yPercent: 0, duration: 1.35, ease: 'expo.out', delay: 0.1 + i * 0.14 })
        gsap.to(line.querySelectorAll('[data-hero-char]'), {
          filter: 'blur(0px)',
          duration: 1,
          ease: 'power2.out',
          stagger: 0.04,
          delay: 0.15 + i * 0.14,
          clearProps: 'filter',
        })
      })
      gsap.to('[data-hero-fade]', { opacity: 1, y: 0, duration: 0.9, ease: 'power2.out', stagger: 0.08, delay: 1.1 })
      // el fondo se aleja levemente al hacer scroll
      gsap.to('[data-hero-bg]', {
        yPercent: 10,
        scale: 1.06,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true },
      })
      // el índice se desvanece y sube suave antes de llegar al header fijo
      gsap.fromTo(
        '[data-hero-scroll]',
        { opacity: 1, y: 0 },
        {
          opacity: 0,
          y: -60,
          ease: 'none',
          immediateRender: false,
          scrollTrigger: { trigger: root.current, start: 'top top', end: '45% top', scrub: true },
        },
      )
    }, root)
    return () => ctx.revert()
  }, [ready])

  return (
    <section ref={root} data-testid="hero" className="relative isolate h-[100svh] min-h-[640px] overflow-hidden bg-[#0f0e0c] text-[#f4efe4]">
      {/* Fondos apilados */}
      <div data-hero-bg data-testid="hero-background" className="absolute inset-x-0 -top-[6%] h-[118%]">
        {COLLECTIONS.map((c, i) => {
          const pool = pools[i]
          const art = pool[poolIdx[i] % pool.length]
          return (
            <div
              key={c.key}
              className="absolute inset-0 transition-opacity"
              style={{ opacity: i === active ? 1 : 0, transitionDuration: `${FADE}ms`, transitionTimingFunction: 'cubic-bezier(0.65, 0, 0.35, 1)' }}
              aria-hidden={i !== active}
            >
              <Picture
                key={art.slug}
                slug={art.slug}
                eager={i === 0}
                noFade
                sizes="100vw"
                className={`absolute inset-0 ${i === active ? 'kenburns' : ''}`}
                alt={t('ui.hero.collectionAlt', { title: art.title, name: site.COLLECTIONS[i].name })}
              />
            </div>
          )
        })}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(15,14,12,0.35)_0%,rgba(15,14,12,0.72)_100%)]" />
        <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/50 to-transparent" />
      </div>

      {/* Índice */}
      {/* capa que se desvanece con el scroll (separada de las entradas [data-hero-fade] para no pelear por opacity) */}
      <div data-hero-scroll className="absolute inset-0 z-10 will-change-[opacity,transform]">
      <div className="relative h-full flex flex-col justify-center px-5 sm:px-10 pt-16 pb-24 sm:pb-20">
        <p data-hero-fade className="text-[10px] sm:text-[11px] uppercase tracking-[0.35em] text-[#c9c2b4] mb-6 md:pl-[8vw]">
          {COPY.hero.eyebrow}
        </p>

        <ul className="space-y-1 sm:space-y-2" onMouseLeave={() => setHovering(false)}>
          {site.COLLECTIONS.map((c, i) => (
            <li key={c.key} className={INDENTS[i]}>
              <button
                type="button"
                data-cursor={t('ui.cursor.explore')}
                data-testid="hero-collection"
                data-active={i === active}
                aria-label={`${c.name}: ${c.tagline}`}
                onMouseEnter={() => {
                  setHovering(true)
                  setActive(i)
                }}
                onFocus={() => setActive(i)}
                onClick={() => {
                  onCollection(c.key)
                  scrollToHash('#archivo')
                }}
                className={`hero-item group relative flex items-start gap-3 sm:gap-4 text-left focus-ring ${i === active ? 'is-active' : ''}`}
              >
                <span data-hero-fade className="font-mono text-[9px] sm:text-[10px] text-[#c9c2b4] pt-3 sm:pt-5 w-5">
                  {c.index}
                </span>
                <span className="relative">
                  <span data-hero-line className="block overflow-hidden pb-[0.06em]">
                    <span className="hero-word font-display uppercase text-[clamp(2.1rem,6.6vw,7rem)] leading-[0.95] tracking-[0.005em] block">
                      {c.name.split(' ').map((word, w, words) => (
                        <span key={w} className="inline-block whitespace-nowrap">
                          {[...word].map((ch, k) => (
                            <span key={k} data-hero-char className="inline-block" style={{ '--i': k } as CSSProperties}>
                              {ch}
                            </span>
                          ))}
                          {w < words.length - 1 && <span className="inline-block">&nbsp;</span>}
                        </span>
                      ))}
                    </span>
                  </span>
                  {/* línea de permanencia */}
                  <span
                    key={`${cycle}-${i === active}`}
                    className={`absolute left-0 -bottom-1 h-px w-full origin-left bg-[#f4efe4]/70 ${
                      i === active && !hovering && !scrolled ? 'dwell' : 'scale-x-0'
                    }`}
                    style={{ '--dwell': `${DWELL}ms` } as CSSProperties}
                  />
                </span>
                <span className="hidden lg:flex items-center gap-3 self-center ml-6 text-[10px] uppercase tracking-[0.25em] text-[#c9c2b4] opacity-0 -translate-x-2 transition-all duration-500 group-[.is-active]:opacity-100 group-[.is-active]:translate-x-0">
                  <span className="block w-8 h-px bg-current rotate-[-60deg]" />
                  {c.tagline}
                </span>
              </button>
            </li>
          ))}
        </ul>

        <div data-hero-fade className="flex flex-wrap items-baseline gap-x-8 gap-y-2 mt-10 md:pl-[8vw]">
          {COPY.hero.services.map((s) => (
            <button
              key={s.href}
              type="button"
              onClick={() => scrollToHash(s.href)}
              className="hover-roll flex items-baseline gap-3 font-display uppercase text-xl sm:text-2xl tracking-[0.03em] text-[#e9e3d6]"
            >
              <RollText text={s.label} />
              <span className="font-sans text-[9px] tracking-[0.25em] text-ember">{s.note}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Pie del hero */}
      <div
        data-hero-fade
        className="absolute z-10 bottom-0 inset-x-0 px-5 sm:px-8 pb-6 flex justify-between items-end text-[10px] uppercase tracking-[0.25em] text-[#c9c2b4]"
      >
        <span>{STUDIO.location}</span>
        <span className="hidden sm:flex items-center gap-3">
          <span className="block w-px h-8 bg-current animate-scrollhint origin-top" />
          {t('ui.hero.scroll')}
        </span>
        <span className="font-mono tabular-nums">
          {String(active + 1).padStart(2, '0')} / {String(COLLECTIONS.length).padStart(2, '0')}
        </span>
      </div>
      </div>

      {/* borde inferior: funde la foto con el negro del manifiesto, sin línea de corte */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-[35vh] bg-gradient-to-b from-transparent to-[#0f0e0c]" />
    </section>
  )
}
