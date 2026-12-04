/* Modo de prueba de Envíos: una congregación inventada con año y medio de envíos de ejemplo. Nada sale del navegador. */
import { C, TIPOS } from './catalogo.js';
import { comprobar, lineasCod, lineasDe, totalDesglose } from './reglas.js';
import { isoLocal, num, r2 } from '../comun/formato.js';
import { PREVIA } from '../comun/sesion.svelte.js';

// En la vista previa de un solo archivo no va el lector de justificantes (son 5 MB aparte): los datos del recibo se escriben a mano.
const CONF = { lecturaA: false, lecturaB: !PREVIA, maxJustificantes: 6, maxMB: 10, plazoHoras: 24 };
const CONG = { cod: 'I999', nombre: 'Congregación de Prueba', dist: 1, lic: 'MC999', rol: 'Pastor', tpv: ['TPV000000001'] };
const BD = {
	avisos: [
		{ id: 'm0', tipo: 'msg', prioridad: 'Importante', confirmar: true, titulo: 'Cierre de mes', texto: 'Recuerde declarar cada ingreso como tarde 24 horas después de hacerlo, y siempre dentro del mismo mes.', de: 'Recaudación General' },
		{ id: 'm1', tipo: 'msg', prioridad: 'Normal', titulo: 'Bienvenidos a Tesorería IPUE', texto: 'Esta es la versión de prueba: puede declarar ingresos y ver cómo funciona. Nada se envía de verdad.', de: 'Recaudación General' },
		{
			id: 'I999-2611-004-1', tipo: 'inc', envio: 'I999-2611-004', estado: 'Notificada', titulo: 'Incidencia en su envío I999-2611-004', nuevos: 1,
			hilo: [
				{ de: 'adm', nombre: 'Recaudación General', fecha: '2026-11-26T10:12', visto: true, texto: 'Bendiciones, hno.\n\nEl desglose suma 320,00 € y el justificante muestra 300,00 €. ¿Puede revisar el desglose?' },
				{ de: 'cong', nombre: 'Pastor de Prueba (Pastor)', fecha: '2026-11-26T18:40', visto: true, texto: 'Sí, anoté 20 € de Socios Misioneros que eran del mes que viene.' },
				{ de: 'adm', nombre: 'Recaudación General', fecha: '2026-11-27T09:05', visto: false, texto: 'Gracias. Lo corregimos desde aquí. ¿Nos confirma que los 20 € los ingresará en diciembre?' }
			]
		}
	]
};
let HIST = null;
function historial() {
	if (HIST) return HIST;
	let seed = 20261126;
	const R = () => ((seed = (seed * 16807) % 2147483647), (seed - 1) / 2147483646);
	const am = (a, b, st = 1) => Math.round((a + R() * (b - a)) / st) * st;
	const hoy = new Date(), out = [], n = {};
	const mk = (f, metodo, tipo, L) => {
		const tot = r2(L.reduce((s, l) => s + l[2], 0)), k = f.getFullYear() + '-' + f.getMonth();
		n[k] = (n[k] || 0) + 1;
		const dias = (hoy - f) / 864e5;
		const e = {
			id: 'I999-' + String(f.getFullYear()).slice(2) + ('0' + (f.getMonth() + 1)).slice(-2) + '-' + ('00' + n[k]).slice(-3), fecha: isoLocal(f), recibido: isoLocal(new Date(+f + 36e5)), metodo, tipo, total: tot, justificante: tot,
			estado: dias > 6 ? 'Conciliado' : 'Recibido', fuera: R() < 0.05, mixto: false, datafono: metodo === 'TPV' ? 'TPV000000001' : '', banco: metodo === 'Cajero' ? (R() < 0.8 ? 'BBVA' : 'Santander') : '', lineas: L, incidencia: null
		};
		if (R() < 0.035) {
			e.justificante = r2(tot + am(1, 20));
			e.estado = dias > 12 ? 'Conciliado' : 'Incidencia';
			e.incidencia = { tipo: 'Importe', estado: dias > 12 ? 'Resuelta' : 'Notificada', respuesta: dias > 12 ? 'Faltó anotar una ofrenda; corregido.' : '' };
		}
		out.push(e);
	};
	for (let d = new Date(hoy.getFullYear() - 1, 0, 1); d <= hoy; d.setDate(d.getDate() + 1)) {
		const f = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 13, 30), dia = f.getDate(), w = f.getDay();
		let L;
		if (f > hoy) break;
		if (w === 0) {
			L = [['AC', C.AC, am(40, 260, 0.5)]];
			if (R() < 0.35) L.push(['DI', C.DI, am(30, 300, 0.5)]);
			if (R() < 0.3) L.push(['OM', C.OM, am(10, 60, 5)]);
			mk(f, 'TPV', 'TPV', L);
		}
		if (dia === 3 || (dia === 17 && R() < 0.5)) {
			L = [['OM', C.OM, am(40, 160, 5)], ['SU', C.SU, am(30, 120, 0.5)], ['VC', C.VC, am(5, 30, 5)]];
			if (R() < 0.6) L.push(['EV', C.EV, am(5, 20, 5)]);
			if (R() < 0.6) L.push(['GC', C.GC, am(5, 20, 5)]);
			if (R() < 0.5) L.push(['SM', C.SM, am(10, 40, 5)]);
			if (R() < 0.4) L.push(['SV', C.SV, 14.5]);
			if (R() < 0.4) L.push(['RC', C.RC, am(40, 90)]);
			if (R() < 0.3) L.push(['PDM', C.PDM, am(10, 40, 5)]);
			mk(f, 'Cajero', 'Ofrendas generales', L);
		}
		if (dia === 5) mk(f, 'Cajero', 'Diezmos', [['DI', C.DI, am(280, 900, 0.1)]]);
		if (dia === 1) mk(f, 'Cajero', 'Alquiler', [['AL', C.AL, 650]]);
		if (dia === 12 && R() < 0.55) mk(f, 'Bizum', 'Bizum', [['OM', C.OM, am(20, 90, 5)], ['AC', C.AC, am(10, 60, 5)]]);
	}
	HIST = out.sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
	return HIST;
}

/** Hace de servicio. `borrador`: la declaración tal como está en pantalla (solo para «declarar»). */
export function demo(accion, d, borrador) {
	return new Promise((res, rej) => {
		setTimeout(() => {
			if (accion === 'config') return res(CONF);
			if (accion === 'login') {
				if (!/^[a-z]+\.[a-z]+$/.test(String(d.usuario || ''))) return rej(new Error('Usuario o contraseña incorrectos.'));
				return res({ token: 'demo', nombre: 'Pastor de Prueba', congregaciones: [CONG] });
			}
			if (accion === 'inicio') return res({ avisos: BD.avisos, envios: historial().slice(0, 20) });
			if (accion === 'misEnvios') return res({ envios: historial() });
			if (accion === 'solicitarAcceso') {
				if (!d.telefono && !d.correo) return rej(new Error('Déjenos un teléfono o un correo para poder responderle.'));
				return res({ id: 'A261127-0' + (1 + Math.floor(Math.random() * 9)) });
			}
			if (accion === 'leido') {
				BD.avisos = BD.avisos.filter((a) => a.id !== d.id);
				return res({ ok: true });
			}
			if (accion === 'responderIncidencia') {
				const ai = BD.avisos.filter((a) => a.id === d.id)[0];
				if (!ai) return rej(new Error('No se encontró la incidencia.'));
				ai.hilo = ai.hilo.map((m) => ({ ...m, visto: true })).concat([{ de: 'cong', nombre: 'Pastor de Prueba (Pastor)', fecha: isoLocal(new Date()), visto: false, texto: String(d.texto || '') }]);
				ai.nuevos = 0;
				ai.estado = 'Respondida';
				return res({ ok: true, hilo: ai.hilo });
			}
			if (accion === 'subirJustificante') return res({ id: 'demo' + Math.random().toString(36).slice(2) });
			if (accion === 'leerJustificante') return res({ disponible: false });
			if (accion === 'declarar') {
				const H = historial(), f = new Date(d.fecha), b = borrador;
				const nmes = H.filter((e) => e.fecha.slice(0, 7) === d.fecha.slice(0, 7)).length + 1;
				const tot = r2(totalDesglose(b)), id = 'I999-' + String(f.getFullYear()).slice(2) + ('0' + (f.getMonth() + 1)).slice(-2) + '-' + ('00' + nmes).slice(-3);
				const ch = comprobar(b, CONG, CONF), inc = ch.some((c) => c.k === 'no'), fuera = ch.some((c) => c.fuera);
				const met = d.tipo === 'tpv' ? 'TPV' : d.tipo === 'biz' ? 'Bizum' : 'Cajero';
				H.unshift({ id, fecha: d.fecha, recibido: isoLocal(new Date()), metodo: met, tipo: TIPOS[d.tipo].n, total: tot, justificante: num(d.importeJustificante), estado: inc ? 'Incidencia' : 'Recibido', fuera, mixto: !!d.mixto, datafono: d.tpv || '', banco: met === 'Cajero' ? d.banco : '', lineas: lineasCod(b), incidencia: inc ? { tipo: 'Importe', estado: 'Abierta', respuesta: '' } : null });
				H.sort((a, z) => (a.fecha < z.fecha ? 1 : -1));
				return res({ id, estado: inc ? 'Incidencia' : fuera ? 'Fuera de plazo' : 'Recibido', incidencia: inc, fuera, congregacion: CONG.nombre, cod: CONG.cod, distrito: 1, metodo: met, tipo: TIPOS[d.tipo].n, fecha: d.fecha, total: tot, lineas: lineasDe(b) });
			}
			rej(new Error('Acción desconocida'));
		}, accion === 'login' ? 500 : 250);
	});
}
