import { test, expect, gotoHome, openArtwork, ARTWORKS, COLLECTION_COUNTS } from './fixtures'

type CollectionKey = keyof typeof COLLECTION_COUNTS

const COLLECTION_LABELS: Record<Exclude<CollectionKey, 'all'>, string> = {
  lunas: 'Lunas de Miami',
  plumaje: 'Plumaje',
  ciudad: 'Ciudad Nocturna',
  horizontes: 'Horizontes',
}

const FILTER_EXPECTATIONS: Array<{ key: CollectionKey; label: RegExp; count: number }> = [
  { key: 'all', label: /todas/i, count: COLLECTION_COUNTS.all },
  { key: 'lunas', label: /lunas de miami/i, count: COLLECTION_COUNTS.lunas },
  { key: 'plumaje', label: /plumaje/i, count: COLLECTION_COUNTS.plumaje },
  { key: 'ciudad', label: /ciudad nocturna/i, count: COLLECTION_COUNTS.ciudad },
  { key: 'horizontes', label: /horizontes/i, count: COLLECTION_COUNTS.horizontes },
]

const FORMAT_MULTIPLIERS = {
  Classic: 1,
  Statement: 1.5,
  Collector: 2,
} as const

const MATERIAL_SURCHARGES = {
  Metal: 0.1,
  Acrylic: 0.2,
} as const

function formatUsd(amount: number): string {
  return `$${Math.round(amount).toLocaleString('en-US')}`
}

function extractInteger(text: string): number {
  const match = text.match(/\d+/)
  return match ? Number(match[0]) : -1
}

function extractUsdAmount(text: string): number {
  const match = text.match(/\$\s?([\d,]+)/)
  return match ? Number(match[1].replace(/,/g, '')) : -1
}

test.describe('4. Archivo de obras', () => {
  test('[4.1] muestra los 5 filtros con exactamente uno activo y filtra obras actualizando el contador', async ({
    page,
  }) => {
    await gotoHome(page)

    const archive = page.getByTestId('archive')
    await archive.scrollIntoViewIfNeeded()
    await expect(archive).toBeVisible()

    const filters = archive.getByTestId('archive-filter')
    await expect(filters).toHaveCount(FILTER_EXPECTATIONS.length)

    for (const { key, label } of FILTER_EXPECTATIONS) {
      const btn = archive.locator(`[data-testid="archive-filter"][data-collection="${key}"]`)
      await expect(btn).toBeVisible()
      await expect(btn).toHaveText(label)
    }

    const activeFilters = archive.locator('[data-testid="archive-filter"][aria-pressed="true"]')
    await expect(activeFilters).toHaveCount(1)
    await expect(archive.locator('[data-testid="archive-filter"][data-collection="all"]')).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    const archiveCount = archive.getByTestId('archive-count')
    const tiles = archive.getByTestId('artwork-tile')

    const sequence: Array<{ key: CollectionKey; count: number }> = [
      { key: 'lunas', count: COLLECTION_COUNTS.lunas },
      { key: 'plumaje', count: COLLECTION_COUNTS.plumaje },
      { key: 'ciudad', count: COLLECTION_COUNTS.ciudad },
      { key: 'horizontes', count: COLLECTION_COUNTS.horizontes },
      { key: 'all', count: COLLECTION_COUNTS.all },
    ]

    for (const { key, count } of sequence) {
      const btn = archive.locator(`[data-testid="archive-filter"][data-collection="${key}"]`)
      await btn.click()

      await expect(btn).toHaveAttribute('aria-pressed', 'true')
      await expect(activeFilters).toHaveCount(1)
      await expect(tiles).toHaveCount(count)
      await expect(tiles.first()).toBeVisible()

      await expect
        .poll(async () => extractInteger(await archiveCount.innerText()))
        .toBe(count)

      await expect
        .poll(() =>
          tiles.evaluateAll(
            (els) =>
              els.filter((el) => {
                const style = getComputedStyle(el)
                return style.display !== 'none' && style.visibility !== 'hidden'
              }).length,
          ),
        )
        .toBe(count)

      if (key !== 'all') {
        await expect(
          archive.locator(`[data-testid="artwork-tile"][data-collection="${key}"]`),
        ).toHaveCount(count)
        await expect(
          archive.locator(`[data-testid="artwork-tile"]:not([data-collection="${key}"])`),
        ).toHaveCount(0)
      } else {
        for (const col of Object.keys(COLLECTION_LABELS) as Array<Exclude<CollectionKey, 'all'>>) {
          await expect(
            archive.locator(`[data-testid="artwork-tile"][data-collection="${col}"]`),
          ).toHaveCount(COLLECTION_COUNTS[col])
        }
      }
    }
  })

  test('[4.2] cada obra muestra su imagen sin deformar dentro de una tolerancia de ±3 %', async ({
    page,
  }) => {
    await gotoHome(page)

    const archive = page.getByTestId('archive')
    await archive.scrollIntoViewIfNeeded()

    const allFilter = archive.locator('[data-testid="archive-filter"][data-collection="all"]')
    await allFilter.click()
    await expect(allFilter).toHaveAttribute('aria-pressed', 'true')

    const tiles = archive.getByTestId('artwork-tile')
    await expect(tiles).toHaveCount(COLLECTION_COUNTS.all)

    const total = await tiles.count()
    for (let i = 0; i < total; i++) {
      const tile = tiles.nth(i)
      const slug = await tile.getAttribute('data-slug')
      await tile.scrollIntoViewIfNeeded()

      const img = tile.getByTestId('artwork-image')
      await expect(img).toBeVisible()

      await expect
        .poll(
          async () => {
            const box = await img.boundingBox()
            if (!box || box.width <= 0 || box.height <= 0) return Number.POSITIVE_INFINITY
            const natural = await img.evaluate((el: HTMLImageElement) => {
              if (!el.complete || el.naturalWidth <= 0 || el.naturalHeight <= 0) return null
              return { nw: el.naturalWidth, nh: el.naturalHeight }
            })
            if (!natural) return Number.POSITIVE_INFINITY
            const renderedRatio = box.width / box.height
            const naturalRatio = natural.nw / natural.nh
            return Math.abs(renderedRatio - naturalRatio) / naturalRatio
          },
          {
            timeout: 10000,
            message: `La imagen de "${slug ?? i}" debe cargar completa y mantener proporción natural ±3 %`,
          },
        )
        .toBeLessThanOrEqual(0.03)
    }
  })

  test('[4.3] alterna entre vista Mosaico y Lista en desktop y cada fila muestra título, colección y precio desde', async ({
    page,
  }) => {
    test.skip(test.info().project.name !== 'desktop', 'Vista Mosaico/Lista solo aplica en desktop')

    await gotoHome(page)

    const archive = page.getByTestId('archive')
    await archive.scrollIntoViewIfNeeded()

    const mosaicBtn = archive.getByRole('button', { name: /mosaico/i })
    const listBtn = archive.getByRole('button', { name: /lista/i })
    await expect(mosaicBtn).toBeVisible()
    await expect(listBtn).toBeVisible()

    const tiles = archive.getByTestId('artwork-tile')
    const rows = archive.getByTestId('artwork-row')

    await expect(tiles).toHaveCount(COLLECTION_COUNTS.all)

    await listBtn.click()
    await expect(rows).toHaveCount(COLLECTION_COUNTS.all)
    await expect(tiles.first()).toBeHidden()

    const collectionPattern = /lunas de miami|plumaje|ciudad nocturna|horizontes/i
    const totalRows = await rows.count()
    for (let i = 0; i < totalRows; i++) {
      const row = rows.nth(i)
      await expect(row).toBeVisible()

      const slug = await row.getAttribute('data-slug')
      expect(slug, `La fila ${i} debe tener data-slug`).toBeTruthy()

      const priceFrom = row.getByTestId('price-from')
      await expect(priceFrom).toBeVisible()
      const priceText = (await priceFrom.innerText()).trim()
      expect(priceText).toMatch(/\$[\d,]+/)

      const rowText = (await row.innerText()).trim()
      expect(rowText).toMatch(collectionPattern)

      const remainingTitle = rowText
        .replace(priceText, '')
        .replace(collectionPattern, '')
        .trim()
      expect(remainingTitle.length, `La fila ${slug} debe mostrar un título`).toBeGreaterThan(0)
    }

    for (const art of Object.values(ARTWORKS)) {
      const row = archive.locator(`[data-testid="artwork-row"][data-slug="${art.slug}"]`)
      await expect(row).toBeVisible()
      await expect(row).toContainText(art.title)
      await expect(row).toContainText(COLLECTION_LABELS[art.collection])
      await expect(row.getByTestId('price-from')).toContainText(/\$[\d,]+/)
    }

    await mosaicBtn.click()
    await expect(tiles).toHaveCount(COLLECTION_COUNTS.all)
    await expect(tiles.first()).toBeVisible()
    await expect(rows.first()).toBeHidden()
  })

  test('[4.4] el precio desde de vista Lista coincide con el total mínimo del configurador y la fórmula de 6.3', async ({
    page,
  }) => {
    test.skip(test.info().project.name !== 'desktop', 'Vista Lista solo está disponible en desktop')

    await gotoHome(page)

    const archive = page.getByTestId('archive')
    await archive.scrollIntoViewIfNeeded()

    const listBtn = archive.getByRole('button', { name: /lista/i })
    const mosaicBtn = archive.getByRole('button', { name: /mosaico/i })
    await listBtn.click()
    await expect(archive.getByTestId('artwork-row')).toHaveCount(COLLECTION_COUNTS.all)

    const listPrices = new Map<string, number>()
    for (const art of Object.values(ARTWORKS)) {
      const row = archive.locator(`[data-testid="artwork-row"][data-slug="${art.slug}"]`)
      await row.scrollIntoViewIfNeeded()
      const priceFrom = row.getByTestId('price-from')
      await expect(priceFrom).toBeVisible()

      const priceText = (await priceFrom.innerText()).trim()
      const expectedMin = Math.round(
        art.basePrice * FORMAT_MULTIPLIERS.Classic * (1 + MATERIAL_SURCHARGES.Metal) * 1,
      )
      expect(priceText).toContain(formatUsd(expectedMin))
      listPrices.set(art.slug, extractUsdAmount(priceText))
    }

    await mosaicBtn.click()
    await expect(archive.getByTestId('artwork-tile')).toHaveCount(COLLECTION_COUNTS.all)

    for (const art of Object.values(ARTWORKS)) {
      const viewer = await openArtwork(page, art.slug)
      const configurator = viewer.getByTestId('configurator')
      await expect(configurator).toBeVisible()

      const metalRadio = configurator
        .getByTestId('material-group')
        .getByRole('radio', { name: /ChromaLuxe.*Metal/i })
      const acrylicRadio = configurator
        .getByTestId('material-group')
        .getByRole('radio', { name: /TruLife.*Acrylic/i })

      const classicRadio = configurator.getByTestId('size-group').getByRole('radio', { name: /Classic/i })
      const statementRadio = configurator
        .getByTestId('size-group')
        .getByRole('radio', { name: /Statement/i })
      const collectorRadio = configurator
        .getByTestId('size-group')
        .getByRole('radio', { name: /Collector/i })

      await metalRadio.click()
      await expect(metalRadio).toBeChecked()
      await classicRadio.click()
      await expect(classicRadio).toBeChecked()

      const qtyValue = configurator.getByTestId('quantity-value')
      await expect
        .poll(() =>
          qtyValue.evaluate((el) => (el instanceof HTMLInputElement ? el.value : el.textContent ?? '').trim()),
        )
        .toBe('1')
      await expect(configurator.getByTestId('quantity-decrease')).toBeDisabled()

      const expectedMin = Math.round(
        art.basePrice * FORMAT_MULTIPLIERS.Classic * (1 + MATERIAL_SURCHARGES.Metal) * 1,
      )
      const priceTotal = configurator.getByTestId('price-total')
      await expect(priceTotal).toHaveText(formatUsd(expectedMin))

      const configuratorMinAmount = extractUsdAmount(await priceTotal.innerText())
      expect(listPrices.get(art.slug)).toBe(configuratorMinAmount)

      if (art.slug === ARTWORKS.landscape.slug) {
        await acrylicRadio.click()
        await expect(priceTotal).toHaveText(
          formatUsd(art.basePrice * FORMAT_MULTIPLIERS.Classic * (1 + MATERIAL_SURCHARGES.Acrylic)),
        )

        await metalRadio.click()
        await statementRadio.click()
        await expect(priceTotal).toHaveText(
          formatUsd(art.basePrice * FORMAT_MULTIPLIERS.Statement * (1 + MATERIAL_SURCHARGES.Metal)),
        )

        await collectorRadio.click()
        await expect(priceTotal).toHaveText(
          formatUsd(art.basePrice * FORMAT_MULTIPLIERS.Collector * (1 + MATERIAL_SURCHARGES.Metal)),
        )
      }

      await page.keyboard.press('Escape')
      await expect(viewer).toBeHidden()
    }
  })

  test('[4.5] abrir una obra con clic desde Mosaico abre el visor de esa misma obra', async ({
    page,
  }) => {
    await gotoHome(page)

    const archive = page.getByTestId('archive')
    await archive.scrollIntoViewIfNeeded()

    const tile = archive.locator(`[data-testid="artwork-tile"][data-slug="${ARTWORKS.portrait.slug}"]`)
    await tile.scrollIntoViewIfNeeded()
    await expect(tile).toBeVisible()
    await tile.click()

    const viewer = page.getByTestId('artwork-viewer')
    await expect(viewer).toBeVisible()
    await expect(viewer).toHaveAttribute('role', 'dialog')
    await expect(viewer.getByTestId('viewer-title')).toHaveText(ARTWORKS.portrait.title)

    const viewerImg = viewer.getByTestId('viewer-image')
    await expect(viewerImg).toBeVisible()
    await expect
      .poll(() =>
        viewerImg.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0 && el.naturalHeight > 0),
      )
      .toBe(true)
  })

  test('[4.5] abrir una obra con Enter desde teclado abre el visor de esa misma obra', async ({
    page,
  }) => {
    await gotoHome(page)

    const archive = page.getByTestId('archive')
    await archive.scrollIntoViewIfNeeded()

    const lunasFilter = archive.locator('[data-testid="archive-filter"][data-collection="lunas"]')
    await lunasFilter.click()
    await expect(lunasFilter).toHaveAttribute('aria-pressed', 'true')
    await expect(archive.getByTestId('artwork-tile')).toHaveCount(COLLECTION_COUNTS.lunas)

    let reachedTarget = false
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press('Tab')
      const activeSlug = await page.evaluate(() => {
        const tile = document.activeElement?.closest('[data-testid="artwork-tile"]')
        return tile?.getAttribute('data-slug') ?? null
      })
      if (activeSlug === ARTWORKS.moon.slug) {
        reachedTarget = true
        break
      }
    }
    expect(reachedTarget, `No se alcanzó con Tab la obra "${ARTWORKS.moon.slug}"`).toBe(true)

    await page.keyboard.press('Enter')

    const viewer = page.getByTestId('artwork-viewer')
    await expect(viewer).toBeVisible()
    await expect(viewer).toHaveAttribute('role', 'dialog')
    await expect(viewer.getByTestId('viewer-title')).toHaveText(ARTWORKS.moon.title)
  })

  test('[4.5] abrir una obra con clic desde vista Lista en desktop abre el visor de esa misma obra', async ({
    page,
  }) => {
    test.skip(test.info().project.name !== 'desktop', 'Vista Lista solo está disponible en desktop')

    await gotoHome(page)

    const archive = page.getByTestId('archive')
    await archive.scrollIntoViewIfNeeded()

    await archive.getByRole('button', { name: /lista/i }).click()
    const row = archive.locator(`[data-testid="artwork-row"][data-slug="${ARTWORKS.castle.slug}"]`)
    await row.scrollIntoViewIfNeeded()
    await expect(row).toBeVisible()
    await row.click()

    const viewer = page.getByTestId('artwork-viewer')
    await expect(viewer).toBeVisible()
    await expect(viewer).toHaveAttribute('role', 'dialog')
    await expect(viewer.getByTestId('viewer-title')).toHaveText(ARTWORKS.castle.title)
  })
})
