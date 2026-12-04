/* Libro diario y Envíos, de la mano.
 * Lo que sale de la caja por el cajero, y lo que entra por TPV o por Bizum, es lo mismo que se declara a Recaudación en el Formulario
 * Digital Envíos. Aquí está la correspondencia entre los dos: qué ingresos son, en qué casilla va cada concepto y qué falta por declarar.
 * Sin pantalla ni red. Importes del libro en céntimos; los del formulario de Envíos, en texto («12,50»). */
import * as N from './nucleo.js';
import { C, TIPOS } from '../envios/catalogo.js';

const suma = (L) => L.reduce((s, l) => s + l.imp, 0);
const sinParentesis = (n) => String(n || '').replace(/ \(.*\)$/, '');
/** Céntimos → texto para un campo del formulario de Envíos. */
export const texto = (c) => (c / 100).toFixed(2).replace('.', ',');

/** Reparte lo que se entrega por el cajero en los ingresos que pide Recaudación: el alquiler va siempre en un ingreso aparte; los suministros,
 *  si van solos, tienen su propio tipo; todo lo demás (nacional y distrital) va junto. lineas: [{ c, imp }]. Devuelve [{ t, lineas, total }]. */
export function ingresos(lineas) {
	const alq = lineas.filter((l) => l.c === 'AL'), resto = lineas.filter((l) => l.c !== 'AL'), R = [];
	if (resto.length) R.push({ t: resto.every((l) => l.c === 'SU') ? 'sum' : 'gen', lineas: resto, total: suma(resto) });
	if (alq.length) R.push({ t: 'alq', lineas: alq, total: suma(alq) });
	return R;
}

/** Con qué se declara una línea del libro: el propio concepto si es nacional o distrital; si es local y entró por TPV, Bizum o transferencia,
 *  su destino en la nacional (un fondo de la congregación o, en un cruce, un aporte). Los diezmos van con 'DI'. */
function declaradoComo(l, cat) {
	if (l.c === 'DI') return 'DI';
	const c = cat[l.c];
	return c && c.dest === 'local' ? l.dn || '' : l.c;
}
/** Desglose de Envíos para unas líneas del libro, según el tipo de ingreso (gen, sum, alq, tpv o biz).
 *  Devuelve { lin: { casilla: céntimos }, otros: [{ desc, imp }], otrosD: [{ desc, imp }] }: lo que no tiene casilla va a «otros», con su nombre. */
export function desglose(lineas, cat, t) {
	const T = TIPOS[t], R = { lin: {}, otros: [], otrosD: [] };
	const otro = (lista, desc, imp) => {
		const o = lista.filter((x) => x.desc === desc)[0];
		if (o) o.imp += imp;
		else lista.push({ desc, imp });
	};
	lineas.forEach((l) => {
		const id = declaradoComo(l, cat), c = cat[id], cas = id === 'DI' ? 'DI' : (c || {}).env || '';
		if (cas && (T.nac.includes(cas) || (T.dis || []).includes(cas))) R.lin[cas] = (R.lin[cas] || 0) + l.imp;
		else otro(c && c.dest === 'dis' && T.dis ? R.otrosD : R.otros, sinParentesis((c || {}).n || N.nombreDestino(id, cat) || 'Sin concepto'), l.imp);
	});
	return R;
}
/** El mismo desglose, en texto, como lo espera el asistente de Envíos. */
export function enTexto(g) {
	const lin = {};
	Object.keys(g.lin).forEach((k) => (lin[k] = texto(g.lin[k])));
	return { lin, otros: g.otros.map((o) => ({ desc: o.desc, imp: texto(o.imp) })), otrosD: g.otrosD.map((o) => ({ desc: o.desc, imp: texto(o.imp) })) };
}

/** Envío común a un grupo de apuntes: el suyo si todos están declarados con el mismo; { id: '' } si están declarados de formas distintas; null si falta alguno. */
function envioDe(lista) {
	if (!lista.length || lista.some((m) => !m.env)) return null;
	return lista.every((m) => m.env.id === lista[0].env.id) ? lista[0].env : { id: '', por: '', en: '' };
}
/** Ingresos por el cajero que hay en el libro: cada entrega, repartida en los ingresos que pide Recaudación. Del más reciente al más antiguo.
 *  Devuelve [{ clave, lote, t, f, apuntes, total, env }]; env es null mientras falte por declarar. */
export function depositos(mov) {
	const porLote = {}, R = [];
	N.vigentes(mov).forEach((m) => {
		if (m.cl === 'entg' && m.modo !== 'mano') (porLote[m.lote || m.id] = porLote[m.lote || m.id] || []).push(m);
	});
	Object.keys(porLote).forEach((lote) => ingresos(porLote[lote]).forEach((g) => R.push({ clave: 'e|' + lote + '|' + g.t, lote, t: g.t, f: g.lineas[0].f, apuntes: g.lineas, diezmos: [], total: g.total, env: envioDe(g.lineas) })));
	return R.sort((a, b) => (a.f < b.f ? 1 : a.f > b.f ? -1 : a.clave < b.clave ? -1 : 1));
}
/** Lo cobrado por TPV y por Bizum, día a día: los apuntes del libro y los diezmos de ese día por esa vía. Es lo que se declara en Envíos con el
 *  tique de totales del datáfono o con las capturas de los Bizum. Devuelve [{ clave, t ('tpv' o 'biz'), f, apuntes, diezmos, total, env }]. */
export function cobros(mov, diez) {
	const G = {};
	const grupo = (x) => (G[x.f + '|' + x.via] = G[x.f + '|' + x.via] || { clave: 'c|' + x.f + '|' + x.via, t: x.via, f: x.f, apuntes: [], diezmos: [], total: 0, env: null });
	N.vigentes(mov).forEach((m) => {
		if (m.cl === 'ent' && (m.via === 'tpv' || m.via === 'biz')) grupo(m).apuntes.push(m);
	});
	N.vigentes(diez).forEach((x) => {
		if (x.via === 'tpv' || x.via === 'biz') grupo(x).diezmos.push(x);
	});
	return Object.keys(G).map((k) => {
		const g = G[k];
		g.total = suma(g.apuntes) + suma(g.diezmos);
		g.env = envioDe(g.apuntes.concat(g.diezmos));
		return g;
	}).sort((a, b) => (a.f < b.f ? 1 : a.f > b.f ? -1 : a.t < b.t ? 1 : -1));
}
/** Líneas del libro de un ingreso o de un cobro, para hacer su desglose: los apuntes y, si los hay, los diezmos del día. */
export const lineasDe = (g) => g.apuntes.concat(g.diezmos.map((x) => ({ c: 'DI', imp: x.imp })));
/** Lo que falta por declarar en Envíos: los ingresos por el cajero y los cobros por TPV o Bizum que aún no tienen envío.
 *  `cerrado` (AAAA-MM-DD): hasta qué día está cerrado el libro. Lo de los meses ya asentados no se reclama. */
export function porDeclarar(mov, diez, cerrado = '') {
	return depositos(mov).concat(cobros(mov, diez)).filter((g) => !g.env && g.f > cerrado).sort((a, b) => (a.f < b.f ? 1 : a.f > b.f ? -1 : 0));
}

// ── De Envíos al libro ──────────────────────────────────────────
/** Concepto del libro que corresponde a una casilla de Envíos, cuando solo hay uno. */
export function conceptoDeCasilla(cas, cat) {
	const ids = Object.keys(cat).filter((k) => cat[k].env === cas && cat[k].dest !== 'local' && cas !== 'OD');
	return ids.length === 1 ? ids[0] : '';
}
/** Líneas de un envío de cajero, para anotarlas como entrega: [{ cas, n (nombre), imp (céntimos), c (concepto del libro), elegir (hay que elegirlo a mano) }].
 *  lineas: como las guarda el servicio, [casilla, nombre, euros]. */
export function lineasDeEnvio(lineas, cat) {
	return (lineas || []).map((l) => {
		const c = conceptoDeCasilla(l[0], cat);
		return { cas: l[0], n: l[1] || C[l[0]] || l[0], imp: Math.round((+l[2] || 0) * 100), c, elegir: !c };
	}).filter((l) => l.imp > 0);
}
/** Envíos de cajero del historial que aún no están en el libro: los que no están enlazados con una entrega y son posteriores a `cerrado`
 *  (hasta donde está cerrado el libro, o el día anterior a su primer apunte). Los diezmos van aparte. envios: como los devuelve el servicio. */
export function enviosSinAnotar(envios, mov, cerrado = '') {
	const enlazados = {};
	N.vigentes(mov).forEach((m) => m.env && m.env.id && (enlazados[m.env.id] = 1));
	return (envios || []).filter((e) => e.metodo === 'Cajero' && e.tipo !== TIPOS.die.n && !enlazados[e.id] && String(e.fecha).slice(0, 10) > cerrado && e.lineas && e.lineas.length);
}
/** Entregas por el cajero sin declarar cuyo total coincide con el de un envío: seguramente son la misma cosa. */
export function entregasComo(envio, mov) {
	const total = Math.round((+envio.total || 0) * 100);
	return depositos(mov).filter((g) => !g.env && g.total === total);
}
