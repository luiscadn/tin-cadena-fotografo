#!/usr/bin/env node
// scripts/optimize-photos.mjs
//
// Pipeline de imágenes de Tin Cadena.
//
//   Originales (Drive, 5–45 MB, máster de impresión)
//        │  descarga 1 sola vez → photo-source/ (gitignored)
//        ▼
//   Derivados web: AVIF + WebP en 640 / 1280 / 2048 px, sRGB, sin EXIF/GPS
//        ▼
//   public/gallery/<slug>-<w>.<ext>   +   src/data/gallery.json (manifiesto)
//
// Los originales NUNCA se publican: la web solo sirve derivados ≤2048 px,
// los másters quedan en Drive para el laboratorio de impresión.
//
// Uso:
//   node scripts/optimize-photos.mjs            # procesa lo que falte
//   node scripts/optimize-photos.mjs --force    # regenera todo
//
// Para servir desde un CDN externo (Cloudflare R2, etc.) sube public/gallery/
// al bucket y define VITE_IMAGE_CDN=https://img.tudominio.com en el frontend.

import fs from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SOURCE_DIR = path.join(root, 'photo-source')
const OUT_DIR = path.join(root, 'public', 'gallery')
const MANIFEST = path.join(root, 'src', 'data', 'gallery.json')
const CURATION = path.join(root, 'scripts', 'curation.json')

const WIDTHS = [640, 1280, 2048]
const FORCE = process.argv.includes('--force')

const curation = JSON.parse(await fs.readFile(CURATION, 'utf8'))
await fs.mkdir(SOURCE_DIR, { recursive: true })
await fs.mkdir(OUT_DIR, { recursive: true })

const download = async (item) => {
  const dest = path.join(SOURCE_DIR, `${item.file}.jpg`)
  if (existsSync(dest)) return dest
  const url = `https://drive.usercontent.google.com/download?id=${item.driveId}&export=download`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Drive ${res.status} for ${item.file}`)
  await fs.writeFile(dest, Buffer.from(await res.arrayBuffer()))
  return dest
}

const processOne = async (item) => {
  const src = await download(item)
  const base = sharp(src, { failOn: 'none' }).rotate() // respeta orientación EXIF
  const meta = await base.metadata()
  const width = meta.autoOrient?.width ?? meta.width
  const height = meta.autoOrient?.height ?? meta.height

  for (const w of WIDTHS) {
    const target = Math.min(w, width)
    const avif = path.join(OUT_DIR, `${item.slug}-${w}.avif`)
    const webp = path.join(OUT_DIR, `${item.slug}-${w}.webp`)
    const pipeline = () => base.clone().resize({ width: target, withoutEnlargement: true }).toColorspace('srgb')
    if (FORCE || !existsSync(avif)) await pipeline().avif({ quality: 52, effort: 5 }).toFile(avif)
    if (FORCE || !existsSync(webp)) await pipeline().webp({ quality: 76, effort: 5 }).toFile(webp)
  }

  // LQIP: 20 px de ancho, embebido en el manifiesto (≈ 300 bytes)
  const lqip = await base.clone().resize(20).webp({ quality: 40 }).toBuffer()
  const { dominant } = await base.clone().resize(64).stats()

  return {
    slug: item.slug,
    title: item.title,
    collection: item.collection,
    location: item.location,
    width,
    height,
    ratio: +(width / height).toFixed(4),
    color: `rgb(${dominant.r}, ${dominant.g}, ${dominant.b})`,
    lqip: `data:image/webp;base64,${lqip.toString('base64')}`,
  }
}

const results = []
let i = 0
// concurrencia 3: los originales pesan hasta 45 MB y AVIF es costoso en CPU
const queue = [...curation]
const worker = async () => {
  while (queue.length) {
    const item = queue.shift()
    try {
      results.push(await processOne(item))
      console.log(`✓ [${++i}/${curation.length}] ${item.slug}`)
    } catch (err) {
      console.error(`✗ ${item.slug}: ${err.message}`)
    }
  }
}
await Promise.all([worker(), worker(), worker()])

const order = new Map(curation.map((c, idx) => [c.slug, idx]))
results.sort((a, b) => order.get(a.slug) - order.get(b.slug))
await fs.writeFile(MANIFEST, JSON.stringify({ widths: WIDTHS, photos: results }, null, 2) + '\n')

const files = await fs.readdir(OUT_DIR)
let bytes = 0
for (const f of files) bytes += (await fs.stat(path.join(OUT_DIR, f))).size
console.log(`\n${results.length} obras · ${files.length} archivos · ${(bytes / 1048576).toFixed(1)} MB en public/gallery`)
