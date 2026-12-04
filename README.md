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
| `src/lib/comun/` | Lo que comparten las dos partes: la sesión, el acceso al servicio, formatos, iconos, hojas y descargas. |
| `src/lib/envios/` | Envíos: catálogo, reglas (con pruebas), lector de justificantes, modo de prueba y los pasos de «Declarar un ingreso». |
| `src/lib/libro/` | Libro diario: las reglas (`nucleo.js`, con pruebas), los datos en el dispositivo, el Excel, el enlace con Envíos y las piezas de las pantallas. |
| `src/app.css`, `src/lib/libro/libro.css` | El diseño: el de EDEM (azul IPUE, degradados, tarjetas y campos en píldora, modo día y noche). Tipografía Myriad Pro si está instalada; si no, Source Sans 3. |
| `static/` | Lo que se publica tal cual: `vendor/` (lector y tipografía propios), `tema.js` y `CNAME`. |
| `herramientas/` | `actualizar-vendor.mjs` (librerías propias) y `vista-previa.mjs` (la web en un solo archivo). |

Las direcciones van detrás de `#` (`recaudacion.ipue.app/#/libro/culto`): así la web sigue siendo un solo `index.html` y se puede alojar en cualquier sitio, también dentro de EDEM o de una aplicación.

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

`.github/workflows/publicar.yml` pasa las pruebas y compila en cada cambio de cualquier rama. En `main`, además, publica `build/` en GitHub Pages. Para eso, en el repositorio, **Settings → Pages → Build and deployment → Source** tiene que ser **GitHub Actions** (antes era «Deploy from a branch», cuando la web no se compilaba).

## Seguridad

- La página no carga nada de otros servidores. El lector de justificantes y la tipografía están en `static/vendor/`, con su control de versiones (ver `static/vendor/LEEME.md`).
- Una política de seguridad (Content-Security-Policy, en `vite.config.js`) solo permite código de este dominio y envíos al servicio de Google. La compilación calcula sola las huellas de lo que va dentro de `index.html`.
- Las pruebas y la vista previa nunca hablan con el servicio real.
