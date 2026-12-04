/* Envíos: lo que se ha traído del servicio para la congregación en uso (historial y avisos de inicio). */
import { cred, llamar } from '../comun/api.js';
import { sesion } from '../comun/sesion.svelte.js';

class Envios {
	/** Historial («Mis envíos»): { cod, envios, completo } o null si aún no se ha pedido. */
	hist = $state.raw(null);
	/** Avisos de inicio (incidencias y mensajes de Recaudación), o null si aún no se han pedido. */
	avisos = $state.raw(null);
	avCod = null;
	avT = 0;
}
export const envios = new Envios();
/** Periodo con el que se abre «Mis envíos» cuando se llega desde otra pantalla ('mes' o 'anio'). */
export const llevar = { per: '' };

/** Al cambiar de congregación o salir, se olvida lo traído. */
export function olvidar() {
	envios.hist = null;
	envios.avisos = null;
	envios.avCod = null;
}
const cod = () => sesion.u.c.cod;

export function cargarHistorial(forzar) {
	if (!forzar && envios.hist && envios.hist.cod === cod()) return Promise.resolve(envios.hist);
	const c = cod();
	return llamar('misEnvios', cred()).then((r) => (envios.hist = { cod: c, envios: r.envios || [], completo: true }));
}
/** Los avisos, sin repetidos (mismo tipo e identificador): cada uno se pinta y se contesta por su identificador. */
function sinRepetir(lista) {
	const vistos = new Set();
	return lista.filter((a) => {
		const k = a.tipo + ':' + a.id;
		return vistos.has(k) ? false : (vistos.add(k), true);
	});
}
/** Pide la pantalla de inicio: avisos y últimos envíos. Deja los avisos en `envios.avisos`. */
export function cargarInicio() {
	const c = cod();
	return llamar('inicio', cred()).then((r) => {
		if (!sesion.dentro || sesion.u.c.cod !== c) return r;
		envios.avisos = sinRepetir(r.avisos || []);
		envios.avCod = c;
		envios.avT = Date.now();
		return r;
	});
}
/** Historial de emergencia, con lo que trae la pantalla de inicio, por si falla el historial completo. */
export function historialCorto(r) {
	return (envios.hist = { cod: cod(), envios: (r.envios || []).map((e) => Object.assign({ lineas: [] }, e)), completo: false });
}

// ── Incidencias ─────────────────────────────────────────────────
// La congregación escribe las veces que haga falta; solo Recaudación da la incidencia por resuelta.
export const resuelta = (a) => /resuelta/i.test(a.estado || '');
export const incAbiertas = () => (envios.avisos || []).filter((a) => a.tipo === 'inc' && !resuelta(a));
/** ¿Espera algo de la congregación? */
export const pendienteInc = (a) => a.nuevos > 0 || a.estado !== 'Respondida';
export const ultimoMsj = (a) => (a.hilo || [])[(a.hilo || []).length - 1] || null;
export const avisoDe = (id) => (envios.avisos || []).filter((x) => x.id === id)[0] || null;
/** Lo que cuenta la campana: incidencias que esperan respuesta o traen mensajes nuevos, y mensajes de Recaudación sin leer. */
export const pendientes = () => incAbiertas().filter(pendienteInc).length + (envios.avisos || []).filter((a) => a.tipo !== 'inc').length;

function cambiarAviso(id, cambios) {
	if (envios.avisos) envios.avisos = envios.avisos.map((a) => (a.id === id ? { ...a, ...cambios } : a));
}
export function marcarVista(id) {
	cambiarAviso(id, { nuevos: 0 });
}
export function responderIncidencia(id, texto) {
	return llamar('responderIncidencia', { ...cred(), id, texto }).then((r) => cambiarAviso(id, { hilo: r.hilo, estado: 'Respondida', nuevos: 0 }));
}
/** Marca un mensaje como leído (con respuesta o sin ella): desaparece de los avisos. */
export function leido(id, tipo, respuesta = '') {
	return llamar('leido', { ...cred(), id, tipo, respuesta }).then(() => {
		if (envios.avisos) envios.avisos = envios.avisos.filter((a) => a.id !== id);
	});
}
