# Libro diario local

El libro diario de cada congregación, dentro de recaudacion.ipue.app. Sustituye al Excel «Contabilidad Iglesia Local»: se apuntan las ofrendas de cada culto, los gastos con su tique y las entregas; el recaudador local y el pastor firman dibujando su firma en la pantalla, el balance de cada mes se asienta con las dos firmas, y el libro da en todo momento la caja, el arqueo, los diezmos, el presupuesto, los informes y los recibos.

**Etapa actual:** se apunta y se consulta en el dispositivo. Todavía no hay servidor: nada sale del navegador en el que se escribe.

## Archivos

| Archivo | Qué hace |
|---|---|
| `nucleo.js` | Las reglas, sin pantalla ni red: catálogo de conceptos, lectura de importes, validación, saldos, correcciones, anulaciones, firmas, diezmos, arqueo, balance del mes, presupuesto e informes. Sirve igual en la web, en las pruebas y, más adelante, en el servicio. |
| `datos.js` | Guarda cada libro en el dispositivo (IndexedDB `libro-ipue`, versión 2: apuntes, diezmos, arqueos, archivos de los justificantes, trazos de las firmas, balances y preferencias). Si el navegador no lo permite, trabaja en memoria. También crea el libro de ejemplo del modo `?demo`. |
| `excel.js` | Escribe un `.xlsx` sin librerías (zip y XML) y monta el libro con las hojas del Excel de siempre. |
| `vistas.js` | Elegir entre Envíos y Libro, inicio, registrar (culto, otra entrada, gasto con tique, entrega, saldo anterior), el libro con filtros y la ficha de cada apunte: justificantes, firmas, recibo, corregir y anular. Aquí están también el recuadro de firmar (`firmaPad`) y la hoja para firmar uno o varios apuntes. |
| `control.js` | Arqueo de caja, diezmos, presupuesto y balance del mes. |
| `informes.js` | Informes con gráficas y filtros; descarga en Excel e impresión. |
| `libro.css` | Estilos propios, con el prefijo `lb-`, y lo que se imprime. El resto del diseño es el de `index.html`. |
| `pruebas/nucleo.test.js` | Pruebas de las reglas: `node --test libro/pruebas/*.test.js` |

## Cómo se engancha a la web

`index.html` carga los archivos del libro antes de `app.js`. Al arrancar, `app.js` llama a `LibroIPUE.instalar(puente)` y le pasa lo que necesita: el registro de vistas, el usuario, el estado y unas utilidades. El libro añade dos vistas, `portal` (elegir) y `libro`. Las pantallas de `control.js` e `informes.js` se apuntan en `LibroIPUE.kit.PAG` y usan las utilidades de `kit`.

En `app.js`, `conLibro()` dice si la congregación ve el libro y `entrada()` decide a dónde se va al entrar: a elegir, a Envíos o al Libro. Lo elegido se recuerda mientras dura la sesión (`MODO`) y se cambia desde el menú de la cuenta, «Envíos o Libro diario».

## Quién lo ve

- Las congregaciones de la lista `PILOTO` de `vistas.js`.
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
- **Firmas.** Cada apunte tiene dos: recaudador local y pastor. Se firma dibujando en un recuadro, con el dedo, el lápiz o el ratón; apuntar no es firmar. Cada vez que se firma se guarda un trazo (líneas en una caja de 300 × 120, almacén `traz`) y los apuntes firmados lo citan en `fir[rol].t`: un dibujo vale para todos los apuntes que se firman a la vez. Firma quien ha entrado y, si la otra persona está presente, también ella en el mismo dispositivo, con su nombre. La firma vale para la versión firmada: si el apunte se corrige, hay que firmarlo de nuevo.
- **Balance del mes.** Se asienta cuando el mes ha terminado y con las dos firmas, juntas o cada una en su momento (`firmarBalance`): con una queda pendiente; si las cifras cambian antes de la segunda, la primera deja de valer. Asentado, el libro queda cerrado hasta el último día de ese mes (no se apunta, corrige ni anula nada de esas fechas, tampoco diezmos) y los apuntes cerrados quedan firmados por los dos. Los meses se asientan en orden y se reabren, con motivo, del último hacia atrás.
- **Justificantes.** El apunte guarda la ficha de cada archivo (nombre, tipo y tamaño) y el archivo va aparte. Las fotos se reducen a 1.600 px antes de guardarlas; se admiten fotos y PDF de hasta 6 MB.
- **Recibos.** Un recibo por movimiento, con su mismo número; dos por hoja. Llevan dibujadas las firmas hechas en la aplicación y sitio para la de quien recibe o entrega.
- **Diezmos.** Aparte del libro y sin nombres, como en el Excel: 10 % de diezmo de diezmos y 90 % para el pastor, al céntimo. No cuentan en la caja.
- **Arqueo.** Billetes y monedas contados, menos lo que haya en la caja y no sea del libro, frente al efectivo que da el libro en ese momento.
- **Presupuesto.** Mensual por tipo de entrada y por concepto de salida. La propuesta para el año siguiente es la media mensual real más un 5 % (el Excel dividía siempre entre 12).
- **Catálogo.** Los conceptos base están en `nucleo.js` (`CONCEPTOS`), con su destino (`local`, `nac`, `dis`) y la casilla de Envíos que les corresponde. Cada congregación puede añadir conceptos locales.

## Cuidados al tocar el código

- La página no carga nada de fuera (ver `vendor/LEEME.md`): ni librerías ni tipografías externas. Por eso el Excel y las gráficas están hechos a mano.
- `libro.css` no usa `light-dark()`: `tema.js` solo lo resuelve, para los navegadores antiguos, en la hoja de `index.html`. Los colores salen de las variables.
- `libro.css` se carga antes que la hoja de `index.html`. Para retocar un componente de allí hace falta un selector más específico (`.card.lb-tile`).
- Los formularios guardan con el clic del botón (`alGuardar`), no con el envío del formulario: dentro de un marco aislado el navegador lo bloquea.
- El recuadro de firmar anula `touchstart` y `touchmove`: sin eso, tras un trazo rápido con el dedo el navegador ignora el toque siguiente (el del botón).
- El trazo solo admite `M`, `L`, cifras, puntos y espacios; `dibujo()` quita lo demás antes de pintarlo.
- Al cambiar un archivo, subir su `?v=` en `index.html`.

## Lo que falta

1. Servicio propio («Libro Diario IPUE», en Apps Script) y sincronización: cada registro lleva `sinc = 0` hasta que llegue al servidor. Con él, la numeración definitiva (hoy, dos pestañas abiertas a la vez con el mismo libro pueden repetir número) y los justificantes en Drive.
2. Permisos por función y firma con garantías: hoy la función sale de la sesión, todo queda en el dispositivo y quien lo tiene en la mano puede dibujar cualquier firma, como en un papel. Con el servidor, cada firma quedará ligada a la cuenta de quien firma, cada uno podrá firmar desde su dispositivo y reabrir un mes podrá reservarse al pastor.
3. El cruce como operación propia: proponerlo, partir un apunte en dos destinos y generar la declaración de TPV con el concepto cruzado.
4. Votos como compromiso por familia y mes; recibos de donativos a personas; firma en pantalla de quien recibe el dinero.
5. Lectura automática del tique, como en Envíos.
6. Enlace con Envíos: que la entrega por el cajero prepare la declaración, y cruce de lo declarado con lo apuntado. Diezmos enlazados con su envío.
7. Lo que paga la nacional con el fondo de la congregación (alquiler, suministros).
8. Funcionar sin conexión y poder instalarse en el móvil.
9. Importar el Excel del año en curso.
10. Libro del distrito y, en tesoreria.ipue.app, el libro nacional.
11. Paso a Svelte, con la misma estructura que EDEM (pendiente de decidir el alcance). `nucleo.js`, `datos.js` y `excel.js` no dependen de la pantalla y pasan tal cual.
