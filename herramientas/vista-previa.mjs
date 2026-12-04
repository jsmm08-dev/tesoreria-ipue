#!/usr/bin/env node
/**
 * Vista previa en un solo archivo.
 *
 *   npm run vista-previa
 *
 * Compila la aplicación en modo «previa» (todo dentro de index.html, siempre en modo de prueba y ya dentro con la congregación de
 * ejemplo) y mete en el mismo archivo lo poco que quedaba fuera: la tipografía y el arranque del tema. El resultado se abre con doble
 * clic o se enseña dentro de un marco, sin servidor y sin red: no carga nada de fuera ni envía nada.
 * Sale en previa/Vista previa - Tesoreria IPUE.html
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..'), ESTATICO = join(RAIZ, 'static');
const SALIDA = join(RAIZ, 'previa', 'Vista previa - Tesoreria IPUE.html');
const una = (s, patron, nuevo) => {
	const n = (s.match(patron) || []).length;
	if (n !== 1) throw new Error('Se esperaba una vez y sale ' + n + ': ' + patron);
	return s.replace(patron, () => nuevo);
};

let h = readFileSync(join(RAIZ, 'previa', 'index.html'), 'utf8');

// Tipografía: solo el juego latino, los cuatro pesos y la cursiva normal, dentro del archivo.
const caras = readFileSync(join(ESTATICO, 'vendor', 'fuentes.css'), 'utf8').split('\n').map((linea) => {
	const m = /font-style:(\w+);font-weight:(\d+);.*?url\((source-sans-3\/[^)]+-latin-\d+-\w+\.woff2)\)/.exec(linea);
	if (!m || !(m[1] === 'normal' || m[2] === '400')) return '';
	return linea.replace(/url\([^)]+\)/, 'url(data:font/woff2;base64,' + readFileSync(join(ESTATICO, 'vendor', m[3])).toString('base64') + ')');
}).filter(Boolean);
if (caras.length !== 5) throw new Error('Se esperaban 5 tipos de letra y salen ' + caras.length);
h = una(h, /<link rel="stylesheet" href="[^"]*vendor\/fuentes\.css"\s*\/?>/g, '<style>' + caras.join('\n') + '</style>');

// Arranque del tema (día / noche).
h = una(h, /<script src="[^"]*tema\.js"><\/script>/g, '<script>' + readFileSync(join(ESTATICO, 'tema.js'), 'utf8') + '</script>');

// Nada de fuera: ni archivos sueltos ni el servicio.
for (const resto of [/<script[^>]+\ssrc=/, /<link[^>]+\shref="(?!data:)/, /script\.google\.com/]) {
	if (resto.test(h)) throw new Error('La vista previa aún depende de algo de fuera: ' + resto);
}
writeFileSync(SALIDA, h);
console.log('✓ ' + SALIDA.replace(RAIZ + '/', '') + ' · ' + Math.round(h.length / 1024) + ' KB');
