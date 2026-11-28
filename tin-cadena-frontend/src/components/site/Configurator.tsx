// src/components/site/Configurator.tsx
//
// Configurador de compra con la estética del sitio: Cormorant para títulos,
// Hanken Grotesk para interfaz, IBM Plex Mono para cifras; solo colores de la paleta.

import { useState } from 'react'
import { useCart } from '../../hooks'
import type { Artwork } from '../../lib/gallery'
import { toPhoto } from '../../lib/gallery'
import {
  MATERIALS,
  QTY_MAX,
  QTY_MIN,
  SIZES,
  dimensionsFor,
  formatUSD,
  totalPrice,
  unitPrice,
  type Material,
  type Size,
} from '../../lib/pricing'
import { RadioGroup } from './RadioGroup'
import { useI18n } from '../../i18n'

interface ConfiguratorProps {
  art: Artwork
  basePrice: number
  material: Material
  size: Size
  onMaterial: (m: Material) => void
  onSize: (s: Size) => void
}

const optionBase =
  'w-full min-h-[44px] text-left border transition-colors duration-300 focus-ring'

export const Configurator = ({ art, basePrice, material, size, onMaterial, onSize }: ConfiguratorProps) => {
  const { t } = useI18n()
  const { add } = useCart()
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)

  const total = totalPrice(basePrice, material, size, qty)

  const addToCart = () => {
    const photo = toPhoto(art)
    const price = unitPrice(basePrice, material, size)
    add({
      key: `${photo.id}-${material}-${size}`,
      id: photo.id,
      name: `${art.title} · ${size} · ${material}`,
      quantity: qty,
      price,
      basePrice,
      material,
      size,
      image: photo.image,
    })
    setAdded(true)
    window.setTimeout(() => setAdded(false), 3500)
  }

  return (
    <div data-testid="configurator" className="space-y-7 text-[#f4efe4]">
      <h3 className="font-display text-2xl leading-none">{t('ui.configurator.title')}</h3>

      <fieldset className="space-y-3 min-w-0">
        <legend className="text-[10px] uppercase tracking-[0.25em] text-[#a49c8e] mb-3">{t('ui.configurator.material')}</legend>
        <RadioGroup<Material>
          label={t('ui.configurator.material')}
          testId="material-group"
          value={material}
          onChange={onMaterial}
          className="grid gap-2"
          options={MATERIALS.map((m) => ({
            value: m.id,
            label: m.name,
            render: (checked) => (
              <span className="flex items-start gap-3 min-w-0">
                <span
                  aria-hidden="true"
                  className={`mt-1 shrink-0 w-3 h-3 rounded-full border ${checked ? 'bg-[#e0633a] border-[#e0633a]' : 'border-[#7d7569]'}`}
                />
                <span className="min-w-0">
                  <span className="block text-sm break-words">{m.name}</span>
                  <span className="block text-xs text-[#a49c8e] break-words">
                    {t(`ui.configurator.materials.${m.id}`)} · +{Math.round(m.surcharge * 100)}%
                  </span>
                </span>
              </span>
            ),
          }))}
          optionClassName={(checked) =>
            `${optionBase} px-4 py-3 ${checked ? 'border-[#f4efe4]/70 bg-[#f4efe4]/[0.06]' : 'border-[#f4efe4]/15 hover:border-[#f4efe4]/40'}`
          }
        />
      </fieldset>

      <fieldset className="space-y-3 min-w-0">
        <legend className="text-[10px] uppercase tracking-[0.25em] text-[#a49c8e] mb-3">{t('ui.configurator.size')}</legend>
        <RadioGroup<Size>
          label={t('ui.configurator.size')}
          testId="size-group"
          value={size}
          onChange={onSize}
          className="grid grid-cols-3 gap-2"
          options={SIZES.map((s) => ({
            value: s.id,
            label: `${s.id} ${dimensionsFor(s.id, art.ratio)}`,
            render: (checked) => (
              <span className="flex flex-col items-center gap-1 min-w-0">
                <span className={`text-[11px] uppercase tracking-[0.12em] ${checked ? 'text-[#0f0e0c]' : 'text-[#f4efe4]'}`}>{s.id}</span>
                <span className={`font-mono text-[10px] whitespace-nowrap ${checked ? 'text-[#0f0e0c]' : 'text-[#a49c8e]'}`}>
                  {dimensionsFor(s.id, art.ratio)}
                </span>
              </span>
            ),
          }))}
          optionClassName={(checked) =>
            `${optionBase} px-1 py-3 text-center ${checked ? 'bg-[#f4efe4] border-[#f4efe4]' : 'border-[#f4efe4]/15 hover:border-[#f4efe4]/40'}`
          }
        />
      </fieldset>

      <div className="border-t border-[#f4efe4]/10 pt-5 space-y-2 font-mono text-xs text-[#c9c2b4]">
        <div className="flex justify-between gap-4">
          <span>{t('ui.configurator.base')}</span>
          <span>{formatUSD(basePrice)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span>{t('ui.configurator.sizeRow', { size })}</span>
          <span>×{SIZES.find((s) => s.id === size)!.multiplier}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="min-w-0 break-words">{material}</span>
          <span>+{Math.round(MATERIALS.find((m) => m.id === material)!.surcharge * 100)}%</span>
        </div>
      </div>

      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-[0.25em] text-[#a49c8e] mb-1">{t('ui.configurator.total')}</p>
          <p data-testid="price-total" className="font-mono text-2xl text-[#f4efe4] tabular-nums" aria-live="polite">
            {formatUSD(total)}
          </p>
        </div>
        <div className="flex items-center border border-[#f4efe4]/15" role="group" aria-label={t('ui.configurator.qty')}>
          <button
            type="button"
            data-testid="quantity-decrease"
            onClick={() => setQty((q) => Math.max(QTY_MIN, q - 1))}
            disabled={qty <= QTY_MIN}
            aria-label={t('ui.configurator.dec')}
            className="w-11 h-11 text-lg text-[#f4efe4] disabled:text-[#7d7569] focus-ring"
          >
            −
          </button>
          <span data-testid="quantity-value" className="w-8 text-center font-mono text-sm text-[#f4efe4]" aria-live="polite">
            {qty}
          </span>
          <button
            type="button"
            data-testid="quantity-increase"
            onClick={() => setQty((q) => Math.min(QTY_MAX, q + 1))}
            disabled={qty >= QTY_MAX}
            aria-label={t('ui.configurator.inc')}
            className="w-11 h-11 text-lg text-[#f4efe4] disabled:text-[#7d7569] focus-ring"
          >
            +
          </button>
        </div>
      </div>

      <button
        type="button"
        data-testid="add-to-cart"
        onClick={addToCart}
        className="w-full min-h-[52px] bg-[#f4efe4] text-[#0f0e0c] text-[11px] uppercase tracking-[0.25em] hover:bg-[#e0633a] transition-colors duration-500 focus-ring"
      >
        {t('ui.configurator.add')}
      </button>

      <p role="status" className={`text-xs text-[#c9c2b4] min-h-[1rem] transition-opacity ${added ? 'opacity-100' : 'opacity-0'}`}>
        {added ? t('ui.configurator.added', { qty, title: art.title }) : ''}
      </p>
    </div>
  )
}
