# Librerías propias (vendor/)

La web no carga código de otros servidores. El lector de justificantes, sus datos en español y la tipografía se sirven desde recaudacion.ipue.app. La página tiene una política de seguridad (Content-Security-Policy, en `index.html`) que solo permite cargar código de este dominio y enviar datos al servicio de Google. Si alguien lograra colar código, el navegador lo bloquearía.

| Carpeta | Paquete de npm | Para qué |
|---|---|---|
| `tesseract/` | tesseract.js | Lector de justificantes en el móvil (lectura B) |
| `tesseract-core/` | tesseract.js-core | Motor del lector (WebAssembly) |
| `tessdata-spa/` | @tesseract.js-data/spa | Datos del español (`4.0.0_best_int`, los mismos que se usaban desde jsDelivr) |
| `source-sans-3/` y `fuentes.css` | @fontsource/source-sans-3 | Tipografía (licencia OFL) |

Cada paquete está en una carpeta con su número de versión. `versiones.json` guarda la versión, la huella del registro de npm y la huella sha256 de cada archivo.

## Control de versiones

- **Cada lunes**, GitHub comprueba en npm si hay versiones nuevas (`.github/workflows/librerias.yml`). Si las hay, abre una incidencia («issue») en el repositorio y GitHub te avisa por correo.
- **En cada cambio** que toque `vendor/`, `app.js` o `herramientas/`, GitHub comprueba que los archivos coinciden con `versiones.json`. Si alguien cambiara un archivo a mano, la comprobación falla.
- **Actualizar:**
  ```sh
  node herramientas/actualizar-vendor.mjs comprobar   # qué hay nuevo
  node herramientas/actualizar-vendor.mjs instalar    # última versión compatible
  ```
  El programa descarga del registro oficial de npm, rechaza cualquier archivo cuya huella no coincida con la publicada, borra la versión anterior y actualiza las rutas en `app.js` y `fuentes.css`. Después hay que probar la lectura de un justificante (`?demo`) y publicar.
- **Versiones principales nuevas** (por ejemplo, de 5.x a 6.x): nunca se instalan solas, porque pueden cambiar cómo lee el lector. Se piden expresamente, por ejemplo `instalar tesseract.js@6.0.0`, y se prueban antes.
- **El `<script>` pequeño de `index.html`** (el que recuerda el modo noche) tiene su huella en la política de seguridad. Si se cambia, hay que poner la huella nueva en `script-src`, o el navegador lo bloqueará.
