/* Formatos comunes: importes en euros, fechas y pequeñas utilidades. (El libro diario trabaja en céntimos: ver libro/formato.js.) */
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const MES3 = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export const r2 = (n) => Math.round(n * 100) / 100;
export const eur = (n) => r2(+n || 0).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
export const eur0 = (n) => Math.round(+n || 0).toLocaleString('es-ES') + ' €';
/** Texto o número → euros. Acepta «1.234,56» y «1234.56». Lo que no se entiende da 0. */
export function num(v) {
	if (typeof v === 'number') return v;
	const s = String(v || '').trim().replace(/\s|€/g, '');
	if (!s) return 0;
	const n = Number(/,/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s);
	return isFinite(n) ? n : 0;
}
export function idTemp() {
	const a = new Uint8Array(16);
	crypto.getRandomValues(a);
	return Array.from(a, (b) => ('0' + b.toString(16)).slice(-2)).join('');
}
/** Fecha y hora locales en el formato de <input type="datetime-local">, `h` horas atrás. */
export function ahoraLocal(h = 0) {
	const d = new Date(Date.now() - h * 36e5);
	d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
	return d.toISOString().slice(0, 16);
}
export function isoLocal(d) {
	const p = (n) => ('0' + n).slice(-2);
	return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes());
}
export function fechaTxt(iso) {
	const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
	return m ? m[3] + '/' + m[2] + '/' + m[1] : '';
}
export function fISO(s) {
	const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/);
	return m ? new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 12), +(m[5] || 0)) : new Date(0);
}
export const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
export function iniciales(n) {
	const p = String(n || '').trim().split(/\s+/).filter(Boolean);
	return ((p[0] || '?').charAt(0) + (p[1] || '').charAt(0)).toUpperCase();
}
/** «hoy 10:12» o «26/11 10:12». */
export function horaChat(iso) {
	const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
	if (!m) return '';
	return (iso.slice(0, 10) === isoLocal(new Date()).slice(0, 10) ? 'hoy' : m[3] + '/' + m[2]) + ' ' + m[4] + ':' + m[5];
}
/** Nombre de pila, con mayúscula inicial, para el saludo. */
export const dePila = (nombre) => cap(String(nombre || '').split(' ')[0].toLowerCase());
