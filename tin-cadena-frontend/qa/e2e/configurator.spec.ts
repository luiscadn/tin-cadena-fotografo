import { test, expect, gotoHome, openArtwork, ARTWORKS } from './fixtures'

type Page = Parameters<typeof gotoHome>[0]
type Locator = Awaited<ReturnType<typeof openArtwork>>

const REFERENCE_VIEWPORTS = [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'tablet', width: 1024, height: 768 },
  { name: 'laptop', width: 1280, height: 800 },
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'wide', width: 1920, height: 1080 },
] as const

const MATERIAL_SURCHARGES = [
  { name: 'TruLife® Acrylic', pattern: /TruLife®?\s*Acrylic/i, multiplier: 1.2 },
  { name: 'ChromaLuxe® Metal', pattern: /ChromaLuxe®?\s*Metal/i, multiplier: 1.1 },
] as const

const FORMAT_MULTIPLIERS = [
  { name: 'Classic', pattern: /Classic/i, multiplier: 1 },
  { name: 'Statement', pattern: /Statement/i, multiplier: 1.5 },
  { name: 'Collector', pattern: /Collector/i, multiplier: 2 },
] as const

const PALETTE_RGB: ReadonlyArray<readonly [number, number, number]> = [
  [15, 14, 12],
  [244, 239, 228],
  [22, 20, 17],
  [224, 99, 58],
  [164, 156, 142],
  [201, 194, 180],
  [125, 117, 105],
]

async function openConfigurator(page: Page, slug: string = ARTWORKS.landscape.slug): Promise<Locator> {
  await gotoHome(page)
  await openArtwork(page, slug)
  const viewport = page.viewportSize()
  if (viewport && viewport.width < 1024) {
    const openPurchase = page.getByTestId('purchase-open')
    await expect(openPurchase).toBeVisible()
    await openPurchase.click()
  }
  await expect(page.getByTestId('purchase-panel')).toBeVisible()
  const configurator = page.getByTestId('configurator')
  await expect(configurator).toBeVisible()
  return configurator
}

function formatUsd(amount: number): string {
  const hasCents = Math.round(amount * 100) % 100 !== 0
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(amount)
}

async function countCheckedRadios(group: Locator): Promise<number> {
  return group.getByRole('radio').evaluateAll((els) =>
    els.filter((el) =>
      el instanceof HTMLInputElement ? el.checked : el.getAttribute('aria-checked') === 'true',
    ).length,
  )
}

test('[6.1] Material tiene dos opciones (TruLife Acrylic y ChromaLuxe Metal) como radiogroup accesible con flechas', async ({
  page,
}) => {
  const configurator = await openConfigurator(page)
  const materialGroup = configurator.getByTestId('material-group')
  await expect(materialGroup).toBeVisible()
  await expect(materialGroup).toHaveRole('radiogroup')

  const radios = materialGroup.getByRole('radio')
  await expect(radios).toHaveCount(2)

  const acrylic = materialGroup.getByRole('radio', { name: /TruLife®?\s*Acrylic/i })
  const metal = materialGroup.getByRole('radio', { name: /ChromaLuxe®?\s*Metal/i })
  await expect(acrylic).toBeVisible()
  await expect(metal).toBeVisible()

  await expect.poll(() => countCheckedRadios(materialGroup)).toBe(1)

  const first = radios.nth(0)
  const second = radios.nth(1)

  await second.click()
  await expect(second).toBeChecked()
  await expect(first).not.toBeChecked()

  await first.click()
  await expect(first).toBeChecked()
  await expect(second).not.toBeChecked()

  await first.focus()
  await page.keyboard.press('ArrowRight')
  await expect(second).toBeChecked()
  await expect(first).not.toBeChecked()

  await page.keyboard.press('ArrowLeft')
  await expect(first).toBeChecked()
  await expect(second).not.toBeChecked()
})

test('[6.2] Formato tiene tres opciones (Classic, Statement y Collector) como radiogroup accesible con medidas', async ({
  page,
}) => {
  const configurator = await openConfigurator(page)
  const sizeGroup = configurator.getByTestId('size-group')
  await expect(sizeGroup).toBeVisible()
  await expect(sizeGroup).toHaveRole('radiogroup')

  const radios = sizeGroup.getByRole('radio')
  await expect(radios).toHaveCount(3)

  const classic = sizeGroup.getByRole('radio', { name: /Classic/i })
  const statement = sizeGroup.getByRole('radio', { name: /Statement/i })
  const collector = sizeGroup.getByRole('radio', { name: /Collector/i })

  for (const option of [classic, statement, collector]) {
    await expect(option).toBeVisible()
    const optionText = await option.evaluate((el) => {
      if (el instanceof HTMLInputElement && el.labels?.length) {
        return Array.from(el.labels)
          .map((label) => label.textContent ?? '')
          .join(' ')
      }
      return el.textContent ?? ''
    })
    expect(optionText).toMatch(/\d+(?:[.,]\d+)?\s*(?:["″”']|in|cm|mm|pulg)?\s*[×x]\s*\d+(?:[.,]\d+)?/i)
  }

  await expect.poll(() => countCheckedRadios(sizeGroup)).toBe(1)

  await collector.click()
  await expect(collector).toBeChecked()
  await expect(classic).not.toBeChecked()
  await expect(statement).not.toBeChecked()

  await classic.click()
  await expect(classic).toBeChecked()
  await expect(statement).not.toBeChecked()
  await expect(collector).not.toBeChecked()

  const first = radios.nth(0)
  const second = radios.nth(1)
  const third = radios.nth(2)

  await first.click()
  await first.focus()
  await page.keyboard.press('ArrowRight')
  await expect(second).toBeChecked()
  await page.keyboard.press('ArrowRight')
  await expect(third).toBeChecked()
  await page.keyboard.press('ArrowLeft')
  await expect(second).toBeChecked()
})

test('[6.3] Precio total calcula formato, recargo de material y cantidad en formato USD al instante', async ({
  page,
}) => {
  const artwork = ARTWORKS.landscape
  const configurator = await openConfigurator(page, artwork.slug)
  const materialGroup = configurator.getByTestId('material-group')
  const sizeGroup = configurator.getByTestId('size-group')
  const priceTotal = configurator.getByTestId('price-total')
  const increaseBtn = configurator.getByTestId('quantity-increase')

  await expect(priceTotal).toBeVisible()

  for (const format of FORMAT_MULTIPLIERS) {
    await sizeGroup.getByRole('radio', { name: format.pattern }).click()
    for (const material of MATERIAL_SURCHARGES) {
      await materialGroup.getByRole('radio', { name: material.pattern }).click()
      const expected = formatUsd(artwork.basePrice * format.multiplier * material.multiplier)
      await expect(priceTotal).toHaveText(expected)
    }
  }

  await sizeGroup.getByRole('radio', { name: /Collector/i }).click()
  await materialGroup.getByRole('radio', { name: /TruLife®?\s*Acrylic/i }).click()
  await increaseBtn.click()
  await expect(configurator.getByTestId('quantity-value')).toHaveText('2')
  await expect(priceTotal).toHaveText(formatUsd(artwork.basePrice * 2 * 1.2 * 2))

  await increaseBtn.click()
  await expect(configurator.getByTestId('quantity-value')).toHaveText('3')
  await expect(priceTotal).toHaveText(formatUsd(artwork.basePrice * 2 * 1.2 * 3))
})

test('[6.3] Precio total usa el precio base propio de cada obra', async ({ page }) => {
  const artwork = ARTWORKS.moon
  const configurator = await openConfigurator(page, artwork.slug)
  const materialGroup = configurator.getByTestId('material-group')
  const sizeGroup = configurator.getByTestId('size-group')
  const priceTotal = configurator.getByTestId('price-total')

  await sizeGroup.getByRole('radio', { name: /Statement/i }).click()
  await materialGroup.getByRole('radio', { name: /ChromaLuxe®?\s*Metal/i }).click()
  await expect(priceTotal).toHaveText(formatUsd(artwork.basePrice * 1.5 * 1.1))
})

test('[6.4] Cantidad entre 1 y 10 con botones − y + deshabilitados en los límites', async ({ page }) => {
  const configurator = await openConfigurator(page)
  const qtyValue = configurator.getByTestId('quantity-value')
  const decreaseBtn = configurator.getByTestId('quantity-decrease')
  const increaseBtn = configurator.getByTestId('quantity-increase')

  await expect(qtyValue).toHaveText('1')
  await expect(decreaseBtn).toBeDisabled()
  await expect(increaseBtn).toBeEnabled()

  for (let expectedQty = 2; expectedQty <= 10; expectedQty += 1) {
    await increaseBtn.click()
    await expect(qtyValue).toHaveText(String(expectedQty))
    await expect(decreaseBtn).toBeEnabled()
  }

  await expect(increaseBtn).toBeDisabled()

  for (let expectedQty = 9; expectedQty >= 1; expectedQty -= 1) {
    await decreaseBtn.click()
    await expect(qtyValue).toHaveText(String(expectedQty))
  }

  await expect(decreaseBtn).toBeDisabled()
  await expect(increaseBtn).toBeEnabled()
})

test('[6.5] Añadir a la colección incrementa el contador de la bolsa y muestra confirmación', async ({
  page,
}) => {
  const configurator = await openConfigurator(page)
  const cartCount = page.getByTestId('cart-count')
  const increaseBtn = configurator.getByTestId('quantity-increase')
  const addToCartBtn = configurator.getByTestId('add-to-cart')

  const initialCount = Number.parseInt(((await cartCount.textContent()) ?? '0').trim(), 10)
  expect(Number.isNaN(initialCount)).toBe(false)

  await increaseBtn.click()
  await increaseBtn.click()
  await expect(configurator.getByTestId('quantity-value')).toHaveText('3')

  const statusBefore = await page
    .locator('[role="status"], [role="alert"]')
    .evaluateAll((els) =>
      els
        .filter((el) => {
          const style = window.getComputedStyle(el)
          const rect = el.getBoundingClientRect()
          return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0
        })
        .map((el) => (el.textContent ?? '').trim()),
    )

  await expect(addToCartBtn).toBeVisible()
  await addToCartBtn.click()

  await expect(cartCount).toHaveText(String(initialCount + 3))

  const confirmationText = page
    .getByText(/añadid[ao]|agregad[ao]|en (?:la|tu) (?:bolsa|colección)|confirmad[ao]/i)
    .first()

  await expect
    .poll(async () => {
      if (await confirmationText.isVisible()) return true
      const statusNow = await page
        .locator('[role="status"], [role="alert"]')
        .evaluateAll((els) =>
          els
            .filter((el) => {
              const style = window.getComputedStyle(el)
              const rect = el.getBoundingClientRect()
              return (
                style.display !== 'none' &&
                style.visibility !== 'hidden' &&
                rect.width > 0 &&
                rect.height > 0
              )
            })
            .map((el) => (el.textContent ?? '').trim())
            .filter((text) => text.length > 0),
        )
      return statusNow.some((text, idx) => text !== statusBefore[idx])
    })
    .toBe(true)
})

test('[6.6] Ningún texto del configurador se desborda ni se corta en los cinco viewports de referencia', async ({
  page,
}) => {
  for (const vp of REFERENCE_VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height })
    const configurator = await openConfigurator(page, ARTWORKS.moon.slug)
    await configurator.getByTestId('size-group').getByRole('radio', { name: /Collector/i }).click()
    await configurator
      .getByTestId('material-group')
      .getByRole('radio', { name: /TruLife®?\s*Acrylic/i })
      .click()

    const violations = await configurator.evaluate((root) => {
      const issues: string[] = []
      if (root.scrollWidth > root.clientWidth + 1) {
        issues.push(`configurator scrollWidth=${root.scrollWidth} > clientWidth+1=${root.clientWidth + 1}`)
      }

      const rootRect = root.getBoundingClientRect()
      const descendants = Array.from(root.querySelectorAll('*'))

      for (const el of descendants) {
        if (!(el instanceof HTMLElement)) continue
        const style = window.getComputedStyle(el)
        if (style.display === 'none' || style.visibility === 'hidden') continue

        const text = (el.textContent ?? '').trim()
        if (!text) continue

        const rect = el.getBoundingClientRect()
        const isVisuallyHidden =
          rect.width <= 1 &&
          rect.height <= 1 &&
          (style.overflow === 'hidden' || style.clip !== 'auto' || style.clipPath !== 'none')
        if (isVisuallyHidden) continue

        const hasDirectText = Array.from(el.childNodes).some(
          (node) => node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim().length > 0,
        )
        const label = `${el.tagName.toLowerCase()}(${el.getAttribute('data-testid') ?? text.slice(0, 24)})`

        if (hasDirectText && (rect.width <= 0 || rect.height <= 0)) {
          issues.push(`${label} caja colapsada: ${rect.width}x${rect.height}`)
        }

        if (el.scrollWidth > el.clientWidth + 1) {
          issues.push(`${label} scrollWidth=${el.scrollWidth} > clientWidth+1=${el.clientWidth + 1}`)
        }

        if (
          rect.left < rootRect.left - 1 ||
          rect.right > rootRect.right + 1 ||
          rect.top < rootRect.top - 1 ||
          rect.bottom > rootRect.bottom + 1
        ) {
          issues.push(
            `${label} fuera del configurador: rect=[${rect.left.toFixed(1)},${rect.top.toFixed(1)},${rect.right.toFixed(1)},${rect.bottom.toFixed(1)}] vs root=[${rootRect.left.toFixed(1)},${rootRect.top.toFixed(1)},${rootRect.right.toFixed(1)},${rootRect.bottom.toFixed(1)}]`,
          )
        }
      }

      return issues
    })

    expect(violations, `Desbordamientos en viewport ${vp.name} (${vp.width}x${vp.height})`).toEqual([])
  }
})

test('[6.7] Configurador usa tipografías y colores de la paleta, con foco de teclado visible y de paleta', async ({
  page,
}) => {
  const configurator = await openConfigurator(page)

  // Incrementar cantidad a 2 para que el botón − también esté habilitado y sea alcanzable con Tab
  await configurator.getByTestId('quantity-increase').click()
  await expect(configurator.getByTestId('quantity-value')).toHaveText('2')

  const styleViolations = await configurator.evaluate((root, palette) => {
    const allowedFontRegex =
      /(cormorant(?:\s|_)*garamond|cormorant|hanken(?:\s|_)*grotesk|ibm(?:\s|_)*plex(?:\s|_)*mono|pinyon(?:\s|_)*script)/i
    const monoRegex = /ibm(?:\s|_)*plex(?:\s|_)*mono/i
    const cormorantRegex = /cormorant/i

    const parseRgba = (raw: string): { r: number; g: number; b: number; a: number } | null => {
      const m = raw.match(/rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)/i)
      if (!m) return null
      let a = 1
      if (m[4] !== undefined) {
        a = m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4])
      }
      return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a }
    }

    const isPaletteColor = (raw: string): boolean => {
      const parsed = parseRgba(raw)
      if (!parsed) return false
      if (parsed.a === 0) return true
      return palette.some(
        ([pr, pg, pb]) =>
          Math.abs(parsed.r - pr) <= 2 && Math.abs(parsed.g - pg) <= 2 && Math.abs(parsed.b - pb) <= 2,
      )
    }

    const issues: string[] = []
    const elements = [root, ...Array.from(root.querySelectorAll('*'))]

    for (const el of elements) {
      if (!(el instanceof HTMLElement)) continue
      const style = window.getComputedStyle(el)
      if (style.display === 'none' || style.visibility === 'hidden') continue

      const rect = el.getBoundingClientRect()
      const isVisuallyHidden =
        rect.width <= 1 &&
        rect.height <= 1 &&
        (style.overflow === 'hidden' || style.clip !== 'auto' || style.clipPath !== 'none')
      if (isVisuallyHidden) continue

      const text = (el.textContent ?? '').trim()
      const testId = el.getAttribute('data-testid')
      const label = `${el.tagName.toLowerCase()}(${testId ?? text.slice(0, 24)})`

      if (text.length > 0 && el !== root) {
        if (!allowedFontRegex.test(style.fontFamily)) {
          issues.push(`${label} fontFamily fuera de SPEC: "${style.fontFamily}"`)
        }
        if (/^H[1-6]$/.test(el.tagName) && !cormorantRegex.test(style.fontFamily)) {
          issues.push(`${label} título no usa Cormorant: "${style.fontFamily}"`)
        }
        if ((testId === 'price-total' || testId === 'quantity-value') && !monoRegex.test(style.fontFamily)) {
          issues.push(`${label} cifra no usa IBM Plex Mono: "${style.fontFamily}"`)
        }
        if (!isPaletteColor(style.color)) {
          issues.push(`${label} color fuera de paleta: "${style.color}"`)
        }
      }

      if (!isPaletteColor(style.backgroundColor)) {
        issues.push(`${label} backgroundColor fuera de paleta: "${style.backgroundColor}"`)
      }
    }

    return issues
  }, PALETTE_RGB)

  expect(styleViolations, 'Tipografía o colores fuera de SPEC en el configurador').toEqual([])

  // Navegar por los controles con teclado (Tab / Shift+Tab) para activar :focus-visible
  const firstMaterialRadio = configurator.getByTestId('material-group').getByRole('radio').first()
  await firstMaterialRadio.focus()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Shift+Tab')

  const focusIssues: string[] = []
  let focusedCount = 0

  for (let step = 0; step < 12; step += 1) {
    const check = await configurator.evaluate((root, palette) => {
      const active = document.activeElement
      if (!(active instanceof HTMLElement) || !root.contains(active)) {
        return { inside: false, label: '', issues: [] as string[] }
      }

      const parseRgba = (raw: string): { r: number; g: number; b: number; a: number } | null => {
        const m = raw.match(/rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)/i)
        if (!m) return null
        let a = 1
        if (m[4] !== undefined) {
          a = m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4])
        }
        return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a }
      }

      const isPaletteColor = (raw: string): boolean => {
        const parsed = parseRgba(raw)
        if (!parsed || parsed.a === 0) return false
        return palette.some(
          ([pr, pg, pb]) =>
            Math.abs(parsed.r - pr) <= 2 && Math.abs(parsed.g - pg) <= 2 && Math.abs(parsed.b - pb) <= 2,
        )
      }

      const candidates: HTMLElement[] = [active]
      if (active instanceof HTMLInputElement) {
        const labelEl = active.closest('label')
        if (labelEl) candidates.push(labelEl)
      }

      const issues: string[] = []
      let hasVisibleIndicator = false
      const label = `${active.tagName.toLowerCase()}(${active.getAttribute('data-testid') ?? (active.textContent ?? '').trim().slice(0, 24)})`

      for (const el of candidates) {
        const style = window.getComputedStyle(el)
        const outlineWidth = parseFloat(style.outlineWidth)
        if (style.outlineStyle !== 'none' && outlineWidth > 0) {
          if (style.outlineStyle === 'auto') {
            issues.push(`${label} usa outline-style: auto por defecto del navegador`)
          } else {
            const parsedOutline = parseRgba(style.outlineColor)
            if (parsedOutline && parsedOutline.a > 0) {
              hasVisibleIndicator = true
              if (!isPaletteColor(style.outlineColor)) {
                issues.push(`${label} outlineColor fuera de paleta: "${style.outlineColor}"`)
              }
            }
          }
        }

        if (style.boxShadow && style.boxShadow !== 'none') {
          const layers = style.boxShadow.split(/,(?![^(]*\))/)
          for (const layer of layers) {
            const colorMatch = layer.match(/rgba?\([^)]+\)/i)
            const hasNonZeroSize = /\b[1-9]\d*(?:\.\d+)?px\b/.test(layer) || /\b0\.\d+px\b/.test(layer)
            if (colorMatch && hasNonZeroSize) {
              const parsedShadow = parseRgba(colorMatch[0])
              if (parsedShadow && parsedShadow.a > 0) {
                hasVisibleIndicator = true
                if (!isPaletteColor(colorMatch[0])) {
                  issues.push(`${label} boxShadow de foco fuera de paleta: "${colorMatch[0]}"`)
                }
              }
            }
          }
        }
      }

      if (!hasVisibleIndicator) {
        issues.push(`${label} no muestra outline ni box-shadow visible al enfocar con teclado`)
      }

      return { inside: true, label, issues }
    }, PALETTE_RGB)

    if (!check.inside) break
    focusedCount += 1
    focusIssues.push(...check.issues)
    await page.keyboard.press('Tab')
  }

  expect(focusedCount).toBeGreaterThanOrEqual(4)
  expect(focusIssues, 'Indicadores de foco de teclado inválidos en el configurador').toEqual([])
})

test('[6.8] En mobile cada control táctil mide al menos 44 × 44 px', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'Requisito específico de mobile (390×844)')

  await gotoHome(page)
  await openArtwork(page, ARTWORKS.landscape.slug)

  const openPurchase = page.getByTestId('purchase-open')
  await expect(openPurchase).toBeVisible()
  const openBox = await openPurchase.boundingBox()
  expect(openBox, 'Botón Adquirir sin boundingBox').not.toBeNull()
  expect(openBox!.width).toBeGreaterThanOrEqual(44)
  expect(openBox!.height).toBeGreaterThanOrEqual(44)

  await openPurchase.click()
  const configurator = page.getByTestId('configurator')
  await expect(configurator).toBeVisible()

  const touchControls: Array<{ name: string; locator: Locator }> = []

  const materialRadios = configurator.getByTestId('material-group').getByRole('radio')
  const materialCount = await materialRadios.count()
  expect(materialCount).toBe(2)
  for (let i = 0; i < materialCount; i += 1) {
    touchControls.push({ name: `material-radio-${i}`, locator: materialRadios.nth(i) })
  }

  const sizeRadios = configurator.getByTestId('size-group').getByRole('radio')
  const sizeCount = await sizeRadios.count()
  expect(sizeCount).toBe(3)
  for (let i = 0; i < sizeCount; i += 1) {
    touchControls.push({ name: `size-radio-${i}`, locator: sizeRadios.nth(i) })
  }

  touchControls.push(
    { name: 'quantity-decrease', locator: configurator.getByTestId('quantity-decrease') },
    { name: 'quantity-increase', locator: configurator.getByTestId('quantity-increase') },
    { name: 'add-to-cart', locator: configurator.getByTestId('add-to-cart') },
  )

  for (const control of touchControls) {
    const box = await control.locator.evaluate((el) => {
      const target =
        el instanceof HTMLInputElement && el.labels?.length ? el.labels[0] : el
      const rect = target.getBoundingClientRect()
      return { width: rect.width, height: rect.height }
    })
    expect(box.width, `${control.name} ancho < 44px`).toBeGreaterThanOrEqual(44)
    expect(box.height, `${control.name} alto < 44px`).toBeGreaterThanOrEqual(44)
  }
})
