/* Formulario Digital Envíos · reglas: el desglose, las comprobaciones antes de enviar, la lectura del recibo y los filtros de «Mis envíos».
 * Sin pantalla ni red. Importes en euros (número); los campos del formulario llegan como texto. */
import { C, TIPOS } from './catalogo.js';
import { MESES, cap, eur, fechaTxt, fISO, num, r2 } from '../comun/formato.js';

/** Declaración nueva, vacía. `d.m`: cómo llegó (ef, tpv, biz); `d.t`: tipo de ingreso (gen, sum, alq, die, tpv, biz). */
export function nuevaDeclaracion(id, fecha) {
	return { envio: id, m: '', t: '', lin: {}, otros: [], otrosD: [], biz: [{ n: '', dni: '', imp: '' }], fecha, banco: 'BBVA', archivos: [], mixto: false, tpv: '', tpvOtro: '', leido: null, leyendo: false, lecA: null, lecB: null, expl: '' };
}
export function totalDesglose(d) {
	let s = 0;
	Object.keys(d.lin).forEach((k) => (s += num(d.lin[k])));
	d.otros.forEach((o) => (s += num(o.imp)));
	d.otrosD.forEach((o) => (s += num(o.imp)));
	return r2(s);
}
/** Líneas con importe, para enseñarlas: [nombre, importe]. */
export function lineasDe(d) {
	const L = [];
	Object.keys(d.lin).forEach((k) => num(d.lin[k]) && L.push([C[k], num(d.lin[k])]));
	d.otros.forEach((o) => num(o.imp) && L.push(['Otros: ' + o.desc, num(o.imp)]));
	d.otrosD.forEach((o) => num(o.imp) && L.push(['Otros distritales: ' + o.desc, num(o.imp)]));
	return L;
}
/** Las líneas con importe, separadas en lo nacional y lo distrital: { nac: [nombre, importe][], dis: [nombre, importe][] }. */
export function lineasPorAmbito(d) {
	const dis = (TIPOS[d.t] && TIPOS[d.t].dis) || [], R = { nac: [], dis: [] };
	lineasCod(d).forEach((l) => (dis.includes(l[0]) || l[0] === 'OD' ? R.dis : R.nac).push([l[1], l[2]]));
	return R;
}
/** Líneas con importe y su código, como las guarda el servicio: [código, nombre, importe]. */
export function lineasCod(d) {
	const L = [];
	Object.keys(d.lin).forEach((k) => num(d.lin[k]) && L.push([k, C[k], num(d.lin[k])]));
	d.otros.forEach((o) => num(o.imp) && L.push(['OT', 'Otros: ' + o.desc, num(o.imp)]));
	d.otrosD.forEach((o) => num(o.imp) && L.push(['OD', 'Otros distritales: ' + o.desc, num(o.imp)]));
	return L;
}

/** Lo que hay que escribir en el concepto del cajero. `c`: la congregación ({ cod, lic }). */
export function conceptoEsperado(t, c) {
	const cod = String(c.cod || '').toLowerCase();
	return t === 'gen' ? 'Donativos ' + cod : t === 'sum' ? 'Donativo SU' + cod : t === 'alq' ? 'Donativo A' + cod : t === 'die' ? 'Donativos ' + (c.lic || '') : '';
}
/** El código es lo que cuenta: «Donativo», «Donativos» o «Donativa» se aceptan igual. */
export function codigoDe(txt) {
	const m = String(txt || '').toUpperCase().replace(/-/g, '').match(/DONATIV\w*\s+([A-Z]*\d+)/);
	return m ? m[1] : '';
}

/** Comprobaciones antes de enviar. Devuelve [{ k: 'ok' | 'no' | 'av', t, fuera? }]: «no» es incidencia, «av» es aviso. */
export function comprobar(d, c, conf, ahora = new Date()) {
	const tot = totalDesglose(d), imp = num(d.leido.imp), dif = r2(imp - tot), R = [];
	R.push(!imp ? { k: 'no', t: 'Falta el importe del justificante.' }
		: dif === 0 ? { k: 'ok', t: 'El justificante (' + eur(imp) + ') coincide con el desglose.' }
		: { k: 'no', t: 'El justificante muestra ' + eur(imp) + ' y el desglose suma ' + eur(tot) + ' (diferencia de ' + eur(Math.abs(dif)) + ').' });
	if (d.m === 'biz') {
		const tb = r2(d.biz.reduce((s, b) => s + num(b.imp), 0));
		if (tb !== tot) R.push({ k: 'no', t: 'Los Bizum suman ' + eur(tb) + ' y el desglose ' + eur(tot) + '.' });
	}
	if (d.m === 'ef') {
		const esp = codigoDe(conceptoEsperado(d.t, c)), lei = codigoDe(d.leido.conc);
		R.push(!lei ? { k: 'av', t: 'Sin concepto del recibo: Recaudación lo comprobará.' }
			: lei === esp ? { k: 'ok', t: 'El concepto del cajero (' + lei + ') es correcto.' }
			: { k: 'no', t: 'El concepto del cajero es ' + lei + ', pero para ' + TIPOS[d.t].n.toLowerCase() + ' debía ser ' + esp + '.' });
	}
	if (d.mixto) R.push({ k: 'no', t: 'Ingreso mixto: alquiler o diezmos fueron junto con las ofrendas.' });
	// Como en el servicio: una fecha leída imposible no cuenta para el plazo; se toma la del ingreso.
	const lf = d.leido.fecha && fechaVerosimil(d.leido.fecha, d.fecha, ahora) ? d.leido.fecha : '';
	if (d.leido.fecha && !lf) R.push({ k: 'av', t: 'La fecha del justificante no cuadra con la del ingreso: se toma la del ingreso.' });
	const fi = new Date(lf || d.fecha), h = (ahora - fi) / 36e5;
	const fuera = h > conf.plazoHoras || fi.getMonth() !== ahora.getMonth() || fi.getFullYear() !== ahora.getFullYear();
	R.push(fuera ? { k: 'av', fuera: true, t: 'Fuera de plazo: han pasado ' + Math.floor(h) + ' horas o es de otro mes. Se admite, queda registrado y se avisa a Recaudación.' } : { k: 'ok', t: 'Dentro de plazo.' });
	return R;
}

/** ¿Puede ser la fecha de este justificante? A más de 31 días de la fecha del ingreso, o en el futuro, es un error de lectura.
 *  `f`: «AAAA-MM-DD» o «AAAA-MM-DDTHH:MM»; `ref`: la fecha del ingreso. */
export function fechaVerosimil(f, ref, ahora = new Date()) {
	const x = new Date(String(f).length === 10 ? f + 'T12:00' : f), r = new Date(ref);
	if (isNaN(x)) return false;
	if (x - ahora > 864e5) return false;
	return isNaN(r) || Math.abs(x - r) <= 31 * 864e5;
}
/** Busca importe, fecha, hora y concepto en el texto leído del recibo. */
export function parsear(t) {
	const txt = String(t || '').replace(/\r/g, ''), r = { texto: txt.slice(0, 1500) };
	const amt = /(\d{1,3}(?:[.\s]\d{3})*,\d{2}|\d+,\d{2}|\d+\.\d{2})/;
	const linea = txt.split('\n').filter((l) => /(IMPORTE|TOTAL|IMP\.|CANTIDAD|EUR)/i.test(l) && amt.test(l))[0];
	const m = (linea || '').match(amt);
	if (!m) {
		const todos = (txt.match(new RegExp(amt.source, 'g')) || []).map(num);
		if (todos.length) r.importe = Math.max.apply(null, todos);
	} else r.importe = num(m[1].replace(/\s/g, ''));
	const f = txt.match(/(\d{2})[/\-.](\d{2})[/\-.](\d{2,4})/);
	if (f) r.fecha = (f[3].length === 2 ? '20' + f[3] : f[3]) + '-' + f[2] + '-' + f[1];
	const h = txt.match(/\b([01]\d|2[0-3])[:.]([0-5]\d)\b/);
	if (h) r.hora = h[1] + ':' + h[2];
	const c = txt.match(/DONATIV\w*\s*[A-Z]{0,3}-?\s?\d+/i);
	if (c) r.concepto = c[0].replace(/\s+/g, ' ');
	return r;
}

// ── «Mis envíos» ────────────────────────────────────────────────
/** Método de un envío: ef (cajero), tpv o biz. */
export const mk = (e) => (e.metodo === 'TPV' ? 'tpv' : e.metodo === 'Bizum' ? 'biz' : 'ef');
/** Estado tal como se enseña: { t: texto, c: clase de la etiqueta }. */
export function estadoDe(e) {
	const s = e.estado === 'Exportado' ? 'Conciliado' : e.estado;
	return { t: s === 'Recibido' ? 'En revisión' : s, c: s === 'Conciliado' ? 'p-ok' : s === 'Incidencia' ? 'p-in' : 'p-re' };
}
export const suma = (L) => r2(L.reduce((s, e) => s + (+e.total || 0), 0));

export function periodos(h = new Date()) {
	return [['mes', 'Este mes'], ['ant', cap(MESES[(h.getMonth() + 11) % 12])], ['anio', String(h.getFullYear())], ['anioAnt', String(h.getFullYear() - 1)], ['todo', 'Todo']];
}
/** Fechas de un periodo y del anterior con el que se compara. g: cómo se agrupa el gráfico (día o mes). */
export function rango(per, h = new Date()) {
	const y = h.getFullYear(), m = h.getMonth(), fin = (yy, mm) => new Date(yy, mm + 1, 0, 23, 59);
	if (per === 'mes') {
		const pd = Math.min(h.getDate(), new Date(y, m, 0).getDate());
		return { a: new Date(y, m, 1), b: h, g: 'dia', n: MESES[m], pa: new Date(y, m - 1, 1), pb: new Date(y, m - 1, pd, 23, 59), pn: MESES[(m + 11) % 12] + ' a estas alturas' };
	}
	if (per === 'ant') return { a: new Date(y, m - 1, 1), b: fin(y, m - 1), g: 'dia', n: MESES[(m + 11) % 12], pa: new Date(y, m - 2, 1), pb: fin(y, m - 2), pn: MESES[(m + 10) % 12] };
	if (per === 'anio') return { a: new Date(y, 0, 1), b: h, g: 'mes', n: String(y), pa: new Date(y - 1, 0, 1), pb: new Date(y - 1, m, h.getDate(), 23, 59), pn: y - 1 + ' a estas alturas' };
	if (per === 'anioAnt') return { a: new Date(y - 1, 0, 1), b: fin(y - 1, 11), g: 'mes', n: String(y - 1) };
	return { a: new Date(1970, 0, 1), b: h, g: 'mes', n: 'todo el historial' };
}
export function pasaFiltros(e, f) {
	if (f.met && mk(e) !== f.met) return false;
	if (f.est === 'rev' && e.estado !== 'Recibido') return false;
	if (f.est === 'ok' && !/^(Conciliado|Exportado)$/.test(e.estado)) return false;
	if (f.est === 'inc' && !(e.estado === 'Incidencia' || e.incidencia)) return false;
	if (f.est === 'fp' && !e.fuera) return false;
	const q = String(f.q || '').trim().toLowerCase();
	if (!q) return true;
	const qn = num(q);
	const txt = [e.id, e.tipo, e.metodo, e.datafono, e.banco, estadoDe(e).t, fechaTxt(e.fecha)].concat((e.lineas || []).map((l) => l[1] || C[l[0]] || '')).join(' ').toLowerCase();
	if (txt.indexOf(q) >= 0) return true;
	if (qn && /^[\d.,\s€]+$/.test(q)) return Math.abs(e.total - qn) < 0.005 || (e.lineas || []).some((l) => Math.abs(l[2] - qn) < 0.005) || String(e.total).indexOf(String(qn)) === 0;
	return false;
}
/** ¿Está la fecha del envío entre dos fechas? */
export const enRango = (e, a, b) => {
	const d = fISO(e.fecha);
	return d >= a && d <= b;
};
