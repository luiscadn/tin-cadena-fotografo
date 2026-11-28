import {
  test,
  expect,
  gotoHome,
  openArtwork,
  ARTWORKS,
  COLLECTION_COUNTS,
  ALLOWED_CONSOLE_ERRORS,
} from './fixtures'

test.describe('5. Visor de obra', () => {
  test('[5.1] se abre como diálogo modal con role dialog, aria-modal true y título de la obra', async ({ page }) => {
    await gotoHome(page)
    const viewer = await openArtwork(page, ARTWORKS.landscape.slug)

    await expect(viewer).toHaveAttribute('role', 'dialog')
    await expect(viewer).toHaveAttribute('aria-modal', 'true')
    await expect(page.getByRole('dialog')).toBeVisible()

    const title = viewer.getByTestId('viewer-title')
    await expect(title).toBeVisible()
    await expect(title).toHaveText(ARTWORKS.landscape.title)
  })

  test('[5.1] la página de fondo no hace scroll mientras el visor está abierto', async ({ page }) => {
    await gotoHome(page)
    await openArtwork(page, ARTWORKS.landscape.slug)

    const isScrollLocked = await page.evaluate(() => {
      const body = window.getComputedStyle(document.body)
      const html = window.getComputedStyle(document.documentElement)
      return (
        body.overflow === 'hidden' ||
        body.overflowY === 'hidden' ||
        html.overflow === 'hidden' ||
        html.overflowY === 'hidden' ||
        body.position === 'fixed'
      )
    })
    expect(isScrollLocked).toBe(true)

    const scrollBefore = await page.evaluate(() => window.scrollY)
    await page.evaluate(() => window.scrollBy(0, 300))
    const scrollAfter = await page.evaluate(() => window.scrollY)
    expect(scrollAfter).toBe(scrollBefore)
  })

  test('[5.2] foto principal horizontal se ve completa, proporción natural ±2 %, sin recortes y cabe entera en el viewport', async ({ page }) => {
    await gotoHome(page)
    const viewer = await openArtwork(page, ARTWORKS.landscape.slug)
    const image = viewer.getByTestId('viewer-image')
    await expect(image).toBeVisible()

    await expect.poll(async () => {
      return image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0 && img.naturalHeight > 0)
    }).toBe(true)

    const metrics = await image.evaluate((img: HTMLImageElement) => {
      const rect = img.getBoundingClientRect()
      const style = window.getComputedStyle(img)
      return {
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
        width: rect.width,
        height: rect.height,
        top: rect.top,
        bottom: rect.bottom,
        left: rect.left,
        right: rect.right,
        objectFit: style.objectFit,
      }
    })

    const naturalRatio = metrics.naturalWidth / metrics.naturalHeight
    const displayedRatio = metrics.width / metrics.height
    const relativeDiff = Math.abs(displayedRatio - naturalRatio) / naturalRatio
    expect(relativeDiff).toBeLessThanOrEqual(0.02)

    expect(metrics.objectFit).not.toBe('cover')

    const viewport = page.viewportSize()!
    expect(metrics.left).toBeGreaterThanOrEqual(-1)
    expect(metrics.top).toBeGreaterThanOrEqual(-1)
    expect(metrics.right).toBeLessThanOrEqual(viewport.width + 1)
    expect(metrics.bottom).toBeLessThanOrEqual(viewport.height + 1)
  })

  test('[5.2] foto principal vertical se ve completa, proporción natural ±2 %, sin recortes y cabe entera en el viewport', async ({ page }) => {
    await gotoHome(page)
    const viewer = await openArtwork(page, ARTWORKS.portrait.slug)
    const image = viewer.getByTestId('viewer-image')
    await expect(image).toBeVisible()

    await expect.poll(async () => {
      return image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0 && img.naturalHeight > 0)
    }).toBe(true)

    const metrics = await image.evaluate((img: HTMLImageElement) => {
      const rect = img.getBoundingClientRect()
      const style = window.getComputedStyle(img)
      return {
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
        width: rect.width,
        height: rect.height,
        top: rect.top,
        bottom: rect.bottom,
        left: rect.left,
        right: rect.right,
        objectFit: style.objectFit,
      }
    })

    const naturalRatio = metrics.naturalWidth / metrics.naturalHeight
    const displayedRatio = metrics.width / metrics.height
    const relativeDiff = Math.abs(displayedRatio - naturalRatio) / naturalRatio
    expect(relativeDiff).toBeLessThanOrEqual(0.02)

    expect(metrics.objectFit).not.toBe('cover')

    const viewport = page.viewportSize()!
    expect(metrics.left).toBeGreaterThanOrEqual(-1)
    expect(metrics.top).toBeGreaterThanOrEqual(-1)
    expect(metrics.right).toBeLessThanOrEqual(viewport.width + 1)
    expect(metrics.bottom).toBeLessThanOrEqual(viewport.height + 1)
  })

  test('[5.3] botones Siguiente y Anterior recorren obras de la misma colección y actualizan el contador', async ({ page }) => {
    await gotoHome(page)
    const viewer = await openArtwork(page, ARTWORKS.landscape.slug)

    const counter = viewer.getByTestId('viewer-counter')
    const title = viewer.getByTestId('viewer-title')
    await expect(counter).toBeVisible()
    await expect(counter).toHaveText(new RegExp(`\\/\\s*0?${COLLECTION_COUNTS.plumaje}`))

    const initialCountText = await counter.innerText()
    const initialTitle = await title.innerText()

    const nextBtn = viewer.getByRole('button', { name: /siguiente/i })
    const prevBtn = viewer.getByRole('button', { name: /anterior/i })
    await expect(nextBtn).toBeVisible()
    await expect(prevBtn).toBeVisible()

    await nextBtn.click()
    await expect(counter).not.toHaveText(initialCountText)
    await expect(counter).toHaveText(new RegExp(`\\/\\s*0?${COLLECTION_COUNTS.plumaje}`))
    await expect(title).not.toHaveText(initialTitle)

    await prevBtn.click()
    await expect(counter).toHaveText(initialCountText)
    await expect(title).toHaveText(initialTitle)
  })

  test('[5.3] flechas del teclado ArrowRight y ArrowLeft recorren obras de forma circular', async ({ page }) => {
    await gotoHome(page)
    const viewer = await openArtwork(page, ARTWORKS.landscape.slug)

    const counter = viewer.getByTestId('viewer-counter')
    const title = viewer.getByTestId('viewer-title')
    await expect(counter).toBeVisible()

    const initialCountText = await counter.innerText()
    const initialTitle = await title.innerText()

    await page.keyboard.press('ArrowRight')
    await expect(counter).not.toHaveText(initialCountText)
    await expect(counter).toHaveText(new RegExp(`\\/\\s*0?${COLLECTION_COUNTS.plumaje}`))
    await expect(title).not.toHaveText(initialTitle)

    await page.keyboard.press('ArrowLeft')
    await expect(counter).toHaveText(initialCountText)
    await expect(title).toHaveText(initialTitle)

    // Recorrido circular hacia atrás desde la obra inicial
    await page.keyboard.press('ArrowLeft')
    await expect(counter).not.toHaveText(initialCountText)
    await expect(counter).toHaveText(new RegExp(`\\/\\s*0?${COLLECTION_COUNTS.plumaje}`))
    const prevTitle = await title.innerText()
    expect(prevTitle).not.toBe(initialTitle)

    // Flecha derecha regresa a la inicial
    await page.keyboard.press('ArrowRight')
    await expect(counter).toHaveText(initialCountText)
    await expect(title).toHaveText(initialTitle)
  })

  test('[5.4] botón Cerrar cierra el visor y devuelve el foco al elemento que lo abrió', async ({ page }) => {
    await gotoHome(page)
    const viewer = await openArtwork(page, ARTWORKS.landscape.slug)

    const closeBtn = viewer.getByRole('button', { name: /cerrar/i })
    await expect(closeBtn).toBeVisible()
    await closeBtn.click()

    await expect(viewer).toBeHidden()

    await expect.poll(async () => {
      return page.evaluate((slug) => {
        const active = document.activeElement
        const opener = document.querySelector(`[data-testid="artwork-tile"][data-slug="${slug}"]`)
        return active !== null && (active === opener || (opener !== null && opener.contains(active)))
      }, ARTWORKS.landscape.slug)
    }).toBe(true)
  })

  test('[5.4] tecla Escape cierra el visor y devuelve el foco al elemento que lo abrió', async ({ page }) => {
    await gotoHome(page)
    const viewer = await openArtwork(page, ARTWORKS.landscape.slug)

    await page.keyboard.press('Escape')
    await expect(viewer).toBeHidden()

    await expect.poll(async () => {
      return page.evaluate((slug) => {
        const active = document.activeElement
        const opener = document.querySelector(`[data-testid="artwork-tile"][data-slug="${slug}"]`)
        return active !== null && (active === opener || (opener !== null && opener.contains(active)))
      }, ARTWORKS.landscape.slug)
    }).toBe(true)
  })

  test('[5.5] el foco del teclado queda atrapado dentro del visor mientras está abierto', async ({ page }) => {
    await gotoHome(page)
    const viewer = await openArtwork(page, ARTWORKS.landscape.slug)

    await expect.poll(async () => {
      return page.evaluate(() => {
        const modal = document.querySelector('[data-testid="artwork-viewer"]')
        const active = document.activeElement
        return modal !== null && active !== null && modal.contains(active)
      })
    }).toBe(true)

    for (let i = 0; i < 15; i++) {
      await page.keyboard.press('Tab')
      const isInside = await page.evaluate(() => {
        const modal = document.querySelector('[data-testid="artwork-viewer"]')
        const active = document.activeElement
        return modal !== null && active !== null && modal.contains(active)
      })
      expect(isInside, `El foco salió del visor tras pulsar Tab ${i + 1} veces`).toBe(true)
    }

    for (let i = 0; i < 15; i++) {
      await page.keyboard.press('Shift+Tab')
      const isInside = await page.evaluate(() => {
        const modal = document.querySelector('[data-testid="artwork-viewer"]')
        const active = document.activeElement
        return modal !== null && active !== null && modal.contains(active)
      })
      expect(isInside, `El foco salió del visor tras pulsar Shift+Tab ${i + 1} veces`).toBe(true)
    }
  })

  test('[5.6] en mobile el botón Adquirir abre el panel de compra desplazable dentro del viewport con opción de cierre', async ({ page }) => {
    const isMobile = test.info().project.name === 'mobile' || (page.viewportSize()?.width ?? 0) < 768
    test.skip(!isMobile, 'Requisito 5.6 exclusivo de mobile')

    await gotoHome(page)
    const viewer = await openArtwork(page, ARTWORKS.landscape.slug)

    const purchaseOpenBtn = viewer.getByTestId('purchase-open')
    await expect(purchaseOpenBtn).toBeVisible()

    const purchasePanel = viewer.getByTestId('purchase-panel')
    await expect(purchasePanel).toBeHidden()

    await purchaseOpenBtn.click()
    await expect(purchasePanel).toBeVisible()

    const viewport = page.viewportSize()!
    const panelRect = await purchasePanel.boundingBox()
    expect(panelRect).not.toBeNull()
    expect(panelRect!.x).toBeGreaterThanOrEqual(-1)
    expect(panelRect!.y).toBeGreaterThanOrEqual(-1)
    expect(panelRect!.x + panelRect!.width).toBeLessThanOrEqual(viewport.width + 1)
    expect(panelRect!.y + panelRect!.height).toBeLessThanOrEqual(viewport.height + 1)

    const isScrollable = await purchasePanel.evaluate((el) => {
      const style = window.getComputedStyle(el)
      const hasScrollOverflow = ['auto', 'scroll'].includes(style.overflowY)
      const canScroll = el.scrollHeight > el.clientHeight
      return hasScrollOverflow || canScroll
    })
    expect(isScrollable).toBe(true)

    const closePanelBtn = purchasePanel.getByRole('button', { name: /cerrar/i })
    await expect(closePanelBtn).toBeVisible()
    await closePanelBtn.click()
    await expect(purchasePanel).toBeHidden()
  })

  test('[5.7] Ver en una sala alterna a la simulación con la obra actual y permite volver a Ver la obra', async ({ page }) => {
    await gotoHome(page)
    const viewer = await openArtwork(page, ARTWORKS.landscape.slug)

    const viewerImage = viewer.getByTestId('viewer-image')
    await expect(viewerImage).toBeVisible()
    const initialSrc = await viewerImage.getAttribute('src')

    const roomBtn = viewer.getByRole('button', { name: /ver en una sala/i })
    await expect(roomBtn).toBeVisible()
    await roomBtn.click()

    const roomView = viewer.getByTestId('room-view')
    await expect(roomView).toBeVisible()

    const roomArtworkImage = viewer.getByTestId('room-artwork-image')
    await expect(roomArtworkImage).toBeVisible()

    const roomSrc = await roomArtworkImage.getAttribute('src')
    const roomAlt = await roomArtworkImage.getAttribute('alt')
    const matchesCurrent =
      (initialSrc !== null && roomSrc === initialSrc) ||
      (roomSrc !== null && roomSrc.includes(ARTWORKS.landscape.slug)) ||
      (roomAlt !== null && roomAlt.toLowerCase().includes(ARTWORKS.landscape.title.toLowerCase()))
    expect(matchesCurrent).toBe(true)

    const artworkBtn = viewer.getByRole('button', { name: /ver la obra/i })
    await expect(artworkBtn).toBeVisible()
    await artworkBtn.click()

    await expect(viewer.getByTestId('viewer-image')).toBeVisible()
    await expect(roomView).toBeHidden()
  })
})
