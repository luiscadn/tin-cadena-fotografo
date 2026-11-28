// qa/e2e/fixtures.ts — arnés compartido (bloqueado junto con las pruebas; ver qa/tests.lock)

import { test as base, expect, type Locator, type Page } from '@playwright/test'

export { expect }

export const ALLOWED_CONSOLE_ERRORS: RegExp[] = [
  /Permissions policy violation: unload/i,
  /WebSocket/i,
  /sockjs/i,
  /ERR_CONNECTION_REFUSED/i,
  /Network Error/i,
]

export const ARTWORKS = {
  landscape: { slug: 'azul-sobre-rosa', title: 'Azul sobre Rosa', collection: 'plumaje', basePrice: 1800 },
  portrait: { slug: 'el-carpintero', title: 'El Carpintero', collection: 'plumaje', basePrice: 1800 },
  moon: { slug: 'luna-roja-sobre-brickell', title: 'Luna Roja sobre Brickell', collection: 'lunas', basePrice: 2400 },
  castle: { slug: 'chateau-d-if', title: 'Château d’If', collection: 'horizontes', basePrice: 1900 },
} as const

export const COLLECTION_COUNTS = { lunas: 8, plumaje: 17, ciudad: 9, horizontes: 9, all: 43 } as const

export const test = base.extend<{ consoleGuard: void }>({
  consoleGuard: [
    async ({ page }, use) => {
      const problems: string[] = []
      page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
      page.on('console', (m) => {
        if (m.type() !== 'error') return
        const text = m.text()
        if (!ALLOWED_CONSOLE_ERRORS.some((r) => r.test(text))) problems.push(`console.error: ${text}`)
      })
      await use()
      expect(problems, 'errores de JavaScript/consola durante la prueba').toEqual([])
    },
    { auto: true },
  ],
})

export async function gotoHome(page: Page, opts: { intro?: boolean } = {}) {
  await page.goto('/')
  const intro = page.getByTestId('intro')
  if (opts.intro) {
    await expect(intro).toBeVisible()
    return
  }
  const skip = page.getByRole('button', { name: /saltar intro/i })
  if (await skip.isVisible().catch(() => false)) await skip.click()
  await expect(intro).toBeHidden({ timeout: 5000 })
  await expect(page.getByTestId('hero')).toBeVisible()
}

export async function openArtwork(page: Page, slug: string): Promise<Locator> {
  const archive = page.getByTestId('archive')
  await archive.scrollIntoViewIfNeeded()
  const all = page.locator('[data-testid="archive-filter"][data-collection="all"]')
  if ((await all.getAttribute('aria-pressed')) !== 'true') await all.click()
  const tile = page.locator(`[data-testid="artwork-tile"][data-slug="${slug}"]`)
  await tile.scrollIntoViewIfNeeded()
  await expect(tile).toBeVisible()
  await tile.click()
  const viewer = page.getByTestId('artwork-viewer')
  await expect(viewer).toBeVisible()
  return viewer
}
