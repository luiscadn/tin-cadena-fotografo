// src/components/fx/Preloader.tsx
//
// Intro (Esquire): el manifiesto aparece carácter a carácter, de desenfocado a nítido,
// con contador de carga. Sale con una cortina clip-path que se cierra hacia el centro
// (moOut de Ethan W.). Se muestra una vez por sesión y se puede saltar.

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Chars } from './Chars'
import { gsap, lockScroll, prefersReducedMotion } from './motion'
import { useI18n } from '../../i18n'

const SEEN_KEY = 'tc:intro-seen'

const alreadySeen = () => {
  try {
    return sessionStorage.getItem(SEEN_KEY) === '1'
  } catch {
    return false
  }
}

interface PreloaderProps {
  onDone: () => void
}

export const Preloader = ({ onDone }: PreloaderProps) => {
  const { t, dict } = useI18n()
  const root = useRef<HTMLDivElement>(null)
  const counter = useRef<HTMLSpanElement>(null)
  const tl = useRef<gsap.core.Timeline | null>(null)
  const [show, setShow] = useState(() => !alreadySeen() && !prefersReducedMotion())

  useEffect(() => {
    if (!show) onDone()
    // solo al montar: si no hay intro, el sitio arranca de inmediato
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useLayoutEffect(() => {
    if (!show || !root.current) return
    lockScroll(true)
    const ctx = gsap.context(() => {
      const chars = gsap.utils.toArray<HTMLElement>('[data-char]')
      const progress = { v: 0 }
      tl.current = gsap
        .timeline({
          onComplete: () => {
            try {
              sessionStorage.setItem(SEEN_KEY, '1')
            } catch {
              /* almacenamiento no disponible */
            }
            lockScroll(false)
            setShow(false)
            onDone()
          },
        })
        .set(chars, { opacity: 0, filter: 'blur(10px)', y: 6 })
        .to(chars, { opacity: 1, filter: 'blur(0px)', y: 0, duration: 0.9, ease: 'power2.out', stagger: 0.028 }, 0.2)
        .to(
          progress,
          {
            v: 100,
            duration: 3.2,
            ease: 'power1.inOut',
            onUpdate: () => {
              if (counter.current) counter.current.textContent = String(Math.round(progress.v)).padStart(3, '0')
            },
          },
          0,
        )
        .to('[data-pre-text]', { opacity: 0, filter: 'blur(6px)', duration: 0.6, ease: 'power2.in' }, '+=0.5')
        .to(root.current, { clipPath: 'inset(50% 0% 50% 0%)', duration: 1.1, ease: 'power4.inOut' }, '-=0.15')
    }, root)
    return () => {
      ctx.revert()
      lockScroll(false)
    }
  }, [show, onDone])

  if (!show) return null

  const skip = () => tl.current?.timeScale(6)

  return (
    <div
      ref={root}
      data-testid="intro"
      className="fixed inset-0 z-[150] bg-[#0f0e0c] text-[#f4efe4] flex flex-col"
      style={{ clipPath: 'inset(0% 0% 0% 0%)' }}
      role="dialog"
      aria-label={t('ui.intro.label')}
    >
      <div data-pre-text className="flex-1 flex items-center justify-center px-6">
        <p className="font-display text-[clamp(1.6rem,4.2vw,3.6rem)] leading-[1.15] text-center max-w-4xl">
          {dict.copy.preloader.map((line, i) => (
            <span key={i} className={`block ${i === 0 ? 'italic text-[#f4efe4]' : 'text-[#c9c2b4]'}`}>
              <Chars text={line} />
            </span>
          ))}
        </p>
      </div>

      <div data-pre-text className="flex items-end justify-between px-6 sm:px-10 pb-8 text-[10px] tracking-[0.3em] uppercase text-[#a49c8e]">
        <span>Tin Cadena · Miami</span>
        <button
          type="button"
          onClick={skip}
          className="uppercase tracking-[0.3em] border border-white/20 px-4 py-2 hover:bg-[#f4efe4] hover:text-black transition-colors"
        >
          {t('ui.intro.skip')}
        </button>
        <span className="font-mono tabular-nums">
          <span ref={counter}>000</span>
        </span>
      </div>
    </div>
  )
}
