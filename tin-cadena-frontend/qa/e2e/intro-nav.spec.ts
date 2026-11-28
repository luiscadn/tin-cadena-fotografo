import {
  test,
  expect,
  gotoHome,
  COLLECTION_COUNTS,
  ALLOWED_CONSOLE_ERRORS,
} from './fixtures'

test('[1.1] Primera visita muestra intro con texto y botón «Saltar intro» que desaparece en menos de 2,5 s dejando el contenido usable', async ({
  page,
}) => {
  await page.goto('/')

  const intro = page.getByTestId('intro')
  await expect(intro).toBeVisible()

  const skipButton = page.getByRole('button', { name: /saltar intro/i })
  await expect(skipButton).toBeVisible()

  const introText = (await intro.innerText()).replace(/saltar intro/i, '').trim()
  expect(introText.length).toBeGreaterThan(0)

  const startedAt = Date.now()
  await skipButton.click()
  await expect(intro).toBeHidden({ timeout: 2500 })
  expect(Date.now() - startedAt).toBeLessThan(2500)

  await expect(page.getByTestId('hero')).toBeVisible()

  const menuToggle = page.getByTestId('menu-toggle')
  await expect(menuToggle).toBeVisible()
  await menuToggle.click()
  await expect(menuToggle).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByTestId('site-menu')).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(page.getByTestId('site-menu')).toBeHidden()
})

test('[1.2] En una segunda carga dentro de la misma sesión la intro no vuelve a aparecer', async ({
  page,
}) => {
  await gotoHome(page)

  await page.reload()

  await expect(page.getByTestId('hero')).toBeVisible()
  await expect(page.getByTestId('site-nav')).toBeVisible()
  await expect(page.getByTestId('intro')).toBeHidden({ timeout: 500 })
})

test('[1.3] Con prefers-reduced-motion: reduce la intro no aparece y el contenido es visible sin animaciones bloqueantes', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')

  const intro = page.getByTestId('intro')
  const hero = page.getByTestId('hero')
  const siteNav = page.getByTestId('site-nav')

  await expect(hero).toBeVisible()
  await expect(siteNav).toBeVisible()
  await expect(intro).toBeHidden({ timeout: 500 })

  const heroStyles = await hero.evaluate((el) => {
    const style = window.getComputedStyle(el)
    return { opacity: Number.parseFloat(style.opacity), visibility: style.visibility }
  })
  expect(heroStyles.opacity).toBe(1)
  expect(heroStyles.visibility).toBe('visible')

  const archive = page.getByTestId('archive')
  await archive.scrollIntoViewIfNeeded()
  await expect(archive).toBeVisible()

  const menuToggle = page.getByTestId('menu-toggle')
  await menuToggle.click()
  await expect(page.getByTestId('site-menu')).toBeVisible()
})

test('[1.4] Mientras la intro está visible no se puede hacer scroll de la página', async ({
  page,
}) => {
  await gotoHome(page, { intro: true })

  const intro = page.getByTestId('intro')
  await expect(intro).toBeVisible()

  const initialScroll = await page.evaluate(() => ({
    y: window.scrollY,
    docTop: document.documentElement.scrollTop,
    bodyTop: document.body.scrollTop,
  }))
  expect(initialScroll.y).toBe(0)

  await page.mouse.wheel(0, 800)
  await page.keyboard.press('PageDown')
  await page.evaluate(() => window.scrollTo(0, 800))

  const afterScroll = await page.evaluate(() => ({
    y: window.scrollY,
    docTop: document.documentElement.scrollTop,
    bodyTop: document.body.scrollTop,
  }))
  expect(afterScroll).toEqual(initialScroll)
})

test('[1.5] No hay errores de JavaScript ni mensajes de consola prohibidos en las interacciones de entrada y navegación', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (err) => {
    errors.push(`pageerror: ${err.message}`)
  })
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return
    const text = msg.text()
    if (!ALLOWED_CONSOLE_ERRORS.some((pattern) => pattern.test(text))) {
      errors.push(`console.error: ${text}`)
    }
  })

  await page.goto('/')
  await expect(page.getByTestId('intro')).toBeVisible()
  await page.getByRole('button', { name: /saltar intro/i }).click()
  await expect(page.getByTestId('intro')).toBeHidden()

  const menuToggle = page.getByTestId('menu-toggle')
  const siteMenu = page.getByTestId('site-menu')

  await menuToggle.click()
  await expect(siteMenu).toBeVisible()

  await siteMenu
    .getByRole('link', { name: /plumaje/i })
    .or(siteMenu.getByRole('button', { name: /plumaje/i }))
    .click()
  await expect(siteMenu).toBeHidden()
  await expect(
    page.locator('[data-testid="archive-filter"][data-collection="plumaje"]'),
  ).toHaveAttribute('aria-pressed', 'true')

  await menuToggle.click()
  await expect(siteMenu).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(siteMenu).toBeHidden()

  await page.reload()
  await expect(page.getByTestId('hero')).toBeVisible()

  expect(errors).toEqual([])
})

test('[2.1] La barra superior siempre visible muestra botón de menú, marca «Tin Cadena», acceso y bolsa con contador entre paréntesis', async ({
  page,
}) => {
  await gotoHome(page)

  const siteNav = page.getByTestId('site-nav')
  await expect(siteNav).toBeVisible()

  await expect(siteNav.getByTestId('menu-toggle')).toBeVisible()
  await expect(siteNav.getByText(/tin cadena/i)).toBeVisible()
  await expect(siteNav.getByText(/ingresar/i)).toBeVisible()

  const cartCount = siteNav.getByTestId('cart-count')
  await expect(cartCount).toBeVisible()
  const countText = (await cartCount.innerText()).trim()
  expect(countText).toMatch(/^\d+$/)
  await expect(siteNav).toHaveText(new RegExp(`\\(\\s*${countText}\\s*\\)`))

  const viewport = page.viewportSize()!
  const initialBox = await siteNav.boundingBox()
  expect(initialBox).not.toBeNull()
  expect(initialBox!.y).toBeGreaterThanOrEqual(0)
  expect(initialBox!.height).toBeGreaterThan(0)
  expect(initialBox!.y + initialBox!.height).toBeLessThanOrEqual(viewport.height)

  await page.getByTestId('archive').scrollIntoViewIfNeeded()
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
  await expect(siteNav).toBeVisible()

  const archiveNavBox = await siteNav.boundingBox()
  expect(archiveNavBox).not.toBeNull()
  expect(Math.abs(archiveNavBox!.y - initialBox!.y)).toBeLessThanOrEqual(2)

  await page.locator('#contacto').scrollIntoViewIfNeeded()
  await expect(siteNav).toBeVisible()

  const contactNavBox = await siteNav.boundingBox()
  expect(contactNavBox).not.toBeNull()
  expect(Math.abs(contactNavBox!.y - initialBox!.y)).toBeLessThanOrEqual(2)
})

test('[2.2] El botón de menú expone aria-expanded y al abrir ocupa toda la pantalla con las 4 colecciones y enlaces secundarios', async ({
  page,
}) => {
  await gotoHome(page)

  const menuToggle = page.getByTestId('menu-toggle')
  const siteMenu = page.getByTestId('site-menu')

  await expect(menuToggle).toHaveAttribute('aria-expanded', 'false')
  await expect(siteMenu).toBeHidden()

  await menuToggle.click()

  await expect(menuToggle).toHaveAttribute('aria-expanded', 'true')
  await expect(siteMenu).toBeVisible()

  const viewport = page.viewportSize()!
  await expect
    .poll(async () => {
      const box = await siteMenu.boundingBox()
      if (!box) return null
      return {
        xOk: Math.abs(box.x) <= 2,
        yOk: Math.abs(box.y) <= 2,
        wOk: Math.abs(box.width - viewport.width) <= 2,
        hOk: Math.abs(box.height - viewport.height) <= 2,
      }
    })
    .toEqual({ xOk: true, yOk: true, wOk: true, hOk: true })

  const expectedItems = [
    'Lunas de Miami',
    'Plumaje',
    'Ciudad Nocturna',
    'Horizontes',
    'Retratos',
    'Bodas',
    'Ver en su sala',
    'Estudio',
    'Contacto',
  ]

  for (const label of expectedItems) {
    const item = siteMenu
      .getByRole('link', { name: new RegExp(label, 'i') })
      .or(siteMenu.getByRole('button', { name: new RegExp(label, 'i') }))
    await expect(item).toBeVisible()
  }
})

test('[2.3] Con el menú cerrado sus enlaces no son alcanzables con teclado; abierto sí lo son y Escape lo cierra', async ({
  page,
}) => {
  await gotoHome(page)

  const menuToggle = page.getByTestId('menu-toggle')
  const siteMenu = page.getByTestId('site-menu')

  await expect(menuToggle).toHaveAttribute('aria-expanded', 'false')
  await expect(siteMenu).toBeHidden()

  const tabbableWhileClosed = await page.evaluate(() => {
    const menu = document.querySelector('[data-testid="site-menu"]')
    if (!menu) return 0
    const candidates = menu.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )
    return Array.from(candidates).filter((el) => {
      if (el.closest('[inert]')) return false
      if (el.tabIndex < 0) return false
      let current: HTMLElement | null = el
      while (current) {
        const style = window.getComputedStyle(current)
        if (style.display === 'none' || style.visibility === 'hidden') return false
        if (current === menu) break
        current = current.parentElement
      }
      return true
    }).length
  })
  expect(tabbableWhileClosed).toBe(0)

  await menuToggle.focus()
  for (let i = 0; i < 15; i += 1) {
    await page.keyboard.press('Tab')
    const activeInsideClosedMenu = await page.evaluate(() => {
      const menu = document.querySelector('[data-testid="site-menu"]')
      const active = document.activeElement
      return Boolean(menu && active && menu.contains(active))
    })
    expect(activeInsideClosedMenu).toBe(false)
  }

  await menuToggle.click()
  await expect(siteMenu).toBeVisible()

  const expectedItems = [
    'Lunas de Miami',
    'Plumaje',
    'Ciudad Nocturna',
    'Horizontes',
    'Retratos',
    'Bodas',
    'Ver en su sala',
    'Estudio',
    'Contacto',
  ]
  const reachedLabels = new Set<string>()

  const recordFocusedMenuItem = async () => {
    const focusedText = await page.evaluate(() => {
      const menu = document.querySelector('[data-testid="site-menu"]')
      const active = document.activeElement as HTMLElement | null
      if (!menu || !active || !menu.contains(active)) return null
      return (active.innerText || active.textContent || active.getAttribute('aria-label') || '')
        .trim()
        .toLowerCase()
    })
    if (!focusedText) return
    for (const label of expectedItems) {
      if (focusedText.includes(label.toLowerCase())) {
        reachedLabels.add(label)
      }
    }
  }

  await recordFocusedMenuItem()
  for (let i = 0; i < 25 && reachedLabels.size < expectedItems.length; i += 1) {
    await page.keyboard.press('Tab')
    await recordFocusedMenuItem()
  }

  expect(Array.from(reachedLabels).sort()).toEqual([...expectedItems].sort())

  await page.keyboard.press('Escape')
  await expect(siteMenu).toBeHidden()
  await expect(menuToggle).toHaveAttribute('aria-expanded', 'false')
})

test('[2.4] Elegir una colección en el menú cierra el menú, lleva al Archivo y deja aplicado el filtro de esa colección', async ({
  page,
}) => {
  await gotoHome(page)

  const menuToggle = page.getByTestId('menu-toggle')
  const siteMenu = page.getByTestId('site-menu')
  const archive = page.getByTestId('archive')
  const viewport = page.viewportSize()!

  const collections = [
    { name: 'Lunas de Miami', key: 'lunas', count: COLLECTION_COUNTS.lunas },
    { name: 'Plumaje', key: 'plumaje', count: COLLECTION_COUNTS.plumaje },
    { name: 'Ciudad Nocturna', key: 'ciudad', count: COLLECTION_COUNTS.ciudad },
    { name: 'Horizontes', key: 'horizontes', count: COLLECTION_COUNTS.horizontes },
  ] as const

  for (const collection of collections) {
    await page.evaluate(() =>
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }),
    )
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)

    await menuToggle.click()
    await expect(siteMenu).toBeVisible()

    await siteMenu
      .getByRole('link', { name: new RegExp(collection.name, 'i') })
      .or(siteMenu.getByRole('button', { name: new RegExp(collection.name, 'i') }))
      .click()

    await expect(siteMenu).toBeHidden()
    await expect(menuToggle).toHaveAttribute('aria-expanded', 'false')

    await expect(archive).toBeVisible()
    await expect
      .poll(async () => {
        const box = await archive.boundingBox()
        const scrollY = await page.evaluate(() => window.scrollY)
        if (!box) return false
        return scrollY > 0 && box.y < viewport.height && box.y + box.height > 0
      })
      .toBe(true)

    const activeFilter = page.locator(
      `[data-testid="archive-filter"][data-collection="${collection.key}"]`,
    )
    await expect(activeFilter).toHaveAttribute('aria-pressed', 'true')

    const allFilter = page.locator('[data-testid="archive-filter"][data-collection="all"]')
    await expect(allFilter).toHaveAttribute('aria-pressed', 'false')

    const archiveCount = page.getByTestId('archive-count')
    await expect
      .poll(async () => Number.parseInt((await archiveCount.innerText()).trim(), 10))
      .toBe(collection.count)

    await expect(page.locator('[data-testid="artwork-tile"]')).toHaveCount(collection.count)
    await expect(
      page.locator(`[data-testid="artwork-tile"][data-collection="${collection.key}"]`),
    ).toHaveCount(collection.count)
  }
})

test('[2.5] Mientras el menú está abierto la página de fondo no hace scroll', async ({
  page,
}) => {
  await gotoHome(page)

  const archive = page.getByTestId('archive')
  await page.evaluate(() => {
    document
      .querySelector('#archivo')!
      .scrollIntoView({ behavior: 'instant' as ScrollBehavior })
  })
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)

  const menuToggle = page.getByTestId('menu-toggle')
  const siteMenu = page.getByTestId('site-menu')

  await menuToggle.click()
  await expect(siteMenu).toBeVisible()

  const beforeScrollY = await page.evaluate(() => window.scrollY)
  const beforeArchiveBox = await archive.boundingBox()
  expect(beforeArchiveBox).not.toBeNull()

  await page.mouse.wheel(0, 600)
  await page.mouse.wheel(0, -400)
  await page.keyboard.press('PageDown')
  await page.evaluate((y) => window.scrollTo(0, y + 600), beforeScrollY)

  const afterScrollY = await page.evaluate(() => window.scrollY)
  const afterArchiveBox = await archive.boundingBox()
  expect(afterScrollY).toBe(beforeScrollY)
  expect(afterArchiveBox).not.toBeNull()
  expect(Math.abs(afterArchiveBox!.y - beforeArchiveBox!.y)).toBeLessThanOrEqual(1)

  await page.keyboard.press('Escape')
  await expect(siteMenu).toBeHidden()

  await page.evaluate(() =>
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }),
  )
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
})
