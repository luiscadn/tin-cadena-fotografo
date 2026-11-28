// src/components/auth/AuthLayout.tsx
//
// Layout editorial de las vistas de acceso: pantalla dividida con una obra a sangre
// (desktop) o una franja superior (móvil) y el formulario sobre el negro del sitio.
// Misma paleta, tipografías y micro-interacciones que la Home.

import { useEffect, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Picture } from '../fx/Picture'
import { getArtwork } from '../../lib/gallery'
import { LangSwitch, useI18n } from '../../i18n'

interface AuthLayoutProps {
  slug: string
  title: string
  lead: string
  metaTitle: string
  children: ReactNode
}

export const AuthLayout = ({ slug, title, lead, metaTitle, children }: AuthLayoutProps) => {
  const { t } = useI18n()
  const art = getArtwork(slug)

  useEffect(() => {
    const prev = document.title
    document.title = metaTitle
    return () => {
      document.title = prev
    }
  }, [metaTitle])

  return (
    <div className="site min-h-[100svh] bg-[#0f0e0c] text-[#f4efe4] lg:grid lg:grid-cols-[1.1fr_1fr]">
      {/* Obra */}
      <aside className="relative h-[32svh] min-h-[220px] lg:h-auto lg:min-h-[100svh] overflow-hidden">
        <Picture slug={slug} eager sizes="(min-width: 1024px) 55vw, 100vw" className="absolute inset-0" alt={art ? `${art.title} — Tin Cadena` : ''} />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/10 to-[#0f0e0c] lg:bg-gradient-to-r lg:from-black/30 lg:via-transparent lg:to-[#0f0e0c]/70" />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between px-5 sm:px-8 h-[64px] text-[10px] uppercase tracking-[0.22em]">
          <Link to="/" className="hover-roll flex items-center gap-2 min-h-[44px] focus-ring">
            <span aria-hidden="true">←</span> {t('auth.back')}
          </Link>
          <LangSwitch className="lg:hidden" />
        </div>
        <div className="hidden lg:block absolute left-8 bottom-8 right-8">
          <p className="font-display text-[clamp(3rem,6vw,6rem)] leading-[0.9] uppercase">
            Tin Cadena<span className="text-ember">.</span>
          </p>
          <div className="mt-4 flex justify-between text-[10px] uppercase tracking-[0.3em] text-[#c9c2b4]">
            <span>{t('auth.aside')}</span>
            {art && <span className="font-mono normal-case tracking-[0.1em]">{art.title}</span>}
          </div>
        </div>
      </aside>

      {/* Formulario */}
      <main className="relative flex flex-col px-5 sm:px-10 lg:px-16 pb-12 lg:min-h-[100svh]">
        <div className="hidden lg:flex justify-end items-center h-[64px] text-[10px] uppercase tracking-[0.22em]">
          <LangSwitch />
        </div>
        <div className="flex-1 flex items-center">
          <div className="w-full max-w-[420px] mx-auto lg:mx-0 pt-8 lg:pt-0">
            <p className="text-[10px] uppercase tracking-[0.35em] text-ember mb-5">{t('auth.eyebrow')}</p>
            <h1 className="font-display text-[clamp(2.4rem,5vw,3.6rem)] leading-[0.95]">{title}</h1>
            <p className="mt-4 font-serif-text text-lg leading-relaxed text-[#c9c2b4]">{lead}</p>
            <div className="mt-10">{children}</div>
          </div>
        </div>
      </main>
    </div>
  )
}

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string
  label: string
  /** Si se pasa, el campo es de contraseña con botón Ver / Ocultar */
  reveal?: boolean
}

export const Field = ({ id, label, reveal, type, ...input }: FieldProps) => {
  const { t } = useI18n()
  const [shown, setShown] = useState(false)
  return (
    <div className="group">
      <label htmlFor={id} className="block text-[10px] uppercase tracking-[0.28em] text-[#a49c8e] group-focus-within:text-[#f4efe4] transition-colors">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={id}
          type={reveal ? (shown ? 'text' : 'password') : type}
          {...input}
          className="peer w-full bg-transparent border-0 border-b border-[#f4efe4]/20 rounded-none px-0 pt-3 pb-3 pr-14 font-serif-text text-xl text-[#f4efe4] placeholder:text-[#7d7569] outline-none transition-colors hover:border-[#f4efe4]/40 focus:border-[#f4efe4] disabled:opacity-50 autofill:shadow-[inset_0_0_0_1000px_#0f0e0c] [&:-webkit-autofill]:[-webkit-text-fill-color:#f4efe4]"
        />
        <span aria-hidden="true" className="pointer-events-none absolute left-0 bottom-0 h-px w-full origin-left scale-x-0 bg-ember transition-transform duration-500 peer-focus:scale-x-100" />
        {reveal && (
          <button
            type="button"
            onClick={() => setShown((s) => !s)}
            aria-label={shown ? t('auth.hidePassword') : t('auth.showPassword')}
            aria-pressed={shown}
            className="absolute right-0 bottom-2 min-h-[44px] text-[10px] uppercase tracking-[0.22em] text-[#a49c8e] hover:text-[#f4efe4] focus-ring"
          >
            {shown ? t('auth.hide') : t('auth.show')}
          </button>
        )}
      </div>
    </div>
  )
}

export const FormError = ({ children }: { children: ReactNode }) => (
  <p role="alert" className="mb-8 border-l border-ember pl-4 text-sm leading-relaxed text-[#f0b49d]">
    {children}
  </p>
)

export const SubmitButton = ({ loading, label, loadingLabel }: { loading: boolean; label: string; loadingLabel: string }) => (
  <button
    type="submit"
    disabled={loading}
    aria-busy={loading}
    className="group w-full min-h-[56px] mt-10 flex items-center justify-between px-6 bg-[#f4efe4] text-[#0f0e0c] text-[11px] uppercase tracking-[0.28em] hover:bg-[#e0633a] disabled:bg-[#f4efe4]/60 disabled:cursor-wait transition-colors duration-500 focus-ring"
  >
    <span>{loading ? loadingLabel : label}</span>
    {loading ? (
      <span aria-hidden="true" className="w-4 h-4 rounded-full border border-current border-t-transparent animate-spin" />
    ) : (
      <span aria-hidden="true" className="transition-transform duration-500 group-hover:translate-x-1">→</span>
    )}
  </button>
)

export const SwitchLink = ({ text, to, label }: { text: string; to: string; label: string }) => (
  <p className="mt-8 text-[11px] uppercase tracking-[0.2em] text-[#a49c8e]">
    {text}{' '}
    <Link to={to} className="text-[#f4efe4] underline underline-offset-[6px] decoration-[#f4efe4]/30 hover:decoration-[#e0633a] hover:text-[#e0633a] transition-colors focus-ring">
      {label}
    </Link>
  </p>
)
