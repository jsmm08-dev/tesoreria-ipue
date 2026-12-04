/* Descargas hechas en el dispositivo (CSV, Excel, justificantes). */
import { toast } from './ui.svelte.js';

/** ¿Está la página dentro de un marco (una vista previa, por ejemplo)? Ahí el navegador puede ignorar descargas e impresiones. */
export function enMarco() {
	try {
		return window.top !== window;
	} catch {
		return true;
	}
}
/** Descarga un archivo hecho en el dispositivo. */
export function bajar(nombre, partes, tipo) {
	const a = document.createElement('a'), u = URL.createObjectURL(new Blob(partes, { type: tipo }));
	a.href = u;
	a.download = nombre;
	document.body.appendChild(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(u), 5000);
	if (enMarco()) toast('Si la descarga no empieza, es por la vista previa: en la web funciona.');
}
/** Texto de una celda de CSV (punto y coma). El apóstrofo evita que Excel tome por fórmula lo que empieza por =, +, - o @. */
export function celdaCSV(v) {
	v = String(v == null ? '' : v);
	if (/^[=+\-@\t\r]/.test(v)) v = "'" + v;
	return /[";\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
}
/** Descarga filas como CSV que abre Excel: punto y coma, con marca de UTF-8. */
export function bajarCSV(nombre, filas) {
	bajar(nombre, ['﻿' + filas.map((f) => f.map(celdaCSV).join(';')).join('\r\n')], 'text/csv;charset=utf-8');
}
