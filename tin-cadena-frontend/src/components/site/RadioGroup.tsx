// src/components/site/RadioGroup.tsx
//
// Grupo de radio accesible (WAI-ARIA radiogroup): tabindex itinerante,
// flechas para cambiar la selección, Home/End, una sola opción marcada.

import { useRef, type KeyboardEvent, type ReactNode } from 'react'

interface Option<T extends string> {
  value: T
  label: string
  render?: (checked: boolean) => ReactNode
}

interface RadioGroupProps<T extends string> {
  label: string
  value: T
  options: Option<T>[]
  onChange: (value: T) => void
  testId?: string
  className?: string
  optionClassName?: (checked: boolean) => string
}

export function RadioGroup<T extends string>({
  label,
  value,
  options,
  onChange,
  testId,
  className = '',
  optionClassName,
}: RadioGroupProps<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  const move = (from: number, delta: number | 'first' | 'last') => {
    const n = options.length
    const to = delta === 'first' ? 0 : delta === 'last' ? n - 1 : (from + delta + n) % n
    onChange(options[to].value)
    refs.current[to]?.focus()
  }

  const onKey = (e: KeyboardEvent, i: number) => {
    const map: Record<string, number | 'first' | 'last'> = {
      ArrowRight: 1,
      ArrowDown: 1,
      ArrowLeft: -1,
      ArrowUp: -1,
      Home: 'first',
      End: 'last',
    }
    if (e.key in map) {
      e.preventDefault()
      move(i, map[e.key])
    }
  }

  return (
    <div role="radiogroup" aria-label={label} data-testid={testId} className={className}>
      {options.map((o, i) => {
        const checked = o.value === value
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={o.label}
            tabIndex={checked ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKey(e, i)}
            className={optionClassName?.(checked) ?? ''}
          >
            {o.render ? o.render(checked) : o.label}
          </button>
        )
      })}
    </div>
  )
}
