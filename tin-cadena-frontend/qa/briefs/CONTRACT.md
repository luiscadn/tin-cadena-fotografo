# Contrato de pruebas

Lo único que las pruebas pueden asumir del DOM. Si algo no está aquí, búscalo por
rol accesible y texto visible (`getByRole`, `getByText`), nunca por clases CSS,
estructura interna ni nombres de componentes.

## Entorno

- Framework: `@playwright/test` 1.65 (TypeScript). También disponible `@axe-core/playwright`.
- `baseURL` ya configurado; la página principal es `/`.
- Proyectos: `desktop` (1440×900) y `mobile` (390×844, `isMobile`, `hasTouch`).
  Usa `test.info().project.name` o `page.viewportSize()` para ramificar; usa
  `page.setViewportSize()` para probar los otros viewports de SPEC.md.
- Importa siempre desde `./fixtures` (no desde `@playwright/test`):
  `import { test, expect, gotoHome, openArtwork, ARTWORKS, ALLOWED_CONSOLE_ERRORS } from './fixtures'`.
- Las animaciones existen: usa aserciones con reintento (`expect(...).toBeVisible()`,
  `expect.poll`, `toHaveAttribute`) en lugar de esperas fijas. Esperas fijas solo
  cuando la especificación mide tiempo (p. ej. 3.3).
- El sitio usa scroll suave: para llegar a una sección usa
  `locator.scrollIntoViewIfNeeded()` o `page.evaluate(() => document.querySelector('#id')!.scrollIntoView())`.

## Helpers de `./fixtures`

| helper | qué hace |
|--------|----------|
| `test` | `test` de Playwright; falla automáticamente si hay `pageerror` o un error de consola fuera de `ALLOWED_CONSOLE_ERRORS`. |
| `gotoHome(page, { intro?: boolean })` | Navega a `/`. Por defecto salta la intro y espera a que el hero esté listo. Con `{ intro: true }` deja la intro visible para probarla. |
| `openArtwork(page, slug)` | Desde la home, abre el visor de la obra `slug` (filtra «Todas», hace scroll y clic) y devuelve el locator del diálogo. |
| `ARTWORKS` | Datos de prueba (tabla de abajo). |

## Selectores (`data-testid`)

| testid | elemento |
|--------|----------|
| `site-nav` | barra superior fija |
| `menu-toggle` | botón de menú (tiene `aria-expanded`) |
| `site-menu` | panel del menú a pantalla completa |
| `cart-count` | número de artículos en la bolsa (solo el número) |
| `intro` | intro de entrada |
| `hero` | sección hero |
| `hero-collection` | cada colección del hero (4). `data-active="true"` en la activa |
| `hero-background` | contenedor de la foto de fondo del hero |
| `archive` | sección del archivo (`id="archivo"`) |
| `archive-filter` | cada botón de filtro (`aria-pressed`). `data-collection` = `all` \| `lunas` \| `plumaje` \| `ciudad` \| `horizontes` |
| `archive-count` | número de obras visibles según el filtro |
| `artwork-tile` | cada obra del archivo; `data-slug`, `data-collection` |
| `artwork-image` | `<img>` de una obra dentro de un `artwork-tile` o de una fila de lista |
| `artwork-row` | cada fila de la vista Lista; `data-slug` |
| `price-from` | precio «desde» dentro de `artwork-row` |
| `artwork-viewer` | el diálogo del visor |
| `viewer-image` | `<img>` de la obra principal del visor |
| `viewer-counter` | texto «NN / NN» |
| `viewer-title` | título de la obra en el visor |
| `purchase-open` | (mobile) botón «Adquirir» |
| `purchase-panel` | panel de compra (siempre visible en ≥1024 px; en mobile tras `purchase-open`) |
| `configurator` | configurador de compra |
| `material-group` | `role="radiogroup"` de materiales; opciones `role="radio"` |
| `size-group` | `role="radiogroup"` de formatos; opciones `role="radio"` |
| `quantity-value` | cantidad actual |
| `quantity-decrease` / `quantity-increase` | botones − / + |
| `price-total` | precio total formateado |
| `add-to-cart` | botón «Añadir a la colección» |
| `room-view` | simulación de sala (en el visor y en la sección `#sala`) |
| `room-switch` | `role="radiogroup"` de ambientes («Sala», «Lobby») |
| `room-scene` | contenedor de la imagen del ambiente |
| `room-artwork` | obra enmarcada completa (marco incluido) |
| `room-artwork-image` | `<img>` de la fotografía dentro del marco |
| `room-caption` | rótulo con formato y material actuales |

Secciones por `id`: `archivo`, `retratos`, `bodas`, `sala`, `estudio`, `contacto`.
Marca del pie: `data-testid="footer-wordmark"`.

## Datos de prueba (`ARTWORKS`)

| slug | título | colección | orientación | precio base USD |
|------|--------|-----------|-------------|-----------------|
| `azul-sobre-rosa` | Azul sobre Rosa | plumaje | horizontal | 1800 |
| `el-carpintero` | El Carpintero | plumaje | vertical | 1800 |
| `luna-roja-sobre-brickell` | Luna Roja sobre Brickell | lunas | horizontal | 2400 |
| `chateau-d-if` | Château d’If | horizontes | horizontal | 1900 |

Colecciones y cantidad de obras: lunas 8, plumaje 17, ciudad 9, horizontes 9 (total 43).

## Errores de consola permitidos

`ALLOWED_CONSOLE_ERRORS` (regex): `Permissions policy violation: unload`,
`WebSocket`, `sockjs`, `ERR_CONNECTION_REFUSED`, `Network Error`
(el backend puede no estar disponible en las pruebas).
