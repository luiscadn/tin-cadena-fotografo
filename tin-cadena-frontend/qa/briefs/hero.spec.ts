import {
  test,
  expect,
  gotoHome,
  openArtwork,
  ARTWORKS,
  COLLECTION_COUNTS,
  ALLOWED_CONSOLE_ERRORS,
} from './fixtures'

const VIEWPORTS = [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'tablet', width: 1024, height: 768 },
  { name: 'laptop', width: 1280, height: 800 },
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'wide', width: 1920, height: 1080 },
] as const

test.describe('3. Hero (índice de colecciones)', () => {
  test('[3.1] muestra exactamente 4 colecciones y una está activa en todo momento', async ({ page }) => {
    await gotoHome(page)
    const collections = page.getByTestId('hero-collection')
    await expect(collections).toHaveCount(4)

    const expectedNames = ['Lunas de Miami', 'Plumaje', 'Ciudad Nocturna', 'Horizontes']
    for (const name of expectedNames) {
      await expect(collections.filter({ hasText: name })).toHaveCount(1)
    }

    for (let i = 0; i < 4; i++) {
      await expect(collections.nth(i)).toBeVisible()
    }

    const activeCollection = page.locator('[data-testid="hero-collection"][data-active="true"]')
    await expect(activeCollection).toHaveCount(1)
  })

  test('[3.2] ningún nombre de colección se parte a mitad de palabra en ningún viewport', async ({ page }) => {
    await gotoHome(page)

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await expect(page.getByTestId('hero')).toBeVisible()

      const wordMetrics = await page.evaluate(() => {
        const collections = document.querySelectorAll('[data-testid="hero-collection"]')
        const results: { collection: string; word: string; rectsCount: number; lineCount: number }[] = []

        collections.forEach((col) => {
          const colText = col.textContent?.trim() || ''
          const walker = document.createTreeWalker(col, NodeFilter.SHOW_TEXT)
          let node: Text | null
          while ((node = walker.nextNode() as Text | null)) {
            const text = node.textContent || ''
            const regex = /\S+/g
            let match: RegExpExecArray | null
            while ((match = regex.exec(text)) !== null) {
              const range = document.createRange()
              range.setStart(node, match.index)
              range.setEnd(node, match.index + match[0].length)
              const rects = Array.from(range.getClientRects())
              const uniqueLines = new Set(rects.map((r) => Math.round(r.top)))
              results.push({
                collection: colText,
                word: match[0],
                rectsCount: rects.length,
                lineCount: uniqueLines.size,
              })
            }
          }
        })
        return results
      })

      expect(wordMetrics.length, `Debe haber palabras en viewport ${vp.name}`).toBeGreaterThanOrEqual(7)
      for (const item of wordMetrics) {
        expect(
          item.rectsCount,
          `La palabra "${item.word}" en la colección "${item.collection}" debe tener un solo clientRect en viewport ${vp.name} (${vp.width}x${vp.height})`
        ).toBe(1)
        expect(
          item.lineCount,
          `La palabra "${item.word}" en la colección "${item.collection}" debe ocupar una sola línea en viewport ${vp.name} (${vp.width}x${vp.height})`
        ).toBe(1)
      }
    }
  })

  test('[3.3] sin interacción la colección activa cambia sola en menos de 8 s', async ({ page }) => {
    await gotoHome(page)
    const activeLocator = page.locator('[data-testid="hero-collection"][data-active="true"]')
    await expect(activeLocator).toHaveCount(1)

    const initialName = (await activeLocator.textContent())?.trim()
    expect(initialName).toBeTruthy()

    const start = Date.now()
    await expect
      .poll(
        async () => {
          const current = page.locator('[data-testid="hero-collection"][data-active="true"]')
          if ((await current.count()) !== 1) return ''
          return (await current.textContent())?.trim() ?? ''
        },
        {
          timeout: 8000,
          intervals: [100, 250, 500],
        }
      )
      .not.toBe(initialName)

    const elapsed = Date.now() - start
    expect(elapsed).toBeLessThan(8000)

    await expect(page.locator('[data-testid="hero-collection"][data-active="true"]')).toHaveCount(1)
  })

  test('[3.4] pasar el cursor sobre una colección la vuelve activa en desktop', async ({ page }) => {
    const isMobile = test.info().project.name === 'mobile' || (page.viewportSize()?.width ?? 0) < 768
    test.skip(isMobile, 'El hover solo aplica a desktop según SPEC.md 3.4')

    await gotoHome(page)
    const collections = page.getByTestId('hero-collection')
    await expect(collections).toHaveCount(4)

    const inactive = page.locator('[data-testid="hero-collection"]:not([data-active="true"])').first()
    await expect(inactive).toBeVisible()

    await inactive.hover()
    await expect(inactive).toHaveAttribute('data-active', 'true')
    await expect(page.locator('[data-testid="hero-collection"][data-active="true"]')).toHaveCount(1)
  })

  test('[3.4] enfocar con teclado una colección la vuelve activa', async ({ page }) => {
    await gotoHome(page)
    const collections = page.getByTestId('hero-collection')
    await expect(collections).toHaveCount(4)

    const inactive = page.locator('[data-testid="hero-collection"]:not([data-active="true"])').first()
    await expect(inactive).toBeVisible()

    await inactive.focus()
    await expect(inactive).toHaveAttribute('data-active', 'true')
    await expect(page.locator('[data-testid="hero-collection"][data-active="true"]')).toHaveCount(1)
  })

  test('[3.5] al hacer clic en una colección se llega al Archivo filtrado por ella', async ({ page }) => {
    const collections = [
      { name: 'Lunas de Miami', slug: 'lunas', count: COLLECTION_COUNTS.lunas },
      { name: 'Plumaje', slug: 'plumaje', count: COLLECTION_COUNTS.plumaje },
      { name: 'Ciudad Nocturna', slug: 'ciudad', count: COLLECTION_COUNTS.ciudad },
      { name: 'Horizontes', slug: 'horizontes', count: COLLECTION_COUNTS.horizontes },
    ] as const

    for (const col of collections) {
      await gotoHome(page)
      const target = page.getByTestId('hero-collection').filter({ hasText: col.name })
      await expect(target).toBeVisible()
      await target.click()

      const archive = page.getByTestId('archive')
      await expect(archive).toBeInViewport()

      const activeFilter = page.locator('[data-testid="archive-filter"][aria-pressed="true"]')
      await expect(activeFilter).toHaveCount(1)
      await expect(activeFilter).toHaveAttribute('data-collection', col.slug)

      const count = page.getByTestId('archive-count')
      await expect(count).toHaveText(String(col.count))
    }
  })

  test('[3.5] al activar una colección con Enter se llega al Archivo filtrado por ella', async ({ page }) => {
    await gotoHome(page)
    const target = page.getByTestId('hero-collection').filter({ hasText: 'Horizontes' })
    await expect(target).toBeVisible()
    await target.focus()
    await page.keyboard.press('Enter')

    const archive = page.getByTestId('archive')
    await expect(archive).toBeInViewport()

    const activeFilter = page.locator('[data-testid="archive-filter"][aria-pressed="true"]')
    await expect(activeFilter).toHaveCount(1)
    await expect(activeFilter).toHaveAttribute('data-collection', 'horizontes')

    const count = page.getByTestId('archive-count')
    await expect(count).toHaveText(String(COLLECTION_COUNTS.horizontes))
  })

  test('[3.6] la foto de fondo cubre todo el hero en todos los viewports', async ({ page }) => {
    await gotoHome(page)

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      const hero = page.getByTestId('hero')
      const bg = page.getByTestId('hero-background')
      await expect(hero).toBeVisible()
      await expect(bg).toBeVisible()

      const geometry = await page.evaluate(() => {
        const heroEl = document.querySelector('[data-testid="hero"]')
        const bgEl = document.querySelector('[data-testid="hero-background"]')
        if (!heroEl || !bgEl) return null

        const heroRect = heroEl.getBoundingClientRect()
        const bgRect = bgEl.getBoundingClientRect()

        const img = bgEl.querySelector('img')
        let imgMetrics = null
        if (img) {
          const imgRect = img.getBoundingClientRect()
          imgMetrics = {
            left: imgRect.left,
            top: imgRect.top,
            right: imgRect.right,
            bottom: imgRect.bottom,
            width: imgRect.width,
            height: imgRect.height,
            naturalWidth: img.naturalWidth,
            naturalHeight: img.naturalHeight,
            complete: img.complete,
          }
        }

        return {
          hero: {
            left: heroRect.left,
            top: heroRect.top,
            right: heroRect.right,
            bottom: heroRect.bottom,
            width: heroRect.width,
            height: heroRect.height,
          },
          bg: {
            left: bgRect.left,
            top: bgRect.top,
            right: bgRect.right,
            bottom: bgRect.bottom,
            width: bgRect.width,
            height: bgRect.height,
          },
          img: imgMetrics,
        }
      })

      expect(geometry, `Elementos hero y hero-background deben existir en viewport ${vp.name}`).not.toBeNull()
      const { hero: h, bg: b, img: im } = geometry!

      expect(h.width, `Hero width debe ser > 0 en ${vp.name}`).toBeGreaterThan(0)
      expect(h.height, `Hero height debe ser > 0 en ${vp.name}`).toBeGreaterThan(0)

      expect(b.left, `Franja vacía a la izquierda en hero-background (${vp.name})`).toBeLessThanOrEqual(h.left + 1)
      expect(b.top, `Franja vacía arriba en hero-background (${vp.name})`).toBeLessThanOrEqual(h.top + 1)
      expect(b.right, `Franja vacía a la derecha en hero-background (${vp.name})`).toBeGreaterThanOrEqual(h.right - 1)
      expect(b.bottom, `Franja vacía abajo en hero-background (${vp.name})`).toBeGreaterThanOrEqual(h.bottom - 1)

      if (im) {
        expect(im.complete, `La foto de fondo debe estar cargada en ${vp.name}`).toBe(true)
        expect(im.naturalWidth, `naturalWidth de fondo debe ser > 0 en ${vp.name}`).toBeGreaterThan(0)
        expect(im.naturalHeight, `naturalHeight de fondo debe ser > 0 en ${vp.name}`).toBeGreaterThan(0)

        expect(im.left, `Franja vacía a la izquierda en imagen (${vp.name})`).toBeLessThanOrEqual(h.left + 1)
        expect(im.top, `Franja vacía arriba en imagen (${vp.name})`).toBeLessThanOrEqual(h.top + 1)
        expect(im.right, `Franja vacía a la derecha en imagen (${vp.name})`).toBeGreaterThanOrEqual(h.right - 1)
        expect(im.bottom, `Franja vacía abajo en imagen (${vp.name})`).toBeGreaterThanOrEqual(h.bottom - 1)
      }
    }
  })
})
