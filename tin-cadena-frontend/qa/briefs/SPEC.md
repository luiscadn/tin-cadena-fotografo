# Tin Cadena — Especificación de experiencia (UX/UI)

Fuente de verdad para las pruebas de aceptación. Describe **lo que ve y hace el
visitante**, nunca cómo está construido. Las pruebas se escriben solo a partir de
este documento y de `CONTRACT.md` (selectores y datos de prueba).

Sitio: galería pública de fotografía de autor de Tin Cadena (Miami). Vende obras
impresas en edición limitada y ofrece retratos y bodas. Idioma: español.

Viewports de referencia:

| nombre   | tamaño    |
|----------|-----------|
| mobile   | 390 × 844 |
| tablet   | 1024 × 768 |
| laptop   | 1280 × 800 |
| desktop  | 1440 × 900 |
| wide     | 1920 × 1080 |

Paleta del sitio: fondo tinta `#0F0E0C`, marfil `#F4EFE4`, superficie `#161411`,
acento ascua `#E0633A`, textos secundarios `#A49C8E` / `#C9C2B4` / `#7D7569`.
Tipografías del sitio: **Cormorant** / **Cormorant Garamond** (títulos y textos
editoriales), **Hanken Grotesk** (interfaz), **IBM Plex Mono** (cifras),
**Pinyon Script** (firma). Ninguna otra familia debe aparecer en el sitio público.

---

## 1. Entrada y carga

1.1 En la primera visita de la sesión se muestra una intro con un texto y un botón
    «Saltar intro». Al pulsarlo, la intro desaparece en menos de 2,5 s y el contenido
    queda usable.
1.2 En una segunda carga dentro de la misma sesión la intro no vuelve a aparecer.
1.3 Con `prefers-reduced-motion: reduce` la intro no aparece y todo el contenido es
    visible sin animaciones bloqueantes.
1.4 Mientras la intro está visible no se puede hacer scroll de la página.
1.5 No hay errores de JavaScript (`pageerror`) en ninguna interacción de este documento.
    Los mensajes de consola de error están prohibidos salvo los listados en `CONTRACT.md`.

## 2. Navegación y menú

2.1 La barra superior siempre visible muestra: botón de menú, marca «Tin Cadena»,
    acceso («Ingresar» o el usuario) y la bolsa con su contador entre paréntesis.
2.2 El botón de menú expone su estado con `aria-expanded`. Al abrir, el menú ocupa
    toda la pantalla y lista las 4 colecciones y los enlaces secundarios
    (Retratos, Bodas, Ver en su sala, Estudio, Contacto).
2.3 Con el menú cerrado sus enlaces no son alcanzables con el teclado. Con el menú
    abierto sí lo son. `Escape` lo cierra.
2.4 Elegir una colección en el menú cierra el menú, lleva al Archivo y deja aplicado
    el filtro de esa colección.
2.5 Mientras el menú está abierto la página de fondo no hace scroll.

## 3. Hero (índice de colecciones)

3.1 Muestra exactamente 4 colecciones: «Lunas de Miami», «Plumaje», «Ciudad Nocturna»,
    «Horizontes». Una está activa en todo momento.
3.2 Ningún nombre de colección se parte a mitad de palabra en ningún viewport
    (una palabra nunca ocupa dos líneas).
3.3 Sin interacción, la colección activa cambia sola en menos de 8 s.
3.4 Pasar el cursor (desktop) o enfocar con teclado una colección la vuelve activa.
3.5 Al activar una colección (clic/Enter) se llega al Archivo filtrado por ella.
3.6 La foto de fondo cubre todo el hero en todos los viewports: no quedan franjas
    vacías arriba, abajo ni a los lados.

## 4. Archivo de obras

4.1 Filtros: «Todas» + las 4 colecciones. Exactamente un filtro está activo
    (`aria-pressed="true"`). Al filtrar, solo quedan obras de esa colección y el
    contador de obras coincide con las visibles.
4.2 Cada obra muestra su imagen sin deformar: la proporción mostrada coincide con la
    proporción natural de la imagen (tolerancia ±3 %).
4.3 Vista «Mosaico» y «Lista» (desktop). En lista cada fila muestra título, colección
    y precio «desde».
4.4 El precio «desde» de una obra es el total más bajo que se puede configurar para
    ella (formato más pequeño + material más económico, cantidad 1).
4.5 Abrir una obra (clic o Enter) abre el visor de esa misma obra.

## 5. Visor de obra

5.1 Se abre como diálogo modal (`role="dialog"`, `aria-modal="true"`) con el título
    de la obra. La página de fondo no hace scroll mientras está abierto.
5.2 La foto principal se ve completa: proporción mostrada = proporción natural ±2 %,
    sin recortes, y cabe entera dentro del viewport.
5.3 «Siguiente»/«Anterior» y las flechas del teclado recorren las obras de la misma
    colección de forma circular. El contador «NN / NN» se actualiza.
5.4 `Escape` y «Cerrar» cierran el visor y el foco vuelve al elemento que lo abrió.
5.5 El foco del teclado queda atrapado dentro del visor mientras está abierto.
5.6 En mobile, un botón «Adquirir» abre el panel de compra completo dentro del viewport,
    desplazable, con opción de cerrarlo.
5.7 «Ver en una sala» alterna a la simulación de sala (sección 7) con la obra actual,
    y se puede volver a «Ver la obra».

## 6. Configurador de compra

6.1 Material: dos opciones, «TruLife® Acrylic» y «ChromaLuxe® Metal», como grupo de
    radio accesible (una sola seleccionada, flechas del teclado cambian la selección).
6.2 Formato: tres opciones «Classic», «Statement», «Collector», también como grupo
    de radio accesible. Cada opción muestra sus medidas.
6.3 Precio total = precio base de la obra × multiplicador de formato
    (Classic 1, Statement 1,5, Collector 2) × (1 + recargo de material:
    Acrylic 20 %, Metal 10 %) × cantidad. Se muestra en USD, formato `$2,970`
    (separador de miles, sin centavos si son cero) y se actualiza al instante.
6.4 Cantidad entre 1 y 10; los botones − y + se deshabilitan en los límites.
6.5 «Añadir a la colección» agrega la obra a la bolsa: el contador de la bolsa en la
    barra superior aumenta en la cantidad elegida y se muestra una confirmación.
6.6 **Ningún texto del configurador se desborda ni se corta** (todo texto cabe en su
    caja, sin scroll horizontal interno) en mobile, tablet, laptop, desktop y wide.
6.7 **Coherencia estética**: el configurador usa solo las tipografías del sitio
    (títulos en Cormorant, interfaz en Hanken Grotesk, cifras en IBM Plex Mono) y
    los colores de la paleta. El indicador de foco es visible y usa un color de la
    paleta (no el azul por defecto del navegador).
6.8 En mobile cada control táctil mide al menos 44 × 44 px.

## 7. Simulación de sala («Véala en su pared»)

7.1 Hay dos ambientes, «Sala» y «Lobby», seleccionables como grupo de radio.
7.2 **La obra enmarcada conserva la proporción de la fotografía original**
    (horizontal se ve horizontal, vertical se ve vertical): proporción del área de
    la foto dentro del marco = proporción natural ±3 %, sin recortes.
7.3 El tamaño relativo de la obra en la pared crece con el formato:
    Classic < Statement < Collector (medido por el área en pantalla).
7.4 La obra enmarcada queda completamente dentro de la imagen del ambiente en ambos
    ambientes, en todos los formatos y viewports.
7.5 Cambiar el material o el formato en el configurador se refleja en la simulación
    del visor; un rótulo indica el formato y el material actuales.
7.6 La sección «Véala en su pared» de la página principal usa el mismo componente y
    cumple 7.1–7.4.

## 8. Servicios, estudio y contacto

8.1 Secciones «Retratos» y «Bodas» con su texto y un botón de reserva que abre un
    correo (`mailto:`) con un asunto que menciona el servicio.
8.2 Sección de contacto con un botón «Escribir al estudio» (`mailto:`).
8.3 El pie muestra la marca «TIN CADENA» completa, sin cortarse en ningún viewport.

## 9. Calidad general

9.1 Sin scroll horizontal de la página en ningún viewport.
9.2 Ningún título (`h1`–`h3`) se desborda de su contenedor.
9.3 Todas las imágenes de contenido tienen `alt` no vacío (las decorativas `alt=""`
    o `aria-hidden`).
9.4 Las imágenes de obras se sirven en AVIF o WebP y ninguna pesa más de 400 KB.
9.5 Accesibilidad: análisis axe sin violaciones `critical` ni `serious` en la página
    principal, con el menú abierto y con el visor abierto.
9.6 Todo control interactivo es alcanzable con Tab y muestra un indicador de foco visible.
