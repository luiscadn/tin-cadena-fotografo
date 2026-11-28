import {
  test,
  expect,
  gotoHome,
  openArtwork,
  ARTWORKS,
} from './fixtures'

type Page = Parameters<typeof gotoHome>[0]
type Locator = Awaited<ReturnType<typeof openArtwork>>

/**
 * Abre el visor para la obra indicada y conmuta a la simulación de sala.
 */
async function openViewerRoomView(page: Page, slug: string) {
  await gotoHome(page)
  const viewer = await openArtwork(page, slug)
  await expect(viewer).toBeVisible()

  const roomToggle = viewer.getByRole('button', { name: /ver en una sala/i })
  await expect(roomToggle).toBeVisible()
  await roomToggle.click()

  const roomView = viewer.getByTestId('room-view')
  await expect(roomView).toBeVisible()

  return { viewer, roomView }
}

/**
 * Selecciona un formato en el visor, gestionando la apertura del panel de compra si se encuentra en mobile.
 */
async function selectViewerFormat(page: Page, viewer: Locator, formatPattern: RegExp) {
  const isMobile = (page.viewportSize()?.width ?? 1440) < 1024
  if (isMobile) {
    const purchaseOpen = viewer.getByTestId('purchase-open')
    if (await purchaseOpen.isVisible()) {
      await purchaseOpen.click()
      const panel = viewer.getByTestId('purchase-panel')
      await expect(panel).toBeVisible()

      const radio = panel.getByTestId('size-group').getByRole('radio', { name: formatPattern })
      await expect(radio).toBeVisible()
      await radio.click()
      await expect(radio).toBeChecked()

      const closeButton = panel.getByRole('button', { name: /cerrar/i })
      if (await closeButton.isVisible()) {
        await closeButton.click()
      }
      return
    }
  }

  const configurator = viewer.getByTestId('configurator')
  const radio = configurator.getByTestId('size-group').getByRole('radio', { name: formatPattern })
  await expect(radio).toBeVisible()
  await radio.click()
  await expect(radio).toBeChecked()
}

/**
 * Verifica que room-artwork-image coincida con la proporción natural de la fotografía (±3 %)
 * y que object-fit no recorte la imagen.
 */
async function verifyArtworkAspectRatio(
  imageLocator: Locator,
  expectedOrientation?: 'horizontal' | 'vertical'
) {
  await expect(imageLocator).toBeVisible()

  // Esperar a que la imagen cargue completamente con dimensiones naturales > 0
  await expect.poll(async () => {
    return await imageLocator.evaluate((el: HTMLImageElement) => {
      return el.complete && el.naturalWidth > 0 && el.naturalHeight > 0
    })
  }, { message: 'La imagen de la obra debe cargar con naturalWidth y naturalHeight > 0' }).toBe(true)

  const { naturalWidth, naturalHeight, objectFit } = await imageLocator.evaluate((el: HTMLImageElement) => {
    const style = window.getComputedStyle(el)
    return {
      naturalWidth: el.naturalWidth,
      naturalHeight: el.naturalHeight,
      objectFit: style.objectFit,
    }
  })

  const box = await imageLocator.boundingBox()
  expect(box, 'El boundingBox de room-artwork-image no debe ser nulo').not.toBeNull()
  expect(box!.width, 'El ancho renderizado debe ser mayor a 0').toBeGreaterThan(0)
  expect(box!.height, 'El alto renderizado debe ser mayor a 0').toBeGreaterThan(0)

  const naturalRatio = naturalWidth / naturalHeight
  const renderedRatio = box!.width / box!.height

  // SPEC 7.2: proporción del área de la foto dentro del marco = proporción natural ±3 %
  const relativeDiff = Math.abs(renderedRatio - naturalRatio) / naturalRatio
  expect(
    relativeDiff,
    `La proporción mostrada (${renderedRatio.toFixed(4)}) debe coincidir con la natural (${naturalRatio.toFixed(4)}) dentro de ±3 %`
  ).toBeLessThanOrEqual(0.03)

  // Verificación de orientación
  if (expectedOrientation === 'horizontal') {
    expect(naturalRatio, 'La obra horizontal debe tener naturalRatio > 1').toBeGreaterThan(1)
    expect(renderedRatio, 'La obra horizontal debe mostrarse horizontal (renderedRatio > 1)').toBeGreaterThan(1)
    expect(box!.width, 'El ancho debe ser mayor que el alto para obra horizontal').toBeGreaterThan(box!.height)
  } else if (expectedOrientation === 'vertical') {
    expect(naturalRatio, 'La obra vertical debe tener naturalRatio < 1').toBeLessThan(1)
    expect(renderedRatio, 'La obra vertical debe mostrarse vertical (renderedRatio < 1)').toBeLessThan(1)
    expect(box!.height, 'El alto debe ser mayor que el ancho para obra vertical').toBeGreaterThan(box!.width)
  }

  // Verificar que object-fit no recorte:
  // Si tiene object-fit: cover, no debe recortar (salvo que la caja coincida con la proporción natural)
  const doesNotCrop = objectFit !== 'cover' || relativeDiff <= 0.01
  expect(doesNotCrop, `object-fit (${objectFit}) no debe recortar la imagen original`).toBe(true)
}

/**
 * Verifica que room-artwork quede completamente dentro de room-scene (con tolerancia de 1px por subpíxeles).
 */
async function expectArtworkInsideScene(roomScene: Locator, roomArtwork: Locator) {
  await expect(roomScene).toBeVisible()
  await expect(roomArtwork).toBeVisible()

  const sceneBox = await roomScene.boundingBox()
  const artworkBox = await roomArtwork.boundingBox()

  expect(sceneBox, 'boundingBox de room-scene no debe ser nulo').not.toBeNull()
  expect(artworkBox, 'boundingBox de room-artwork no debe ser nulo').not.toBeNull()

  const tolerance = 1.0 // Tolerancia de 1 px por redondeo de subpíxeles
  expect(artworkBox!.x, 'El borde izquierdo de la obra debe estar dentro de la escena').toBeGreaterThanOrEqual(sceneBox!.x - tolerance)
  expect(artworkBox!.y, 'El borde superior de la obra debe estar dentro de la escena').toBeGreaterThanOrEqual(sceneBox!.y - tolerance)
  expect(
    artworkBox!.x + artworkBox!.width,
    'El borde derecho de la obra debe estar dentro de la escena'
  ).toBeLessThanOrEqual(sceneBox!.x + sceneBox!.width + tolerance)
  expect(
    artworkBox!.y + artworkBox!.height,
    'El borde inferior de la obra debe estar dentro de la escena'
  ).toBeLessThanOrEqual(sceneBox!.y + sceneBox!.height + tolerance)
}

test.describe('Sección 7 — Simulación de sala («Véala en su pared»)', () => {
  // ---------------------------------------------------------------------------
  // 7.1 Ambientes Sala y Lobby seleccionables como grupo de radio
  // ---------------------------------------------------------------------------
  test('[7.1] en el visor los ambientes Sala y Lobby son seleccionables como grupo de radio', async ({ page }) => {
    const { roomView } = await openViewerRoomView(page, ARTWORKS.landscape.slug)

    const roomSwitch = roomView.getByTestId('room-switch')
    await expect(roomSwitch).toBeVisible()
    await expect(roomSwitch).toHaveAttribute('role', 'radiogroup')

    const salaRadio = roomSwitch.getByRole('radio', { name: /sala/i })
    const lobbyRadio = roomSwitch.getByRole('radio', { name: /lobby/i })

    await expect(salaRadio).toBeVisible()
    await expect(lobbyRadio).toBeVisible()

    // Alternar a Lobby
    await lobbyRadio.click()
    await expect(lobbyRadio).toBeChecked()
    await expect(salaRadio).not.toBeChecked()

    // Alternar de vuelta a Sala
    await salaRadio.click()
    await expect(salaRadio).toBeChecked()
    await expect(lobbyRadio).not.toBeChecked()
  })

  // ---------------------------------------------------------------------------
  // 7.2 Proporción de la fotografía original conservada (horizontal y vertical)
  // ---------------------------------------------------------------------------
  test('[7.2] obra horizontal en el visor conserva la proporción natural dentro del marco sin recortes (±3 %)', async ({ page }) => {
    const { roomView } = await openViewerRoomView(page, ARTWORKS.landscape.slug)
    const img = roomView.getByTestId('room-artwork-image')
    await verifyArtworkAspectRatio(img, 'horizontal')
  })

  test('[7.2] obra vertical en el visor conserva la proporción natural dentro del marco sin recortes (±3 %)', async ({ page }) => {
    const { roomView } = await openViewerRoomView(page, ARTWORKS.portrait.slug)
    const img = roomView.getByTestId('room-artwork-image')
    await verifyArtworkAspectRatio(img, 'vertical')
  })

  // ---------------------------------------------------------------------------
  // 7.3 Tamaño relativo crece con el formato: Classic < Statement < Collector
  // ---------------------------------------------------------------------------
  test('[7.3] en el visor el tamaño relativo de la obra en la pared crece Classic < Statement < Collector', async ({ page }) => {
    const { viewer, roomView } = await openViewerRoomView(page, ARTWORKS.landscape.slug)
    const roomArtwork = roomView.getByTestId('room-artwork')
    await expect(roomArtwork).toBeVisible()

    // Formato Classic
    await selectViewerFormat(page, viewer, /classic/i)
    await expect(roomArtwork).toBeVisible()
    const boxClassic = await roomArtwork.boundingBox()
    expect(boxClassic).not.toBeNull()
    const areaClassic = boxClassic!.width * boxClassic!.height

    // Formato Statement
    await selectViewerFormat(page, viewer, /statement/i)
    await expect.poll(async () => {
      const box = await roomArtwork.boundingBox()
      return box ? box.width * box.height : 0
    }, { message: 'El área de Statement debe ser mayor que Classic' }).toBeGreaterThan(areaClassic)

    const boxStatement = await roomArtwork.boundingBox()
    expect(boxStatement).not.toBeNull()
    const areaStatement = boxStatement!.width * boxStatement!.height

    // Formato Collector
    await selectViewerFormat(page, viewer, /collector/i)
    await expect.poll(async () => {
      const box = await roomArtwork.boundingBox()
      return box ? box.width * box.height : 0
    }, { message: 'El área de Collector debe ser mayor que Statement' }).toBeGreaterThan(areaStatement)

    const boxCollector = await roomArtwork.boundingBox()
    expect(boxCollector).not.toBeNull()
    const areaCollector = boxCollector!.width * boxCollector!.height

    // Verificación final de la progresión estricta
    expect(areaClassic).toBeLessThan(areaStatement)
    expect(areaStatement).toBeLessThan(areaCollector)
  })

  // ---------------------------------------------------------------------------
  // 7.4 Obra enmarcada queda completamente dentro de la escena en ambos ambientes y formatos
  // ---------------------------------------------------------------------------
  test('[7.4] en el visor la obra enmarcada queda completamente dentro de la escena en ambos ambientes y formatos', async ({ page }) => {
    const { viewer, roomView } = await openViewerRoomView(page, ARTWORKS.landscape.slug)
    const roomScene = roomView.getByTestId('room-scene')
    const roomArtwork = roomView.getByTestId('room-artwork')
    const roomSwitch = roomView.getByTestId('room-switch')

    const environments = [/sala/i, /lobby/i]
    const formats = [/classic/i, /statement/i, /collector/i]

    for (const envPattern of environments) {
      const envRadio = roomSwitch.getByRole('radio', { name: envPattern })
      await envRadio.click()
      await expect(envRadio).toBeChecked()

      for (const formatPattern of formats) {
        await selectViewerFormat(page, viewer, formatPattern)
        await expectArtworkInsideScene(roomScene, roomArtwork)
      }
    }
  })

  test('[7.4] en el visor la obra enmarcada queda completamente dentro de la escena en viewports mobile, tablet y desktop', async ({ page }) => {
    const { roomView } = await openViewerRoomView(page, ARTWORKS.landscape.slug)
    const roomScene = roomView.getByTestId('room-scene')
    const roomArtwork = roomView.getByTestId('room-artwork')

    const viewports = [
      { width: 390, height: 844 },  // mobile
      { width: 1024, height: 768 }, // tablet
      { width: 1440, height: 900 }, // desktop
    ]

    for (const vp of viewports) {
      await page.setViewportSize(vp)
      await expectArtworkInsideScene(roomScene, roomArtwork)
    }
  })

  // ---------------------------------------------------------------------------
  // 7.5 Cambio de material y formato en configurador se refleja en simulación y rótulo
  // ---------------------------------------------------------------------------
  test('[7.5] cambios de material y formato en el configurador actualizan la simulación y el rótulo room-caption', async ({ page }) => {
    const { viewer, roomView } = await openViewerRoomView(page, ARTWORKS.landscape.slug)

    const caption = roomView.getByTestId('room-caption')
    await expect(caption).toBeVisible()

    const isMobile = (page.viewportSize()?.width ?? 1440) < 1024
    if (isMobile) {
      const purchaseOpen = viewer.getByTestId('purchase-open')
      if (await purchaseOpen.isVisible()) {
        await purchaseOpen.click()
        await expect(viewer.getByTestId('purchase-panel')).toBeVisible()
      }
    }

    const configurator = viewer.getByTestId('configurator')
    await expect(configurator).toBeVisible()

    const materialGroup = configurator.getByTestId('material-group')
    await expect(materialGroup).toBeVisible()

    const sizeGroup = configurator.getByTestId('size-group')
    await expect(sizeGroup).toBeVisible()

    // 1. Cambiar a ChromaLuxe Metal
    const metalRadio = materialGroup.getByRole('radio', { name: /metal|chromaluxe/i })
    await metalRadio.click()
    await expect(metalRadio).toBeChecked()
    await expect(caption).toContainText(/metal|chromaluxe/i)

    // 2. Cambiar a TruLife Acrylic
    const acrylicRadio = materialGroup.getByRole('radio', { name: /acrylic|trulife/i })
    await acrylicRadio.click()
    await expect(acrylicRadio).toBeChecked()
    await expect(caption).toContainText(/acrylic|trulife/i)

    // 3. Cambiar a Statement
    const statementRadio = sizeGroup.getByRole('radio', { name: /statement/i })
    await statementRadio.click()
    await expect(statementRadio).toBeChecked()
    await expect(caption).toContainText(/statement/i)

    // 4. Cambiar a Collector
    const collectorRadio = sizeGroup.getByRole('radio', { name: /collector/i })
    await collectorRadio.click()
    await expect(collectorRadio).toBeChecked()
    await expect(caption).toContainText(/collector/i)

    // 5. Cambiar a Classic
    const classicRadio = sizeGroup.getByRole('radio', { name: /classic/i })
    await classicRadio.click()
    await expect(classicRadio).toBeChecked()
    await expect(caption).toContainText(/classic/i)
  })

  // ---------------------------------------------------------------------------
  // 7.6 Sección #sala en la home usa el mismo componente y cumple 7.1–7.4
  // ---------------------------------------------------------------------------
  test('[7.6] la sección #sala de la home ofrece ambientes Sala y Lobby seleccionables como grupo de radio (7.1)', async ({ page }) => {
    await gotoHome(page)
    const salaSection = page.locator('#sala')
    await salaSection.scrollIntoViewIfNeeded()
    await expect(salaSection).toBeVisible()

    const roomView = salaSection.getByTestId('room-view')
    await expect(roomView).toBeVisible()

    const roomSwitch = roomView.getByTestId('room-switch')
    await expect(roomSwitch).toBeVisible()
    await expect(roomSwitch).toHaveAttribute('role', 'radiogroup')

    const salaRadio = roomSwitch.getByRole('radio', { name: /sala/i })
    const lobbyRadio = roomSwitch.getByRole('radio', { name: /lobby/i })

    await expect(salaRadio).toBeVisible()
    await expect(lobbyRadio).toBeVisible()

    // Alternar a Lobby
    await lobbyRadio.click()
    await expect(lobbyRadio).toBeChecked()
    await expect(salaRadio).not.toBeChecked()

    // Alternar de vuelta a Sala
    await salaRadio.click()
    await expect(salaRadio).toBeChecked()
    await expect(lobbyRadio).not.toBeChecked()
  })

  test('[7.6] la sección #sala de la home conserva la proporción de la fotografía sin recortes (7.2)', async ({ page }) => {
    await gotoHome(page)
    const salaSection = page.locator('#sala')
    await salaSection.scrollIntoViewIfNeeded()
    await expect(salaSection).toBeVisible()

    const roomView = salaSection.getByTestId('room-view')
    await expect(roomView).toBeVisible()

    const img = roomView.getByTestId('room-artwork-image')
    await verifyArtworkAspectRatio(img)
  })

  test('[7.6] la sección #sala de la home escala el tamaño según el formato Classic < Statement < Collector (7.3)', async ({ page }) => {
    await gotoHome(page)
    const salaSection = page.locator('#sala')
    await salaSection.scrollIntoViewIfNeeded()
    await expect(salaSection).toBeVisible()

    const roomView = salaSection.getByTestId('room-view')
    await expect(roomView).toBeVisible()

    const roomArtwork = roomView.getByTestId('room-artwork')
    await expect(roomArtwork).toBeVisible()

    const sizeGroup = salaSection.getByTestId('size-group')
    await expect(sizeGroup).toBeVisible()

    const classicRadio = sizeGroup.getByRole('radio', { name: /classic/i })
    const statementRadio = sizeGroup.getByRole('radio', { name: /statement/i })
    const collectorRadio = sizeGroup.getByRole('radio', { name: /collector/i })

    // Classic
    await classicRadio.click()
    await expect(classicRadio).toBeChecked()
    const boxClassic = await roomArtwork.boundingBox()
    expect(boxClassic).not.toBeNull()
    const areaClassic = boxClassic!.width * boxClassic!.height

    // Statement
    await statementRadio.click()
    await expect(statementRadio).toBeChecked()
    await expect.poll(async () => {
      const box = await roomArtwork.boundingBox()
      return box ? box.width * box.height : 0
    }, { message: 'El área de Statement en #sala debe ser mayor que Classic' }).toBeGreaterThan(areaClassic)

    const boxStatement = await roomArtwork.boundingBox()
    expect(boxStatement).not.toBeNull()
    const areaStatement = boxStatement!.width * boxStatement!.height

    // Collector
    await collectorRadio.click()
    await expect(collectorRadio).toBeChecked()
    await expect.poll(async () => {
      const box = await roomArtwork.boundingBox()
      return box ? box.width * box.height : 0
    }, { message: 'El área de Collector en #sala debe ser mayor que Statement' }).toBeGreaterThan(areaStatement)

    const boxCollector = await roomArtwork.boundingBox()
    expect(boxCollector).not.toBeNull()
    const areaCollector = boxCollector!.width * boxCollector!.height

    expect(areaClassic).toBeLessThan(areaStatement)
    expect(areaStatement).toBeLessThan(areaCollector)
  })

  test('[7.6] la sección #sala de la home mantiene la obra completamente dentro de la escena en ambos ambientes (7.4)', async ({ page }) => {
    await gotoHome(page)
    const salaSection = page.locator('#sala')
    await salaSection.scrollIntoViewIfNeeded()
    await expect(salaSection).toBeVisible()

    const roomView = salaSection.getByTestId('room-view')
    await expect(roomView).toBeVisible()

    const roomScene = roomView.getByTestId('room-scene')
    const roomArtwork = roomView.getByTestId('room-artwork')
    const roomSwitch = roomView.getByTestId('room-switch')

    // Probar en ambiente Sala
    const salaRadio = roomSwitch.getByRole('radio', { name: /sala/i })
    await salaRadio.click()
    await expect(salaRadio).toBeChecked()
    await expectArtworkInsideScene(roomScene, roomArtwork)

    // Probar en ambiente Lobby
    const lobbyRadio = roomSwitch.getByRole('radio', { name: /lobby/i })
    await lobbyRadio.click()
    await expect(lobbyRadio).toBeChecked()
    await expectArtworkInsideScene(roomScene, roomArtwork)
  })
})
