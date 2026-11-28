// src/components/site/RoomScene.tsx
//
// Simulación de sala («Véala en su pared»).
// La obra se dibuja con la PROPORCIÓN REAL de la fotografía y a escala física:
// el lado mayor mide 36 / 60 / 72 in según el formato, convertido a píxeles con la
// escala de la pared de cada ambiente. Siempre queda dentro de la zona de pared.

import { useEffect, useRef, useState } from 'react'
import { imageUrl, srcSet, type Artwork } from '../../lib/gallery'
import { SIZES, dimensionsFor, type Material, type Size } from '../../lib/pricing'
import { RadioGroup } from './RadioGroup'
import { useI18n } from '../../i18n'

type Room = 'sala' | 'lobby'

// Zona libre de pared en coordenadas relativas de la escena (aspect 4:3) y escala.
const ROOMS: Record<Room, { label: string; file: string; position: string; wall: { x0: number; x1: number; y0: number; y1: number }; center: [number, number] }> = {
  sala: {
    label: 'Sala',
    file: 'living_room',
    position: '50% 30%',
    wall: { x0: 0.24, x1: 0.84, y0: 0.07, y1: 0.64 },
    center: [0.545, 0.33],
  },
  lobby: {
    label: 'Lobby',
    file: 'luxury_lobby',
    position: '50% 30%',
    wall: { x0: 0.625, x1: 0.975, y0: 0.4, y1: 0.76 },
    center: [0.8, 0.575],
  },
}

const LONGEST_IN = Math.max(...SIZES.map((s) => s.longSideIn))

interface RoomSceneProps {
  art: Artwork
  material: Material
  size: Size
}

export const RoomScene = ({ art, material, size }: RoomSceneProps) => {
  const { t } = useI18n()
  const [room, setRoom] = useState<Room>('sala')
  // la obra solo se anima cuando cambia el formato o el ambiente (no al redimensionar)
  const [animating, setAnimating] = useState(false)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    setAnimating(true)
    const t = window.setTimeout(() => setAnimating(false), 750)
    return () => window.clearTimeout(t)
  }, [size, room])

  // Geometría en fracciones del ANCHO de la escena (W = 1, H = 0,75): es CSS puro,
  // así que la obra nunca se desfasa de la escena al redimensionar.
  const H = 0.75
  const cfg = ROOMS[room]
  const wallW = cfg.wall.x1 - cfg.wall.x0
  const wallH = (cfg.wall.y1 - cfg.wall.y0) * H
  const edge = 0.004 // canto del montaje

  // escala física: el formato más grande ocupa como máximo el 90 % de la pared
  const ratio = art.ratio
  const longest = (L: number) => (ratio >= 1 ? { w: L, h: L / ratio } : { w: L * ratio, h: L })
  const maxDims = longest(LONGEST_IN)
  const perIn = Math.min((wallW * 0.9 - edge * 2) / maxDims.w, (wallH * 0.9 - edge * 2) / maxDims.h)
  const dims = longest(SIZES.find((s) => s.id === size)!.longSideIn)
  const imgW = dims.w * perIn
  const imgH = imgW / ratio
  const outerW = imgW + edge * 2
  const outerH = imgH + edge * 2

  const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi)
  const left = clamp(cfg.center[0] - outerW / 2, cfg.wall.x0, cfg.wall.x1 - outerW)
  const top = clamp(cfg.center[1] * H - outerH / 2, cfg.wall.y0 * H, cfg.wall.y1 * H - outerH)
  const pct = (v: number, base = 1) => `${((v / base) * 100).toFixed(4)}%`
  const shadow = 6 + SIZES.findIndex((s) => s.id === size) * 5

  return (
    <div data-testid="room-view" className="text-[#f4efe4]">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <p className="text-[10px] uppercase tracking-[0.25em] text-[#a49c8e]">{t('ui.room.scale')}</p>
        <RadioGroup<Room>
          label={t('ui.room.ambience')}
          testId="room-switch"
          value={room}
          onChange={setRoom}
          className="inline-flex border border-[#f4efe4]/20"
          options={(Object.keys(ROOMS) as Room[]).map((r) => ({ value: r, label: t(`ui.room.${r}`) }))}
          optionClassName={(checked) =>
            `min-h-[44px] px-5 text-[10px] uppercase tracking-[0.25em] transition-colors focus-ring ${
              checked ? 'bg-[#f4efe4] text-[#0f0e0c]' : 'text-[#c9c2b4] hover:text-[#f4efe4]'
            }`
          }
        />
      </div>

      <div data-testid="room-scene" className="relative w-full overflow-hidden bg-[#161411]" style={{ aspectRatio: '4 / 3' }}>
        <picture>
          <source type="image/avif" srcSet={`/rooms/${cfg.file}.avif`} />
          <img
            src={`/rooms/${cfg.file}.webp`}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover"
            style={{ objectPosition: cfg.position }}
            draggable={false}
          />
        </picture>

        {(
          <div
            data-testid="room-artwork"
            className={`absolute bg-[#0f0e0c] ${animating ? 'transition-[left,top,width,height] duration-700' : ''}`}
            style={{
              left: pct(left),
              top: pct(top, H),
              width: pct(outerW),
              height: pct(outerH, H),
              padding: pct(edge),
              boxShadow: `0 ${shadow}px ${shadow * 2.2}px rgba(15,14,12,0.45), 0 ${shadow / 3}px ${shadow / 2}px rgba(15,14,12,0.35)`,
              transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <div className="relative w-full h-full overflow-hidden">
              <img
                data-testid="room-artwork-image"
                src={imageUrl(art.slug, 640)}
                srcSet={srcSet(art.slug, 'webp')}
                sizes={`${Math.ceil(imgW * 100)}vw`}
                alt={t('ui.room.alt', { title: art.title, room: t(`ui.room.${room}`).toLowerCase(), size })}
                width={Math.round(imgW * 1000)}
                height={Math.round(imgH * 1000)}
                className="block w-full h-full object-contain"
                draggable={false}
              />
              {material === 'TruLife® Acrylic' ? (
                <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-tr from-transparent via-[#f4efe4]/10 to-[#f4efe4]/25 pointer-events-none" />
              ) : (
                <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-transparent via-[#f4efe4]/5 to-[#f4efe4]/10 pointer-events-none" />
              )}
            </div>
          </div>
        )}
      </div>

      <p data-testid="room-caption" className="mt-3 flex flex-wrap justify-between gap-2 font-mono text-[11px] text-[#a49c8e]">
        <span>
          Formato <span className="text-[#f4efe4]">{size}</span> · {dimensionsFor(size, art.ratio)}
        </span>
        <span>
          Material <span className="text-[#f4efe4]">{material}</span>
        </span>
      </p>
    </div>
  )
}
