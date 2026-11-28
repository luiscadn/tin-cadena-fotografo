// src/components/fx/Chars.tsx
//
// Parte un texto en caracteres (y palabras, para no cortar líneas a mitad de palabra).
// Base de los efectos "letter roll" (Ethan W.) y "blur reveal" (Esquire).

import type { CSSProperties } from 'react'

interface CharsProps {
  text: string
  className?: string
  charClassName?: string
  /** estilo por carácter, recibe el índice global */
  charStyle?: (i: number) => CSSProperties | undefined
}

export const Chars = ({ text, className = '', charClassName = '', charStyle }: CharsProps) => {
  let i = 0
  const words = text.split(' ')
  return (
    <span className={className} aria-label={text} role="text">
      {words.map((word, w) => (
        <span key={w} className="inline-block whitespace-nowrap" aria-hidden="true">
          {[...word].map((ch) => {
            const idx = i++
            return (
              <span key={idx} data-char className={`inline-block ${charClassName}`} style={charStyle?.(idx)}>
                {ch}
              </span>
            )
          })}
          {w < words.length - 1 && <span className="inline-block">&nbsp;</span>}
        </span>
      ))}
    </span>
  )
}

/**
 * Letter roll: dos capas de caracteres; al activar, la capa superior sube
 * y la inferior entra desde abajo con stagger. Puro CSS (ver .roll en globals.css).
 */
export const RollText = ({ text, className = '' }: { text: string; className?: string }) => (
  <span className={`roll ${className}`}>
    <span className="sr-only">{text}</span>
    <span className="roll__line" aria-hidden="true">
      {[...text].map((ch, i) => (
        <span key={i} className="roll__char" style={{ '--i': i } as CSSProperties}>
          <span className="roll__a">{ch === ' ' ? ' ' : ch}</span>
          <span className="roll__b">{ch === ' ' ? ' ' : ch}</span>
        </span>
      ))}
    </span>
  </span>
)
