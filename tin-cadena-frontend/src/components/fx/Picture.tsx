// src/components/fx/Picture.tsx
//
// <picture> responsivo AVIF → WebP con placeholder LQIP borroso y fundido al cargar.

import { useState, type CSSProperties } from 'react'
import { getArtwork, imageUrl, srcSet } from '../../lib/gallery'

interface PictureProps {
  slug: string
  alt?: string
  sizes?: string
  className?: string
  imgClassName?: string
  style?: CSSProperties
  eager?: boolean
  fit?: 'cover' | 'contain'
  imgTestId?: string
  /** sin fundido propio: lo controla el contenedor (evita doble transición) */
  noFade?: boolean
}

export const Picture = ({
  slug,
  alt,
  sizes = '100vw',
  className = '',
  imgClassName = '',
  style,
  eager = false,
  fit = 'cover',
  imgTestId,
  noFade = false,
}: PictureProps) => {
  const art = getArtwork(slug)
  const [loaded, setLoaded] = useState(false)
  if (!art) return null

  return (
    <div
      className={`${/\b(absolute|fixed)\b/.test(className) ? '' : 'relative'} overflow-hidden ${className}`}
      style={{
        backgroundColor: art.color,
        backgroundImage: `url(${art.lqip})`,
        backgroundSize: fit,
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        ...style,
      }}
    >
      {/* block + h-full: un <picture> inline no propaga la altura y dejaba una franja vacía */}
      <picture className="block w-full h-full">
        <source type="image/avif" srcSet={srcSet(slug, 'avif')} sizes={sizes} />
        <source type="image/webp" srcSet={srcSet(slug, 'webp')} sizes={sizes} />
        <img
          data-testid={imgTestId}
          src={imageUrl(slug, 1280)}
          alt={alt ?? `${art.title} — Tin Cadena`}
          width={art.width}
          height={art.height}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          // @ts-expect-error fetchpriority aún no está tipado en React DOM
          fetchpriority={eager ? 'high' : undefined}
          draggable={false}
          onLoad={() => setLoaded(true)}
          className={`block w-full h-full ${noFade ? '' : 'transition-opacity duration-700'} ${
            fit === 'cover' ? 'object-cover' : 'object-contain'
          } ${noFade || loaded ? 'opacity-100' : 'opacity-0'} ${imgClassName}`}
        />
      </picture>
    </div>
  )
}
