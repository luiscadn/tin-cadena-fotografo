// src/components/site/ArtworkViewer.tsx
//
// Visor de obra (Gregor Collienne "focus"):
//  · entra con cortina clip-path desde el centro; diálogo modal con foco atrapado
//  · riel de miniaturas con empuje "magnético" según la distancia al centro
//  · obra al centro en una caja con su proporción exacta (nunca se recorta)
//  · ficha + configurador a la derecha (en mobile, panel inferior «Adquirir»)
//  · teclado: ← → ↑ ↓ navegan, Esc cierra y devuelve el foco a quien lo abrió

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { byCollection, imageUrl, srcSet, type Artwork } from '../../lib/gallery'
import { formatUSD, minPrice, type Material, type Size } from '../../lib/pricing'
import { Picture } from '../fx/Picture'
import { gsap, lockScroll, prefersReducedMotion } from '../fx/motion'
import { Configurator } from './Configurator'
import { RoomScene } from './RoomScene'
import { useAuth } from '../../hooks'
import { useSite } from '../../hooks/useSite'
import { useI18n } from '../../i18n'

interface ArtworkViewerProps {
  art: Artwork
  onClose: () => void
  returnFocusTo?: HTMLElement | null
}

const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'

export const ArtworkViewer = ({ art: initial, onClose, returnFocusTo }: ArtworkViewerProps) => {
  const { t } = useI18n()
  const { getCollection } = useSite()
  const root = useRef<HTMLDivElement>(null)
  const rail = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const closing = useRef(false)
  const [art, setArt] = useState(initial)
  const [mode, setMode] = useState<'view' | 'room'>('view')
  const [sheet, setSheet] = useState(false)
  const [material, setMaterial] = useState<Material>('TruLife® Acrylic')
  const [size, setSize] = useState<Size>('Classic')
  const [stageBox, setStageBox] = useState({ w: 0, h: 0 })
  const { isAuthenticated } = useAuth()

  const siblings = useMemo(() => byCollection(art.collection), [art.collection])
  const col = getCollection(art.collection)
  const idx = siblings.findIndex((a) => a.slug === art.slug)

  const close = useCallback(() => {
    if (closing.current) return
    closing.current = true
    const done = () => {
      onClose()
      // devolver el foco a quien abrió el visor
      requestAnimationFrame(() => returnFocusTo?.focus({ preventScroll: true }))
    }
    if (!root.current || prefersReducedMotion()) return done()
    gsap.to(root.current, { clipPath: 'inset(50% 0% 50% 0%)', duration: 0.6, ease: 'power4.inOut', onComplete: done })
  }, [onClose, returnFocusTo])

  const step = useCallback((d: number) => setArt(siblings[(idx + d + siblings.length) % siblings.length]), [idx, siblings])

  useLayoutEffect(() => {
    lockScroll(true)
    root.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true })
    const ctx = gsap.context(() => {
      if (prefersReducedMotion()) return
      gsap.fromTo(root.current, { clipPath: 'inset(50% 0% 50% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'power4.inOut' })
      gsap.fromTo('[data-v-fade]', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out', stagger: 0.06, delay: 0.45 })
    }, root)
    return () => {
      ctx.revert()
      lockScroll(false)
    }
  }, [])

  // teclado: navegación, cierre y trampa de foco
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const inRadio = target?.getAttribute('role') === 'radio'
      if (e.key === 'Escape') {
        e.preventDefault()
        if (sheet) setSheet(false)
        else close()
        return
      }
      if (!inRadio && (e.key === 'ArrowRight' || e.key === 'ArrowDown')) {
        e.preventDefault()
        step(1)
      }
      if (!inRadio && (e.key === 'ArrowLeft' || e.key === 'ArrowUp')) {
        e.preventDefault()
        step(-1)
      }
      if (e.key === 'Tab' && root.current) {
        const items = [...root.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
          (el) => el.tabIndex >= 0 && (el.offsetParent !== null || el === document.activeElement),
        )
        if (!items.length) return
        const first = items[0]
        const last = items[items.length - 1]
        const active = document.activeElement as HTMLElement | null
        if (!active || !root.current.contains(active)) {
          e.preventDefault()
          first.focus()
        } else if (e.shiftKey && active === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && active === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close, step, sheet])

  // medida del escenario para encajar la obra con su proporción exacta
  useLayoutEffect(() => {
    const el = stage.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setStageBox({ w: e.contentRect.width, h: e.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [mode])

  // cambio de obra: fundido + leve zoom, y riel centrado
  useLayoutEffect(() => {
    if (!prefersReducedMotion()) {
      gsap.fromTo('[data-v-main]', { opacity: 0, scale: 1.03 }, { opacity: 1, scale: 1, duration: 0.9, ease: 'expo.out' })
    }
    rail.current?.querySelector<HTMLElement>(`[data-slug="${art.slug}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [art.slug, mode])

  // empuje magnético del riel
  useEffect(() => {
    const el = rail.current
    if (!el || prefersReducedMotion()) return
    let raf = 0
    const current = new Map<HTMLElement, number>()
    const tick = () => {
      const r = el.getBoundingClientRect()
      const center = r.top + r.height / 2
      el.querySelectorAll<HTMLElement>('[data-slug]').forEach((t) => {
        const b = t.getBoundingClientRect()
        const d = Math.abs(b.top + b.height / 2 - center)
        const target = d < 240 ? (1 - d / 240) ** 2 * 36 : 0
        const prev = current.get(t) ?? 0
        const next = prev + (target - prev) * 0.1
        current.set(t, next)
        t.style.transform = `translateX(${next}px)`
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [art.collection])

  // caja de la obra: la mayor posible dentro del escenario respetando la proporción
  const fit = (() => {
    const { w, h } = stageBox
    if (!w || !h) return { w: 0, h: 0 }
    const width = Math.min(w, h * art.ratio)
    return { w: Math.floor(width), h: Math.floor(width / art.ratio) }
  })()

  const counter = `${String(idx + 1).padStart(2, '0')} / ${String(siblings.length).padStart(2, '0')}`
  const linkBtn = 'min-h-[44px] px-1 text-[10px] uppercase tracking-[0.25em] hover:text-[#e0633a] transition-colors focus-ring'

  return (
    <div
      ref={root}
      data-testid="artwork-viewer"
      className="fixed inset-0 z-[130] bg-[#f4efe4] text-[#0f0e0c] flex"
      role="dialog"
      aria-modal="true"
      aria-labelledby="viewer-title"
      data-lenis-prevent
    >
      {/* Riel */}
      <div ref={rail} className="hidden md:block w-[150px] shrink-0 overflow-y-auto no-scrollbar py-[40vh] pl-4" aria-label={t('ui.viewer.rail')}>
        {siblings.map((s) => (
          <button
            key={s.slug}
            type="button"
            data-slug={s.slug}
            onClick={() => setArt(s)}
            className={`block w-[84px] mb-4 transition-opacity duration-300 focus-ring ${s.slug === art.slug ? 'opacity-100' : 'opacity-50 hover:opacity-80'}`}
            aria-label={t('ui.archive.viewArt', { title: s.title })}
            aria-current={s.slug === art.slug}
          >
            <Picture slug={s.slug} alt="" sizes="84px" style={{ aspectRatio: String(s.ratio) }} />
          </button>
        ))}
      </div>

      {/* Obra */}
      <div className="flex-1 relative flex flex-col min-w-0">
        <div className="flex items-center justify-between gap-4 px-5 sm:px-8 h-[64px]">
          <div data-v-fade className="flex items-baseline gap-3 min-w-0">
            <span className="font-mono text-[10px] text-[#b84a26]">{col.index}</span>
            <span className="hidden sm:inline text-[10px] uppercase tracking-[0.25em]">{col.name}</span>
            <span aria-hidden="true" className="hidden sm:inline text-[#7d7569]">/</span>
            <h2 id="viewer-title" data-testid="viewer-title" className="font-display text-xl sm:text-2xl leading-none truncate">
              {art.title}
            </h2>
          </div>
          <div data-v-fade className="flex gap-3 sm:gap-4 shrink-0">
            <button type="button" onClick={() => setMode((m) => (m === 'view' ? 'room' : 'view'))} className={linkBtn}>
              {mode === 'view' ? (
                <>
                  <span className="sr-only sm:not-sr-only">{t('ui.viewer.seeIn')}</span>{t('ui.viewer.room')}
                </>
              ) : (
                <>
                  <span className="sr-only sm:not-sr-only">{t('ui.viewer.seeThe')}</span>{t('ui.viewer.work')}
                </>
              )}
            </button>
            <button type="button" data-autofocus onClick={close} className={linkBtn} aria-label={t('ui.viewer.closeViewer')}>
              <span className="hidden sm:inline">{t('ui.viewer.close')} </span>✕
            </button>
          </div>
        </div>

        <div ref={stage} className="flex-1 min-h-0 flex items-center justify-center mx-5 sm:mx-10 mb-2">
          {mode === 'view' ? (
            <div data-v-main className="flex items-center justify-center" style={{ width: fit.w, height: fit.h }}>
              {fit.w > 0 && (
                <picture key={art.slug} className="block w-full h-full" style={{ backgroundColor: art.color, backgroundImage: `url(${art.lqip})`, backgroundSize: 'cover' }}>
                  <source type="image/avif" srcSet={srcSet(art.slug, 'avif')} sizes={`${fit.w}px`} />
                  <source type="image/webp" srcSet={srcSet(art.slug, 'webp')} sizes={`${fit.w}px`} />
                  <img
                    data-testid="viewer-image"
                    src={imageUrl(art.slug, 1280)}
                    alt={`${art.title} — Tin Cadena`}
                    width={fit.w}
                    height={fit.h}
                    className="block w-full h-full object-contain"
                    draggable={false}
                  />
                </picture>
              )}
            </div>
          ) : (
            <div data-v-main className="w-full max-w-4xl max-h-full overflow-y-auto no-scrollbar bg-[#161411] p-4 sm:p-6">
              <RoomScene art={art} material={material} size={size} />
            </div>
          )}
        </div>

        <div className="flex items-center justify-between px-5 sm:px-8 pb-3 lg:pb-5 text-[#0f0e0c]">
          <button type="button" onClick={() => step(-1)} className={linkBtn}>
            ← {t('ui.viewer.prev')}
          </button>
          <span data-testid="viewer-counter" className="font-mono text-xs tabular-nums">
            {counter}
          </span>
          <button type="button" onClick={() => step(1)} className={linkBtn}>
            {t('ui.viewer.next')} →
          </button>
        </div>

        {/* Barra mobile */}
        <div className="lg:hidden flex items-center justify-between gap-4 border-t border-[#0f0e0c]/10 bg-[#f4efe4] px-5 py-3">
          <p className="font-mono text-xs text-[#4a433a] min-w-0 truncate">{t('ui.archive.from')} {formatUSD(minPrice(col.priceFrom))}</p>
          <button
            type="button"
            data-testid="purchase-open"
            onClick={() => setSheet(true)}
            className="shrink-0 min-h-[44px] bg-[#0f0e0c] text-[#f4efe4] px-5 text-[10px] uppercase tracking-[0.2em] focus-ring"
          >
            {t('ui.viewer.acquire')}
          </button>
        </div>
      </div>

      {/* Ficha + compra */}
      <aside
        data-testid="purchase-panel"
        aria-label={t('ui.viewer.acquireWork')}
        className={`${sheet ? 'flex' : 'hidden'} lg:flex fixed lg:static inset-x-0 bottom-0 z-10 max-h-[85svh] lg:max-h-none w-full lg:w-[400px] shrink-0 flex-col bg-[#161411] text-[#f4efe4] overflow-y-auto overscroll-contain`}
      >
        <div className="lg:hidden sticky top-0 z-10 flex justify-end bg-[#161411]">
          <button type="button" onClick={() => setSheet(false)} className={`${linkBtn} px-5`}>
            {t('ui.viewer.close')} ✕
          </button>
        </div>
        <div className="p-6 lg:p-8 space-y-6">
          <div data-v-fade>
            <p aria-hidden="true" className="font-display uppercase text-4xl lg:text-5xl leading-[0.95] break-words">
              {art.title}
            </p>
            <p className="mt-3 text-[10px] uppercase tracking-[0.25em] text-[#a49c8e]">
              {art.location ?? col.name} · {t('ui.viewer.edition', { n: col.edition })}
            </p>
          </div>
          <p data-v-fade className="font-serif-text text-[17px] leading-relaxed text-[#c9c2b4]">
            {col.story}
          </p>
          <div data-v-fade>
            <Configurator art={art} basePrice={col.priceFrom} material={material} size={size} onMaterial={setMaterial} onSize={setSize} />
          </div>
          {!isAuthenticated && (
            <p data-v-fade className="text-xs text-[#a49c8e]">
              {t('ui.viewer.certBefore')}{' '}
              <Link to="/login" className="underline underline-offset-4 text-[#f4efe4] hover:text-[#e0633a] focus-ring">
                {t('ui.viewer.certLink')}
              </Link>{' '}
              {t('ui.viewer.certAfter')}
            </p>
          )}
        </div>
      </aside>
    </div>
  )
}
