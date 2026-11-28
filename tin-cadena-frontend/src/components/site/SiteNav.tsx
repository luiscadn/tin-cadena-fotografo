// src/components/site/SiteNav.tsx
//
// Barra flotante + menú a pantalla completa (Ethan W.): el panel se abre con
// clip-path desde el centro y cada línea sube desde una máscara con stagger.

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { useSite } from '../../hooks/useSite'
import { LangSwitch, useI18n } from '../../i18n'
import { lockScroll, scrollToHash } from '../fx/motion'
import { RollText } from '../fx/Chars'

interface SiteNavProps {
  cartCount: number
  isAuthenticated: boolean
  username?: string
  onCollection: (key: string) => void
}

export const SiteNav = ({ cartCount, isAuthenticated, username, onCollection }: SiteNavProps) => {
  const { t } = useI18n()
  const { COLLECTIONS, STUDIO } = useSite()
  const [open, setOpen] = useState(false)
  // tras el hero, una franja con desenfoque separa el header del contenido
  const [solid, setSolid] = useState(false)
  useEffect(() => {
    const on = () => setSolid(window.scrollY > window.innerHeight * 0.8)
    on()
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => {
      window.removeEventListener('scroll', on)
      window.removeEventListener('resize', on)
    }
  }, [])
  const toggleRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    lockScroll(true)
    return () => lockScroll(false)
  }, [open])

  // menú modal: al abrir, el foco entra al primer enlace; Tab circula entre
  // el botón de cerrar y los enlaces del menú; Escape cierra y devuelve el foco
  useEffect(() => {
    if (!open) return
    const items = () => [
      toggleRef.current,
      ...(menuRef.current?.querySelectorAll<HTMLElement>('button, a[href]') ?? []),
    ].filter(Boolean) as HTMLElement[]
    const t = window.setTimeout(() => items()[1]?.focus({ preventScroll: true }), 60)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        toggleRef.current?.focus({ preventScroll: true })
        return
      }
      if (e.key !== 'Tab') return
      const list = items()
      const i = list.indexOf(document.activeElement as HTMLElement)
      e.preventDefault()
      const next = e.shiftKey ? (i <= 0 ? list.length - 1 : i - 1) : (i + 1) % list.length
      list[next]?.focus({ preventScroll: true })
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  const go = (hash: string) => {
    setOpen(false)
    window.setTimeout(() => scrollToHash(hash), 450)
  }

  const secondary = [
    { label: t('ui.nav.portraits'), hash: '#retratos' },
    { label: t('ui.nav.weddings'), hash: '#bodas' },
    { label: t('ui.nav.room'), hash: '#sala' },
    { label: t('ui.nav.studio'), hash: '#estudio' },
    { label: t('ui.nav.contact'), hash: '#contacto' },
  ]

  return (
    <>
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-x-0 top-0 z-[119] h-[84px] backdrop-blur-md transition-opacity duration-500 [mask-image:linear-gradient(to_bottom,#000_70%,transparent)] ${
          solid && !open ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <header data-testid="site-nav" className="fixed inset-x-0 top-0 z-[120] mix-blend-difference text-[#f4efe4]">
        <div className="flex items-center justify-between gap-3 px-4 sm:px-8 h-[64px] text-[10px] sm:text-[11px] uppercase tracking-[0.18em] sm:tracking-[0.22em]">
          <button
            type="button"
            ref={toggleRef}
            data-testid="menu-toggle"
            onClick={() => setOpen((o) => !o)}
            className="group flex items-center gap-3 hover-roll min-h-[44px] focus-ring"
            aria-expanded={open}
            aria-controls="site-menu"
          >
            <span className="relative block w-5 h-[7px]">
              <span
                className={`absolute left-0 right-0 h-px bg-current transition-transform duration-500 ${open ? 'top-[3px] rotate-45' : 'top-0'}`}
              />
              <span
                className={`absolute left-0 right-0 h-px bg-current transition-transform duration-500 ${open ? 'top-[3px] -rotate-45' : 'top-[6px]'}`}
              />
            </span>
            <RollText text={open ? t('ui.nav.close') : t('ui.nav.menu')} />
          </button>

          <Link to="/" className="font-display normal-case tracking-[0.04em] text-[20px] sm:text-[26px] leading-none focus-ring" aria-label={t('ui.nav.home')}>
            Tin Cadena<span className="text-ember">.</span>
          </Link>

          <nav className="flex items-center gap-3 sm:gap-7" aria-label={t('ui.nav.account')}>
            <LangSwitch className="hidden sm:flex" />
            <Link to={isAuthenticated ? '/dashboard' : '/login'} className="hover-roll min-h-[44px] flex items-center focus-ring">
              <RollText text={isAuthenticated ? (username ?? t('ui.nav.panel')) : t('ui.nav.login')} />
            </Link>
            <Link to="/checkout" className="hover-roll flex items-center gap-2 min-h-[44px] focus-ring" aria-label={t('ui.nav.bagLabel', { n: cartCount })}>
              <RollText text={t('ui.nav.bag')} />
              <span className="font-mono tabular-nums opacity-70">(<span data-testid="cart-count">{cartCount}</span>)</span>
            </Link>
          </nav>
        </div>
      </header>

      <div
        id="site-menu"
        ref={menuRef}
        data-testid="site-menu"
        role="dialog"
        aria-modal="true"
        aria-label={t('ui.nav.menu')}
        className={`menu fixed inset-0 z-[110] bg-[#0f0e0c] text-[#f4efe4] ${open ? 'is-open' : ''}`}
        aria-hidden={!open}
        inert={!open}
      >
        <div className="h-full flex flex-col justify-between pt-24 pb-8 px-5 sm:px-12 lg:px-24">
          <ul className="border-t border-white/10">
            {COLLECTIONS.map((c, i) => (
              <li key={c.key} className="border-b border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    onCollection(c.key)
                    go('#archivo')
                  }}
                  className="menu__item w-full flex items-baseline gap-4 sm:gap-6 py-4 sm:py-6 text-left group focus-ring"
                  style={{ '--d': `${0.12 + i * 0.06}s` } as CSSProperties}
                >
                  <span className="font-mono text-[10px] text-ember w-6">{c.index}</span>
                  <span className="menu__mask">
                    <span className="menu__line font-display uppercase text-[clamp(2.2rem,6.5vw,5.5rem)] leading-[0.95] tracking-[0.01em] group-hover:italic transition-[font-style]">
                      {c.name}
                    </span>
                  </span>
                  <span className="hidden md:block ml-auto text-[10px] tracking-[0.25em] uppercase text-[#a49c8e] opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                    {c.tagline}
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <ul className="flex flex-wrap gap-x-8 gap-y-3 mt-8">
            {secondary.map((s, i) => (
              <li key={s.hash}>
                <button
                  type="button"
                  onClick={() => go(s.hash)}
                  className="menu__item flex items-baseline gap-2 group min-h-[44px] focus-ring"
                  style={{ '--d': `${0.4 + i * 0.05}s` } as CSSProperties}
                >
                  <span className="font-mono text-[9px] text-[#a49c8e]">{String(i + 5).padStart(2, '0')}</span>
                  <span className="menu__mask">
                    <span className="menu__line font-display uppercase text-2xl sm:text-3xl tracking-[0.02em] group-hover:text-ember transition-colors">
                      {s.label}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <div className="flex flex-col sm:flex-row justify-between gap-2 mt-8 text-[10px] uppercase tracking-[0.25em] text-[#a49c8e]">
            <span>{STUDIO.location}</span>
            <span>{STUDIO.coords}</span>
            <a href={`mailto:${STUDIO.email}`} className="hover:text-[#f4efe4] transition-colors focus-ring">
              {t('ui.nav.write')}
            </a>
            <LangSwitch className="sm:hidden -my-3" />
          </div>
        </div>
      </div>
    </>
  )
}
