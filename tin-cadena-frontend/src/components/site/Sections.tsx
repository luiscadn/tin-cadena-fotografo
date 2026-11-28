// src/components/site/Sections.tsx
//
// Secciones editoriales de cierre: promesa de compra, Retratos, Bodas,
// simulador de sala, estudio, contacto y pie.

import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Link } from 'react-router-dom'
import { useSite } from '../../hooks/useSite'
import { useI18n } from '../../i18n'
import { imageUrl, type Artwork, getArtwork } from '../../lib/gallery'
import { gsap, prefersReducedMotion } from '../fx/motion'
import { Picture } from '../fx/Picture'
import { RoomScene } from './RoomScene'
import { RadioGroup } from './RadioGroup'
import { MATERIALS, SIZES, dimensionsFor, type Material, type Size } from '../../lib/pricing'
import { RollText } from '../fx/Chars'

/** Anima los [data-reveal] de una sección al entrar: suben desde una máscara. */
const useReveal = (ref: RefObject<HTMLElement | null>) => {
  useLayoutEffect(() => {
    if (!ref.current || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
        gsap.fromTo(
          el,
          { yPercent: 105, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 1.2,
            ease: 'expo.out',
            scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: 'play none none none' },
          },
        )
      })
    }, ref)
    return () => ctx.revert()
  }, [ref])
}

const Line = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <span className={`block overflow-hidden ${className}`}>
    <span data-reveal className="block">
      {children}
    </span>
  </span>
)

/* ───────────────────────── Promesa ───────────────────────── */

export const Promise3 = () => {
  const { COPY } = useSite()
  const ref = useRef<HTMLElement>(null)
  useReveal(ref)
  return (
    <section ref={ref} className="bg-[#f4efe4] text-[#0f0e0c] px-5 sm:px-10 py-28">
      <div className="max-w-6xl mx-auto grid md:grid-cols-3 gap-12 md:gap-8">
        {COPY.promise.map((p) => (
          <div key={p.n} className="border-t border-black/15 pt-6">
            <Line className="font-display text-ember text-3xl">{p.n}</Line>
            <Line className="font-display uppercase text-3xl mt-4">{p.title}</Line>
            <p className="mt-4 font-serif-text text-[17px] leading-relaxed text-[#4a433a]">{p.body}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

/* ─────────────────── Retratos / Bodas (servicios) ─────────────────── */

interface ServiceProps {
  id: string
  eyebrow: string
  title: string
  body: string
  detail: string
  cta: string
  subject: string
  fillSlug: string
  sideSlug: string
  flip?: boolean
}

/**
 * El título gigante está relleno con una fotografía (background-clip: text)
 * que se desplaza con el scroll. Retratos usa la mirada del halcón; Bodas, el
 * "Diálogo" de dos aves: la misma paciencia, ahora con personas.
 */
const Service = ({ id, eyebrow, title, body, detail, cta, subject, fillSlug, sideSlug, flip }: ServiceProps) => {
  const { STUDIO } = useSite()
  const ref = useRef<HTMLElement>(null)
  useReveal(ref)

  useLayoutEffect(() => {
    if (!ref.current || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-fill]',
        { backgroundPosition: '50% 0%' },
        {
          backgroundPosition: '50% 100%',
          ease: 'none',
          scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'bottom top', scrub: true },
        },
      )
      // cortina superpuesta (la foto nunca queda recortada al 100 %, así carga a tiempo)
      gsap.fromTo(
        '[data-side-curtain]',
        { scaleY: 1 },
        {
          scaleY: 0,
          duration: 1.4,
          ease: 'power4.inOut',
          scrollTrigger: { trigger: '[data-side]', start: 'top 80%', toggleActions: 'play none none none' },
        },
      )
    }, ref)
    return () => ctx.revert()
  }, [])

  const side = getArtwork(sideSlug) as Artwork

  return (
    <section id={id} ref={ref} className="relative bg-[#0f0e0c] text-[#f4efe4] px-5 sm:px-10 py-28 overflow-hidden">
      <div className="max-w-[1400px] mx-auto">
        <div className="flex justify-between text-[10px] uppercase tracking-[0.3em] text-[#a49c8e] mb-6">
          <span className="text-ember">{eyebrow}</span>
          <span>{STUDIO.location}</span>
        </div>
        <h2
          data-fill
          className="fill-text font-display uppercase leading-[0.82] text-[clamp(3.6rem,16.5vw,17rem)] tracking-[-0.01em] whitespace-nowrap pt-[0.08em]"
          style={{ backgroundImage: `url(${imageUrl(fillSlug, 2048)})` }}
        >
          {title}
        </h2>
        <div className={`mt-14 grid md:grid-cols-12 gap-10 items-end ${flip ? 'md:[direction:rtl]' : ''}`}>
          <div data-side className="relative md:col-span-4 [direction:ltr]">
            <Picture slug={sideSlug} sizes="(min-width: 768px) 30vw, 90vw" style={{ aspectRatio: String(side.ratio) }} />
            <span data-side-curtain aria-hidden="true" className="absolute inset-0 origin-top bg-[#0f0e0c]" style={{ transform: 'scaleY(0)' }} />
          </div>
          <div className="md:col-span-6 md:col-start-6 [direction:ltr]">
            <p className="font-serif-text text-xl sm:text-2xl leading-relaxed text-[#e9e3d6]">{body}</p>
            <p className="mt-6 text-[10px] uppercase tracking-[0.3em] text-[#a49c8e]">{detail}</p>
            <a
              href={`mailto:${STUDIO.email}?subject=${encodeURIComponent(subject)}`}
              className="hover-roll mt-10 inline-flex items-center gap-4 border border-white/30 rounded-full px-7 py-4 text-[11px] uppercase tracking-[0.25em] hover:bg-[#f4efe4] hover:text-[#0f0e0c] transition-colors duration-500"
            >
              <RollText text={cta} />
              <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

export const Portraits = () => {
  const { COPY } = useSite()
  return <Service id="retratos" {...COPY.portraits} fillSlug="mirada-de-halcon" sideSlug="noche-felina" />
}

export const Weddings = () => {
  const { COPY } = useSite()
  return <Service id="bodas" {...COPY.weddings} fillSlug="campo-de-tulipanes" sideSlug="dialogo" flip />
}

/* ───────────────────────── Sala ───────────────────────── */

export const RoomCallout = ({ art }: { art: Artwork }) => {
  const { t } = useI18n()
  const ref = useRef<HTMLElement>(null)
  const [size, setSize] = useState<Size>('Statement')
  const [material, setMaterial] = useState<Material>('TruLife® Acrylic')
  useReveal(ref)
  const opt = (checked: boolean) =>
    `min-h-[44px] px-4 text-[10px] uppercase tracking-[0.2em] border transition-colors focus-ring ${
      checked ? 'bg-[#f4efe4] text-[#0f0e0c] border-[#f4efe4]' : 'border-[#f4efe4]/20 text-[#c9c2b4] hover:text-[#f4efe4]'
    }`
  return (
    <section id="sala" ref={ref} className="bg-[#161411] text-[#f4efe4] px-5 sm:px-10 py-28">
      <div className="max-w-6xl mx-auto grid lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-4">
          <p className="text-[10px] uppercase tracking-[0.35em] text-ember mb-4">{t('ui.room.eyebrow')}</p>
          <h2 className="font-display uppercase text-[clamp(2.4rem,4.5vw,4rem)] leading-[0.95]">
            <Line>{t('ui.room.title1')}</Line>
            <Line>{t('ui.room.title2')}</Line>
          </h2>
          <p className="mt-6 font-serif-text text-lg leading-relaxed text-[#c9c2b4]">
            {t('ui.room.body')}
          </p>
          <div className="mt-8 space-y-4">
            <RadioGroup<Size>
              label={t('ui.configurator.size')}
              testId="size-group"
              value={size}
              onChange={setSize}
              className="flex flex-wrap gap-2"
              options={SIZES.map((s) => ({ value: s.id, label: `${s.id} ${dimensionsFor(s.id, art.ratio)}`, render: () => s.id }))}
              optionClassName={opt}
            />
            <RadioGroup<Material>
              label={t('ui.configurator.material')}
              testId="material-group"
              value={material}
              onChange={setMaterial}
              className="flex flex-wrap gap-2"
              options={MATERIALS.map((m) => ({ value: m.id, label: m.name }))}
              optionClassName={opt}
            />
          </div>
        </div>
        <div className="lg:col-span-8">
          <RoomScene art={art} material={material} size={size} />
        </div>
      </div>
    </section>
  )
}

/* ───────────────────── Estudio + contacto + pie ───────────────────── */

export const StudioAndFooter = () => {
  const { t } = useI18n()
  const { COPY, STUDIO } = useSite()
  const ref = useRef<HTMLElement>(null)
  useReveal(ref)

  useLayoutEffect(() => {
    if (!ref.current || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-wordmark] span',
        { yPercent: 100 },
        {
          yPercent: 0,
          ease: 'expo.out',
          duration: 1.4,
          stagger: 0.04,
          scrollTrigger: { trigger: '[data-wordmark]', start: 'top 95%', toggleActions: 'play none none none' },
        },
      )
    }, ref)
    return () => ctx.revert()
  }, [])

  return (
    <footer ref={ref} className="bg-[#f4efe4] text-[#0f0e0c]">
      <section id="estudio" className="px-5 sm:px-10 pt-28 pb-20 max-w-6xl mx-auto grid md:grid-cols-12 gap-10">
        <div className="md:col-span-5">
          <p className="text-[10px] uppercase tracking-[0.35em] text-ember-ink mb-4">{COPY.studio.eyebrow}</p>
          <h2 className="font-display uppercase text-[clamp(2.4rem,5vw,4.5rem)] leading-[0.95]">
            <Line>Design District</Line>
            <Line>Miami</Line>
          </h2>
          <p className="mt-3 font-mono text-[10px] tracking-[0.2em] text-[#5c5448]">{STUDIO.coords}</p>
        </div>
        <p className="md:col-span-6 md:col-start-7 self-end font-serif-text text-xl leading-relaxed text-[#3a342c]">{COPY.studio.body}</p>
      </section>

      <section id="contacto" className="px-5 sm:px-10 py-24 border-t border-black/10">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-end justify-between gap-10">
          <h3 className="font-display text-[clamp(2rem,4.4vw,4rem)] leading-[1.02] max-w-3xl">
            <Line>{COPY.contact.title}</Line>
          </h3>
          <a
            href={`mailto:${STUDIO.email}`}
            data-cursor={t('ui.cursor.write')}
            className="hover-roll shrink-0 inline-flex items-center gap-4 bg-[#0f0e0c] text-[#f4efe4] rounded-full px-8 py-5 text-[11px] uppercase tracking-[0.25em] hover:bg-ember transition-colors duration-500"
          >
            <RollText text={COPY.contact.cta} />
            <span aria-hidden="true">→</span>
          </a>
        </div>
      </section>

      <div className="px-5 sm:px-10 pb-6">
        <div data-wordmark data-testid="footer-wordmark" className="overflow-hidden font-grotesk font-extrabold uppercase leading-[0.8] text-[15.6vw] tracking-[-0.02em] text-center whitespace-nowrap select-none" aria-hidden="true">
          {[...'TIN CADENA'].map((c, i) => (
            <span key={i} className="inline-block">
              {c === ' ' ? ' ' : c}
            </span>
          ))}
        </div>
        <div className="mt-6 flex flex-col sm:flex-row justify-between gap-3 text-[10px] uppercase tracking-[0.25em] text-[#5c5448]">
          <span>© {new Date().getFullYear()} Tin Cadena · {t('ui.footer.tagline')}</span>
          <span className="flex gap-6">
            <a href={STUDIO.instagram} target="_blank" rel="noreferrer" className="hover:text-ember-ink focus-ring">
              Instagram
            </a>
            <a href={`mailto:${STUDIO.email}`} className="hover:text-ember-ink focus-ring">
              {t('ui.footer.email')}
            </a>
            <Link to="/login" className="hover:text-ember-ink focus-ring">
              {t('ui.footer.private')}
            </Link>
          </span>
        </div>
      </div>
    </footer>
  )
}
