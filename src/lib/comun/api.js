/* Servicio «Tesorería IPUE» (Google Apps Script): se le habla por POST { accion, datos }.
 * Sin dirección del servicio, o con ?demo en la dirección de la página, funciona en modo de prueba sin enviar nada. */
import { sesion, PREVIA } from './sesion.svelte.js';
import { demo } from '../envios/demo.js';

// URL /exec de la aplicación web de Apps Script.
const ENDPOINT = PREVIA ? '' : 'https://script.google.com/macros/s/AKfycbxzflk2Cvnf5MFPvW_IYkxIA2kRkysJNYShor3zZHI_mgYHN-vniMP22xgwEj9A98h8/exec';
const busqueda = typeof location === 'undefined' ? '' : location.search;
export const DEMO = /[?&]demo(=|&|$)/.test(busqueda) || !ENDPOINT;
/** Con ?libro en la dirección, el libro diario se ve en cualquier congregación. */
export const VER_LIBRO = /[?&]libro(=|&|$)/.test(busqueda);

/** Lo que el servicio permite; se actualiza al arrancar con lo que diga él (acción «config»). */
export const CONF = { lecturaA: false, lecturaB: true, maxJustificantes: 6, maxMB: 10, plazoHoras: 24 };

/** Llama al servicio. `borrador` solo lo usa el modo de prueba (la declaración tal como está en pantalla). */
export function llamar(accion, datos, borrador) {
	if (DEMO) return demo(accion, datos || {}, borrador);
	return fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ accion, datos: datos || {} }), redirect: 'follow', credentials: 'omit' })
		.then((r) => {
			if (!r.ok) throw new Error('El servidor no ha respondido bien (' + r.status + '). Inténtelo de nuevo.');
			return r.json();
		})
		.then(
			(j) => {
				if (j && j.sesion) {
					sesion.salir('La sesión ha caducado. Vuelva a entrar.');
					throw new Error('La sesión ha caducado.');
				}
				if (!j || j.ok !== true) throw new Error((j && j.error) || 'No se pudo completar la petición.');
				return j.datos;
			},
			(e) => {
				if (/Failed to fetch|NetworkError|Load failed/i.test(e.message)) throw new Error('No hay conexión con el servidor. Compruebe la conexión y vuelva a intentarlo.');
				throw e;
			}
		);
}
/** Lo que acompaña a casi todas las llamadas: quién y de qué congregación. */
export const cred = () => ({ token: sesion.u.token, cod: sesion.u.c.cod });

let configurado = null;
/** Pide la configuración al servicio una sola vez. Si falla, valen los valores de arriba. */
export function configurar() {
	if (!configurado) configurado = llamar('config').then((c) => Object.assign(CONF, c), () => CONF);
	return configurado;
}
