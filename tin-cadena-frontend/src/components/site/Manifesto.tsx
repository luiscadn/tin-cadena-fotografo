// src/components/site/Manifesto.tsx
//
// Manifiesto (Esquire): el texto se "revela" carácter a carácter mientras se hace
// scroll — de tenue y desenfocado a nítido — con la sección fijada en pantalla.

import { useLayoutEffect, useRef } from 'react'
import { Chars } from '../fx/Chars'
import { gsap, prefersReducedMotion } from '../fx/motion'
import { COPY, STUDIO } from '../../data/site'

export const Manifesto = () => {
  const root = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    if (!root.current || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      const chars = gsap.utils.toArray<HTMLElement>('[data-char]')
      gsap.fromTo(
        chars,
        { opacity: 0.12, filter: 'blur(5px)' },
        {
          opacity: 1,
          filter: 'blur(0px)',
          ease: 'none',
          stagger: 0.02,
          scrollTrigger: {
            trigger: root.current,
            start: 'top top',
            end: '+=160%',
            scrub: 0.6,
            pin: true,
          },
        },
      )
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <section ref={root} className="relative min-h-[100svh] flex items-center bg-[#0f0e0c] text-[#f4efe4] px-5 sm:px-10">
      <div className="w-full max-w-5xl mx-auto">
        <div className="flex justify-between text-[10px] uppercase tracking-[0.3em] text-[#a49c8e] mb-10">
          <span>Manifiesto</span>
          <span>{STUDIO.coords}</span>
        </div>
        <p className="font-display text-[clamp(1.7rem,3.6vw,3.3rem)] leading-[1.22] text-balance">
          <Chars text={COPY.manifesto} />
        </p>
        <p className="mt-10 font-script text-3xl text-[#c9c2b4]">— Tin Cadena</p>
      </div>
    </section>
  )
}
