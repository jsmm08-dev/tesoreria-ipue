/* Libro diario · formatos. Aquí los importes van en céntimos (enteros) y las fechas en texto AAAA-MM-DD. */
import * as N from './nucleo.js';
import { MESES, MES3 } from '../comun/formato.js';

export { MESES, MES3 };
export const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
/** Marca corta de cada vía, para el círculo de las filas. */
export const MI = { ef: '€', tpv: 'TPV', biz: 'Bz', tr: 'Tr' };
export const METODO = { ef: 'Efectivo', tpv: 'TPV o datáfono', biz: 'Bizum', tr: 'Transferencia' };

/** Céntimos → «1.234,56 €». Con `signo`, los positivos llevan «+». */
export function eur(c, signo) {
	return (c < 0 ? '−' : signo && c > 0 ? '+' : '') + (Math.abs(c) / 100).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
}
/** Céntimos → texto para un campo («12,50»); vacío si es cero. */
export const txt = (c) => (c > 0 ? (c / 100).toFixed(2).replace('.', ',') : '');
/** Fecha y hora locales en formato ISO. */
export function local(d = new Date()) {
	return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString();
}
export const hoyISO = () => local().slice(0, 10);
export const ahora = () => local().slice(0, 16);
export const fechaCorta = (f) => +f.slice(8, 10) + ' ' + MES3[+f.slice(5, 7) - 1];
export const fechaLarga = (f) => DIAS[N.diaSemana(f)] + ', ' + +f.slice(8, 10) + ' de ' + MESES[+f.slice(5, 7) - 1];
/** «4 dic 2026, 17:32». */
export const cuando = (en) => (en ? fechaCorta(en.slice(0, 10)) + ' ' + en.slice(0, 4) + ', ' + en.slice(11, 16) : '');
export const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
export const plural = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);
export const peso = (b) => (b >= 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
/** ¿Hay algo escrito que no se entiende como importe (letras, más de dos decimales…)? */
export const importeMalo = (v) => {
	const s = String(v || '').trim();
	return !!s && !(N.centimos(s) > 0) && !/^0*([.,]0*)?$/.test(s);
};
/** Quién y cuándo: «Nombre · 4 dic 2026, 17:32». */
export const firmaTxt = (por, en) => (por || '—') + (en ? ' · ' + cuando(en) : '');
