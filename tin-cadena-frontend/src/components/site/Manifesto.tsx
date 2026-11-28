// src/components/site/Manifesto.tsx
//
// Manifiesto (Esquire): el texto se "revela" carácter a carácter mientras se hace
// scroll — de tenue y desenfocado a nítido — con la sección fijada en pantalla.

import { useLayoutEffect, useRef } from 'react'
import { Chars } from '../fx/Chars'
import { gsap, ScrollTrigger, prefersReducedMotion } from '../fx/motion'
import { useSite } from '../../hooks/useSite'
import { useI18n } from '../../i18n'

export const Manifesto = () => {
  const { t } = useI18n()
  const { COPY, STUDIO } = useSite()
  const root = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    if (!root.current || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      const chars = gsap.utils.toArray<HTMLElement>('[data-char]')
      // Timeline de duración 1 = progreso normalizado del pin.
      // El texto queda 100 % nítido al 55 % del recorrido y se mantiene así hasta el final:
      // nunca se suelta el pin con letras a medio revelar.
      // El revelado empieza mientras la sección entra (sin franja muerta de texto apagado)
      // y el pin solo la sostiene hasta que termina de leerse.
      ScrollTrigger.create({ trigger: root.current, start: 'top top', end: '+=70%', pin: true, anticipatePin: 1 })
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: root.current,
          start: 'top 65%',
          end: () => `+=${window.innerHeight * 1.35}`,
          scrub: 0.3,
          onLeave: () => gsap.set(chars, { opacity: 1, filter: 'none' }),
        },
      })
      tl.fromTo(
        chars,
        { opacity: 0.15, filter: 'blur(2px)' },
        { opacity: 1, filter: 'blur(0px)', ease: 'none', duration: 0.12, stagger: { amount: 0.43 } },
        0,
      ).to({}, { duration: 0.45 })
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <section ref={root} className="relative isolate z-0 min-h-[100svh] flex items-center bg-[#0f0e0c] text-[#f4efe4] px-5 sm:px-10">
      <div className="w-full max-w-5xl mx-auto">
        <div className="flex justify-between text-[10px] uppercase tracking-[0.3em] text-[#a49c8e] mb-10">
          <span>{t('ui.manifesto.label')}</span>
          <span>{STUDIO.coords}</span>
        </div>
        <p className="font-display text-[clamp(1.7rem,3.6vw,3.3rem)] leading-[1.22] text-balance">
          <Chars key={COPY.manifesto} text={COPY.manifesto} />
        </p>
        <p className="mt-10 font-script text-3xl text-[#c9c2b4]">— Tin Cadena</p>
      </div>
    </section>
  )
}
