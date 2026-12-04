# Librerías propias (vendor/)

La web no carga código de otros servidores. El lector de justificantes, sus datos en español y la tipografía se sirven desde recaudacion.ipue.app. La página tiene una política de seguridad (Content-Security-Policy, definida en `vite.config.js`) que solo permite cargar código de este dominio y enviar datos al servicio de Google. Si alguien lograra colar código, el navegador lo bloquearía.

Esta carpeta está en `static/vendor/` y se publica como `vendor/`. Svelte, SvelteKit y Vite son otra cosa: solo se usan para compilar, están en `package.json` y los lleva `npm`.

| Carpeta | Paquete de npm | Para qué |
|---|---|---|
| `tesseract/` | tesseract.js | Lector de justificantes en el móvil (lectura B) |
| `tesseract-core/` | tesseract.js-core | Motor del lector (WebAssembly) |
| `tessdata-spa/` | @tesseract.js-data/spa | Datos del español (`4.0.0_best_int`, los mismos que se usaban desde jsDelivr) |
| `source-sans-3/` y `fuentes.css` | @fontsource/source-sans-3 | Tipografía (licencia OFL) |

Cada paquete está en una carpeta con su número de versión. `versiones.json` guarda la versión, la huella del registro de npm y la huella sha256 de cada archivo.

## Control de versiones

- **Cada lunes**, GitHub comprueba en npm si hay versiones nuevas (`.github/workflows/librerias.yml`). Si las hay, abre una incidencia («issue») en el repositorio y GitHub te avisa por correo.
- **En cada cambio**, GitHub comprueba que los archivos coinciden con `versiones.json` (también antes de compilar y publicar). Si alguien cambiara un archivo a mano, la comprobación falla.
- **Actualizar:**
  ```sh
  node herramientas/actualizar-vendor.mjs comprobar   # qué hay nuevo
  node herramientas/actualizar-vendor.mjs instalar    # última versión compatible
  ```
  El programa descarga del registro oficial de npm, rechaza cualquier archivo cuya huella no coincida con la publicada, borra la versión anterior y actualiza las rutas en `src/lib/vendor.js` y `fuentes.css`. Después hay que compilar (`npm run build`), probar la lectura de un justificante (`?demo`) y publicar.
- **Versiones principales nuevas** (por ejemplo, de 5.x a 6.x): nunca se instalan solas, porque pueden cambiar cómo lee el lector. Se piden expresamente, por ejemplo `instalar tesseract.js@6.0.0`, y se prueban antes.
- **`tema.js`** (el que recuerda el modo noche antes de pintar) es un archivo de este dominio, no código dentro de la página: no necesita huella en la política de seguridad. Las huellas de lo que SvelteKit pone dentro de `index.html` las calcula la compilación.
