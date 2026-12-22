// Pruebas del enlace entre el libro diario y Envíos. Se pasan con: npm test
import { test } from 'vitest';
import assert from 'node:assert/strict';
import * as N from './nucleo.js';
import * as E from './enlace.js';

const cat = N.catalogo([]);
let k = 0;
const ctx = { lib: 'I137-2026', quien: 'Prueba', ahora: '2026-12-04T10:00', cat, id: () => 'x' + ++k };
const ap = (d) => N.nuevoApunte({ id: ctx.id(), n: k, f: '2026-12-04', via: 'ef', ...d }, ctx);

test('ingresos: el alquiler va aparte; los suministros solos tienen su tipo; lo demás va junto', () => {
	const r = E.ingresos([{ c: 'OM', imp: 5000 }, { c: 'AL', imp: 65000 }, { c: 'PDM', imp: 2000 }, { c: 'SU', imp: 3000 }]);
	assert.deepEqual(r.map((g) => [g.t, g.total]), [['gen', 10000], ['alq', 65000]]);
	assert.deepEqual(E.ingresos([{ c: 'SU', imp: 3000 }]).map((g) => g.t), ['sum']);
	assert.deepEqual(E.ingresos([{ c: 'AL', imp: 1 }]).map((g) => g.t), ['alq']);
	assert.deepEqual(E.ingresos([]), []);
});

test('desglose de una entrega: cada concepto en su casilla y lo que no tiene casilla, a «otros» con su nombre', () => {
	const g = E.desglose([{ c: 'OM', imp: 7000 }, { c: 'SM', imp: 3050 }, { c: 'PDM', imp: 2000 }, { c: 'AHP', imp: 6000 }, { c: 'AA', imp: 1500 }, { c: 'SU', imp: 4000 }, { c: 'OM', imp: 1000 }], cat, 'gen');
	assert.deepEqual(g.lin, { OM: 8000, SM: 3050, PDM: 2000, SU: 4000 });
	assert.deepEqual(g.otros, [{ desc: 'Aporte para la asamblea', imp: 1500 }]);
	assert.deepEqual(g.otrosD, [{ desc: 'Ahorro pastoral', imp: 6000 }]);
	assert.deepEqual(E.enTexto(g).lin, { OM: '80,00', SM: '30,50', PDM: '20,00', SU: '40,00' });
	assert.deepEqual(E.desglose([{ c: 'AL', imp: 65000 }], cat, 'alq').lin, { AL: 65000 });
	assert.deepEqual(E.desglose([{ c: 'SU', imp: 100 }], cat, 'sum').lin, { SU: 100 });
});

test('desglose de un TPV: lo local va por su destino, el cruce por el aporte, los diezmos en su casilla', () => {
	const g = E.desglose([{ c: 'OL', dn: 'AC', imp: 10000 }, { c: 'PT', dn: 'AL', imp: 5000 }, { c: 'OL', dn: 'OM', imp: 2500 }, { c: 'SM', dn: 'SM', imp: 1000 }, { c: 'PDM', dn: 'PDM', imp: 700 }, { c: 'DI', imp: 30000 }], cat, 'tpv');
	assert.deepEqual(g.lin, { AC: 10000, AL: 5000, OM: 2500, SM: 1000, PDM: 700, DI: 30000 });   // desde el 22-12-2026, el TPV tiene casillas distritales
	assert.deepEqual(g.otros, []);
	assert.deepEqual(g.otrosD, []);
});

test('depósitos: cada entrega por el cajero, repartida en ingresos; en mano no cuenta', () => {
	const mov = [
		ap({ cl: 'entg', c: 'OM', imp: 5000, lote: 'e1' }), ap({ cl: 'entg', c: 'AL', imp: 65000, lote: 'e1' }), ap({ cl: 'entg', c: 'PDM', imp: 2000, lote: 'e1' }),
		ap({ cl: 'entg', c: 'CF', imp: 900, lote: 'e2', modo: 'mano' }), ap({ cl: 'entg', c: 'SU', imp: 3000, f: '2026-11-20' }), ap({ cl: 'ent', c: 'OL', imp: 100 })
	];
	let D = E.depositos(mov);
	assert.deepEqual(D.map((g) => [g.t, g.f, g.total, g.env]), [['alq', '2026-12-04', 65000, null], ['gen', '2026-12-04', 7000, null], ['sum', '2026-11-20', 3000, null]]);
	// Se declara el ingreso general: sus dos apuntes quedan enlazados y deja de estar pendiente.
	const gen = D[1].apuntes.map((m) => N.conEnvio(m, 'I137-2612-003', 'Prueba', '2026-12-04T11:00'));
	const mov2 = mov.map((m) => gen.filter((x) => x.id === m.id)[0] || m);
	D = E.depositos(mov2);
	assert.equal(D[1].env.id, 'I137-2612-003'); assert.equal(D[0].env, null);
	assert.deepEqual(E.porDeclarar(mov2, []).map((g) => g.t), ['alq', 'sum']);
	assert.deepEqual(E.porDeclarar(mov2, [], '2026-11-30').map((g) => g.t), ['alq']);
});

test('cobros: lo de TPV y Bizum de cada día, con los diezmos de ese día', () => {
	const mov = [ap({ cl: 'ent', via: 'tpv', c: 'OL', dn: 'AC', imp: 10000 }), ap({ cl: 'ent', via: 'tpv', c: 'OM', dn: 'OM', imp: 2000 }), ap({ cl: 'ent', via: 'biz', c: 'OL', dn: 'AL', imp: 1500 }), ap({ cl: 'ent', via: 'tr', c: 'OL', dn: 'AL', imp: 99 }), ap({ cl: 'ent', c: 'OL', imp: 500 })];
	const diez = [N.nuevoDiezmo({ id: 'd1', f: '2026-12-04', via: 'tpv', imp: 30000 }, ctx), N.nuevoDiezmo({ id: 'd2', f: '2026-12-04', via: 'ef', imp: 5000 }, ctx)];
	const R = E.cobros(mov, diez);
	assert.deepEqual(R.map((g) => [g.t, g.total, g.apuntes.length, g.diezmos.length]), [['tpv', 42000, 2, 1], ['biz', 1500, 1, 0]]);
	assert.deepEqual(E.desglose(E.lineasDe(R[0]), cat, 'tpv').lin, { AC: 10000, OM: 2000, DI: 30000 });
	const dz = N.conEnvio(diez[0], 'I137-2612-009', 'Prueba', ''), mov2 = mov.map((m) => (m.via === 'tpv' ? N.conEnvio(m, 'I137-2612-009', 'Prueba', '') : m));
	assert.equal(E.cobros(mov2, [dz, diez[1]])[0].env.id, 'I137-2612-009');
	assert.equal(E.cobros(mov2, diez)[0].env, null);   // falta el diezmo
});

test('enlazar con un envío: queda en el historial, no toca la versión ni las firmas, y se puede quitar', () => {
	const m = N.firmar(ap({ cl: 'entg', c: 'OM', imp: 5000 }), 'pas', 'Pastor', '2026-12-04T10:00', 't1'), x = N.conEnvio(m, ' I137-2612-003 ', 'Prueba', '2026-12-04T11:00');
	assert.equal(x.env.id, 'I137-2612-003'); assert.equal(x.v, m.v); assert.equal(N.firmado(x, 'pas'), true); assert.equal(N.declarado(x), true);
	assert.match(x.hist[0].envio, /n\.º I137-2612-003/);
	assert.equal(N.conEnvio(x, 'I137-2612-003', 'Otro', ''), x);
	assert.match(N.conEnvio(m, '', 'Prueba', '').hist[0].envio, /Marcado como declarado/);
	const y = N.sinEnvio(x, 'Prueba', '2026-12-04T12:00');
	assert.equal(y.env, undefined); assert.equal(N.declarado(y), false); assert.equal(y.hist.length, 2); assert.equal(N.sinEnvio(m, 'Prueba', ''), m);
	assert.throws(() => N.conEnvio(N.anular(m, 'Error', 'Prueba', ''), 'X', '', ''), /anulado/);
});

test('de Envíos al libro: casillas, envíos sin anotar y entregas que coinciden', () => {
	assert.equal(E.conceptoDeCasilla('OM', cat), 'OM'); assert.equal(E.conceptoDeCasilla('AL', cat), 'AL'); assert.equal(E.conceptoDeCasilla('VP', cat), ''); assert.equal(E.conceptoDeCasilla('OD', cat), ''); assert.equal(E.conceptoDeCasilla('OT', cat), '');
	const L = E.lineasDeEnvio([['OM', 'Ofrenda Misionera', 70], ['OT', 'Otros: Campamento', 19.5], ['PDM', '', 20], ['SM', 'Socios Misioneros', 0]], cat);
	assert.deepEqual(L.map((l) => [l.cas, l.imp, l.c]), [['OM', 7000, 'OM'], ['OT', 1950, ''], ['PDM', 2000, 'PDM']]); assert.equal(L[2].n, 'P.D.M.');
	const envios = [
		{ id: 'A', metodo: 'Cajero', tipo: 'Ofrendas generales', fecha: '2026-12-03T10:00', total: 70, lineas: [['OM', '', 70]] }, { id: 'B', metodo: 'Cajero', tipo: 'Diezmos', fecha: '2026-12-05T10:00', total: 500, lineas: [['DI', '', 500]] },
		{ id: 'C', metodo: 'TPV', tipo: 'TPV', fecha: '2026-12-06T10:00', total: 100, lineas: [['AC', '', 100]] }, { id: 'D', metodo: 'Cajero', tipo: 'Alquiler', fecha: '2026-11-01T10:00', total: 650, lineas: [['AL', '', 650]] }
	];
	const mov = [ap({ cl: 'entg', c: 'OM', imp: 7000, lote: 'e1' })];
	assert.deepEqual(E.enviosSinAnotar(envios, mov).map((e) => e.id), ['A', 'D']); assert.deepEqual(E.enviosSinAnotar(envios, mov, '2026-11-30').map((e) => e.id), ['A']);
	assert.equal(E.entregasComo(envios[0], mov).length, 1); assert.equal(E.entregasComo(envios[3], mov).length, 0);
	assert.deepEqual(E.enviosSinAnotar(envios, [N.conEnvio(mov[0], 'A', '', '')]).map((e) => e.id), ['D']);
});
