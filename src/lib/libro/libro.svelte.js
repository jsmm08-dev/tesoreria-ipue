/* Libro diario · el libro abierto y lo que se hace con él.
 * Las reglas están en nucleo.js y el guardado en datos.js; aquí se juntan con la sesión y se avisa a las pantallas de cada cambio.
 * Etapa actual: todo se guarda en el dispositivo. El envío al servidor llega en la etapa siguiente. */
import * as N from './nucleo.js';
import * as D from './datos.js';
import { sesion } from '../comun/sesion.svelte.js';
import { DEMO, VER_LIBRO } from '../comun/api.js';
import { idTemp } from '../comun/formato.js';
import { ahora, eur, hoyISO } from './formato.js';
import { bajar } from '../comun/descargas.js';

// Congregaciones que ven el libro mientras dura la prueba. Con ?libro en la dirección lo ve cualquiera que entre.
const PILOTO = ['I137'];
export const disponible = (c) => !!c && (DEMO || PILOTO.includes(c.cod) || VER_LIBRO);
export const conLibro = () => disponible(sesion.c);
/** A dónde se va al entrar: a elegir entre Envíos y Libro, a Envíos o al Libro. */
export const entrada = () => (!conLibro() ? '/envios' : sesion.modo === 'libro' ? '/libro' : sesion.modo === 'envios' ? '/envios' : '/portal');

function anioGuardado() {
	try {
		return +sessionStorage.getItem('tes.anio') || 0;
	} catch {
		return 0;
	}
}
function recordarAnio(anio) {
	try {
		if (anio) sessionStorage.setItem('tes.anio', String(anio));
		else sessionStorage.removeItem('tes.anio');
	} catch {
		// sin almacenamiento: el año elegido dura lo que la página
	}
}
class Libro {
	/** El libro abierto: { lib, anio, meta, mov, diez, arq, traz, cier, cat, persistente, demo, otro } o null.
	 *  Cambia de objeto con cada guardado: lo que se calcule a partir de él se recalcula solo. */
	L = $state.raw(null);
	/** Año pedido; 0 es el año en curso. Se recuerda mientras dure la pestaña, para que al recargar se siga en el mismo libro. */
	anio = $state(anioGuardado());
	error = $state('');
}
export const libro = new Libro();
// Para las pruebas automáticas, y solo en modo de prueba: deja mirar el libro abierto desde fuera.
if (DEMO && typeof window !== 'undefined') window.__libro = () => libro.L;

let base = null;      // el libro tal como lo lleva datos.js (se modifica en el sitio)
let extra = null;     // lo que se añade al abrirlo: { anio, otro }
let pedido = { lib: '', promesa: null };

function publicar() {
	libro.L = base ? { ...base, ...extra, cat: N.catalogo(base.meta.conceptos) } : null;
	return libro.L;
}
/** Abre el libro de la congregación en uso y del año pedido. Devuelve una promesa con el libro. */
export function abrir() {
	const c = sesion.c, hoyA = +hoyISO().slice(0, 4), anio = libro.anio || hoyA, lib = c.cod + '-' + anio;
	if (base && base.lib === lib) return Promise.resolve(libro.L);
	if (pedido.lib === lib) return pedido.promesa;
	libro.error = '';
	// Junto al libro pedido se mira el del otro año (el anterior, o el actual si se está viendo uno pasado), para enlazarlos.
	const otroA = anio === hoyA ? hoyA - 1 : hoyA;
	const promesa = Promise.all(DEMO ? [D.demo(lib, anio, hoyISO()), null] : [D.abrir(lib), D.abrir(c.cod + '-' + otroA)])
		.then(([a, o]) => {
			// Año nuevo: el libro hereda del anterior los conceptos propios, el presupuesto y las costumbres (vías, conceptos habituales).
			const hereda = o && a.nueva && !a.mov.length && o.mov.length && anio === hoyA;
			return (hereda ? D.guardarMeta(lib, JSON.parse(JSON.stringify(o.meta))) : Promise.resolve()).then(() => {
				if (pedido.lib !== lib) return libro.L;   // mientras tanto se pidió otro
				base = a;
				extra = { anio, otro: o && (o.mov.length || anio !== hoyA) ? { anio: otroA, n: o.mov.length, caja: N.saldos(o.mov, N.catalogo(o.meta.conceptos)).caja } : null };
				return publicar();
			});
		})
		.catch((e) => {
			libro.error = 'No se pudo abrir el libro en este dispositivo. Recarga la página.';
			throw e;
		})
		.finally(() => {
			if (pedido.lib === lib) pedido = { lib: '', promesa: null };
		});
	pedido = { lib, promesa };
	return promesa;
}
/** Cierra el libro (al salir o al cambiar de congregación). */
export function cerrar() {
	base = null;
	extra = null;
	pedido = { lib: '', promesa: null };
	libro.L = null;
	libro.anio = 0;
	recordarAnio(0);
}
/** Pasa al libro de otro año. */
export function cambiarAnio(anio) {
	base = null;
	libro.L = null;
	libro.anio = anio === +hoyISO().slice(0, 4) ? 0 : anio;
	recordarAnio(libro.anio);
}

// ── Guardar: cada cambio avisa a las pantallas ──────────────────
const tras = (p) => p.then((r) => (publicar(), r));
export const guardarApuntes = (lista) => tras(D.guardarApuntes(base.lib, lista));
export const guardarDiezmos = (lista) => tras(D.guardarDiezmos(base.lib, lista));
export const guardarArqueos = (lista) => tras(D.guardarArqueos(base.lib, lista));
export const guardarTrazos = (lista) => tras(D.guardarTrazos(base.lib, lista));
export const guardarCierres = (lista) => tras(D.guardarCierres(base.lib, lista));
/** Cambia las preferencias del libro: se pasan solo las que cambian. */
export const guardarMeta = (cambios) => tras(D.guardarMeta(base.lib, { ...base.meta, ...cambios }));
export const ponerAdjunto = (a) => D.ponerAdjunto(base.lib, a);
export const leerAdjunto = (id) => D.leerAdjunto(base.lib, id);
export const quitarAdjunto = (id) => D.quitarAdjunto(base.lib, id);
export const vaciar = () => tras(D.vaciar(base.lib));

// ── Lo que usan casi todas las pantallas ────────────────────────
/** Función con la que firma quien ha entrado: 'pas' (pastor) o 'rec' (recaudador local). */
export const rolMio = () => N.rolDe(sesion.c.rol);
/** Contexto para crear registros: libro, quién, cuándo, catálogo y generador de identificadores. */
export const ctxN = () => ({ lib: base.lib, quien: sesion.u.nombre || '', ahora: ahora(), cat: libro.L.cat, id: idTemp });
/** Última fecha que admite el libro abierto: hoy, o el 31 de diciembre si es el de un año pasado. */
export function fmax() {
	const h = hoyISO();
	return +h.slice(0, 4) === libro.L.anio ? h : libro.L.anio + '-12-31';
}
export const nombreC = (id) => (libro.L.cat[id] || {}).n || 'Saldo anterior';
export const trazoDe = (id) => (id ? libro.L.traz.filter((x) => x.id === id)[0] || null : null);

/** Revisa apuntes antes de guardarlos. Los errores impiden guardar; los avisos se enseñan y se deja seguir. */
export function revisar(lista) {
	const L = libro.L, E = [], A = [], ctx = { anio: L.anio, hoy: hoyISO(), cat: L.cat, mov: L.mov, cierres: L.cier };
	lista.forEach((m) => {
		const r = N.validar(m, ctx);
		r.errores.forEach((e) => E.indexOf(e) < 0 && E.push(e));
		r.avisos.forEach((a) => A.indexOf(a) < 0 && A.push(a));
	});
	if (!E.length) {
		const ids = {};
		lista.forEach((m) => (ids[m.id] = 1));
		const antes = N.saldos(L.mov, L.cat).caja, despues = N.saldos(L.mov.filter((m) => !ids[m.id]).concat(lista), L.cat).caja;
		if (despues < 0 && despues < antes) A.push('Con esto la caja quedaría en negativo (' + eur(despues) + '). Comprueba el importe o el saldo anterior.');
	}
	return { errores: E, avisos: A };
}
export const esAporte = (c) => N.esDestino(c.id, libro.L.cat) && !N.DESTINOS[c.id];
/** Quién ha entrado, para dejar constancia en lo que se guarda. */
export const quien = () => sesion.u.nombre || '';

/** Lo que una pantalla le deja preparado a la siguiente: los filtros de «El libro», el mes del balance o el saldo que se propone. */
export const llevar = { filtros: null, mes: 0, pre: 0 };
/** Filtros de «El libro», todos quitados salvo los que se indiquen. */
export const filtrosDe = (mes = 0, extra = {}) => ({ mes, cta: '', cl: '', q: '', anulados: false, firma: false, tique: false, lim: 80, ...extra });

/** Descarga el libro en Excel, con las hojas de siempre. El generador se carga solo cuando hace falta. */
export async function bajarExcel() {
	const X = await import('./excel.js'), c = sesion.c, L = libro.L;
	const datos = { lib: L.lib, anio: L.anio, congregacion: c.nombre, cod: c.cod, mov: L.mov, diez: L.diez, arq: L.arq, cier: L.cier, meta: L.meta, cat: L.cat, hoy: hoyISO() };
	bajar('Libro contable ' + c.cod + ' ' + L.anio + '.xlsx', [X.libro(datos, N)], 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}
