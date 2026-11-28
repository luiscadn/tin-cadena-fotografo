// src/components/fx/motion.ts
//
// Núcleo de movimiento: GSAP + ScrollTrigger sincronizados con Lenis.
// Curvas tomadas de las referencias analizadas (ethanwong.photography,
// gregorcollienne.com, hollywoodexhibit2026.com).

import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)

export { gsap, ScrollTrigger }

export const EASE = {
  /** expo-out suave: entradas de texto e imágenes (Ethan W.) */
  out: 'expo.out',
  /** in-out marcado: cortinas y clip-path (Gregor / Esquire) */
  curtain: 'power4.inOut',
  css: {
    out: 'cubic-bezier(0.16, 1, 0.3, 1)',
    curtain: 'cubic-bezier(0.77, 0, 0.175, 1)',
  },
}

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const isTouch = () =>
  typeof window !== 'undefined' && window.matchMedia('(hover: none), (pointer: coarse)').matches

let lenis: Lenis | null = null

export const getLenis = () => lenis

export const startSmoothScroll = () => {
  if (lenis || prefersReducedMotion()) return () => {}
  lenis = new Lenis({ duration: 1.15, easing: (t) => 1 - Math.pow(1 - t, 4), smoothWheel: true })
  lenis.on('scroll', ScrollTrigger.update)
  if (locks > 0) lenis.stop()
  const raf = (time: number) => lenis?.raf(time * 1000)
  gsap.ticker.add(raf)
  gsap.ticker.lagSmoothing(0)
  return () => {
    gsap.ticker.remove(raf)
    lenis?.destroy()
    lenis = null
  }
}

// Scroll a una sección con curva propia (expo-out) que CEDE el control en cuanto
// otro actor mueve el scroll (rueda, teclado, foco, búsqueda del navegador):
// si la posición no es la que escribimos en el frame anterior, la animación se detiene.
let scrollAnim = 0

export const scrollToHash = (hash: string) => {
  const el = document.querySelector<HTMLElement>(hash)
  if (!el) return
  cancelAnimationFrame(scrollAnim)
  const target = Math.round(el.getBoundingClientRect().top + window.scrollY)
  if (prefersReducedMotion()) {
    window.scrollTo({ top: target, behavior: 'instant' })
    return
  }
  const start = window.scrollY
  const distance = target - start
  const duration = Math.min(1400, 500 + Math.abs(distance) * 0.12)
  let t0 = 0
  let last = start
  const step = (now: number) => {
    if (Math.abs(window.scrollY - last) > 2) return // alguien más tomó el control
    t0 ||= now
    const p = Math.min(1, (now - t0) / duration)
    last = Math.round(start + distance * (1 - Math.pow(1 - p, 4)))
    window.scrollTo({ top: last, behavior: 'instant' })
    if (p < 1) scrollAnim = requestAnimationFrame(step)
  }
  scrollAnim = requestAnimationFrame(step)
}

// Bloqueo de scroll real (también frente a scroll programático): el body se fija
// en su posición actual y se restaura al liberar. Con contador para bloqueos anidados.
let locks = 0
let savedY = 0

export const lockScroll = (locked: boolean) => {
  if (locked) {
    if (locks++ > 0) return
    savedY = window.scrollY
    lenis?.stop()
    const b = document.body.style
    b.position = 'fixed'
    b.top = `-${savedY}px`
    b.left = '0'
    b.right = '0'
    b.width = '100%'
    document.documentElement.style.overflow = 'hidden'
  } else {
    if (locks === 0 || --locks > 0) return
    const b = document.body.style
    b.position = ''
    b.top = ''
    b.left = ''
    b.right = ''
    b.width = ''
    document.documentElement.style.overflow = ''
    window.scrollTo(0, savedY)
    lenis?.start()
  }
}
