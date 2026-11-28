// src/hooks/useSite.ts
//
// Datos editoriales del sitio en el idioma activo: combina los datos fijos de
// data/site.ts (precios, tirajes, portadas) con los textos del diccionario.

import { useMemo } from 'react'
import { COLLECTIONS as BASE, STUDIO as BASE_STUDIO, type Collection } from '../data/site'
import { useI18n } from '../i18n'

export const useSite = () => {
  const { dict } = useI18n()
  return useMemo(() => {
    const COLLECTIONS: Collection[] = BASE.map((c) => ({ ...c, ...dict.collections[c.key] }))
    const getCollection = (key: Collection['key']) => COLLECTIONS.find((c) => c.key === key)!
    return {
      COLLECTIONS,
      getCollection,
      COPY: dict.copy,
      STUDIO: { ...BASE_STUDIO, ...dict.studio },
    }
  }, [dict])
}
