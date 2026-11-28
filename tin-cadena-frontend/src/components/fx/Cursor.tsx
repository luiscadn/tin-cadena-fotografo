// src/components/fx/Cursor.tsx
//
// Cursor punto (Esquire): sigue al puntero con inercia y se expande
// mostrando una etiqueta sobre elementos con [data-cursor="Ver"].

import { useEffect, useRef, useState } from 'react'
import { gsap, isTouch } from './motion'

export const Cursor = () => {
  const dot = useRef<HTMLDivElement>(null)
  const [label, setLabel] = useState<string | null>(null)
  const [overControl, setOverControl] = useState(false)
  const [enabled] = useState(() => !isTouch())

  useEffect(() => {
    if (!enabled || !dot.current) return
    const el = dot.current
    const xTo = gsap.quickTo(el, 'x', { duration: 0.45, ease: 'power3' })
    const yTo = gsap.quickTo(el, 'y', { duration: 0.45, ease: 'power3' })

    const move = (e: PointerEvent) => {
      xTo(e.clientX)
      yTo(e.clientY)
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-cursor]')
      setLabel(target ? target.dataset.cursor || '' : null)
      // sobre botones y enlaces sin etiqueta propia el punto se retira para no tapar el texto
      setOverControl(!target && !!(e.target as HTMLElement | null)?.closest('button, a, [role="radio"]'))
    }
    const leave = () => gsap.to(el, { opacity: 0, duration: 0.3 })
    const enter = () => gsap.to(el, { opacity: 1, duration: 0.3 })

    window.addEventListener('pointermove', move)
    document.addEventListener('pointerleave', leave)
    document.addEventListener('pointerenter', enter)
    document.documentElement.classList.add('has-cursor')
    return () => {
      window.removeEventListener('pointermove', move)
      document.removeEventListener('pointerleave', leave)
      document.removeEventListener('pointerenter', enter)
      document.documentElement.classList.remove('has-cursor')
    }
  }, [enabled])

  if (!enabled) return null

  return (
    <div
      ref={dot}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[200] mix-blend-difference"
    >
      <div
        className={`-translate-x-1/2 -translate-y-1/2 rounded-full bg-[#f4efe4] flex items-center justify-center transition-[width,height] duration-500 ${
          label !== null ? 'w-20 h-20' : overControl ? 'w-0 h-0' : 'w-2 h-2'
        }`}
        style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
      >
        <span
          data-label={label ?? ''}
          className={`cursor-label text-[10px] uppercase tracking-[0.2em] text-black transition-opacity duration-300 ${
            label ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>
    </div>
  )
}
