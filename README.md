# Tesorería IPUE · recaudacion.ipue.app

La web de las congregaciones de la IPUE para Tesorería. Tiene dos partes, que van de la mano:

- **Formulario Digital Envíos:** cada congregación declara el desglose de sus ingresos al fondo nacional (cajero, TPV o Bizum) con la foto del justificante. Los envíos van al servicio de Google Apps Script «Tesorería IPUE», que guarda los datos en una hoja de cálculo y los justificantes en Google Drive. Recaudación los revisa en su panel.
- **Libro diario local** (en pruebas): el libro de cada congregación, con ofrendas, gastos con su tique, entregas, firmas dibujadas en la pantalla, recibos, balance del mes asentado con las dos firmas, arqueo, diezmos, presupuesto, informes y descarga en Excel. Lo que sale de la caja por el cajero y lo que entra por TPV o Bizum se declara en Envíos desde el propio libro, con el desglose ya puesto. Ver `src/lib/libro/LEEME.md`.

Al entrar, las congregaciones del piloto eligen entre Envíos y Libro diario; las demás van directamente a Envíos.

- Dirección: https://recaudacion.ipue.app
- Para probarla sin enviar nada, añada `?demo` a la dirección.

## Cómo está hecha

**Svelte 5 (runas) y SvelteKit 3**, en JavaScript, compilada a una web estática. Es la misma base que EDEM, para que pasar esto a EDEM sea mover carpetas y no reescribir.

| Carpeta | Qué hay |
|---|---|
| `src/routes/` | Las pantallas. Cada carpeta es una dirección: `/entrar`, `/elegir`, `/portal`, `/envios/…` y `/libro/…`. `+layout.svelte` es la raíz: cabecera, guardia de la sesión y avisos. |
| `src/lib/comun/` | Lo que comparten las dos partes: la sesión, el acceso al servicio, formatos, iconos, hojas, descargas, la pantalla (`pantalla.svelte.js`: tramos de ancho) y la barra lateral de las pantallas anchas. |
| `src/lib/envios/` | Envíos: catálogo, reglas (con pruebas), lector de justificantes, modo de prueba y los pasos de «Declarar un ingreso». |
| `src/lib/libro/` | Libro diario: las reglas (`nucleo.js`, con pruebas), los datos en el dispositivo, el Excel, el enlace con Envíos y las piezas de las pantallas. |
| `src/app.css`, `src/lib/libro/libro.css` | El diseño: el de EDEM (azul IPUE, degradados, tarjetas y campos en píldora, modo día y noche). Tipografía Myriad Pro si está instalada; si no, Source Sans 3. |
| `src/anchos.css` | Dónde va cada cosa según el ancho de la pantalla (ver «Se adapta a cada pantalla»). |
| `static/` | Lo que se publica tal cual: `vendor/` (lector y tipografía propios), `tema.js` y `CNAME`. |
| `herramientas/` | `actualizar-vendor.mjs` (librerías propias) y `vista-previa.mjs` (la web en un solo archivo). |

Las direcciones van detrás de `#` (`recaudacion.ipue.app/#/libro/culto`): así la web sigue siendo un solo `index.html` y se puede alojar en cualquier sitio, también dentro de EDEM o de una aplicación.

## Se adapta a cada pantalla

La misma web se reparte de forma distinta según el ancho de la pantalla, y cambia sola al girar el dispositivo o al cambiar el tamaño de la ventana, sin perder lo que se esté escribiendo.

| Tramo | Ancho de la ventana | Cómo se ve |
|---|---|---|
| Móvil | menos de 700 px | Una columna, como siempre. |
| Media | de 700 a 1023 px | Tableta en vertical o móvil apaisado: dos columnas. Sin barra lateral: se navega con los botones de cada pantalla. |
| Ancha | 1024 px o más | Tableta en horizontal u ordenador: un tablero como el del Panel de Recaudación. Barra lateral plegable con todas las secciones, indicadores, listas en forma de tabla, formularios con su resumen al lado y fichas que se abren a la derecha. |
| Extra | 1500 px o más | Monitor grande: más columnas en las tablas. |

- Las medidas están en `src/lib/comun/pantalla.svelte.js` (`TRAMOS`) y, las mismas, en `src/anchos.css`. Si se cambian, en los dos sitios.
- `src/anchos.css` decide dónde va cada cosa. La barra lateral depende del ancho de la ventana. El reparto de cada pantalla depende del ancho que le queda a su contenido (consultas de contenedor, `@container pag`), que cambia al plegar la barra; y cada lista se vuelve tabla según el ancho de su tarjeta (`@container lista`). En un navegador antiguo, sin consultas de contenedor, todo queda en una columna.
- En el código de las pantallas solo se pregunta por el tramo (`pantalla.ancha`) para lo que se enseña únicamente cuando hay sitio: los indicadores, la gráfica del año o el resumen que acompaña a un formulario.
- La barra lateral empieza plegada (solo iconos) por debajo de 1280 px si hay ratón, y desplegada en las pantallas táctiles. Lo que elija cada persona se recuerda en su navegador (`tes.barra`).
- **Para una pantalla nueva:** se escribe en el orden que debe tener en el móvil y se envuelve en `.pg` con sus partes (`.pg-top`, `.pg-main`, `.pg-side`, `.pg-pie`). En el móvil esos envoltorios no existen; con sitio, `.pg-main` va a la izquierda y `.pg-side` a la derecha. Las variantes están explicadas en `src/anchos.css`.

## Trabajar con ella

Hace falta Node 22.17 o posterior.

```sh
npm install            # una vez
npm run dev            # la web en el ordenador, recargando al guardar (añada ?demo para no tocar el servicio)
npm test               # pruebas de las reglas (libro, Envíos y el enlace entre los dos)
npm run build          # compila en build/
npm run vista-previa   # la web entera en un solo archivo, siempre de prueba: previa/Vista previa - Tesoreria IPUE.html
```

## Publicar

`.github/workflows/publicar.yml` pasa las pruebas y compila en cada cambio de cualquier rama. En `main`, además, publica `build/` en GitHub Pages. Para eso, en el repositorio, **Settings → Pages → Build and deployment → Source** es **GitHub Actions** desde el 4 de diciembre de 2026 (antes era «Deploy from a branch», cuando la web no se compilaba).

**Marcha atrás.** Si la web publicada diera un problema, en la pestaña **Actions** → «Volver a la web anterior» → **Run workflow** se vuelve a publicar, en un minuto, la web anterior al paso a Svelte (la del 1 de diciembre de 2026). No toca el código. Para volver a la actual: **Actions** → «Publicar» → **Run workflow**, en `main`.

## Seguridad

- La página no carga nada de otros servidores. El lector de justificantes y la tipografía están en `static/vendor/`, con su control de versiones (ver `static/vendor/LEEME.md`).
- Una política de seguridad (Content-Security-Policy, en `vite.config.js`) solo permite código de este dominio y envíos al servicio de Google. La compilación calcula sola las huellas de lo que va dentro de `index.html`.
- Las pruebas y la vista previa nunca hablan con el servicio real.
