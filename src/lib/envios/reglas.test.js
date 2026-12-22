// Pruebas de las reglas de Envíos. Se pasan con: npm test
import { test } from 'vitest';
import assert from 'node:assert/strict';
import * as R from './reglas.js';

const c = { cod: 'I137', lic: 'MC92' };
const conf = { plazoHoras: 24 };
const decl = (x) => Object.assign(R.nuevaDeclaracion('e1', '2026-12-04T10:00'), x);

test('desglose: suma líneas, otros y otros distritales', () => {
	const d = decl({ m: 'ef', t: 'gen', lin: { OM: '30,50', SM: '20', FE: '' }, otros: [{ desc: 'Campamento', imp: '10' }], otrosD: [{ desc: 'Ahorro pastoral', imp: '60' }] });
	assert.equal(R.totalDesglose(d), 120.5);
	assert.deepEqual(R.lineasDe(d), [['Ofrenda Misionera', 30.5], ['Socios Misioneros', 20], ['Otros: Campamento', 10], ['Otros distritales: Ahorro pastoral', 60]]);
	assert.deepEqual(R.lineasCod(d).map((l) => l[0]), ['OM', 'SM', 'OT', 'OD']);
});

test('concepto del cajero: según el tipo y el código de la congregación o la licencia del pastor', () => {
	assert.equal(R.conceptoEsperado('gen', c), 'Donativos i137');
	assert.equal(R.conceptoEsperado('sum', c), 'Donativo SUi137');
	assert.equal(R.conceptoEsperado('alq', c), 'Donativo Ai137');
	assert.equal(R.conceptoEsperado('die', c), 'Donativos MC92');
	assert.equal(R.codigoDe('DONATIVOS I137'), 'I137');
	assert.equal(R.codigoDe('donativa a-i137'), 'AI137');
	assert.equal(R.codigoDe('otra cosa'), '');
});

test('comprobar: importe, concepto, mixto y plazo', () => {
	const ahora = new Date('2026-12-04T18:00');
	const d = decl({ m: 'ef', t: 'gen', lin: { OM: '100' }, leido: { imp: '100,00', fecha: '2026-12-04T10:00', conc: 'DONATIVOS I137' } });
	assert.deepEqual(R.comprobar(d, c, conf, ahora).map((x) => x.k), ['ok', 'ok', 'ok']);
	d.leido.imp = '90';
	assert.match(R.comprobar(d, c, conf, ahora)[0].t, /diferencia de 10,00 €/);
	d.leido.imp = '100'; d.leido.conc = 'DONATIVO AI137';
	assert.equal(R.comprobar(d, c, conf, ahora)[1].k, 'no');
	d.leido.conc = ''; d.mixto = true;
	assert.deepEqual(R.comprobar(d, c, conf, ahora).map((x) => x.k), ['ok', 'av', 'no', 'ok']);
	d.mixto = false; d.leido.fecha = '2026-11-30T10:00';
	const r = R.comprobar(d, c, conf, ahora);
	assert.equal(r[r.length - 1].fuera, true);
	const b = decl({ m: 'biz', t: 'biz', lin: { OM: '50' }, biz: [{ n: 'A', dni: '', imp: '30' }], leido: { imp: '50', fecha: '2026-12-04T10:00', conc: '' } });
	assert.match(R.comprobar(b, c, conf, ahora)[1].t, /Los Bizum suman 30,00 €/);
});

test('lectura del recibo: importe, fecha, hora y concepto', () => {
	const r = R.parsear('BBVA\nINGRESO EFECTIVO\nFECHA 03/12/2026 HORA 13:42\nIMPORTE: 1.234,50 EUR\nCONCEPTO: DONATIVOS I137\n');
	assert.equal(r.importe, 1234.5); assert.equal(r.fecha, '2026-12-03'); assert.equal(r.hora, '13:42'); assert.equal(r.concepto, 'DONATIVOS I137');
	assert.equal(R.parsear('nada que leer').importe, undefined);
	assert.equal(R.parsear('cobros 12,00 y 30,50').importe, 30.5);
});

test('mis envíos: estado, método y filtros', () => {
	const e = { id: 'I137-2612-001', fecha: '2026-12-03T13:30', metodo: 'TPV', tipo: 'TPV', total: 130, estado: 'Recibido', fuera: false, lineas: [['AC', 'Ahorro Congregación', 100], ['OM', 'Ofrenda Misionera', 30]] };
	assert.equal(R.mk(e), 'tpv'); assert.deepEqual(R.estadoDe(e), { t: 'En revisión', c: 'p-re' });
	assert.equal(R.estadoDe({ estado: 'Exportado' }).t, 'Conciliado');
	assert.equal(R.pasaFiltros(e, { met: 'ef' }), false); assert.equal(R.pasaFiltros(e, { met: 'tpv', est: 'rev' }), true);
	assert.equal(R.pasaFiltros(e, { q: 'misionera' }), true); assert.equal(R.pasaFiltros(e, { q: '30' }), true); assert.equal(R.pasaFiltros(e, { q: '31' }), false);
	assert.equal(R.suma([e, e]), 260);
	const r = R.rango('mes', new Date('2026-12-04T12:00'));
	assert.equal(r.g, 'dia'); assert.equal(R.enRango(e, r.a, r.b), true); assert.equal(R.periodos(new Date('2026-12-04'))[1][1], 'Noviembre');
});

test('fecha leída: verosímil si está a 31 días o menos de la del ingreso y no es futura', () => {
	const ahora = new Date('2026-12-22T12:00');
	assert.equal(R.fechaVerosimil('2026-12-20', '2026-12-22T11:46', ahora), true);
	assert.equal(R.fechaVerosimil('2021-10-10T22:27', '2026-12-22T11:46', ahora), false);
	assert.equal(R.fechaVerosimil('2026-12-25', '2026-12-22T11:46', ahora), false);
	assert.equal(R.fechaVerosimil('no es fecha', '2026-12-22T11:46', ahora), false);
	const d = decl({ m: 'ef', t: 'gen', fecha: '2026-12-22T11:46', lin: { OM: '180' }, leido: { imp: '180', fecha: '2021-10-10T22:27', conc: 'DONATIVOS I137' } });
	const r = R.comprobar(d, c, conf, ahora);
	assert.ok(r.some((x) => x.k === 'av' && /no cuadra con la del ingreso/.test(x.t)));
	assert.equal(r[r.length - 1].fuera, undefined, 'la fecha de 2021 no la deja fuera de plazo');
});

test('catálogo: tasas, honorarios, «Suministros y tasas», TPV y Bizum completos y grupos', async () => {
	const K = await import('./catalogo.js');
	assert.ok(K.TIPOS.gen.nac.includes('TI') && K.TIPOS.gen.nac.includes('HO'));
	assert.deepEqual(K.TIPOS.sum.nac, ['SU', 'TI', 'HO']);
	assert.equal(K.TIPOS.sum.n, 'Suministros y tasas');
	for (const t of ['tpv', 'biz']) {
		const T = K.TIPOS[t];
		for (const k of K.TIPOS.gen.nac.filter((k) => k !== 'DP').concat(['AL', 'DI'])) assert.ok(T.nac.includes(k), t + ' admite ' + k);
		assert.ok(!T.nac.includes('DP'), t + ' sin deudas personales');
		assert.deepEqual(T.dis, ['PDM', 'VP', 'CF']);
	}
	const todos = K.GRUPOS.flatMap((g) => g.ks);
	assert.equal(new Set(todos).size, todos.length, 'ningún concepto en dos grupos');
	for (const t of Object.keys(K.TIPOS)) for (const k of K.TIPOS[t].nac) assert.ok(todos.includes(k), k + ' tiene grupo');
	assert.equal(K.grupoDe('TI'), 'adm'); assert.equal(K.grupoDe('RC'), 'seg'); assert.equal(K.grupoDe('ZZ'), 'otr');
	for (const k of Object.keys(K.C)) assert.ok(K.C[k], k + ' tiene nombre');
});

test('resumen: lo nacional y lo distrital, por separado', () => {
	const d = decl({ m: 'tpv', t: 'tpv', lin: { OM: '10', PDM: '5', FE: '2' }, otros: [{ desc: 'Campaña', imp: '1' }], otrosD: [{ desc: 'Campamento', imp: '3' }] });
	const a = R.lineasPorAmbito(d);
	assert.deepEqual(a.nac.map((l) => l[0]), ['Ofrenda Misionera', 'Ferede', 'Otros: Campaña']);
	assert.deepEqual(a.dis, [['P.D.M.', 5], ['Otros distritales: Campamento', 3]]);
});
