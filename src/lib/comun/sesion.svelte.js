/* Sesión: quién ha entrado, con qué congregación y qué eligió al entrar (Envíos o Libro diario).
 * Dura lo que la pestaña (sessionStorage, claves «tes.u» y «tes.modo»). */

export const PREVIA = import.meta.env.MODE === 'previa';   // vista previa en un solo archivo: siempre de prueba y ya dentro

function leer(k) {
	try {
		return JSON.parse(sessionStorage.getItem('tes.' + k) || 'null');
	} catch {
		return null;
	}
}
function escribir(k, v) {
	try {
		if (v == null) sessionStorage.removeItem('tes.' + k);
		else sessionStorage.setItem('tes.' + k, JSON.stringify(v));
	} catch {
		// sin almacenamiento: la sesión dura lo que la página
	}
}
const C_PRUEBA = { cod: 'I999', nombre: 'Congregación de Prueba', dist: 1, lic: 'MC999', rol: 'Pastor', tpv: ['TPV000000001'] };

class Sesion {
	/** Usuario: { token, nombre, cs: [congregaciones], c: congregación elegida o null }. Una congregación es { cod, nombre, dist, lic, rol, tpv }. */
	u = $state.raw(leer('u') || (PREVIA ? { token: 'demo', nombre: 'Pastor de Prueba', cs: [C_PRUEBA], c: C_PRUEBA } : null));
	/** Lo elegido al entrar: 'envios', 'libro' o null (aún sin elegir). */
	modo = $state(leer('modo'));
	/** Mensaje para la pantalla de entrada (por ejemplo, que la sesión ha caducado). */
	mensaje = $state('');

	get dentro() {
		return !!(this.u && this.u.c);
	}
	get c() {
		return this.u ? this.u.c : null;
	}
	entrar(r) {
		this.u = { token: r.token, nombre: r.nombre, cs: r.congregaciones, c: r.congregaciones.length === 1 ? r.congregaciones[0] : null };
		escribir('u', this.u);
		this.ponerModo(null);
		this.mensaje = '';
	}
	elegir(c) {
		this.u = { ...this.u, c };
		escribir('u', this.u);
	}
	ponerModo(m) {
		this.modo = m || null;
		escribir('modo', this.modo);
	}
	salir(mensaje = '') {
		this.u = null;
		escribir('u', null);
		this.ponerModo(null);
		this.mensaje = mensaje;
	}
}
export const sesion = new Sesion();
