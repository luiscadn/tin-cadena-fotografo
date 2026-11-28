// src/lib/pricing.ts
//
// Reglas de precio del configurador (SPEC 6.3) y del precio «desde» (SPEC 4.4).

export type Material = 'TruLife® Acrylic' | 'ChromaLuxe® Metal'
export type Size = 'Classic' | 'Statement' | 'Collector'

export const MATERIALS: { id: Material; name: string; detail: string; surcharge: number }[] = [
  { id: 'TruLife® Acrylic', name: 'TruLife® Acrylic', detail: 'Acrílico antirreflejo, profundidad de galería', surcharge: 0.2 },
  { id: 'ChromaLuxe® Metal', name: 'ChromaLuxe® Metal', detail: 'Aluminio sublimado, acabado satinado', surcharge: 0.1 },
]

/** Lado mayor en pulgadas; el lado menor sale de la proporción de cada obra. */
export const SIZES: { id: Size; multiplier: number; longSideIn: number }[] = [
  { id: 'Classic', multiplier: 1, longSideIn: 36 },
  { id: 'Statement', multiplier: 1.5, longSideIn: 60 },
  { id: 'Collector', multiplier: 2, longSideIn: 72 },
]

export const QTY_MIN = 1
export const QTY_MAX = 10

export const unitPrice = (base: number, material: Material, size: Size) => {
  const m = MATERIALS.find((x) => x.id === material)!.surcharge
  const s = SIZES.find((x) => x.id === size)!.multiplier
  return Math.round(base * s * (1 + m) * 100) / 100
}

export const totalPrice = (base: number, material: Material, size: Size, qty: number) =>
  Math.round(unitPrice(base, material, size) * qty * 100) / 100

/** Precio «desde»: formato más pequeño + material más económico, cantidad 1. */
export const minPrice = (base: number) =>
  Math.min(...SIZES.flatMap((s) => MATERIALS.map((m) => unitPrice(base, m.id, s.id))))

/** `$2,970` — separador de miles, sin centavos cuando son cero. */
export const formatUSD = (value: number) =>
  `$${value.toLocaleString('en-US', {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`

/** Medidas impresas según la proporción de la obra: «36 × 20 in». */
export const dimensionsFor = (size: Size, ratio: number) => {
  const long = SIZES.find((s) => s.id === size)!.longSideIn
  const short = Math.round(long / Math.max(ratio, 1 / ratio))
  return ratio >= 1 ? `${long} × ${short} in` : `${short} × ${long} in`
}
