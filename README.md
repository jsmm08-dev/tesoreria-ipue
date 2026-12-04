# Formulario Digital Envíos · Tesorería IPUE

Página para que las congregaciones de la IPUE declaren el desglose de cada ingreso al fondo nacional (cajero, TPV o Bizum) con la foto del justificante.

- Dirección: https://recaudacion.ipue.app
- La página es estática (`index.html` + `app.js`). Los envíos van al servicio de Google Apps Script «Tesorería IPUE», que guarda los datos en una hoja de cálculo y los justificantes en Google Drive. Recaudación los revisa en su panel.
- Para probar la página sin enviar nada, añada `?demo` a la dirección.
- Libro diario local (en pruebas): el libro de cada congregación, con ofrendas, gastos con su tique, entregas, firmas dibujadas en la pantalla, recibos, balance del mes asentado con las dos firmas, arqueo, diezmos, presupuesto, informes y descarga en Excel. Al entrar, las congregaciones del piloto eligen entre Envíos y Libro diario; las demás van directamente a Envíos. Ver `libro/LEEME.md`.
- Diseño: el de EDEM (azul IPUE, degradados, tarjetas y campos en píldora, modo día y noche). Tipografía Myriad Pro si está instalada; si no, Source Sans 3.
- Seguridad: la página no carga nada de otros servidores. El lector de justificantes y la tipografía están en `vendor/`, con su control de versiones (ver `vendor/LEEME.md`), y una política de seguridad (Content-Security-Policy) solo permite código de este dominio y envíos al servicio de Google.
