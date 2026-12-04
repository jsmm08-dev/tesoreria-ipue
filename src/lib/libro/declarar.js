/* Libro diario · puente con el asistente de Envíos: abrirlo con la declaración ya rellena y dejar anotado en el libro con qué envío se declaró. */
import * as N from './nucleo.js';
import { idTemp } from '../comun/formato.js';
import { ir } from '../comun/ir.js';
import { preparar } from '../envios/borrador.js';
import { nuevaDeclaracion } from '../envios/reglas.js';
import { desglose, enTexto, lineasDe } from './enlace.js';
import { ahora, hoyISO } from './formato.js';
import { abrir, guardarApuntes, guardarDiezmos, libro, quien } from './libro.svelte.js';

/** Abre el asistente de Envíos con un ingreso por el cajero, o un cobro por TPV o Bizum, ya desglosado. g: como lo dan depositos() y cobros(). */
export function declarar(g) {
	const L = libro.L, fecha = g.f + 'T' + (g.f === hoyISO() ? ahora().slice(11, 16) : '12:00');
	const d = {
		...nuevaDeclaracion(idTemp(), fecha), m: g.t === 'tpv' || g.t === 'biz' ? g.t : 'ef', t: g.t, ...enTexto(desglose(lineasDe(g), L.cat, g.t)),
		origen: { lib: L.lib, clave: g.clave, f: g.f, total: g.total, ids: g.apuntes.map((x) => x.id), dz: g.diezmos.map((x) => x.id) }
	};
	preparar({ d, volver: '/libro/envios' });
	ir('/envios/nuevo');
}
/** Deja anotado en el libro con qué envío se declaró. origen: { lib, ids (apuntes), dz (diezmos) }. Sin número, queda marcado como declarado. */
export async function enlazar(origen, envio) {
	await abrir();
	const L = libro.L;
	if (!L || L.lib !== origen.lib) throw new Error('El libro abierto no es el de esos apuntes.');
	const en = ahora(), por = quien();
	const ap = L.mov.filter((m) => origen.ids.includes(m.id) && m.est !== 'anu').map((m) => N.conEnvio(m, envio, por, en));
	const dz = L.diez.filter((x) => (origen.dz || []).includes(x.id) && x.est !== 'anu').map((x) => N.conEnvio(x, envio, por, en));
	if (ap.length) await guardarApuntes(ap);
	if (dz.length) await guardarDiezmos(dz);
	return ap.length + dz.length;
}
/** Quita el enlace con el envío (por si se enlazó con el que no era). */
export async function desenlazar(g) {
	const en = ahora(), por = quien();
	if (g.apuntes.length) await guardarApuntes(g.apuntes.map((m) => N.sinEnvio(m, por, en)));
	if (g.diezmos.length) await guardarDiezmos(g.diezmos.map((x) => N.sinEnvio(x, por, en)));
}
