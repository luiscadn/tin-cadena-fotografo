// src/i18n/index.tsx
//
// i18n ligero para la SPA (Vite + React): diccionarios JSON, detección por
// navigator.languages (es-* → español; cualquier otro → inglés), preferencia
// guardada en localStorage y sincronizada con <html lang>, <title> y description.
// Es un SPA sin SSR: el idioma se resuelve de forma síncrona antes del primer render,
// así que no hay parpadeo ni desajuste de hidratación.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import es from './es.json'
import en from './en.json'

export type Lang = 'es' | 'en'
export type Dict = typeof es
export const DICTS: Record<Lang, Dict> = { es, en: en as Dict }
export const LANG_KEY = 'tc:lang'

export const detectLang = (): Lang => {
  try {
    const saved = localStorage.getItem(LANG_KEY)
    if (saved === 'es' || saved === 'en') return saved
  } catch {
    /* almacenamiento no disponible */
  }
  const langs = typeof navigator !== 'undefined' ? (navigator.languages?.length ? navigator.languages : [navigator.language]) : []
  return (langs[0] ?? '').toLowerCase().startsWith('es') ? 'es' : 'en'
}

const lookup = (dict: Dict, key: string): unknown =>
  key.split('.').reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), dict)

const interpolate = (s: string, vars?: Record<string, string | number>) =>
  vars ? s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`)) : s

interface I18n {
  lang: Lang
  setLang: (l: Lang) => void
  t: (key: string, vars?: Record<string, string | number>) => string
  dict: Dict
}

const Ctx = createContext<I18n | null>(null)

export const I18nProvider = ({ children }: { children: ReactNode }) => {
  const [lang, setLangState] = useState<Lang>(detectLang)
  const dict = DICTS[lang]

  const setLang = useCallback((l: Lang) => {
    setLangState(l)
    try {
      localStorage.setItem(LANG_KEY, l)
    } catch {
      /* almacenamiento no disponible */
    }
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang
    document.querySelector('meta[name="description"]')?.setAttribute('content', dict.meta.description)
  }, [lang, dict])

  const value = useMemo<I18n>(
    () => ({
      lang,
      setLang,
      dict,
      t: (key, vars) => {
        const v = lookup(dict, key) ?? lookup(DICTS.es, key)
        return typeof v === 'string' ? interpolate(v, vars) : key
      },
    }),
    [lang, setLang, dict],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useI18n = () => {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useI18n debe usarse dentro de <I18nProvider>')
  return ctx
}

/** Selector discreto ES / EN con la tipografía de la barra. */
export const LangSwitch = ({ className = '' }: { className?: string }) => {
  const { lang, setLang, t } = useI18n()
  return (
    <div role="group" aria-label={t('ui.lang.label')} className={`flex items-center gap-1.5 ${className}`}>
      {(['es', 'en'] as const).map((l, i) => (
        <span key={l} className="flex items-center gap-1.5">
          {i > 0 && <span aria-hidden="true" className="opacity-40">/</span>}
          <button
            type="button"
            lang={l}
            onClick={() => setLang(l)}
            aria-pressed={lang === l}
            aria-label={t(`ui.lang.${l}`)}
            className={`min-h-[44px] min-w-[24px] uppercase transition-opacity focus-ring ${lang === l ? 'opacity-100' : 'opacity-50 hover:opacity-90'}`}
          >
            {l}
          </button>
        </span>
      ))}
    </div>
  )
}
