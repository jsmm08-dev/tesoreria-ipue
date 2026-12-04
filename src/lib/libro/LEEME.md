# Libro diario local

El libro diario de cada congregación, dentro de recaudacion.ipue.app. Sustituye al Excel «Contabilidad Iglesia Local»: se apuntan las ofrendas de cada culto, los gastos con su tique y las entregas; el recaudador local y el pastor firman dibujando su firma en la pantalla, el balance de cada mes se asienta con las dos firmas, y el libro da en todo momento la caja, el arqueo, los diezmos, el presupuesto, los informes y los recibos.

**Etapa actual:** se apunta y se consulta en el dispositivo. Todavía no hay servidor: nada sale del navegador en el que se escribe.

## Archivos

Está hecho en Svelte 5 (runas) sobre SvelteKit 3, como el resto de la web. Las reglas y los datos no dependen de la pantalla.

| Archivo (en `src/lib/libro/`) | Qué hace |
|---|---|
| `nucleo.js` | Las reglas, sin pantalla ni red: catálogo de conceptos, lectura de importes, validación, saldos, correcciones, anulaciones, firmas, enlace con el envío, diezmos, arqueo, balance del mes, presupuesto e informes. Sirve igual en la web, en las pruebas y, más adelante, en el servicio. |
| `enlace.js` | La correspondencia entre el libro y Envíos, también sin pantalla: en qué ingresos se reparte una entrega por el cajero, en qué casilla va cada concepto, qué falta por declarar y cómo se anota en el libro un envío ya hecho. |
| `datos.js` | Guarda cada libro en el dispositivo (IndexedDB `libro-ipue`, versión 2: apuntes, diezmos, arqueos, archivos de los justificantes, trazos de las firmas, balances y preferencias). Si el navegador no lo permite, trabaja en memoria. También crea el libro de ejemplo del modo `?demo`. |
| `excel.js` | Escribe un `.xlsx` sin librerías (zip y XML) y monta el libro con las hojas del Excel de siempre. Se carga solo cuando se pide la descarga. |
| `libro.svelte.js` | El libro abierto (`libro.L`) y lo que se hace con él: abrirlo, cambiar de año, guardar. Cada guardado publica un libro nuevo y las pantallas se recalculan solas. Aquí está `PILOTO`. |
| `guardar.svelte.js` | Estado de un formulario que guarda apuntes: errores, avisos y la segunda pulsación que piden los avisos. |
| `declarar.js` | El puente con el asistente de Envíos: abrirlo con la declaración ya rellena y dejar anotado en el libro con qué envío se declaró. |
| `formato.js`, `archivos.js`, `impresion.svelte.js`, `ficha.svelte.js` | Formatos (céntimos y fechas), fotos y PDF de los justificantes, lo que se manda a imprimir y la ficha que está abierta. |
| `FirmaPad.svelte`, `HojaFirmar.svelte`, `Trazo.svelte`, `FirmaPuesta.svelte` | Firmar: el recuadro táctil, la hoja para firmar uno o varios apuntes y el dibujo de una firma guardada. |
| `Detalle.svelte`, `Fila.svelte`, `Recibo.svelte`, `Adjunto.svelte` | La ficha de un apunte (ver, justificantes, firmas, corregir y anular), su línea en las listas (con sitio, la fila de una tabla), su recibo y cada justificante. |
| `AnotarEntrega.svelte`, `YaDeclarado.svelte` | De Envíos al libro: anotar como entrega un envío ya hecho, o enlazar un ingreso del libro con el envío que le corresponde. |
| `Cab`, `Opciones`, `Destinos`, `Seg`, `Fecha`, `Etq`, `Aviso`, `BotonArchivo`, `Miniatura`, `ConceptoNuevo`, `TablaArqueo`, `Veredicto`, `ZonaImpresion` (`.svelte`) | Piezas pequeñas que comparten las pantallas. |
| `GraficaMeses.svelte`, `Contexto.svelte`, `CabFilas.svelte` | Para las pantallas anchas: la gráfica de entradas y salidas de los doce meses (inicio e informes), la caja y los últimos apuntes que acompañan a un formulario, y la cabecera de las tablas de apuntes. El reparto según el ancho está en `src/anchos.css` (ver el README). |
| `libro.css` | Estilos propios, con el prefijo `lb-`, y lo que se imprime. El resto del diseño está en `src/app.css`. |
| `nucleo.test.js`, `enlace.test.js` | Pruebas de las reglas: `npm test` |

Las pantallas están en `src/routes/libro/`, una carpeta por dirección: el inicio (`+page.svelte`), `saldo-anterior`, `culto`, `entrada`, `gasto`, `entrega`, `envios` (lo que falta por declarar), `apuntes` (el libro completo), `balance`, `arqueo`, `diezmos`, `presupuesto` e `informes`. `+layout.svelte` abre el libro antes de pintar cualquiera de ellas.

## Cómo se engancha a la web

- `src/routes/+layout.svelte` es la raíz: guarda la sesión y decide a dónde se va. `conLibro()` dice si la congregación ve el libro y `entrada()`, a dónde se va al entrar: a elegir (`/portal`), a Envíos o al Libro. Lo elegido se recuerda mientras dura la sesión (`sesion.modo`) y se cambia desde el menú de la cuenta, «Envíos o Libro diario».
- El libro y el año elegido se recuerdan mientras dura la pestaña: al recargar se sigue en la misma pantalla.
- Para llevarlo a EDEM basta con mover `src/lib/libro/` y `src/routes/libro/`: no dependen del resto salvo de `src/lib/comun/` (sesión, formatos y hojas) y, para el enlace, de `src/lib/envios/`.

## Quién lo ve

- Las congregaciones de la lista `PILOTO` de `libro.svelte.js`.
- Cualquiera que entre con `?libro` en la dirección.
- El modo de prueba (`?demo`), con un libro de ejemplo que no se guarda.

Las demás congregaciones entran directamente a Envíos, como hasta ahora.

## Reglas del libro

- **Importes en céntimos** (enteros) y **fechas en texto** `AAAA-MM-DD`. Un importe que no se entiende no se guarda: la pantalla lo señala.
- **Un libro por congregación y año** (`I137-2026`). El libro del año nuevo hereda los conceptos propios y el presupuesto, y propone como saldo anterior el efectivo con que cerró el anterior, que sigue pudiéndose abrir y completar.
- **La cuenta sale de la vía.** El efectivo está en la caja. Lo que entra por TPV, Bizum o transferencia no pasa por la caja: entra en la nacional.
- **Destino en la nacional** (`dn`). Un aporte nacional o distrital cobrado por TPV o Bizum va directo, con su concepto. Lo local (ofrendas, protemplo, votos) va a donde se elija: a un fondo de la congregación (alquiler, suministros, ahorro o deuda) o a un aporte.
- **Cruce.** Lo local que se declara a la nacional como un aporte cubre ese aporte con dinero que ya está allí; su efectivo, si lo había en la caja, pasa a ser fondo local. Por eso descuenta de lo pendiente de entregar (`saldos().cruzado`). El cruce con diezmos no va por aquí: el diezmo se apunta en Diezmos con la vía TPV y el efectivo, como ofrenda en la caja.
- **Pendiente de entregar.** Lo que se recoge en efectivo para la nacional o el distrito es de ellos desde que se recoge: queda pendiente hasta que se anota la entrega. Fondo local = caja − pendiente.
- **Nada se borra.** Corregir un apunte guarda quién, cuándo y lo que había; anular exige un motivo y el apunte sigue en el libro, tachado. La única excepción es «Vaciar este libro de prueba», que existe mientras nada sale del dispositivo y hay que quitarla cuando haya servidor.
- **Firmas.** Cada apunte tiene dos: recaudador local y pastor. Se firma dibujando en un recuadro, con el dedo o con el lápiz, y solo en pantallas táctiles (móvil, tableta u ordenador táctil): el ratón no firma. Apuntar no es firmar. Cada vez que se firma se guarda un trazo (líneas en una caja de 300 × 120, almacén `traz`) y los apuntes firmados lo citan en `fir[rol].t`: un dibujo vale para todos los apuntes que se firman a la vez. Firma quien ha entrado y, si la otra persona está presente, también ella en el mismo dispositivo, con su nombre. La firma vale para la versión firmada: si el apunte se corrige, hay que firmarlo de nuevo.
- **Balance del mes.** Se asienta cuando el mes ha terminado y con las dos firmas, juntas o cada una en su momento (`firmarBalance`): con una queda pendiente; si las cifras cambian antes de la segunda, la primera deja de valer. Asentado, el libro queda cerrado hasta el último día de ese mes (no se apunta, corrige ni anula nada de esas fechas, tampoco diezmos) y los apuntes cerrados quedan firmados por los dos. Los meses se asientan en orden y se reabren, con motivo, del último hacia atrás.
- **Entregas.** Por el cajero o en mano. Por el cajero, en la cuenta nacional, van juntos los aportes nacionales y los distritales; la pantalla dice en cuántos ingresos se reparte (el alquiler va siempre aparte) y qué concepto escribir en cada uno. En mano no pasa por Envíos.
- **Libro y Envíos, de la mano.** Lo que sale de la caja por el cajero, y lo que entra por TPV o Bizum, es lo mismo que se declara a Recaudación. Desde «Envíos del libro» se declara con el desglose ya puesto y sin poder cambiarlo (se corrige en el libro): solo falta la foto. Al enviarlo, cada apunte guarda su envío (`env = { id, por, en }`); no es una corrección, así que las firmas siguen valiendo. Al revés, un envío de cajero hecho en Envíos se anota en el libro como entrega, o se enlaza con la que ya estaba apuntada. Los diezmos cobrados por TPV o Bizum van en la declaración de ese día; los diezmos en efectivo aún no están enlazados.
- **Justificantes.** El apunte guarda la ficha de cada archivo (nombre, tipo y tamaño) y el archivo va aparte. Las fotos se reducen a 1.600 px antes de guardarlas; se admiten fotos y PDF de hasta 6 MB.
- **Recibos.** Un recibo por movimiento, con su mismo número; dos por hoja. Llevan dibujadas las firmas hechas en la aplicación y sitio para la de quien recibe o entrega.
- **Diezmos.** Aparte del libro y sin nombres, como en el Excel: 10 % de diezmo de diezmos y 90 % para el pastor, al céntimo. No cuentan en la caja.
- **Arqueo.** Billetes y monedas contados, menos lo que haya en la caja y no sea del libro, frente al efectivo que da el libro en ese momento.
- **Presupuesto.** Mensual por tipo de entrada y por concepto de salida. La propuesta para el año siguiente es la media mensual real más un 5 % (el Excel dividía siempre entre 12).
- **Catálogo.** Los conceptos base están en `nucleo.js` (`CONCEPTOS`), con su destino (`local`, `nac`, `dis`) y la casilla de Envíos que les corresponde. Cada congregación puede añadir conceptos locales.

## Cuidados al tocar el código

- La página no carga nada de fuera (ver `static/vendor/LEEME.md`): ni librerías ni tipografías externas. Por eso el Excel y las gráficas están hechos a mano.
- `libro.css` se carga antes que `app.css` (así lo importa `src/routes/+layout.svelte`). Para retocar un componente de `app.css` hace falta un selector más específico (`.card.lb-tile`).
- Las piezas no llevan estilos propios (`<style>`): todo el diseño está en las dos hojas, con las mismas clases que EDEM.
- Los formularios guardan con el clic del botón (`alIntro`, en `src/lib/comun/dom.js`), no con el envío del formulario: dentro de un marco aislado el navegador lo bloquea.
- El recuadro de firmar solo acepta toques (`pointerType` «touch» o «pen») y anula `touchstart` y `touchmove`: sin eso, tras un trazo rápido con el dedo el navegador ignora el toque siguiente (el del botón).
- El trazo solo admite `M`, `L`, cifras, puntos y espacios; `Trazo.svelte` quita lo demás antes de pintarlo.
- `datos.js` modifica el libro en el sitio; `libro.svelte.js` publica una copia nueva tras cada guardado. Las pantallas leen siempre `libro.L` y no guardan referencias de un guardado a otro.
- Lo que se imprime es una copia fija del documento (`ZonaImpresion.svelte`): no cambia aunque se cierre la pantalla que lo pidió.
- Las mismas marcas que usan las pruebas automáticas (`id` y `data-…`) se conservan de la versión anterior: no cambiarlas sin cambiar las pruebas.

## Lo que falta

1. Servicio propio («Libro Diario IPUE», en Apps Script) y sincronización: cada registro lleva `sinc = 0` hasta que llegue al servidor. Con él, la numeración definitiva (hoy, dos pestañas abiertas a la vez con el mismo libro pueden repetir número) y los justificantes en Drive.
2. Permisos por función y firma con garantías: hoy la función sale de la sesión, todo queda en el dispositivo y quien lo tiene en la mano puede dibujar cualquier firma, como en un papel. Con el servidor, cada firma quedará ligada a la cuenta de quien firma, cada uno podrá firmar desde su dispositivo y reabrir un mes podrá reservarse al pastor.
3. El cruce como operación propia: proponerlo y partir un apunte en dos destinos. (La declaración de TPV ya sale con el concepto cruzado.)
4. Votos como compromiso por familia y mes; recibos de donativos a personas; firma en pantalla de quien recibe el dinero.
5. Lectura automática del tique, como en Envíos.
6. Enlace con Envíos, lo que queda: los diezmos en efectivo con su envío, lo declarado por TPV o Bizum directamente en Envíos (hoy no se anota solo en el libro), el reparto entre varios datáfonos y ver en el libro el estado del envío (en revisión, conciliado o con incidencia).
7. Lo que paga la nacional con el fondo de la congregación (alquiler, suministros).
8. Funcionar sin conexión y poder instalarse en el móvil.
9. Importar el Excel del año en curso.
10. Libro del distrito y, en tesoreria.ipue.app, el libro nacional.
11. Unirlo a EDEM: ya está en Svelte 5 con runas y SvelteKit 3; faltará adaptar las capas de EDEM (dominios, internacionalización y su sesión).
