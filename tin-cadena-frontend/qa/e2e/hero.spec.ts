import { test, expect, gotoHome, COLLECTION_COUNTS } from './fixtures'

type Page = Parameters<typeof gotoHome>[0]
type Locator = ReturnType<Page['locator']>

const HERO_VIEWPORTS = [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'tablet', width: 1024, height: 768 },
  { name: 'laptop', width: 1280, height: 800 },
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'wide', width: 1920, height: 1080 },
] as const

const HERO_COLLECTIONS = [
  { name: 'Lunas de Miami', slug: 'lunas' },
  { name: 'Plumaje', slug: 'plumaje' },
  { name: 'Ciudad Nocturna', slug: 'ciudad' },
  { name: 'Horizontes', slug: 'horizontes' },
] as const

async function getActiveCollectionIndices(collections: Locator): Promise<number[]> {
  return collections.evaluateAll((els) =>
    els
      .map((el, index) => (el.getAttribute('data-active') === 'true' ? index : -1))
      .filter((index) => index !== -1)
  )
}

async function getFocusedCollectionIndex(collections: Locator): Promise<number> {
  return collections.evaluateAll((els) => {
    const active = document.activeElement
    if (!active) return -1
    return els.findIndex((el) => el === active || el.contains(active))
  })
}

async function tabIntoHeroCollections(page: Page, collections: Locator): Promise<number> {
  for (let i = 0; i < 30; i += 1) {
    await page.keyboard.press('Tab')
    const idx = await getFocusedCollectionIndex(collections)
    if (idx !== -1) return idx
  }
  return -1
}

async function moveFocusToNextCollection(
  page: Page,
  collections: Locator,
  currentIndex: number
): Promise<number> {
  await page.keyboard.press('Tab')
  let nextIndex = await getFocusedCollectionIndex(collections)
  if (nextIndex !== -1 && nextIndex !== currentIndex) return nextIndex

  // Si Tab salió del grupo (p. ej. tablist/radiogroup con roving tabindex), volver y usar flechas.
  if (nextIndex === -1) {
    await page.keyboard.press('Shift+Tab')
  }
  for (const key of ['ArrowDown', 'ArrowRight'] as const) {
    await page.keyboard.press(key)
    nextIndex = await getFocusedCollectionIndex(collections)
    if (nextIndex !== -1 && nextIndex !== currentIndex) return nextIndex
  }
  return nextIndex
}

test('[3.1] muestra exactamente 4 colecciones y una sola está activa en todo momento', async ({ page }) => {
  await gotoHome(page)

  const hero = page.getByTestId('hero')
  await expect(hero).toBeVisible()

  const collections = hero.getByTestId('hero-collection')
  await expect(collections).toHaveCount(HERO_COLLECTIONS.length)

  for (const { name } of HERO_COLLECTIONS) {
    const item = collections.filter({ hasText: name })
    await expect(item, `colección "${name}" debe existir una vez`).toHaveCount(1)
    await expect(item, `colección "${name}" debe ser visible`).toBeVisible()
  }

  const active = hero.locator('[data-testid="hero-collection"][data-active="true"]')
  await expect(active).toHaveCount(1)
  await expect(active).toBeVisible()
})

test('[3.2] ningún nombre de colección se parte a mitad de palabra en ningún viewport', async ({ page }) => {
  await gotoHome(page)

  const hero = page.getByTestId('hero')
  const collections = hero.getByTestId('hero-collection')

  for (const vp of HERO_VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height })
    await page.evaluate(() => document.fonts.ready)

    for (const { name } of HERO_COLLECTIONS) {
      const item = collections.filter({ hasText: name })
      await expect(item, `"${name}" debe ser visible en ${vp.name}`).toBeVisible()

      const wordResults = await item.evaluate((el, collectionName) => {
        const isElementVisible = (node: Element | null): boolean => {
          let cur: Element | null = node
          while (cur && cur !== el.parentElement) {
            const cs = getComputedStyle(cur)
            if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) {
              return false
            }
            const rect = cur.getBoundingClientRect()
            if (rect.width <= 2 && rect.height <= 2 && cs.overflow === 'hidden') {
              return false
            }
            cur = cur.parentElement
          }
          return true
        }

        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
        let fullText = ''
        const charMap: Array<{ node: Text; offset: number }> = []

        let current = walker.nextNode()
        while (current) {
          const textNode = current as Text
          const parent = textNode.parentElement
          if (
            parent &&
            parent.tagName !== 'SCRIPT' &&
            parent.tagName !== 'STYLE' &&
            isElementVisible(parent)
          ) {
            const value = textNode.nodeValue ?? ''
            for (let i = 0; i < value.length; i += 1) {
              fullText += value[i]
              charMap.push({ node: textNode, offset: i })
            }
          }
          current = walker.nextNode()
        }

        const words = collectionName.split(/\s+/)
        const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        const pattern = new RegExp(words.map(escapeRegex).join('\\s*'), 'i')
        const match = pattern.exec(fullText)
        if (!match) {
          return { found: false as const, fullText, words: [] as Array<{ word: string; rectCount: number; lineCount: number }> }
        }

        const results: Array<{ word: string; rectCount: number; lineCount: number }> = []
        let searchFrom = match.index
        const matchEnd = match.index + match[0].length

        for (const word of words) {
          const wordIdx = fullText.toLowerCase().indexOf(word.toLowerCase(), searchFrom)
          if (wordIdx === -1 || wordIdx + word.length > matchEnd) {
            results.push({ word, rectCount: 0, lineCount: 0 })
            continue
          }
          searchFrom = wordIdx + word.length

          const startPos = charMap[wordIdx]
          const endPos = charMap[wordIdx + word.length - 1]
          const range = document.createRange()
          range.setStart(startPos.node, startPos.offset)
          range.setEnd(endPos.node, endPos.offset + 1)

          const rects = Array.from(range.getClientRects()).filter(
            (r) => r.width > 0.5 && r.height > 0.5
          )

          const lines: DOMRect[] = []
          for (const rect of rects) {
            const centerY = (rect.top + rect.bottom) / 2
            const sameLine = lines.some((line) => {
              const lineCenterY = (line.top + line.bottom) / 2
              const threshold = Math.min(line.height, rect.height) * 0.5
              return Math.abs(centerY - lineCenterY) <= threshold
            })
            if (!sameLine) lines.push(rect)
          }

          results.push({ word, rectCount: rects.length, lineCount: lines.length })
        }

        return { found: true as const, fullText, words: results }
      }, name)

      expect(
        wordResults.found,
        `debe encontrarse "${name}" en ${vp.name} (${vp.width}x${vp.height})`
      ).toBe(true)

      for (const wordInfo of wordResults.words) {
        expect(
          wordInfo.rectCount,
          `la palabra "${wordInfo.word}" de "${name}" debe renderizarse en ${vp.name}`
        ).toBeGreaterThanOrEqual(1)
        expect(
          wordInfo.lineCount,
          `la palabra "${wordInfo.word}" de "${name}" no debe partirse en más de una línea en ${vp.name} (${vp.width}x${vp.height})`
        ).toBe(1)
      }
    }
  }
})

test('[3.3] sin interacción la colección activa cambia sola en menos de 8 s', async ({ page }) => {
  await gotoHome(page)

  const hero = page.getByTestId('hero')
  const collections = hero.getByTestId('hero-collection')

  const initialIndices = await getActiveCollectionIndices(collections)
  expect(initialIndices).toHaveLength(1)
  const initialIndex = initialIndices[0]

  await expect
    .poll(
      async () => {
        const currentIndices = await getActiveCollectionIndices(collections)
        return currentIndices.length === 1 && currentIndices[0] !== initialIndex
      },
      {
        timeout: 8000,
        message: 'la colección activa debe rotar automáticamente en menos de 8 s sin interacción',
      }
    )
    .toBe(true)
})

test('[3.4] pasar el cursor sobre una colección en desktop la vuelve activa', async ({ page }) => {
  test.skip(test.info().project.name !== 'desktop', 'Pasar el cursor solo aplica en desktop')

  await gotoHome(page)

  const hero = page.getByTestId('hero')
  const collections = hero.getByTestId('hero-collection')

  const initialIndices = await getActiveCollectionIndices(collections)
  expect(initialIndices).toHaveLength(1)

  const inactiveIndices = [0, 1, 2, 3].filter((i) => i !== initialIndices[0])
  expect(inactiveIndices.length).toBeGreaterThanOrEqual(2)

  for (const targetIndex of inactiveIndices.slice(0, 2)) {
    const target = collections.nth(targetIndex)
    await target.hover()
    await expect(target).toHaveAttribute('data-active', 'true')
    await expect(hero.locator('[data-testid="hero-collection"][data-active="true"]')).toHaveCount(1)
  }
})

test('[3.4] enfocar con teclado una colección la vuelve activa', async ({ page }) => {
  await gotoHome(page)

  const hero = page.getByTestId('hero')
  const collections = hero.getByTestId('hero-collection')

  const firstFocused = await tabIntoHeroCollections(page, collections)
  expect(firstFocused, 'las colecciones del hero deben ser alcanzables con Tab').toBeGreaterThanOrEqual(0)
  await expect(collections.nth(firstFocused)).toHaveAttribute('data-active', 'true')

  let currentFocused = firstFocused
  let activatedByFocus = false

  for (let step = 0; step < HERO_COLLECTIONS.length; step += 1) {
    const activeBefore = await getActiveCollectionIndices(collections)
    const nextFocused = await moveFocusToNextCollection(page, collections, currentFocused)
    expect(nextFocused, 'debe poderse mover el foco a otra colección con el teclado').toBeGreaterThanOrEqual(0)
    expect(nextFocused).not.toBe(currentFocused)

    await expect(collections.nth(nextFocused)).toHaveAttribute('data-active', 'true')
    await expect(hero.locator('[data-testid="hero-collection"][data-active="true"]')).toHaveCount(1)

    currentFocused = nextFocused
    if (!activeBefore.includes(nextFocused)) {
      activatedByFocus = true
      break
    }
  }

  expect(activatedByFocus, 'enfocar una colección inactiva debe volverla activa').toBe(true)
})

test('[3.5] hacer clic en una colección lleva al Archivo filtrado por ella', async ({ page }) => {
  await gotoHome(page)

  const target = HERO_COLLECTIONS[1] // Plumaje
  const hero = page.getByTestId('hero')
  await hero.getByTestId('hero-collection').filter({ hasText: target.name }).click()

  const archive = page.getByTestId('archive')
  await expect(archive).toBeInViewport()

  const activeFilter = archive.locator(`[data-testid="archive-filter"][data-collection="${target.slug}"]`)
  await expect(activeFilter).toHaveAttribute('aria-pressed', 'true')
  await expect(archive.locator('[data-testid="archive-filter"][aria-pressed="true"]')).toHaveCount(1)

  const expectedCount = COLLECTION_COUNTS[target.slug]
  await expect(archive.getByTestId('artwork-tile')).toHaveCount(expectedCount)
  await expect(
    archive.locator(`[data-testid="artwork-tile"][data-collection="${target.slug}"]`)
  ).toHaveCount(expectedCount)
  await expect(archive.getByTestId('archive-count')).toContainText(String(expectedCount))
})

test('[3.5] pulsar Enter en una colección enfocada lleva al Archivo filtrado por ella', async ({ page }) => {
  await gotoHome(page)

  const target = HERO_COLLECTIONS[3] // Horizontes
  const hero = page.getByTestId('hero')
  const collections = hero.getByTestId('hero-collection')

  const targetIndex = await collections.evaluateAll(
    (els, name) => els.findIndex((el) => (el.textContent ?? '').includes(name)),
    target.name
  )
  expect(targetIndex).toBeGreaterThanOrEqual(0)

  let focusedIndex = await tabIntoHeroCollections(page, collections)
  expect(focusedIndex).toBeGreaterThanOrEqual(0)

  for (let step = 0; step < HERO_COLLECTIONS.length && focusedIndex !== targetIndex; step += 1) {
    focusedIndex = await moveFocusToNextCollection(page, collections, focusedIndex)
  }
  expect(focusedIndex).toBe(targetIndex)

  await page.keyboard.press('Enter')

  const archive = page.getByTestId('archive')
  await expect(archive).toBeInViewport()

  const activeFilter = archive.locator(`[data-testid="archive-filter"][data-collection="${target.slug}"]`)
  await expect(activeFilter).toHaveAttribute('aria-pressed', 'true')
  await expect(archive.locator('[data-testid="archive-filter"][aria-pressed="true"]')).toHaveCount(1)

  const expectedCount = COLLECTION_COUNTS[target.slug]
  await expect(archive.getByTestId('artwork-tile')).toHaveCount(expectedCount)
  await expect(
    archive.locator(`[data-testid="artwork-tile"][data-collection="${target.slug}"]`)
  ).toHaveCount(expectedCount)
  await expect(archive.getByTestId('archive-count')).toContainText(String(expectedCount))
})

test('[3.6] la foto de fondo cubre todo el hero sin franjas vacías en todos los viewports', async ({ page }) => {
  await gotoHome(page)

  const hero = page.getByTestId('hero')
  const bg = hero.getByTestId('hero-background')

  for (const vp of HERO_VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height })
    await expect(bg).toBeVisible()

    await expect
      .poll(
        async () => {
          return page.evaluate(() => {
            const heroEl = document.querySelector('[data-testid="hero"]')
            const bgEl = heroEl?.querySelector('[data-testid="hero-background"]')
            if (!heroEl || !bgEl) return { ok: false, reason: 'missing hero or hero-background' }

            const heroRect = heroEl.getBoundingClientRect()
            const bgRect = bgEl.getBoundingClientRect()
            if (heroRect.width <= 0 || heroRect.height <= 0) {
              return { ok: false, reason: 'hero has zero dimensions' }
            }

            const coversHero = (r: DOMRect) =>
              r.left <= heroRect.left + 1 &&
              r.top <= heroRect.top + 1 &&
              r.right >= heroRect.right - 1 &&
              r.bottom >= heroRect.bottom - 1

            if (!coversHero(bgRect)) {
              return { ok: false, reason: 'hero-background container does not cover hero' }
            }

            const isVisibleLayer = (el: Element) => {
              const cs = getComputedStyle(el)
              return (
                cs.display !== 'none' &&
                cs.visibility !== 'hidden' &&
                parseFloat(cs.opacity) > 0
              )
            }

            const imgs =
              bgEl.tagName === 'IMG'
                ? [bgEl as HTMLImageElement]
                : Array.from(bgEl.querySelectorAll('img'))

            if (imgs.length > 0) {
              const coveringImg = imgs.some((img) => {
                if (!isVisibleLayer(img)) return false
                if (!img.complete || img.naturalWidth === 0 || img.naturalHeight === 0) return false
                const imgRect = img.getBoundingClientRect()
                if (!coversHero(imgRect)) return false

                const fit = getComputedStyle(img).objectFit || 'fill'
                let renderedW = imgRect.width
                let renderedH = imgRect.height

                if (fit === 'contain') {
                  const scale = Math.min(
                    imgRect.width / img.naturalWidth,
                    imgRect.height / img.naturalHeight
                  )
                  renderedW = img.naturalWidth * scale
                  renderedH = img.naturalHeight * scale
                } else if (fit === 'scale-down') {
                  const scale = Math.min(
                    1,
                    imgRect.width / img.naturalWidth,
                    imgRect.height / img.naturalHeight
                  )
                  renderedW = img.naturalWidth * scale
                  renderedH = img.naturalHeight * scale
                } else if (fit === 'none') {
                  renderedW = img.naturalWidth
                  renderedH = img.naturalHeight
                } else if (fit === 'cover') {
                  const scale = Math.max(
                    imgRect.width / img.naturalWidth,
                    imgRect.height / img.naturalHeight
                  )
                  renderedW = img.naturalWidth * scale
                  renderedH = img.naturalHeight * scale
                }

                return renderedW >= heroRect.width - 1 && renderedH >= heroRect.height - 1
              })

              return coveringImg
                ? { ok: true, reason: 'ok' }
                : { ok: false, reason: 'no loaded visible img covers full hero without letterboxing' }
            }

            const bgCandidates = [bgEl, ...Array.from(bgEl.querySelectorAll('*'))]
            const coveringBgLayer = bgCandidates.some((layer) => {
              if (!isVisibleLayer(layer)) return false
              const cs = getComputedStyle(layer)
              if (!cs.backgroundImage || cs.backgroundImage === 'none') return false
              if (cs.backgroundSize !== 'cover') return false
              return coversHero(layer.getBoundingClientRect())
            })

            return coveringBgLayer
              ? { ok: true, reason: 'ok' }
              : { ok: false, reason: 'no covering background-image or img found' }
          })
        },
        {
          timeout: 8000,
          message: `la foto de fondo debe cubrir todo el hero en ${vp.name} (${vp.width}x${vp.height})`,
        }
      )
      .toEqual({ ok: true, reason: 'ok' })
  }
})
