// Pruebas del núcleo del libro diario. Se pasan con: node --test libro/pruebas/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const N = require('../nucleo.js');

let sec = 0;
const ctx = (extra) => Object.assign({ lib: 'I137-2026', anio: 2026, hoy: '2026-12-04', quien: 'prueba', ahora: '2026-12-04T10:00', cat: N.catalogo(), id: () => 'm' + (++sec) }, extra || {});
const ap = (d, c) => N.nuevoApunte(Object.assign({ id: 'x' + (++sec), f: '2026-11-29', cl: 'ent', via: 'ef', c: 'OL', imp: 1000 }, d), c || ctx());

test('catálogo: códigos únicos, grupos y destinos válidos', () => {
  const ids = N.CONCEPTOS.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length);
  N.CONCEPTOS.forEach((c) => {
    assert.ok(N.GRUPOS[c.g], 'grupo de ' + c.id);
    assert.ok(['local', 'nac', 'dis'].includes(c.dest), 'destino de ' + c.id);
    assert.ok(['E', 'S', 'A'].includes(c.nat), 'naturaleza de ' + c.id);
  });
  N.HABITUALES.forEach((id) => assert.ok(N.catalogo()[id], id));
  Object.keys(N.DESTINOS).forEach((id) => assert.equal(N.catalogo()[id].dest, 'nac'));
});

test('catálogo: las casillas de Envíos no se repiten salvo «otros distritales»', () => {
  const env = N.CONCEPTOS.map((c) => c.env).filter((e) => e && e !== 'OD');
  assert.equal(new Set(env).size, env.length);
});

test('concepto local: código nuevo, sin duplicar por nombre', () => {
  const a = N.conceptoLocal('Gastos administrativos', 'S', []);
  assert.deepEqual([a.id, a.nat, a.dest, a.g], ['L1', 'S', 'local', 'gf']);
  const b = N.conceptoLocal('  gastos   ADMINISTRATIVOS ', 'S', [a]);
  assert.equal(b.id, 'L1');
  assert.equal(N.conceptoLocal('Chiringuito', 'E', [a]).id, 'L2');
  assert.equal(N.conceptoLocal('ofrendas locales', 'E', []).id, 'OL');
  assert.throws(() => N.conceptoLocal(' ', 'E', []));
});

test('céntimos: formatos españoles y números', () => {
  assert.equal(N.centimos('1.234,56'), 123456);
  assert.equal(N.centimos('12,5'), 1250);
  assert.equal(N.centimos('1234.56'), 123456);
  assert.equal(N.centimos(' 80 € '), 8000);
  assert.equal(N.centimos(26.8), 2680);
  assert.equal(N.centimos(''), 0);
  assert.equal(N.centimos('abc'), 0);
  assert.equal(N.centimos('1.234'), 123400);          // punto de millares, no un euro con veintitrés
  assert.equal(N.centimos('1.234.567,89'), 123456789);
  assert.equal(N.centimos('12.50'), 1250);
  assert.equal(N.centimos('12,'), 1200);
  assert.equal(N.centimos(',5'), 50);
  for (const mal of ['12,345', '-5', '1e3', '12,5o', '1,2,3', '12..5']) assert.equal(N.centimos(mal), 0, mal);
  assert.equal(N.centimos(0.1 + 0.2), 30);
});

test('fechas: válidas, días entre fechas y día de la semana', () => {
  assert.ok(N.esFecha('2026-02-28'));
  assert.ok(!N.esFecha('2026-02-30'));
  assert.ok(!N.esFecha('28/02/2026'));
  assert.equal(N.diasEntre('2026-11-29', '2026-12-04'), 5);
  assert.equal(N.diaSemana('2026-11-29'), 0);
});

test('la cuenta sale de la vía y de la clase', () => {
  assert.equal(ap({ via: 'ef' }).cta, 'caja');
  assert.equal(ap({ via: 'tpv', dn: 'AL' }).cta, 'nac');
  assert.equal(ap({ via: 'biz', dn: 'AL' }).cta, 'nac');
  assert.equal(ap({ cl: 'sal', c: 'GV' }).cta, 'caja');
  assert.equal(ap({ cl: 'entg', c: 'OM' }).cta, 'caja');
  assert.equal(ap({ cl: 'entg', c: 'OM', modo: 'mano' }).modo, 'mano');
  assert.equal(ap({ cl: 'entg', c: 'OM' }).modo, 'cajero');
});

test('validar: un apunte correcto no da errores', () => {
  assert.deepEqual(N.validar(ap(), ctx()), { errores: [], avisos: [] });
  assert.deepEqual(N.validar(ap({ via: 'tpv', dn: 'AL' }), ctx()).errores, []);
  assert.deepEqual(N.validar(ap({ cl: 'sal', c: 'GV', t: 'Mercadona' }), ctx()).errores, []);
  assert.deepEqual(N.validar(ap({ cl: 'entg', c: 'PDM' }), ctx()).errores, []);
  assert.deepEqual(N.validar(ap({ cl: 'ape', c: '', f: '2026-01-01' }), ctx()).errores, []);
});

test('validar: fecha, importe y concepto', () => {
  const err = (d) => N.validar(ap(d), ctx()).errores.join(' ');
  assert.match(err({ f: '2026-13-01' }), /fecha no es válida/);
  assert.match(err({ f: '2025-12-31' }), /año 2026/);
  assert.match(err({ f: '2026-12-05' }), /posterior a hoy/);
  assert.match(err({ imp: 0 }), /mayor que cero/);
  assert.match(err({ c: 'NOEXISTE' }), /Elige un concepto/);
  assert.match(err({ c: 'GV' }), /concepto de salida/);
  assert.match(err({ cl: 'sal', c: 'OL' }), /concepto de entrada/);
});

test('validar: reglas de la vía', () => {
  const err = (d) => N.validar(ap(d), ctx()).errores.join(' ');
  assert.match(err({ via: 'tpv' }), /a dónde va en la nacional/);
  assert.equal(err({ via: 'tpv', c: 'OM', dn: 'OM' }), '');
  assert.match(err({ via: 'biz', c: 'DP', dn: 'DP' }), /deudas personales nunca/);
  assert.match(err({ cl: 'sal', c: 'GV', via: 'tpv' }), /se pagan en efectivo/);
  assert.match(err({ cl: 'sal', c: 'RC' }), /se anota como entrega/);
  assert.match(err({ cl: 'entg', c: 'OL' }), /nacional o distrital/);
  assert.match(err({ cl: 'ape', via: 'tpv', c: '' }), /en efectivo/);
  const ape = ap({ cl: 'ape', c: '', f: '2026-01-01' });
  assert.match(N.validar(ap({ cl: 'ape', c: '', f: '2026-01-01' }), ctx({ mov: [ape] })).errores.join(' '), /ya tiene saldo anterior/);
  assert.deepEqual(N.validar(N.corregir(ape, { imp: 2000 }, 'x', 'y'), ctx({ mov: [ape] })).errores, []);   // corregir el que hay sí se puede
});

test('validar: avisos que no impiden guardar', () => {
  const av = (d, c) => N.validar(ap(d), c || ctx()).avisos.join(' ');
  assert.match(av({ f: '2026-09-01' }), /más de 45 días/);
  assert.equal(av({ f: '2026-01-01', cl: 'ape', c: '' }), '');   // el saldo anterior es del 1 de enero: no avisa por antiguo
  assert.match(av({ imp: 600000 }), /importe es alto/);
  assert.match(av({ cl: 'sal', c: 'GV' }), /a quién se pagó/);
  const ya = ap({ t: 'Culto domingo' });
  assert.match(av({ t: 'Culto domingo' }, ctx({ mov: [ya] })), /duplicado/);
  assert.equal(av({ t: 'Culto domingo' }, ctx({ mov: [N.anular(ya, 'error', 'p', 't')] })), '');
  assert.equal(av({ t: 'Culto domingo', lote: 'L9' }, ctx({ mov: [ap({ t: 'Culto domingo', lote: 'L9' })] })), '');
});

test('culto: una línea por concepto y vía; el TPV local va al destino de la regla', () => {
  const c = ctx({ n: 10 });
  const L = N.apuntesDeCulto({ f: '2026-11-29', t: 'Culto domingo', lote: 'c1', regla: 'AL', lineas: [
    { c: 'OL', via: 'ef', imp: 12050 }, { c: 'OL', via: 'tpv', imp: 8000 }, { c: 'OM', via: 'ef', imp: 3000 }, { c: 'OM', via: 'tpv', imp: 2500 }, { c: 'PT', via: 'ef', imp: 0 }
  ] }, c);
  assert.equal(L.length, 4);
  assert.deepEqual(L.map((m) => m.n), [10, 11, 12, 13]);
  assert.deepEqual(L.map((m) => m.cta), ['caja', 'nac', 'caja', 'nac']);
  assert.deepEqual(L.map((m) => m.dn), ['', 'AL', '', 'OM']);
  assert.ok(L.every((m) => m.lote === 'c1' && m.t === 'Culto domingo' && m.cl === 'ent'));
  L.forEach((m) => assert.deepEqual(N.validar(m, c).errores, []));
  const ah = N.apuntesDeCulto({ f: '2026-11-29', t: 'x', lote: 'c2', regla: 'AC', lineas: [{ c: 'VPA', via: 'biz', imp: 5000 }] }, ctx());
  assert.equal(ah[0].dn, 'AC');
});

test('saldos: caja, pendiente de entregar y fondo local', () => {
  const mov = [
    ap({ cl: 'ape', c: '', f: '2026-01-01', imp: 100000 }),          // 1.000 € de saldo anterior
    ap({ c: 'OL', imp: 20000 }),                                     // ofrenda local en efectivo
    ap({ c: 'OM', imp: 5000 }),                                      // misionera en efectivo: hay que entregarla
    ap({ c: 'PDM', imp: 8000 }),                                     // PDM en efectivo: es del distrito
    ap({ c: 'OL', via: 'tpv', dn: 'AL', imp: 30000 }),               // TPV local → alquiler en la nacional
    ap({ c: 'OM', via: 'tpv', dn: 'OM', imp: 2000 }),                // TPV misionera: ya está en la nacional
    ap({ cl: 'sal', c: 'GV', imp: 4000, t: 'Mercadona' })            // gasto
  ];
  const s = N.saldos(mov);
  assert.equal(s.caja, 100000 + 20000 + 5000 + 8000 - 4000);
  assert.equal(s.pendiente, 13000);
  assert.deepEqual(s.porEntregar, { OM: 5000, PDM: 8000 });
  assert.equal(s.fondoLocal, s.caja - 13000);
  assert.deepEqual(s.nacional, { AL: 30000, SU: 0, AC: 0, DC: 0 });
  assert.equal(s.tpv, 32000);
});

test('saldos: la entrega reduce lo pendiente; lo que excede sale del fondo local', () => {
  const base = [ap({ cl: 'ape', c: '', f: '2026-01-01', imp: 50000 }), ap({ c: 'OM', imp: 5000 })];
  const s1 = N.saldos(base.concat([ap({ cl: 'entg', c: 'OM', imp: 5000 })]));
  assert.deepEqual([s1.caja, s1.pendiente, s1.fondoLocal], [50000, 0, 50000]);
  // Cuota fija de 35 € de seguro: no se recogió, sale del fondo local.
  const s2 = N.saldos(base.concat([ap({ cl: 'entg', c: 'RC', imp: 3500 })]));
  assert.deepEqual([s2.caja, s2.pendiente, s2.fondoLocal], [51500, 5000, 46500]);
  // Entrega mayor que lo recogido: el pendiente no baja de cero.
  const s3 = N.saldos(base.concat([ap({ cl: 'entg', c: 'OM', imp: 8000 })]));
  assert.deepEqual([s3.caja, s3.pendiente, s3.fondoLocal], [47000, 0, 47000]);
  // Efectivo ingresado en el fondo de alquiler de la nacional.
  const s4 = N.saldos(base.concat([ap({ cl: 'entg', c: 'AL', imp: 20000 })]));
  assert.equal(s4.nacional.AL, 20000);
  assert.equal(s4.fondoLocal, 55000 - 20000 - 5000);
});

test('saldos: lo pendiente puede superar a la caja (fondo local negativo)', () => {
  const s = N.saldos([ap({ c: 'OM', imp: 10000 }), ap({ cl: 'sal', c: 'GV', imp: 6000, t: 'x' })]);
  assert.deepEqual([s.caja, s.pendiente, s.fondoLocal], [4000, 10000, -6000]);
});

test('corregir: nueva versión con historial; sin cambios, el mismo apunte', () => {
  const m = ap({ imp: 1000, t: 'Culto domingo' });
  assert.equal(N.corregir(m, { imp: 1000 }, 'ana', 't1'), m);
  const c = N.corregir(m, { imp: 1500, d: 'faltaba un sobre' }, 'ana', 't1');
  assert.deepEqual([c.v, c.imp, c.d, c.sinc], [2, 1500, 'faltaba un sobre', 0]);
  assert.deepEqual(c.hist, [{ v: 1, por: 'ana', en: 't1', antes: { imp: 1000, d: '' } }]);
  assert.equal(m.imp, 1000);
  const t = N.corregir(c, { via: 'tpv', dn: 'AL' }, 'ana', 't2');
  assert.deepEqual([t.v, t.cta, t.hist.length], [3, 'nac', 2]);
});

test('anular: deja de contar y exige motivo', () => {
  const m = ap({ imp: 7000 });
  assert.throws(() => N.anular(m, ' ', 'ana', 't'));
  const a = N.anular(m, 'Apuntado dos veces', 'ana', 't');
  assert.deepEqual([a.est, a.v, a.hist[0].anulado], ['anu', 2, 'Apuntado dos veces']);
  assert.equal(N.saldos([a]).caja, 0);
  assert.equal(N.vigentes([m, a]).length, 1);
});

test('resumen por meses: entradas, gastos y entregas; sin el saldo anterior ni anulados', () => {
  const mov = [
    ap({ cl: 'ape', c: '', f: '2026-01-01', imp: 99999 }), ap({ f: '2026-01-10', imp: 1000 }), ap({ f: '2026-01-11', via: 'tpv', dn: 'AL', imp: 2000 }),
    ap({ f: '2026-01-12', cl: 'sal', c: 'GV', imp: 300, t: 'x' }), ap({ f: '2026-02-01', cl: 'entg', c: 'OM', imp: 500 }), N.anular(ap({ f: '2026-02-02', imp: 4444 }), 'error', 'p', 't')
  ];
  const R = N.resumenMeses(mov, 2026);
  assert.equal(R.length, 12);
  assert.deepEqual(R[0], { ent: 3000, sal: 300, entg: 0, n: 3 });
  assert.deepEqual(R[1], { ent: 0, sal: 0, entg: 500, n: 1 });
});

test('filtrar y totales', () => {
  const mov = [
    ap({ n: 1, f: '2026-10-05', c: 'OL', imp: 1000, t: 'Culto domingo' }), ap({ n: 2, f: '2026-11-02', c: 'OM', via: 'tpv', dn: 'OM', imp: 2500, t: 'Culto misionero' }),
    ap({ n: 3, f: '2026-11-03', cl: 'sal', c: 'GV', imp: 1234, t: 'Mercadona', d: 'agua' }), ap({ n: 4, f: '2026-11-03', cl: 'entg', c: 'OM', imp: 800 })
  ];
  mov.push(N.anular(ap({ n: 5, f: '2026-11-04', imp: 999 }), 'error', 'p', 't'));
  assert.deepEqual(N.filtrar(mov, {}).map((m) => m.n), [4, 3, 2, 1]);
  assert.deepEqual(N.filtrar(mov, { anulados: true }).map((m) => m.n), [5, 4, 3, 2, 1]);
  assert.deepEqual(N.filtrar(mov, { mes: 11 }).map((m) => m.n), [4, 3, 2]);
  assert.deepEqual(N.filtrar(mov, { cta: 'nac' }).map((m) => m.n), [2]);
  assert.deepEqual(N.filtrar(mov, { cl: 'sal' }).map((m) => m.n), [3]);
  assert.deepEqual(N.filtrar(mov, { cl: 'entg' }).map((m) => m.n), [4]);
  assert.deepEqual(N.filtrar(mov, { q: 'mercadona' }).map((m) => m.n), [3]);
  assert.deepEqual(N.filtrar(mov, { q: 'misionera' }).map((m) => m.n), [4, 2]);
  assert.deepEqual(N.filtrar(mov, { q: '12,34' }).map((m) => m.n), [3]);
  assert.deepEqual(N.totales(N.filtrar(mov, { anulados: true })), { ent: 3500, sal: 2034, n: 4 });
});

test('tipo de movimiento del Excel', () => {
  const t = (d) => N.tipoExcel(ap(d));
  assert.equal(t({ c: 'OL' }), 'DONATIVOS');
  assert.equal(t({ c: 'PT' }), 'PRO-TEMPLO');
  assert.equal(t({ c: 'VPA' }), 'VOTO');
  assert.equal(t({ c: 'PRE' }), 'PRESTAMO');
  assert.equal(t({ cl: 'sal', c: 'GV' }), 'GASTO');
  assert.equal(t({ cl: 'sal', c: 'INS' }), 'COMPRA');
  assert.equal(t({ cl: 'entg', c: 'AC' }), 'AHORRO');
  assert.equal(t({ cl: 'ape', c: '' }), 'SALDO ANTERIOR');
});

test('numeración: sigue al mayor número del libro', () => {
  assert.equal(N.siguienteNumero([]), 1);
  assert.equal(N.siguienteNumero([{ n: 3 }, { n: 12 }, { n: 7 }]), 13);
});

test('firmas: cada función firma con su trazo; corregir obliga a volver a firmar', () => {
  const m = ap({});
  assert.deepEqual(m.fir, {});                          // apuntar no es firmar
  const r = N.firmar(m, 'rec', 'Ana', '2026-12-04T11:00', 'trazo-1');
  assert.equal(N.firmado(r, 'rec'), true); assert.equal(N.firmado(r, 'pas'), false);
  assert.equal(r.fir.rec.t, 'trazo-1'); assert.equal(r.v, m.v);   // firmar no cambia la versión
  const f = N.firmar(r, 'pas', 'Pastor', '2026-12-04T11:05', 'trazo-2');
  assert.equal(N.firmar(f, 'pas', 'Pastor', 'luego', 'otro'), f);   // ya estaba firmado
  const k = N.corregir(f, { imp: 2000 }, 'Pastor', '2026-12-04T12:00');
  assert.equal(N.firmado(k, 'pas'), false); assert.equal(N.firmado(k, 'rec'), false);   // las firmas eran de otra versión
  assert.equal(N.firmado(f, 'rec'), true);              // y el apunte anterior no se ha tocado
  assert.deepEqual(N.sinFirma([m, r, f, k], 'pas').map((x) => x.id), [m.id, r.id, k.id]);
  assert.throws(() => N.firmar(N.anular(m, 'error', 'x', 'y'), 'pas', 'P', 'z'), /anulado/);
  assert.throws(() => N.firmar(m, 'otro', 'P', 'z'), /desconocida/);
  assert.equal(N.rolDe('Pastor'), 'pas'); assert.equal(N.rolDe('Recaudador local'), 'rec'); assert.equal(N.rolDe(''), 'rec');
});

test('justificantes: se añaden sin tocar la versión; al quitarlos queda anotado', () => {
  const m = ap({ cl: 'sal', c: 'GV' });
  const a = N.conAdjunto(m, { id: 'j1', n: 'tique.jpg', t: 'image/jpeg', b: 1234 });
  assert.deepEqual(a.adj, [{ id: 'j1', n: 'tique.jpg', t: 'image/jpeg', b: 1234 }]);
  assert.equal(a.v, m.v); assert.deepEqual(m.adj, []);
  const q = N.sinAdjunto(a, 'j1', 'Ana', '2026-12-04T10:00');
  assert.deepEqual(q.adj, []);
  assert.match(q.hist[0].adjunto, /tique\.jpg/);
  assert.equal(N.sinAdjunto(a, 'noexiste', 'Ana', 'x'), a);
});

test('diezmos: 10 % y 90 %, al céntimo, y resumen por meses', () => {
  const c = ctx();
  const d = N.nuevoDiezmo({ id: 'd1', f: '2026-11-29', via: 'ef', imp: 10005 }, c);
  assert.equal(d.dd, 1001); assert.equal(d.pas, 9004); assert.equal(d.dd + d.pas, d.imp); assert.equal(d.cta, 'caja');
  const t = N.nuevoDiezmo({ id: 'd2', f: '2026-12-01', via: 'tpv', imp: 30000 }, c);
  assert.equal(t.cta, 'nac');
  assert.deepEqual(N.validarDiezmo(d, c), []);
  assert.match(N.validarDiezmo(N.nuevoDiezmo({ id: 'd3', f: '2026-12-25', imp: 0 }, c), c).join(' '), /posterior a hoy.*mayor que cero/);
  const anu = N.anular(N.nuevoDiezmo({ id: 'd4', f: '2026-12-02', imp: 99900 }, c), 'repetido', 'x', 'y');
  const r = N.resumenDiezmos([d, t, anu], 2026);
  assert.deepEqual(r.meses[10], { imp: 10005, dd: 1001, pas: 9004, n: 1 });
  assert.deepEqual(r.total, { imp: 40005, dd: 4001, pas: 36004, n: 2 });
});

test('arqueo: lo contado menos lo apartado, frente al libro', () => {
  assert.equal(N.contado({ 5000: 2, 2000: 1, 200: 3, 5: 4, 1: 7 }), 12627);
  assert.equal(N.contado({ 5000: -3, 77: 5 }), 0);     // cantidades negativas y monedas que no existen no cuentan
  const a = N.nuevoArqueo({ id: 'a1', cant: { 5000: 2, 1000: 0, 50: 1 }, apartado: 3000, esperado: 7000 }, ctx());
  assert.equal(a.total, 10050); assert.equal(a.dif, 50);
  assert.deepEqual(a.cant, { 5000: 2, 50: 1 });        // solo se guarda lo que hay
  assert.equal(N.nuevoArqueo({ id: 'a2', cant: {}, esperado: 1500 }, ctx()).dif, -1500);
});

test('presupuesto: ingresado por tipo, ejecutado por concepto y propuesta para el año siguiente', () => {
  const mov = [
    ap({ imp: 10000 }), ap({ c: 'VPA', imp: 5000, via: 'tpv', dn: 'AL' }), ap({ c: 'PT', imp: 2000 }), ap({ c: 'VAH', imp: 700 }), ap({ c: 'PRE', imp: 30000 }),
    ap({ cl: 'sal', c: 'GV', imp: 1500 }), ap({ cl: 'sal', c: 'GV', imp: 500 }), ap({ cl: 'entg', c: 'OM', imp: 900 }),
    ap({ cl: 'ape', c: '', f: '2026-01-01', imp: 99999 }), N.anular(ap({ imp: 4444 }), 'error', 'x', 'y'), ap({ f: '2025-12-31', imp: 1 })
  ];
  const e = N.ejecucion(mov, N.catalogo(), 2026);
  assert.deepEqual(e.ent, { DONATIVOS: 10000, VOTO: 5000, 'PRO-TEMPLO': 2000, PRESTAMO: 30000, AHORRO: 700 });
  assert.deepEqual(e.sal, { GV: 2000, OM: 900 });
  assert.equal(e.totEnt, 47700); assert.equal(e.totSal, 2900);
  assert.equal(N.mesesVividos(2026, '2026-12-04'), 12); assert.equal(N.mesesVividos(2026, '2026-03-15'), 3);
  assert.equal(N.mesesVividos(2025, '2026-03-15'), 12); assert.equal(N.mesesVividos(2027, '2026-03-15'), 0);
  assert.equal(N.propuesta(12000, 3), 4200);           // media de 40 € al mes, más un 5 %
  assert.equal(N.propuesta(12000, 0), 0);
});

test('informes: periodo, cuenta y vía; misiones y votos', () => {
  const mov = [
    ap({ f: '2026-11-01', imp: 10000, lote: 'c1', t: 'Culto domingo' }), ap({ f: '2026-11-01', imp: 6000, via: 'tpv', dn: 'AL', lote: 'c1', t: 'Culto domingo' }),
    ap({ f: '2026-11-05', c: 'OM', imp: 3000, lote: 'c2', t: 'Culto jueves' }), ap({ f: '2026-12-01', c: 'OM', imp: 1000, via: 'biz', dn: 'OM', lote: 'c3', t: 'Culto martes' }),
    ap({ f: '2026-11-10', c: 'VPA', imp: 5000, t: 'Familia A' }), ap({ f: '2026-12-02', c: 'VPA', imp: 5000, t: 'Familia A' }), ap({ f: '2026-12-02', c: 'VPA', imp: 2500, t: 'Familia B' }),
    ap({ f: '2026-11-12', cl: 'sal', c: 'GV', imp: 1200 }), ap({ f: '2026-11-15', cl: 'entg', c: 'OM', imp: 2000 }), ap({ f: '2026-11-15', cl: 'entg', c: 'AC', imp: 4000 }),
    ap({ cl: 'ape', c: '', f: '2026-01-01', imp: 50000 })
  ];
  const cat = N.catalogo();
  const nov = N.informe(mov, cat, { anio: 2026, mes: 11 });
  assert.equal(nov.ent, 24000); assert.equal(nov.sal, 1200); assert.equal(nov.entg, 6000);
  assert.deepEqual(nov.porTipo, { DONATIVOS: { ent: 19000, sal: 0 }, VOTO: { ent: 5000, sal: 0 }, GASTO: { ent: 0, sal: 1200 }, ENTREGA: { ent: 0, sal: 2000 }, AHORRO: { ent: 0, sal: 4000 } });
  assert.deepEqual(nov.entConcepto, [['OL', 16000], ['VPA', 5000], ['OM', 3000]]);
  assert.deepEqual(nov.porCulto, [['Culto domingo', 16000], ['Culto jueves', 3000]]);   // solo lo apuntado como culto
  assert.deepEqual(nov.porMes[11], { ent: 8500, sal: 0 });                              // la evolución es del año entero
  assert.equal(N.informe(mov, cat, { anio: 2026, cta: 'nac' }).ent, 7000);
  assert.equal(N.informe(mov, cat, { anio: 2026, via: 'ef' }).ent, 25500);
  assert.deepEqual(N.misiones(mov, 2026).OM, { ef: 3000, dir: 1000, entg: 2000, cru: 0, pend: 1000 });
  const v = N.votos(mov, 'VPA', 2026);
  assert.deepEqual(v.filas.map((f) => [f.t, f.meses[10], f.meses[11], f.total]), [['Familia A', 5000, 5000, 10000], ['Familia B', 0, 2500, 2500]]);
  assert.equal(v.total, 12500); assert.equal(v.meses[11], 7500);
});

test('destino en la nacional: el propio concepto si es un aporte; si es local, un fondo de la congregación o un aporte (cruce)', () => {
  const cat = N.catalogo();
  assert.equal(N.destinoNacional(cat.OM, 'AC', cat), 'OM'); assert.equal(N.destinoNacional(cat.PDM, 'AL', cat), 'PDM');
  for (const d of ['AL', 'SU', 'AC', 'DC', 'OM', 'SM', 'PDM', 'FE']) assert.equal(N.destinoNacional(cat.OL, d, cat), d);
  for (const d of ['OTRO', '', 'OL', 'GV', 'DP']) assert.equal(N.destinoNacional(cat.OL, d, cat), 'AL');   // ni conceptos locales ni deudas personales
  assert.equal(N.nombreDestino('AL', cat), 'Alquiler'); assert.equal(N.nombreDestino('OM', cat), 'Ofrenda misionera');
  assert.deepEqual(N.validar(ap({ via: 'tpv', dn: 'SU' }), ctx()).errores, []);
  assert.deepEqual(N.validar(ap({ via: 'biz', dn: 'OM' }), ctx()).errores, []);
  assert.match(N.validar(ap({ via: 'tpv', dn: 'DP' }), ctx()).errores.join(' '), /a dónde va en la nacional/);
  assert.match(N.validar(ap({ via: 'tpv', dn: 'PT' }), ctx()).errores.join(' '), /a dónde va en la nacional/);
  const s = N.saldos([ap({ via: 'tpv', dn: 'SU', imp: 4000 }), ap({ via: 'biz', dn: 'DC', imp: 2500 })], cat);
  assert.equal(s.nacional.SU, 4000); assert.equal(s.nacional.DC, 2500); assert.equal(s.caja, 0);
  const culto = N.apuntesDeCulto({ f: '2026-11-29', t: 'Culto domingo', lote: 'c1', regla: 'SM', lineas: [{ c: 'OL', via: 'tpv', imp: 5000 }, { c: 'OM', via: 'tpv', imp: 700 }, { c: 'OL', via: 'ef', imp: 900 }] }, ctx());
  assert.deepEqual(culto.map((m) => m.dn), ['SM', 'OM', '']);
});

test('cruce: lo local que entra en la nacional y se declara como un aporte cubre lo pendiente de ese aporte', () => {
  const cat = N.catalogo();
  const mov = [ap({ c: 'OM', imp: 3000 }), ap({ c: 'SM', imp: 4000 }), ap({ imp: 10000 }), ap({ via: 'tpv', dn: 'AL', imp: 6000 })];
  let s = N.saldos(mov, cat);
  assert.equal(s.caja, 17000); assert.equal(s.pendiente, 7000); assert.equal(s.fondoLocal, 10000); assert.deepEqual(s.cruzado, {});
  s = N.saldos(mov.concat([ap({ via: 'tpv', dn: 'OM', imp: 2000 })]), cat);            // 20 € de ofrenda local por TPV se declaran como ofrenda misionera
  assert.equal(s.caja, 17000); assert.equal(s.cruzado.OM, 2000); assert.equal(s.porEntregar.OM, 1000); assert.equal(s.pendiente, 5000); assert.equal(s.fondoLocal, 12000);
  assert.equal(s.nacional.AL, 6000);                                                      // el cruce no va al fondo de alquiler
  s = N.saldos(mov.concat([ap({ via: 'tpv', dn: 'OM', imp: 9000 })]), cat);            // más de lo que había pendiente: lo de más es un aporte del fondo local
  assert.equal(s.porEntregar.OM, undefined); assert.equal(s.pendiente, 4000);
  s = N.saldos(mov.concat([ap({ c: 'OM', via: 'tpv', imp: 2000 })]), cat);             // ofrenda misionera cobrada por TPV: va directa y no toca lo pendiente
  assert.equal(s.pendiente, 7000); assert.deepEqual(s.cruzado, {});
  const mi = N.misiones(mov.concat([ap({ via: 'tpv', dn: 'OM', imp: 2000 }), ap({ c: 'OM', via: 'biz', imp: 500 }), ap({ cl: 'entg', c: 'OM', imp: 600 })]), 2026);
  assert.deepEqual(mi.OM, { ef: 3000, dir: 500, entg: 600, cru: 2000, pend: 400 });
  assert.deepEqual(mi.SM, { ef: 4000, dir: 0, entg: 0, cru: 0, pend: 4000 });
});

test('balance del mes: cuadra, se asienta con las dos firmas, en orden, y cierra el libro hasta ese día', () => {
  const cat = N.catalogo();
  const mov = [
    ap({ cl: 'ape', c: '', f: '2026-01-01', imp: 50000 }), ap({ f: '2026-10-20', imp: 10000 }), ap({ f: '2026-10-25', cl: 'sal', c: 'GV', imp: 3000 }),
    ap({ f: '2026-11-01', imp: 20000 }), ap({ f: '2026-11-01', imp: 9000, via: 'tpv', dn: 'AL' }), ap({ f: '2026-11-08', c: 'OM', imp: 4000 }),
    ap({ f: '2026-11-12', cl: 'sal', c: 'GV', imp: 1500 }), ap({ f: '2026-11-15', cl: 'entg', c: 'OM', imp: 2500 }), N.anular(ap({ f: '2026-11-20', imp: 7777 }), 'error', 'x', 'y'),
    ap({ f: '2026-12-01', imp: 100 })
  ];
  const diez = [N.nuevoDiezmo({ id: 'z1', f: '2026-11-08', imp: 30000 }, ctx()), N.nuevoDiezmo({ id: 'z2', f: '2026-12-01', imp: 1000 }, ctx())];
  const b = N.balanceMes(mov, cat, 2026, 11, diez);
  assert.equal(b.ini, 57000); assert.equal(b.entCaja, 24000); assert.equal(b.entNac, 9000); assert.equal(b.sal, 1500); assert.equal(b.entg, 2500); assert.equal(b.fin, 77000);
  assert.equal(b.ini + b.entCaja - b.sal - b.entg, b.fin);
  assert.equal(b.pendiente, 1500); assert.equal(b.fondoLocal, 75500);
  assert.equal(b.n, 5); assert.equal(b.sinRec, 5); assert.equal(b.sinPas, 5); assert.equal(b.sinTique, 1);
  assert.deepEqual(b.diez, { imp: 30000, dd: 3000, pas: 27000 });
  const ene = N.balanceMes(mov, cat, 2026, 1, []);
  assert.equal(ene.ini, 50000); assert.equal(ene.n, 0);                                 // el saldo anterior es la caja inicial de enero, no un apunte del mes
  const rec = { por: 'Ana', t: 't-rec' }, pas = { por: 'Luis', t: 't-pas' };
  const c = (extra) => ctx(Object.assign({ mov, cierres: [] }, extra));
  // en orden: octubre tiene apuntes y va primero
  assert.throws(() => N.firmarBalance(null, b, { rec, pas }, c()), /Antes hay que asentar el balance de octubre/);
  assert.deepEqual(N.sinAsentar(mov, [], 2026, 11), [10]);
  const oct = N.firmarBalance(null, N.balanceMes(mov, cat, 2026, 10, diez), { rec, pas }, c());
  assert.equal(oct.est, 'ok'); assert.equal(oct.mes, 10); assert.equal(oct.bal.sinRec, 0);
  const C1 = [oct];
  // lo que no vale
  assert.throws(() => N.firmarBalance(null, b, {}, c({ cierres: C1 })), /Dibuja la firma/);
  assert.throws(() => N.firmarBalance(null, b, { rec: { por: ' ', t: 'x' } }, c({ cierres: C1 })), /nombre de quien firma como recaudador local/);
  assert.throws(() => N.firmarBalance(null, N.balanceMes(mov, cat, 2026, 12, diez), { rec, pas }, c({ cierres: C1 })), /cuando termina el mes/);
  assert.throws(() => N.firmarBalance(null, N.balanceMes(mov, cat, 2026, 10, diez), { rec, pas }, c({ cierres: C1 })), /ya está asentado/);
  assert.throws(() => N.firmarBalance(null, N.balanceMes(mov, cat, 2026, 9, diez), { rec, pas }, c({ cierres: C1 })), /quedó cerrado al asentar un mes posterior/);
  // una firma: queda pendiente y el mes sigue abierto
  const p1 = N.firmarBalance(null, b, { rec }, c({ cierres: C1 }));
  assert.equal(p1.est, 'pend'); assert.deepEqual(Object.keys(p1.fir), ['rec']);
  assert.equal(N.pendienteDe(C1.concat([p1]), 2026, 11), p1); assert.equal(N.cierreDe(C1.concat([p1]), 2026, 11), null);
  assert.equal(N.fechaCerrada(C1.concat([p1]), '2026-11-10'), false);
  // la otra firma, después: asentado, con la primera tal como estaba
  const ok = N.firmarBalance(p1, b, { pas }, c({ cierres: C1.concat([p1]), ahora: '2026-12-06T09:00' }));
  assert.equal(ok.est, 'ok'); assert.equal(ok.id, p1.id); assert.equal(ok.fir.rec.en, '2026-12-04T10:00'); assert.equal(ok.fir.pas.en, '2026-12-06T09:00'); assert.equal(ok.bal.sinPas, 0);
  // si las cifras cambian entre una firma y la otra, la primera deja de valer
  const b2 = N.balanceMes(mov.concat([ap({ f: '2026-11-30', imp: 500 })]), cat, 2026, 11, diez);
  assert.equal(N.mismoBalance(p1.bal, b), true); assert.equal(N.mismoBalance(p1.bal, b2), false);
  const p2 = N.firmarBalance(p1, b2, { pas }, c({ cierres: C1.concat([p1]) }));
  assert.equal(p2.est, 'pend'); assert.deepEqual(Object.keys(p2.fir), ['pas']);
  // asentado: el libro queda cerrado hasta el 30 de noviembre
  const C2 = C1.concat([ok]);
  assert.equal(N.cerradoHasta(C2, 2026), '2026-11-30'); assert.equal(N.cerradoHasta([], 2026), ''); assert.equal(N.cerradoHasta(C2, 2027), '');
  assert.equal(N.fechaCerrada(C2, '2026-11-30'), true); assert.equal(N.fechaCerrada(C2, '2026-03-02'), true); assert.equal(N.fechaCerrada(C2, '2026-12-01'), false); assert.equal(N.fechaCerrada(C2, 'x'), false);
  assert.match(N.validar(ap({ f: '2026-11-29' }), ctx({ cierres: C2 })).errores.join(' '), /cerrado hasta el 30 de noviembre/);
  assert.match(N.validar(ap({ f: '2026-09-10' }), ctx({ cierres: C2 })).errores.join(' '), /cerrado hasta el 30 de noviembre/);
  assert.deepEqual(N.validar(ap({ f: '2026-12-01' }), ctx({ cierres: C2 })).errores, []);
  assert.match(N.validarDiezmo(N.nuevoDiezmo({ id: 'z3', f: '2026-11-29', imp: 100 }, ctx()), ctx({ cierres: C2 })).join(' '), /cerrado hasta el 30 de noviembre/);
  // al asentar, las dos firmas valen para los apuntes cerrados que no las tenían (los anulados no se firman)
  const fm = N.firmarConBalance(mov, ok);
  assert.equal(fm.length, 8); assert.ok(fm.every((m) => N.firmado(m, 'rec') && N.firmado(m, 'pas') && m.fir.pas.t === 't-pas'));
  assert.equal(N.firmarConBalance(fm, ok).length, 0); assert.equal(N.firmarConBalance(mov, p1).length, 0);
  // reabrir: con motivo y del último hacia atrás
  assert.throws(() => N.reabrir(ok, '', 'x', 'y', C2), /motivo/);
  assert.throws(() => N.reabrir(oct, 'Faltaba un gasto', 'x', 'y', C2), /Antes hay que reabrir noviembre/);
  const re = N.reabrir(ok, 'Faltaba un gasto', 'Luis', '2026-12-07T10:00', C2);
  assert.equal(re.est, 'reab'); assert.match(re.hist[0].reabierto, /Faltaba/);
  assert.equal(N.cerradoHasta(C1.concat([re]), 2026), '2026-10-31'); assert.equal(N.fechaCerrada(C1.concat([re]), '2026-11-29'), false);
});
