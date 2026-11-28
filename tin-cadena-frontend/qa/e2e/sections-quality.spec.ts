import {
  test,
  expect,
  gotoHome,
  openArtwork,
  ARTWORKS,
  COLLECTION_COUNTS,
} from './fixtures'

type Page = Parameters<typeof gotoHome>[0]

const VIEWPORTS = [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'tablet', width: 1024, height: 768 },
  { name: 'laptop', width: 1280, height: 800 },
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'wide', width: 1920, height: 1080 },
] as const

const MAX_ARTWORK_IMAGE_BYTES = 400 * 1024

async function scrollFullPage(
  page: Page,
  onStep?: (stepIndex: number) => Promise<void>,
) {
  let y = 0
  for (let step = 0; step < 100; step++) {
    await page.evaluate(
      (top) => window.scrollTo({ top, behavior: 'instant' as ScrollBehavior }),
      y,
    )

    if (onStep) {
      await onStep(step)
    }

    const { maxScroll, stepHeight } = await page.evaluate(() => ({
      maxScroll: Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight,
      ),
      stepHeight: Math.max(250, Math.floor(window.innerHeight * 0.6)),
    }))

    if (y >= maxScroll) break
    y = Math.min(maxScroll, y + stepHeight)
  }
}

async function waitForVisibleImagesInViewport(page: Page) {
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const imgs = Array.from(document.querySelectorAll('img'))
          const pending: string[] = []
          for (const img of imgs) {
            const style = getComputedStyle(img)
            if (style.display === 'none' || style.visibility === 'hidden') {
              continue
            }
            const rect = img.getBoundingClientRect()
            if (rect.width === 0 || rect.height === 0) continue
            const inViewport =
              rect.bottom >= -100 && rect.top <= window.innerHeight + 100
            if (inViewport && !img.complete) {
              pending.push(img.currentSrc || img.src || '(sin src)')
            }
          }
          return pending
        }),
      { message: 'Esperando carga de imágenes visibles en el viewport' },
    )
    .toEqual([])
}

async function ensureAllArchiveCollectionSelected(page: Page) {
  const archive = page.getByTestId('archive')
  await archive.scrollIntoViewIfNeeded()
  const allFilter = page.locator(
    '[data-testid="archive-filter"][data-collection="all"]',
  )
  await expect(allFilter).toBeVisible()
  if ((await allFilter.getAttribute('aria-pressed')) !== 'true') {
    await allFilter.click()
    await expect(allFilter).toHaveAttribute('aria-pressed', 'true')
  }
}

test.describe('Sección 8 — Servicios, estudio y contacto', () => {
  test('[8.1] sección Retratos muestra su texto y botón de reserva mailto con asunto del servicio', async ({
    page,
  }) => {
    await gotoHome(page)

    const section = page.locator('#retratos')
    await section.scrollIntoViewIfNeeded()
    await expect(section).toBeVisible()
    await expect(section).toContainText(/retratos/i)

    const words = (await section.innerText())
      .trim()
      .split(/\s+/)
      .filter(Boolean)
    expect(
      words.length,
      'La sección Retratos debe incluir texto descriptivo además del título',
    ).toBeGreaterThanOrEqual(8)

    const mailtoLinks = section.locator('a[href^="mailto:"]')
    const count = await mailtoLinks.count()
    expect(
      count,
      'La sección Retratos debe incluir al menos un enlace mailto: de reserva',
    ).toBeGreaterThan(0)

    let validSubjectCount = 0
    for (let i = 0; i < count; i++) {
      const link = mailtoLinks.nth(i)
      await expect(link).toBeVisible()
      const label = (await link.innerText()).trim()
      expect(label.length).toBeGreaterThan(0)

      const href = await link.getAttribute('href')
      expect(href).toBeTruthy()
      const parsed = new URL(href!)
      expect(parsed.protocol).toBe('mailto:')
      expect(parsed.pathname).toContain('@')

      const subject = parsed.searchParams.get('subject') ?? ''
      if (/retrat/i.test(subject)) {
        validSubjectCount++
      }
    }

    expect(
      validSubjectCount,
      'El enlace mailto: de Retratos debe incluir un subject que mencione el servicio',
    ).toBeGreaterThan(0)
  })

  test('[8.1] sección Bodas muestra su texto y botón de reserva mailto con asunto del servicio', async ({
    page,
  }) => {
    await gotoHome(page)

    const section = page.locator('#bodas')
    await section.scrollIntoViewIfNeeded()
    await expect(section).toBeVisible()
    await expect(section).toContainText(/bodas/i)

    const words = (await section.innerText())
      .trim()
      .split(/\s+/)
      .filter(Boolean)
    expect(
      words.length,
      'La sección Bodas debe incluir texto descriptivo además del título',
    ).toBeGreaterThanOrEqual(8)

    const mailtoLinks = section.locator('a[href^="mailto:"]')
    const count = await mailtoLinks.count()
    expect(
      count,
      'La sección Bodas debe incluir al menos un enlace mailto: de reserva',
    ).toBeGreaterThan(0)

    let validSubjectCount = 0
    for (let i = 0; i < count; i++) {
      const link = mailtoLinks.nth(i)
      await expect(link).toBeVisible()
      const label = (await link.innerText()).trim()
      expect(label.length).toBeGreaterThan(0)

      const href = await link.getAttribute('href')
      expect(href).toBeTruthy()
      const parsed = new URL(href!)
      expect(parsed.protocol).toBe('mailto:')
      expect(parsed.pathname).toContain('@')

      const subject = parsed.searchParams.get('subject') ?? ''
      if (/boda/i.test(subject)) {
        validSubjectCount++
      }
    }

    expect(
      validSubjectCount,
      'El enlace mailto: de Bodas debe incluir un subject que mencione el servicio',
    ).toBeGreaterThan(0)
  })

  test('[8.2] sección Contacto muestra botón «Escribir al estudio» con enlace mailto', async ({
    page,
  }) => {
    await gotoHome(page)

    const section = page.locator('#contacto')
    await section.scrollIntoViewIfNeeded()
    await expect(section).toBeVisible()

    const cta = section.getByRole('link', { name: /escribir al estudio/i })
    await expect(cta).toBeVisible()

    const href = await cta.getAttribute('href')
    expect(href).toBeTruthy()
    const parsed = new URL(href!)
    expect(parsed.protocol).toBe('mailto:')
    expect(parsed.pathname).toContain('@')
  })

  test('[8.3] el pie muestra la marca «TIN CADENA» completa y sin cortarse en los cinco viewports', async ({
    page,
  }) => {
    await gotoHome(page)

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height })

      const wordmark = page.getByTestId('footer-wordmark')
      await wordmark.scrollIntoViewIfNeeded()
      await expect(wordmark).toBeVisible()

      const textMatches = await wordmark.evaluate((el) => {
        const text = (
          el.textContent ||
          el.getAttribute('aria-label') ||
          ''
        ).trim()
        return /tin\s+cadena/i.test(text)
      })
      expect(
        textMatches,
        `La marca del pie debe mostrar "TIN CADENA" en ${vp.name} (${vp.width}x${vp.height})`,
      ).toBe(true)

      await expect
        .poll(
          () =>
            wordmark.evaluate((el) => {
              const errors: string[] = []
              const rect = el.getBoundingClientRect()
              if (rect.width <= 0 || rect.height <= 0) {
                errors.push(`rect vacío: ${rect.width}x${rect.height}`)
                return errors
              }

              if (rect.left < -1 || rect.right > window.innerWidth + 1) {
                errors.push(
                  `wordmark fuera del viewport (${rect.left.toFixed(1)}..${rect.right.toFixed(1)} vs 0..${window.innerWidth})`,
                )
              }

              if (
                el instanceof HTMLElement &&
                el.scrollWidth > el.clientWidth + 2
              ) {
                errors.push(
                  `scrollWidth (${el.scrollWidth}) > clientWidth (${el.clientWidth})`,
                )
              }

              // Verificar todos los nodos de texto visibles dentro del wordmark
              const walker = document.createTreeWalker(
                el,
                NodeFilter.SHOW_TEXT,
              )
              let node: Node | null
              while ((node = walker.nextNode())) {
                if (!node.textContent || !node.textContent.trim()) continue
                const range = document.createRange()
                range.selectNodeContents(node)
                const tRect = range.getBoundingClientRect()
                if (tRect.left < -1 || tRect.right > window.innerWidth + 1) {
                  errors.push(
                    `texto "${node.textContent.trim()}" fuera del viewport (${tRect.left.toFixed(1)}..${tRect.right.toFixed(1)})`,
                  )
                }
              }

              // Verificar que ningún ancestro con overflow recorte la marca
              let ancestor = el.parentElement
              while (ancestor && ancestor !== document.documentElement) {
                const style = getComputedStyle(ancestor)
                const aRect = ancestor.getBoundingClientRect()
                if (
                  ['hidden', 'clip', 'scroll', 'auto'].includes(style.overflowX)
                ) {
                  if (
                    rect.left < aRect.left - 1 ||
                    rect.right > aRect.right + 1
                  ) {
                    errors.push(
                      `recortado horizontalmente por ancestro ${ancestor.tagName} (${rect.left.toFixed(1)}..${rect.right.toFixed(1)} vs ${aRect.left.toFixed(1)}..${aRect.right.toFixed(1)})`,
                    )
                  }
                }
                if (
                  ['hidden', 'clip', 'scroll', 'auto'].includes(style.overflowY)
                ) {
                  if (
                    rect.top < aRect.top - 1 ||
                    rect.bottom > aRect.bottom + 1
                  ) {
                    errors.push(
                      `recortado verticalmente por ancestro ${ancestor.tagName} (${rect.top.toFixed(1)}..${rect.bottom.toFixed(1)} vs ${aRect.top.toFixed(1)}..${aRect.bottom.toFixed(1)})`,
                    )
                  }
                }
                ancestor = ancestor.parentElement
              }

              return errors
            }),
          {
            message: `La marca del pie «TIN CADENA» no debe cortarse en ${vp.name} (${vp.width}x${vp.height})`,
          },
        )
        .toEqual([])
    }
  })
})

test.describe('Sección 9 — Calidad general', () => {
  test('[9.1] la página completa no tiene scroll horizontal en los cinco viewports', async ({
    page,
  }) => {
    await gotoHome(page)

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height })

      await scrollFullPage(page, async (step) => {
        await expect
          .poll(
            () =>
              page.evaluate(() => ({
                scrollWidth: document.documentElement.scrollWidth,
                clientWidth: document.documentElement.clientWidth,
                scrollX: window.scrollX,
              })),
            {
              message: `Sin scroll horizontal en ${vp.name} (${vp.width}x${vp.height}), paso ${step}`,
            },
          )
          .toEqual({
            scrollWidth: vp.width,
            clientWidth: vp.width,
            scrollX: 0,
          })
      })
    }
  })

  test('[9.2] ningún título (h1–h3) se desborda de su contenedor al recorrer la página en los cinco viewports', async ({
    page,
  }) => {
    await gotoHome(page)

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height })

      const checkedHeadingTexts = new Set<string>()

      await scrollFullPage(page, async () => {
        await expect
          .poll(
            async () => {
              const result = await page.evaluate(() => {
                const menuToggle = document.querySelector(
                  '[data-testid="menu-toggle"]',
                )
                const menuOpen =
                  menuToggle?.getAttribute('aria-expanded') === 'true'
                const headings = Array.from(
                  document.querySelectorAll('h1, h2, h3'),
                )
                const errors: string[] = []
                const visibleLabels: string[] = []

                for (const el of headings) {
                  if (el.closest('[aria-hidden="true"], [inert]')) continue
                  if (!menuOpen && el.closest('[data-testid="site-menu"]')) {
                    continue
                  }

                  let hiddenByCss = false
                  let curr: HTMLElement | null = el as HTMLElement
                  while (curr) {
                    const st = getComputedStyle(curr)
                    if (
                      st.display === 'none' ||
                      st.visibility === 'hidden'
                    ) {
                      hiddenByCss = true
                      break
                    }
                    curr = curr.parentElement
                  }
                  if (hiddenByCss) continue

                  const style = getComputedStyle(el)
                  if (
                    style.clip === 'rect(0px, 0px, 0px, 0px)' ||
                    style.clipPath === 'inset(50%)'
                  ) {
                    continue
                  }

                  const rect = el.getBoundingClientRect()
                  if (rect.width <= 1 || rect.height <= 1) continue

                  const label = `${el.tagName}: "${(el.textContent ?? '').trim()}"`
                  visibleLabels.push(label)

                  if (el.scrollWidth > el.clientWidth + 2) {
                    errors.push(
                      `${label} scrollWidth (${el.scrollWidth}) > clientWidth (${el.clientWidth})`,
                    )
                  }

                  if (rect.left < -2 || rect.right > window.innerWidth + 2) {
                    errors.push(
                      `${label} fuera del viewport (${rect.left.toFixed(1)}..${rect.right.toFixed(1)} vs 0..${window.innerWidth})`,
                    )
                  }

                  // Contenedor inmediato no-inline
                  let container = el.parentElement
                  while (
                    container &&
                    getComputedStyle(container).display === 'inline'
                  ) {
                    container = container.parentElement
                  }
                  if (container) {
                    const cRect = container.getBoundingClientRect()
                    if (
                      rect.left < cRect.left - 2 ||
                      rect.right > cRect.right + 2
                    ) {
                      errors.push(
                        `${label} desborda contenedor ${container.tagName} (${rect.left.toFixed(1)}..${rect.right.toFixed(1)} vs ${cRect.left.toFixed(1)}..${cRect.right.toFixed(1)})`,
                      )
                    }
                  }
                }

                return { errors, visibleLabels }
              })

              for (const lbl of result.visibleLabels) {
                checkedHeadingTexts.add(lbl)
              }
              return result.errors
            },
            {
              message: `Ningún título h1–h3 debe desbordarse en ${vp.name} (${vp.width}x${vp.height})`,
            },
          )
          .toEqual([])
      })

      expect(
        checkedHeadingTexts.size,
        `Debe haberse verificado al menos un título h1–h3 en ${vp.name}`,
      ).toBeGreaterThan(0)
    }
  })

  test('[9.3] todas las imágenes de contenido tienen alt no vacío y las decorativas alt="" o aria-hidden en los cinco viewports', async ({
    page,
  }) => {
    await gotoHome(page)
    await ensureAllArchiveCollectionSelected(page)

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height })

      let maxTotalImages = 0
      let maxArtworkImages = 0

      await scrollFullPage(page, async () => {
        await waitForVisibleImagesInViewport(page)

        const audit = await page.evaluate(() => {
          const imgs = Array.from(document.querySelectorAll('img'))
          const errors: string[] = []
          let artworkCount = 0

          for (const img of imgs) {
            const testId = img.getAttribute('data-testid')
            const isArtworkContent =
              testId === 'artwork-image' || testId === 'room-artwork-image'
            const hasAltAttr = img.hasAttribute('alt')
            const alt = img.getAttribute('alt')
            const isAriaHidden =
              img.getAttribute('aria-hidden') === 'true' ||
              Boolean(img.closest('[aria-hidden="true"]'))
            const isPresentation =
              img.getAttribute('role') === 'presentation' ||
              img.getAttribute('role') === 'none'
            const srcLabel = img.currentSrc || img.getAttribute('src') || '(sin src)'

            if (isArtworkContent) {
              artworkCount++
              if (isAriaHidden) {
                errors.push(
                  `Imagen de obra ${testId} (${srcLabel}) no debe ser aria-hidden`,
                )
              }
              if (!hasAltAttr || !alt || alt.trim().length === 0) {
                errors.push(
                  `Imagen de obra ${testId} (${srcLabel}) tiene alt vacío o ausente`,
                )
              }
              continue
            }

            if (isAriaHidden || isPresentation) continue

            if (!hasAltAttr) {
              errors.push(`Imagen sin atributo alt ni aria-hidden: ${srcLabel}`)
              continue
            }

            // Si tiene alt no vacío, no puede ser solo espacios en blanco
            if (alt !== '' && alt!.trim().length === 0) {
              errors.push(
                `Imagen con alt compuesto solo de espacios: ${srcLabel}`,
              )
            }
          }

          return {
            total: imgs.length,
            artworkCount,
            errors,
          }
        })

        maxTotalImages = Math.max(maxTotalImages, audit.total)
        maxArtworkImages = Math.max(maxArtworkImages, audit.artworkCount)
        expect(
          audit.errors,
          `Auditoría de alt en ${vp.name} (${vp.width}x${vp.height})`,
        ).toEqual([])
      })

      expect(
        maxTotalImages,
        `Deben existir imágenes en la página (${vp.name})`,
      ).toBeGreaterThan(0)
      expect(
        maxArtworkImages,
        `Deben verificarse todas las obras del archivo y sala (${vp.name})`,
      ).toBeGreaterThanOrEqual(COLLECTION_COUNTS.all)
    }
  })

  test('[9.4] las imágenes de obras en archivo, sala y visor se sirven en AVIF o WebP y pesan como máximo 400 KB', async ({
    page,
  }) => {
    type RecordedResponse = {
      url: string
      status: number
      contentType: string
      bytes: number
    }

    const responses = new Map<string, RecordedResponse>()
    const redirects = new Map<string, string>()
    const pendingTasks: Promise<void>[] = []

    page.on('response', (response) => {
      const resourceType = response.request().resourceType()
      const headers = response.headers()
      const contentType = headers['content-type'] ?? ''
      const status = response.status()

      if (
        status >= 300 &&
        status < 400 &&
        headers['location'] &&
        resourceType === 'image'
      ) {
        redirects.set(
          response.url(),
          new URL(headers['location'], response.url()).toString(),
        )
        return
      }

      if (
        resourceType !== 'image' &&
        !contentType.toLowerCase().startsWith('image/')
      ) {
        return
      }

      const task = (async () => {
        if (status >= 200 && status < 300 && status !== 204) {
          const body = await response.body()
          responses.set(response.url(), {
            url: response.url(),
            status,
            contentType,
            bytes: body.byteLength,
          })
        } else if (!responses.has(response.url())) {
          responses.set(response.url(), {
            url: response.url(),
            status,
            contentType,
            bytes: 0,
          })
        }
      })()

      pendingTasks.push(task)
    })

    await gotoHome(page)
    await ensureAllArchiveCollectionSelected(page)

    const observedArtworkUrls = new Set<string>()
    const brokenImages: string[] = []

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height })

      await scrollFullPage(page, async () => {
        await waitForVisibleImagesInViewport(page)
      })

      const snapshot = await page.evaluate(() => {
        const imgs = Array.from(
          document.querySelectorAll<HTMLImageElement>(
            '[data-testid="artwork-image"], [data-testid="room-artwork-image"]',
          ),
        )
        return imgs.map((img) => ({
          testId: img.getAttribute('data-testid') ?? '',
          src: img.currentSrc || img.src || '',
          complete: img.complete,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
        }))
      })

      expect(snapshot.length).toBeGreaterThanOrEqual(COLLECTION_COUNTS.all)
      for (const item of snapshot) {
        if (!item.src) {
          brokenImages.push(`${vp.name} ${item.testId}: src vacío`)
          continue
        }
        observedArtworkUrls.add(item.src)
        if (!item.complete || item.naturalWidth <= 0 || item.naturalHeight <= 0) {
          brokenImages.push(
            `${vp.name} ${item.testId} (${item.src}) no cargó: complete=${item.complete}, ${item.naturalWidth}x${item.naturalHeight}`,
          )
        }
      }
    }

    // Verificar también la imagen principal en el visor de obra
    const viewer = await openArtwork(page, ARTWORKS.moon.slug)
    const viewerImg = viewer.getByTestId('viewer-image')
    await expect(viewerImg).toBeVisible()
    await expect
      .poll(() =>
        viewerImg.evaluate((el) => {
          const img = el as HTMLImageElement
          return img.complete && img.naturalWidth > 0 && img.naturalHeight > 0
        }),
      )
      .toBe(true)

    const viewerSrc = await viewerImg.evaluate((el) => {
      const img = el as HTMLImageElement
      return img.currentSrc || img.src || ''
    })
    expect(viewerSrc).toBeTruthy()
    observedArtworkUrls.add(viewerSrc)

    // Esperar a que terminen todas las descargas interceptadas
    let processedCount = 0
    while (processedCount < pendingTasks.length) {
      const batch = pendingTasks.slice(processedCount)
      processedCount = pendingTasks.length
      await Promise.all(batch)
    }

    expect(
      brokenImages,
      'Todas las imágenes de obras deben cargar correctamente',
    ).toEqual([])
    expect(observedArtworkUrls.size).toBeGreaterThanOrEqual(
      COLLECTION_COUNTS.all,
    )

    const resolveFinalUrl = (rawUrl: string) => {
      let current = rawUrl
      for (let hop = 0; hop < 5; hop++) {
        const next = redirects.get(current)
        if (!next) break
        current = next
      }
      return current
    }

    const violations: string[] = []
    for (const rawUrl of observedArtworkUrls) {
      const finalUrl = resolveFinalUrl(rawUrl)
      const record = responses.get(finalUrl) ?? responses.get(rawUrl)

      if (!record) {
        violations.push(`Sin respuesta HTTP interceptada para ${rawUrl}`)
        continue
      }
      if (record.status < 200 || record.status >= 300) {
        violations.push(`Estado HTTP ${record.status} para ${rawUrl}`)
        continue
      }
      if (!/^image\/(avif|webp)\b/i.test(record.contentType)) {
        violations.push(
          `Formato inválido "${record.contentType}" (se requiere AVIF o WebP) en ${rawUrl}`,
        )
      }
      if (record.bytes <= 0 || record.bytes > MAX_ARTWORK_IMAGE_BYTES) {
        violations.push(
          `Peso fuera de límite (${record.bytes} bytes > ${MAX_ARTWORK_IMAGE_BYTES} bytes) en ${rawUrl}`,
        )
      }
    }

    expect(
      violations,
      'Todas las imágenes de obras deben servirse en AVIF/WebP y pesar <= 400 KB',
    ).toEqual([])
  })
})
