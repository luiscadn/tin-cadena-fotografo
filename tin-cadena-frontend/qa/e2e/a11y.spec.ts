import { test, expect, gotoHome, openArtwork, ARTWORKS } from './fixtures'
import AxeBuilder from '@axe-core/playwright'

async function isFocusIndicatorVisible(locator: {
  evaluate: (fn: (el: HTMLElement) => boolean) => Promise<boolean>
}): Promise<boolean> {
  return await locator.evaluate((el: HTMLElement) => {
    const style = window.getComputedStyle(el)
    const hasOutline =
      style.outlineStyle !== 'none' &&
      style.outlineStyle !== 'hidden' &&
      parseFloat(style.outlineWidth) > 0 &&
      style.outlineColor !== 'transparent' &&
      style.outlineColor !== 'rgba(0, 0, 0, 0)'
    const hasBoxShadow = style.boxShadow !== 'none' && style.boxShadow !== ''

    const beforeStyle = window.getComputedStyle(el, '::before')
    const afterStyle = window.getComputedStyle(el, '::after')
    const pseudoOutline =
      (beforeStyle.outlineStyle !== 'none' &&
        beforeStyle.outlineStyle !== 'hidden' &&
        parseFloat(beforeStyle.outlineWidth) > 0) ||
      (afterStyle.outlineStyle !== 'none' &&
        afterStyle.outlineStyle !== 'hidden' &&
        parseFloat(afterStyle.outlineWidth) > 0)
    const pseudoBoxShadow =
      (beforeStyle.boxShadow !== 'none' && beforeStyle.boxShadow !== '') ||
      (afterStyle.boxShadow !== 'none' && afterStyle.boxShadow !== '')

    return hasOutline || hasBoxShadow || pseudoOutline || pseudoBoxShadow
  })
}

test('[9.5] Análisis axe sin violaciones critical ni serious en la página principal', async ({ page }) => {
  await gotoHome(page)
  const results = await new AxeBuilder({ page }).analyze()
  const violations = results.violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious'
  )
  expect(violations).toEqual([])
})

test('[9.5] Análisis axe sin violaciones critical ni serious con el menú abierto', async ({ page }) => {
  await gotoHome(page)
  const menuToggle = page.getByTestId('menu-toggle')
  await menuToggle.click()
  await expect(menuToggle).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByTestId('site-menu')).toBeVisible()

  const results = await new AxeBuilder({ page }).analyze()
  const violations = results.violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious'
  )
  expect(violations).toEqual([])
})

test('[9.5] Análisis axe sin violaciones critical ni serious con el visor abierto', async ({ page }) => {
  await gotoHome(page)
  const viewer = await openArtwork(page, ARTWORKS.landscape.slug)
  await expect(viewer).toBeVisible()

  const results = await new AxeBuilder({ page }).analyze()
  const violations = results.violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious'
  )
  expect(violations).toEqual([])
})

test('[9.6] El botón de menú en la barra de navegación es alcanzable con Tab y muestra un indicador de foco visible', async ({ page }) => {
  await gotoHome(page)
  const menuToggle = page.getByTestId('menu-toggle')
  await expect(menuToggle).toBeVisible()

  let reached = false
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press('Tab')
    const isFocused = await menuToggle.evaluate((el) => el === document.activeElement)
    if (isFocused) {
      reached = true
      break
    }
  }
  expect(reached, 'El botón de menú debe ser alcanzable mediante navegación con Tab').toBe(true)

  const focusVisible = await isFocusIndicatorVisible(menuToggle)
  expect(focusVisible, 'El botón de menú enfocado debe mostrar un indicador de foco visible').toBe(true)
})

test('[9.6] Los filtros del archivo son alcanzables con Tab y muestran un indicador de foco visible', async ({ page }) => {
  await gotoHome(page)
  const archive = page.getByTestId('archive')
  await archive.scrollIntoViewIfNeeded()
  await expect(archive).toBeVisible()

  const filters = page.locator('[data-testid="archive-filter"]')
  const firstFilter = filters.first()
  await expect(firstFilter).toBeVisible()

  await firstFilter.focus()
  await expect(firstFilter).toBeFocused()

  const firstFocusVisible = await isFocusIndicatorVisible(firstFilter)
  expect(firstFocusVisible, 'El filtro del archivo debe mostrar un indicador de foco visible al ser enfocado').toBe(true)

  await page.keyboard.press('Tab')
  const secondFilter = filters.nth(1)
  await expect(secondFilter).toBeFocused()

  const secondFocusVisible = await isFocusIndicatorVisible(secondFilter)
  expect(secondFocusVisible, 'El siguiente filtro alcanzado con Tab debe mostrar un indicador de foco visible').toBe(true)
})

test('[9.6] Las obras del archivo son alcanzables con Tab y muestran un indicador de foco visible', async ({ page }) => {
  await gotoHome(page)
  const archive = page.getByTestId('archive')
  await archive.scrollIntoViewIfNeeded()

  const tile = page.locator(`[data-testid="artwork-tile"][data-slug="${ARTWORKS.landscape.slug}"]`)
  await tile.scrollIntoViewIfNeeded()
  await expect(tile).toBeVisible()

  await tile.focus()
  await expect(tile).toBeFocused()

  const tileFocusVisible = await isFocusIndicatorVisible(tile)
  expect(tileFocusVisible, 'La obra del archivo debe mostrar un indicador de foco visible al recibir foco').toBe(true)
})

test('[9.6] Navegación secuencial con Tab por la página principal muestra foco visible en cada control enfocado', async ({ page }) => {
  await gotoHome(page)

  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('Tab')
    const focusedInfo = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null
      if (!el || el === document.body) return null
      const style = window.getComputedStyle(el)
      const outlineVisible =
        style.outlineStyle !== 'none' &&
        style.outlineStyle !== 'hidden' &&
        parseFloat(style.outlineWidth) > 0 &&
        style.outlineColor !== 'transparent' &&
        style.outlineColor !== 'rgba(0, 0, 0, 0)'
      const boxShadowVisible = style.boxShadow !== 'none' && style.boxShadow !== ''
      const beforeStyle = window.getComputedStyle(el, '::before')
      const afterStyle = window.getComputedStyle(el, '::after')
      const pseudoOutline =
        (beforeStyle.outlineStyle !== 'none' && parseFloat(beforeStyle.outlineWidth) > 0) ||
        (afterStyle.outlineStyle !== 'none' && parseFloat(afterStyle.outlineWidth) > 0)
      const pseudoBoxShadow =
        (beforeStyle.boxShadow !== 'none' && beforeStyle.boxShadow !== '') ||
        (afterStyle.boxShadow !== 'none' && afterStyle.boxShadow !== '')

      return {
        tag: el.tagName.toLowerCase(),
        hasVisibleFocus: outlineVisible || boxShadowVisible || pseudoOutline || pseudoBoxShadow,
      }
    })

    expect(focusedInfo, `La pulsación Tab #${i + 1} debe situar el foco en un control interactivo`).not.toBeNull()
    expect(
      focusedInfo!.hasVisibleFocus,
      `El control enfocado (${focusedInfo!.tag}) en la pulsación #${i + 1} debe mostrar un indicador de foco visible`
    ).toBe(true)
  }
})

test('[2.3] Con el menú cerrado sus enlaces no son alcanzables con el teclado', async ({ page }) => {
  await gotoHome(page)
  const menuToggle = page.getByTestId('menu-toggle')
  await expect(menuToggle).toHaveAttribute('aria-expanded', 'false')

  const siteMenu = page.getByTestId('site-menu')
  await expect(siteMenu).toBeHidden()

  const areMenuLinksReachable = await page.evaluate(() => {
    const menu = document.querySelector('[data-testid="site-menu"]')
    if (!menu) return false
    if ((menu as HTMLElement).inert) return false
    const style = window.getComputedStyle(menu)
    if (style.display === 'none' || style.visibility === 'hidden') return false

    const focusable = menu.querySelectorAll('a, button, [tabindex]')
    for (const el of Array.from(focusable)) {
      const elStyle = window.getComputedStyle(el)
      if (
        elStyle.display !== 'none' &&
        elStyle.visibility !== 'hidden' &&
        (el as HTMLElement).tabIndex >= 0
      ) {
        return true
      }
    }
    return false
  })
  expect(areMenuLinksReachable, 'Los enlaces del menú no deben ser alcanzables con teclado mientras el menú está cerrado').toBe(false)
})

test('[2.3] Con el menú abierto sus enlaces son alcanzables con el teclado y Escape lo cierra', async ({ page }) => {
  await gotoHome(page)
  const menuToggle = page.getByTestId('menu-toggle')
  await menuToggle.click()
  await expect(menuToggle).toHaveAttribute('aria-expanded', 'true')

  const siteMenu = page.getByTestId('site-menu')
  await expect(siteMenu).toBeVisible()

  const linksAreReachable = await siteMenu.evaluate((menu) => {
    if ((menu as HTMLElement).inert) return false
    const style = window.getComputedStyle(menu)
    if (style.display === 'none' || style.visibility === 'hidden') return false

    const links = Array.from(menu.querySelectorAll('a'))
    if (links.length === 0) return false
    return links.some((a) => {
      const s = window.getComputedStyle(a)
      return s.display !== 'none' && s.visibility !== 'hidden' && (a as HTMLElement).tabIndex >= 0
    })
  })
  expect(linksAreReachable, 'Los enlaces del menú deben ser alcanzables con teclado cuando está abierto').toBe(true)

  await page.keyboard.press('Tab')
  const focusInMenu = await siteMenu.evaluate((menu) => menu.contains(document.activeElement))
  expect(focusInMenu, 'El foco debe entrar al menú abierto al navegar con Tab').toBe(true)

  await page.keyboard.press('Escape')
  await expect(menuToggle).toHaveAttribute('aria-expanded', 'false')
  await expect(siteMenu).toBeHidden()

  const areReachableAfterEscape = await page.evaluate(() => {
    const menu = document.querySelector('[data-testid="site-menu"]')
    if (!menu) return false
    if ((menu as HTMLElement).inert) return false
    const style = window.getComputedStyle(menu)
    return style.display !== 'none' && style.visibility !== 'hidden'
  })
  expect(areReachableAfterEscape, 'El menú debe quedar cerrado e inalcanzable tras presionar Escape').toBe(false)
})

test('[5.5] El foco del teclado queda atrapado dentro del visor al navegar hacia adelante con Tab', async ({ page }) => {
  await gotoHome(page)
  const viewer = await openArtwork(page, ARTWORKS.landscape.slug)
  await expect(viewer).toBeVisible()
  await expect(viewer).toHaveAttribute('role', 'dialog')
  await expect(viewer).toHaveAttribute('aria-modal', 'true')

  for (let i = 0; i < 15; i++) {
    await page.keyboard.press('Tab')
    const isFocusTrapped = await viewer.evaluate((dialog) => dialog.contains(document.activeElement))
    expect(
      isFocusTrapped,
      `El foco escapó fuera del visor en la pulsación hacia adelante Tab #${i + 1}`
    ).toBe(true)
  }
})

test('[5.5] El foco del teclado queda atrapado dentro del visor al navegar hacia atrás con Shift+Tab', async ({ page }) => {
  await gotoHome(page)
  const viewer = await openArtwork(page, ARTWORKS.landscape.slug)
  await expect(viewer).toBeVisible()
  await expect(viewer).toHaveAttribute('role', 'dialog')
  await expect(viewer).toHaveAttribute('aria-modal', 'true')

  for (let i = 0; i < 15; i++) {
    await page.keyboard.press('Shift+Tab')
    const isFocusTrapped = await viewer.evaluate((dialog) => dialog.contains(document.activeElement))
    expect(
      isFocusTrapped,
      `El foco escapó fuera del visor en la pulsación hacia atrás Shift+Tab #${i + 1}`
    ).toBe(true)
  }
})

test('[5.5] Los controles de la página de fondo no reciben foco mientras el visor está abierto', async ({ page }) => {
  await gotoHome(page)
  const viewer = await openArtwork(page, ARTWORKS.landscape.slug)
  await expect(viewer).toBeVisible()

  const menuToggle = page.getByTestId('menu-toggle')

  for (let i = 0; i < 10; i++) {
    await page.keyboard.press('Tab')
    const isMenuFocused = await menuToggle.evaluate((el) => el === document.activeElement)
    expect(isMenuFocused, 'El botón de menú de fondo no debe recibir foco mientras el visor está abierto').toBe(false)
  }
})
