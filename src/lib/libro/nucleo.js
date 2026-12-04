/* Libro diario local · núcleo de reglas.
 * Sin pantalla ni red: el mismo módulo sirve en la web, en las pruebas (npm test) y, más adelante, en el servicio.
 * Importes siempre en céntimos (enteros). Fechas en texto AAAA-MM-DD. */

// ── Catálogo base ───────────────────────────────────────────────
// dest: a quién pertenece lo recogido. 'local' se queda en la congregación; 'nac' y 'dis' se entregan a la nacional o al distrito.
// nat: E solo entrada, S solo salida, A ambas. env: casilla del Formulario Digital Envíos, cuando la hay.
var GRUPOS = { il: 'Ingresos locales', vp: 'Votos y proyectos', an: 'Aportes nacionales', ad: 'Aportes distritales', sc: 'Seguros y cuotas', as: 'Alquiler y suministros', ah: 'Ahorro', dp: 'Deudas y préstamos', gf: 'Gastos de funcionamiento', ci: 'Compras e inversiones' };
var CONCEPTOS = [
  ['OL', 'Ofrendas locales', 'il', 'E', 'local'], ['PR', 'Primicias', 'il', 'E', 'local'], ['AYN', 'Ayudas de la nacional', 'il', 'E', 'local'],
  ['PT', 'Protemplo', 'vp', 'E', 'local'], ['VPA', 'Voto pro-alquiler', 'vp', 'E', 'local'], ['VAH', 'Votos de ahorro', 'vp', 'E', 'local'],
  ['OM', 'Ofrenda misionera', 'an', 'A', 'nac', 'OM'], ['SM', 'Socios misioneros', 'an', 'A', 'nac', 'SM'], ['EV', 'Mujeres del Bien (Espigas de Vida)', 'an', 'A', 'nac', 'EV'],
  ['GC', 'Jóvenes nacional (Gavillas para Cristo)', 'an', 'A', 'nac', 'GC'], ['OS', 'Ofrenda obra social', 'an', 'A', 'nac', 'OS'], ['HT', 'Huchas de traslados', 'an', 'A', 'nac', 'HT'],
  ['VC', 'Voto convención', 'an', 'A', 'nac', 'VC'], ['AS', 'Aporte solidario', 'an', 'A', 'nac', 'AS'], ['AA', 'Aporte para la asamblea', 'an', 'A', 'nac'],
  ['CB', 'Aporte caballeros', 'an', 'A', 'nac'], ['CJ', 'Campamento jóvenes GV', 'an', 'A', 'nac'], ['CM', 'Campamento mujeres MDB', 'an', 'A', 'nac'],
  ['PDM', 'P.D.M. (evangelización distrital)', 'ad', 'A', 'dis', 'PDM'], ['CF', 'Confraternidad', 'ad', 'A', 'dis', 'CF'], ['AHP', 'Ahorro pastoral', 'ad', 'A', 'dis', 'OD'],
  ['FE', 'FEREDE', 'sc', 'S', 'nac', 'FE'], ['RC', 'Seguro de responsabilidad civil', 'sc', 'S', 'nac', 'RC'], ['SV', 'Seguro de vida de pastores', 'sc', 'S', 'nac', 'SV'],
  ['CO', 'Seguro compliance', 'sc', 'S', 'nac', 'CO'], ['VS', 'Voto pro-sede', 'sc', 'S', 'nac', 'VS'], ['AP', 'Ahorro apoyo pastoral', 'sc', 'S', 'nac', 'AP'],
  ['AL', 'Alquiler (ingreso en la nacional)', 'as', 'S', 'nac', 'AL'], ['SU', 'Suministros (ingreso en la nacional)', 'as', 'S', 'nac', 'SU'],
  ['PAL', 'Pago de alquiler', 'as', 'S', 'local'], ['SUL', 'Suministros, tasas e impuestos', 'as', 'S', 'local'], ['IRPF', 'IRPF de locales', 'as', 'S', 'local'], ['FIA', 'Fianza', 'as', 'A', 'local'],
  ['AC', 'Ahorro de la congregación (en la nacional)', 'ah', 'S', 'nac', 'AC'],
  ['DC', 'Abono de deuda de la congregación', 'dp', 'S', 'nac', 'DC'], ['DP', 'Abono de deudas personales', 'dp', 'A', 'nac', 'DP'],
  ['PRE', 'Préstamo recibido', 'dp', 'E', 'local'], ['PPR', 'Pago de préstamo', 'dp', 'S', 'local'],
  ['GV', 'Gastos varios', 'gf', 'S', 'local'], ['INT', 'Internet', 'gf', 'S', 'local'], ['PAP', 'Papelería', 'gf', 'S', 'local'], ['TIN', 'Tinta de impresora', 'gf', 'S', 'local'],
  ['ZOOM', 'Programa Zoom', 'gf', 'S', 'local'], ['CAN', 'Canva', 'gf', 'S', 'local'], ['VIA', 'Viáticos', 'gf', 'S', 'local'], ['GAS', 'Ayuda de gasolina', 'gf', 'S', 'local'], ['AOS', 'Ayuda de obra social', 'gf', 'S', 'local'],
  ['CV', 'Compras varias', 'ci', 'S', 'local'], ['INS', 'Instrumentos de alabanza', 'ci', 'S', 'local'], ['MAV', 'Material audiovisual', 'ci', 'S', 'local'], ['MCO', 'Materiales de construcción', 'ci', 'S', 'local']
].map(function (c) { return { id: c[0], n: c[1], g: c[2], nat: c[3], dest: c[4], env: c[5] || '' }; });

var VIAS = { ef: 'Efectivo', tpv: 'TPV', biz: 'Bizum', tr: 'Transferencia' };
var CUENTAS = { caja: 'Caja', nac: 'En la nacional' };
var CLASES = { ent: 'Entrada', sal: 'Salida', entg: 'Entrega', ape: 'Saldo anterior' };
// Destinos del fondo de la congregación en la nacional (subcuentas que lleva Recaudación).
var DESTINOS = { AL: 'Alquiler', SU: 'Suministros', AC: 'Ahorro', DC: 'Deuda' };
var CULTOS = ['Culto domingo', 'Escuela dominical', 'Culto martes', 'Culto miércoles', 'Culto jueves', 'Culto viernes', 'Culto sábado', 'Culto misionero', 'Culto de jóvenes', 'Culto de damas', 'Culto de caballeros', 'Culto de primicias', 'Actividad especial'];
var CULTO_DIA = ['Culto domingo', 'Culto lunes', 'Culto martes', 'Culto miércoles', 'Culto jueves', 'Culto viernes', 'Culto sábado'];
// Conceptos que salen de entrada en la pantalla «Registrar culto»; cada congregación puede añadir los suyos.
var HABITUALES = ['OL', 'PT', 'VPA', 'PR', 'OM', 'SM', 'EV', 'GC', 'OS'];

/** Catálogo de un libro: el base más los conceptos locales que haya añadido la congregación. */
function catalogo(locales) {
  var m = {};
  CONCEPTOS.forEach(function (c) { m[c.id] = c; });
  (locales || []).forEach(function (c) { if (c && c.id && !m[c.id]) m[c.id] = { id: c.id, n: c.n, g: c.g || (c.nat === 'S' ? 'gf' : 'il'), nat: c.nat || 'A', dest: 'local', env: '', local: true }; });
  return m;
}
/** Concepto local nuevo, con un código que no choque con los que ya hay. */
function conceptoLocal(nombre, nat, existentes) {
  var n = String(nombre || '').trim().replace(/\s+/g, ' ');
  if (n.length < 2) throw new Error('Escribe el nombre del concepto.');
  var cat = catalogo(existentes), igual = Object.keys(cat).filter(function (k) { return cat[k].n.toLowerCase() === n.toLowerCase(); })[0];
  if (igual) return cat[igual];
  var i = 1; while (cat['L' + i]) i++;
  return { id: 'L' + i, n: n.slice(0, 60), g: nat === 'S' ? 'gf' : 'il', nat: nat === 'S' ? 'S' : 'E', dest: 'local', env: '', local: true };
}

// ── Importes y fechas ───────────────────────────────────────────
/** Texto o número en euros → céntimos. Acepta «1.234,56», «1234.56», «12,5», «12» y «1.234» (punto de millares).
 *  Lo que no se entiende como un importe (letras, negativos, más de dos decimales) da 0, para que la pantalla lo señale en vez de guardarlo mal. */
function centimos(v) {
  if (typeof v === 'number') return isFinite(v) ? Math.round(v * 100) : 0;
  var s = String(v == null ? '' : v).trim().replace(/\s|€/g, '');
  if (!s) return 0;
  if (/,/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');   // «1.234» es mil doscientos treinta y cuatro: los céntimos solo tienen dos cifras
  if (!/^(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(s)) return 0;
  return Math.round(Number(s) * 100);
}
function esFecha(f) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(f || ''));
  if (!m) return false;
  var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}
function diasEntre(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5); }
function diaSemana(f) { return new Date(f + 'T00:00:00Z').getUTCDay(); }

// ── Apuntes ─────────────────────────────────────────────────────
function vigentes(mov) { return (mov || []).filter(function (m) { return m.est !== 'anu'; }); }
function siguienteNumero(mov) { return (mov || []).reduce(function (mx, m) { return Math.max(mx, m.n || 0); }, 0) + 1; }
function cuentaDe(cl, via) { return cl === 'ent' && via !== 'ef' ? 'nac' : cl === 'ape' && via !== 'ef' ? 'nac' : 'caja'; }

function copia(o) { var n = {}, k; for (k in o) if (Object.prototype.hasOwnProperty.call(o, k)) n[k] = o[k]; return n; }

// ── Firmas ──────────────────────────────────────────────────────
// Cada apunte lo firman las dos funciones de la congregación, cada una con su trazo (el dibujo de la firma, que se guarda aparte).
// La firma vale para la versión que se firmó: si el apunte se corrige, hay que volver a firmarlo.
var ROLES = { rec: 'Recaudador local', pas: 'Pastor' };
function rolDe(texto) { return /pastor/i.test(String(texto || '')) ? 'pas' : 'rec'; }
function firmado(m, rol) { var f = m.fir && m.fir[rol]; return !!f && f.v === (m.v || 1); }
function firmar(m, rol, quien, cuando, trazo) {
  if (!ROLES[rol]) throw new Error('Función desconocida.');
  if (m.est === 'anu') throw new Error('Un apunte anulado no se firma.');
  if (firmado(m, rol)) return m;
  var nuevo = copia(m); nuevo.fir = copia(m.fir || {});
  nuevo.fir[rol] = { por: quien || '', en: cuando || '', v: m.v || 1, t: trazo || '' }; nuevo.sinc = 0;
  return nuevo;
}
/** Apuntes en vigor a los que les falta la firma de esa función. */
function sinFirma(mov, rol) { return vigentes(mov).filter(function (m) { return !firmado(m, rol); }); }

/** Completa un apunte nuevo. La cuenta sale de la vía: el efectivo está en la caja; TPV, Bizum y transferencia entran en la nacional. */
function nuevoApunte(d, ctx) {
  var via = d.via || 'ef', cl = d.cl || 'ent';
  return {
    id: d.id, lib: ctx.lib, n: d.n || 0, f: d.f, cl: cl, cta: cuentaDe(cl, via), via: via, c: d.c || '', dn: d.dn || '',
    t: String(d.t || '').trim().slice(0, 80), d: String(d.d || '').trim().slice(0, 200), imp: d.imp | 0, lote: d.lote || '',
    modo: cl === 'entg' ? (d.modo === 'mano' ? 'mano' : 'cajero') : '',
    v: 1, est: 'ok', por: ctx.quien || '', en: ctx.ahora || '', hist: [], sinc: 0,
    fir: {}, adj: []
  };
}

/** Revisa un apunte. Los errores impiden guardarlo; los avisos se enseñan y se deja seguir.
 *  ctx: { anio, hoy, cat, mov, cierres } (mov: los apuntes que ya hay, para detectar duplicados; cierres: los balances asentados). */
function validar(m, ctx) {
  var E = [], A = [], cat = ctx.cat || catalogo(), c = cat[m.c];
  if (!esFecha(m.f)) E.push('La fecha no es válida.');
  else {
    if (ctx.anio && +m.f.slice(0, 4) !== +ctx.anio) E.push('La fecha tiene que ser del año ' + ctx.anio + '.');
    if (ctx.hoy && m.f > ctx.hoy) E.push('La fecha no puede ser posterior a hoy.');
    else if (fechaCerrada(ctx.cierres, m.f)) E.push(avisoCerrado(ctx.cierres, m.f));
    else if (m.cl !== 'ape' && ctx.hoy && diasEntre(m.f, ctx.hoy) > 45) A.push('Este apunte es de hace más de 45 días.');   // el saldo anterior es del 1 de enero: no avisa
  }
  if (!(m.imp > 0) || m.imp !== Math.round(m.imp)) E.push('El importe tiene que ser mayor que cero.');
  else if (m.imp >= 500000) A.push('El importe es alto: compruébalo.');
  if (!VIAS[m.via]) E.push('Falta la vía.');
  if (!CLASES[m.cl]) E.push('Falta el tipo de apunte.');
  if (m.cl === 'ape') {
    if (m.via !== 'ef') E.push('El saldo anterior de la caja es en efectivo.');
    if (ctx.mov && vigentes(ctx.mov).some(function (x) { return x.cl === 'ape' && x.id !== m.id; })) E.push('El libro ya tiene saldo anterior: corrígelo en vez de anotar otro.');
  }
  else if (!c) E.push('Elige un concepto.');
  else {
    if (m.cl === 'ent' && c.nat === 'S') E.push('«' + c.n + '» es un concepto de salida.');
    if (m.cl === 'sal' && c.nat === 'E') E.push('«' + c.n + '» es un concepto de entrada.');
    if (m.cl === 'sal') {
      if (m.via !== 'ef') E.push('Los gastos de este libro se pagan en efectivo, de la caja.');
      if (c.dest !== 'local') E.push('Lo que va a la nacional o al distrito se anota como entrega, no como gasto.');
      if (!m.t && !m.d) A.push('Conviene anotar a quién se pagó o para qué.');
    }
    if (m.cl === 'entg') {
      if (c.dest === 'local') E.push('Una entrega tiene que ser de un concepto nacional o distrital.');
      if (m.via !== 'ef') E.push('La entrega es del efectivo de la caja.');
    }
    if (m.cl === 'ent' && m.via !== 'ef') {
      if (c.id === 'DP') E.push('Las deudas personales nunca van por TPV ni por Bizum.');
      if (c.dest === 'local' && !esDestino(m.dn, cat)) E.push('Indica a dónde va en la nacional: a un fondo de la congregación (alquiler, suministros, ahorro o deuda) o a un aporte.');
    }
  }
  if (!E.length && ctx.mov) {
    var dup = vigentes(ctx.mov).some(function (x) { return x.id !== m.id && (!m.lote || x.lote !== m.lote) && x.f === m.f && x.imp === m.imp && x.c === m.c && x.via === m.via && x.cl === m.cl && x.t === m.t; });
    if (dup) A.push('Ya hay un apunte igual ese día: puede estar duplicado.');
  }
  return { errores: E, avisos: A };
}

/** ¿Sirve como destino en la nacional de algo local que no pasa por la caja? Sirven los fondos de la congregación (alquiler, suministros,
 *  ahorro y deuda) y cualquier aporte nacional o distrital: en ese caso es un cruce (apartado «Saldos»). Las deudas personales, nunca. */
function esDestino(dn, cat) { var c = (cat || catalogo())[dn]; return !!c && c.dest !== 'local' && c.id !== 'DP'; }
function nombreDestino(dn, cat) { return DESTINOS[dn] || ((cat || catalogo())[dn] || {}).n || ''; }
/** Destino en la nacional de una entrada por TPV, Bizum o transferencia: el propio concepto si es nacional o distrital (va directo, con su nombre);
 *  si es local, el que se elija: un fondo de la congregación o un aporte. Si no se indica uno válido, el alquiler. */
function destinoNacional(c, regla, cat) { return !c ? '' : c.dest !== 'local' ? c.id : (esDestino(regla, cat) ? regla : 'AL'); }

/** Apuntes de un culto: una línea por concepto y vía con importe. */
function apuntesDeCulto(culto, ctx) {
  var cat = ctx.cat || catalogo(), n = ctx.n || 1, sal = [];
  (culto.lineas || []).forEach(function (l) {
    var imp = l.imp | 0; if (!(imp > 0)) return;
    var c = cat[l.c];
    sal.push(nuevoApunte({ id: ctx.id(), n: n++, f: culto.f, cl: 'ent', via: l.via, c: l.c, dn: l.via === 'ef' ? '' : destinoNacional(c, culto.regla, cat), t: culto.t, d: culto.d || '', imp: imp, lote: culto.lote }, ctx));
  });
  return sal;
}

/** Corrige un apunte sin perder lo que había: guarda quién, cuándo y los valores anteriores.
 *  Las firmas que tuviera dejan de valer hasta que se vuelva a firmar. */
function corregir(m, cambios, quien, cuando) {
  var antes = {}, nuevo = copia(m);
  ['f', 'c', 'dn', 't', 'd', 'imp', 'via', 'modo'].forEach(function (k) {
    if (cambios[k] !== undefined && cambios[k] !== m[k]) { antes[k] = m[k]; nuevo[k] = cambios[k]; }
  });
  if (!Object.keys(antes).length) return m;
  nuevo.cta = cuentaDe(nuevo.cl, nuevo.via);
  nuevo.v = (m.v || 1) + 1; nuevo.sinc = 0;
  nuevo.hist = (m.hist || []).concat([{ v: m.v || 1, por: quien || '', en: cuando || '', antes: antes }]);
  nuevo.fir = copia(m.fir || {});
  return nuevo;
}
/** Anula un apunte: deja de contar, pero no se borra. */
function anular(m, motivo, quien, cuando) {
  var mot = String(motivo || '').trim();
  if (mot.length < 3) throw new Error('Escribe el motivo de la anulación.');
  var nuevo = copia(m);
  nuevo.est = 'anu'; nuevo.v = (m.v || 1) + 1; nuevo.sinc = 0;
  nuevo.hist = (m.hist || []).concat([{ v: m.v || 1, por: quien || '', en: cuando || '', anulado: mot.slice(0, 200) }]);
  return nuevo;
}

// ── Justificantes ───────────────────────────────────────────────
// El apunte guarda la ficha de cada justificante (nombre, tipo y tamaño); el archivo va aparte.
function conAdjunto(m, a) {
  var nuevo = copia(m);
  nuevo.adj = (m.adj || []).concat([{ id: a.id, n: String(a.n || 'justificante').slice(0, 80), t: a.t || '', b: a.b | 0 }]); nuevo.sinc = 0;
  return nuevo;
}
function sinAdjunto(m, id, quien, cuando) {
  var a = (m.adj || []).filter(function (x) { return x.id === id; })[0]; if (!a) return m;
  var nuevo = copia(m);
  nuevo.adj = m.adj.filter(function (x) { return x.id !== id; }); nuevo.sinc = 0;
  nuevo.hist = (m.hist || []).concat([{ v: m.v || 1, por: quien || '', en: cuando || '', adjunto: 'Justificante quitado: ' + a.n }]);
  return nuevo;
}

// ── Envíos ──────────────────────────────────────────────────────
// Lo que sale de la caja por el cajero, o entra por TPV o Bizum, es lo mismo que se declara a Recaudación en el Formulario Digital Envíos.
// El apunte (o el diezmo) guarda con qué envío se declaró: env = { id, por, en }. No es una corrección: las cifras no cambian y las firmas siguen valiendo.
function declarado(m) { return !!m.env; }
/** Enlaza un apunte con el envío en que se declaró. Sin número, queda marcado como declarado. */
function conEnvio(m, envio, quien, cuando) {
  var id = String(envio || '').trim().slice(0, 40);
  if (m.est === 'anu') throw new Error('Un apunte anulado no se declara.');
  if (m.env && m.env.id === id) return m;
  var nuevo = copia(m);
  nuevo.env = { id: id, por: quien || '', en: cuando || '' }; nuevo.sinc = 0;
  nuevo.hist = (m.hist || []).concat([{ v: m.v || 1, por: quien || '', en: cuando || '', envio: id ? 'Declarado en Envíos con el n.º ' + id : 'Marcado como declarado en Envíos' }]);
  return nuevo;
}
/** Quita el enlace con el envío (por si se enlazó con el que no era). */
function sinEnvio(m, quien, cuando) {
  if (!m.env) return m;
  var nuevo = copia(m);
  delete nuevo.env; nuevo.sinc = 0;
  nuevo.hist = (m.hist || []).concat([{ v: m.v || 1, por: quien || '', en: cuando || '', envio: 'Se quitó el enlace con ' + (m.env.id ? 'el envío ' + m.env.id : 'Envíos') }]);
  return nuevo;
}

// ── Saldos ──────────────────────────────────────────────────────
/** Saldos de un libro.
 *  caja: efectivo que debería haber. pendiente: lo recogido en efectivo para la nacional o el distrito y aún no entregado.
 *  fondoLocal: caja − pendiente (lo que es de la congregación). nacional: lo aportado este año al fondo en la nacional, por destino.
 *  cruzado: lo local que entró por TPV, Bizum o transferencia y se declaró a la nacional como un aporte. Es un cruce: ese aporte queda cubierto
 *  con dinero que ya está en la nacional, y su efectivo, si lo había en la caja, pasa a ser fondo local. Por eso se descuenta de lo pendiente. */
function saldos(mov, cat) {
  cat = cat || catalogo();
  var s = { caja: 0, pendiente: 0, fondoLocal: 0, porEntregar: {}, nacional: { AL: 0, SU: 0, AC: 0, DC: 0 }, cruzado: {}, tpv: 0, biz: 0 };
  var rec = {}, ent = {};
  vigentes(mov).forEach(function (m) {
    var c = cat[m.c];
    if (m.cta === 'caja') {
      if (m.cl === 'ent' || m.cl === 'ape') s.caja += m.imp; else s.caja -= m.imp;
      if (m.cl === 'ent' && c && c.dest !== 'local') rec[m.c] = (rec[m.c] || 0) + m.imp;
      if (m.cl === 'entg') { ent[m.c] = (ent[m.c] || 0) + m.imp; if (DESTINOS[m.c]) s.nacional[m.c] += m.imp; }
    } else if (m.cl === 'ent') {
      if (m.via === 'tpv') s.tpv += m.imp; else if (m.via === 'biz') s.biz += m.imp;
      if (DESTINOS[m.dn]) s.nacional[m.dn] += m.imp;
      else if (c && c.dest === 'local' && m.dn) s.cruzado[m.dn] = (s.cruzado[m.dn] || 0) + m.imp;
    }
  });
  Object.keys(rec).forEach(function (k) { var p = rec[k] - (ent[k] || 0) - (s.cruzado[k] || 0); if (p > 0) { s.porEntregar[k] = p; s.pendiente += p; } });
  s.fondoLocal = s.caja - s.pendiente;
  return s;
}

/** Entradas, gastos y entregas de cada mes del año (12 posiciones). */
function resumenMeses(mov, anio) {
  var R = []; for (var i = 0; i < 12; i++) R.push({ ent: 0, sal: 0, entg: 0, n: 0 });
  vigentes(mov).forEach(function (m) {
    if (+m.f.slice(0, 4) !== +anio || m.cl === 'ape') return;
    var r = R[+m.f.slice(5, 7) - 1]; r.n++;
    if (m.cl === 'ent') r.ent += m.imp; else if (m.cl === 'sal') r.sal += m.imp; else if (m.cl === 'entg') r.entg += m.imp;
  });
  return R;
}

// ── Listado ─────────────────────────────────────────────────────
function ordenar(mov) { return (mov || []).slice().sort(function (a, b) { return a.f < b.f ? 1 : a.f > b.f ? -1 : (b.n || 0) - (a.n || 0); }); }
/** Filtra el libro. f: { mes (1-12 o 0), cta, cl, q, anulados }. Devuelve del más reciente al más antiguo. */
function filtrar(mov, f, cat) {
  cat = cat || catalogo(); f = f || {};
  var q = String(f.q || '').trim().toLowerCase();
  return ordenar(mov).filter(function (m) {
    if (!f.anulados && m.est === 'anu') return false;
    if (f.mes && +m.f.slice(5, 7) !== +f.mes) return false;
    if (f.cta && m.cta !== f.cta) return false;
    if (f.cl === 'ent' && m.cl !== 'ent' && m.cl !== 'ape') return false;
    if (f.cl === 'sal' && m.cl !== 'sal') return false;
    if (f.cl === 'entg' && m.cl !== 'entg') return false;
    if (q) {
      var txt = ((cat[m.c] || {}).n || '') + ' ' + m.t + ' ' + m.d + ' ' + (m.imp / 100).toFixed(2).replace('.', ',') + ' ' + (m.n || '');
      if (txt.toLowerCase().indexOf(q) < 0) return false;
    }
    return true;
  });
}
function totales(L) {
  var t = { ent: 0, sal: 0, n: 0 };
  (L || []).forEach(function (m) { if (m.est === 'anu') return; t.n++; if (m.cl === 'ent' || m.cl === 'ape') t.ent += m.imp; else t.sal += m.imp; });
  return t;
}
/** «Tipo de movimiento» del Excel, deducido del concepto, para los informes y la exportación. */
function tipoExcel(m, cat) {
  var c = (cat || catalogo())[m.c] || {};
  if (m.cl === 'ape') return 'SALDO ANTERIOR';
  if (m.cl === 'ent') return c.id === 'VAH' ? 'AHORRO' : c.g === 'vp' ? (c.id === 'PT' ? 'PRO-TEMPLO' : 'VOTO') : c.id === 'PRE' ? 'PRESTAMO' : 'DONATIVOS';
  return c.g === 'ci' ? 'COMPRA' : c.g === 'ah' ? 'AHORRO' : 'GASTO';
}

// ── Diezmos ─────────────────────────────────────────────────────
// Van aparte del libro, como en el Excel, y sin nombres: el 10 % es el diezmo de diezmos y el 90 % es del pastor.
function nuevoDiezmo(d, ctx) {
  var imp = d.imp | 0, dd = Math.round(imp / 10), via = d.via || 'ef';
  return { id: d.id, lib: ctx.lib, f: d.f, via: via, cta: via === 'ef' ? 'caja' : 'nac', imp: imp, dd: dd, pas: imp - dd,
    d: String(d.d || '').trim().slice(0, 200), v: 1, est: 'ok', por: ctx.quien || '', en: ctx.ahora || '', hist: [], sinc: 0 };
}
function validarDiezmo(x, ctx) {
  var E = [];
  if (!esFecha(x.f)) E.push('La fecha no es válida.');
  else {
    if (ctx.anio && +x.f.slice(0, 4) !== +ctx.anio) E.push('La fecha tiene que ser del año ' + ctx.anio + '.');
    if (ctx.hoy && x.f > ctx.hoy) E.push('La fecha no puede ser posterior a hoy.');
  }
  if (fechaCerrada(ctx.cierres, x.f)) E.push(avisoCerrado(ctx.cierres, x.f));
  if (!(x.imp > 0)) E.push('El importe tiene que ser mayor que cero.');
  if (!VIAS[x.via]) E.push('Falta la vía.');
  return E;
}
function resumenDiezmos(lista, anio) {
  var R = { meses: [], total: { imp: 0, dd: 0, pas: 0, n: 0 } }, i;
  for (i = 0; i < 12; i++) R.meses.push({ imp: 0, dd: 0, pas: 0, n: 0 });
  vigentes(lista).forEach(function (x) {
    if (+x.f.slice(0, 4) !== +anio) return;
    [R.meses[+x.f.slice(5, 7) - 1], R.total].forEach(function (r) { r.imp += x.imp; r.dd += x.dd; r.pas += x.pas; r.n++; });
  });
  return R;
}

// ── Arqueo de caja ──────────────────────────────────────────────
// Billetes y monedas, en céntimos.
var DENOMINACIONES = [50000, 20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5, 2, 1];
function contado(cant) { return DENOMINACIONES.reduce(function (s, d) { return s + d * Math.max(0, (cant || {})[d] | 0); }, 0); }
/** Arqueo: lo contado, menos lo apartado que no es del libro (diezmos sin ingresar, por ejemplo), frente al efectivo que da el libro. */
function nuevoArqueo(d, ctx) {
  var cant = {}, total = contado(d.cant), ap = Math.max(0, d.apartado | 0), esp = d.esperado | 0;
  DENOMINACIONES.forEach(function (x) { var n = Math.max(0, (d.cant || {})[x] | 0); if (n) cant[x] = n; });
  return { id: d.id, lib: ctx.lib, en: ctx.ahora || '', cant: cant, total: total, apartado: ap, esperado: esp, dif: total - ap - esp,
    nota: String(d.nota || '').trim().slice(0, 200), por: ctx.quien || '', sinc: 0 };
}

// ── Balance del mes ─────────────────────────────────────────────
// El balance de un mes se asienta con las dos firmas. Desde entonces el libro queda cerrado hasta el último día de ese mes:
// no se apunta, corrige ni anula nada de esas fechas sin reabrirlo. Los meses se asientan en orden y se reabren del último hacia atrás.
var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
function dos(n) { return ('0' + n).slice(-2); }
function finDeMes(anio, mes) { return anio + '-' + dos(mes) + '-' + dos(new Date(Date.UTC(+anio, +mes, 0)).getUTCDate()); }
/** Balance de un mes: la caja al empezar y al terminar, lo que entró y salió, los diezmos y lo que queda por firmar o justificar.
 *  Siempre cuadra: ini + entCaja − sal − entg = fin. El saldo anterior del año cuenta en la caja inicial. */
function balanceMes(mov, cat, anio, mes, diezmos) {
  var mm = anio + '-' + dos(mes), fin = finDeMes(anio, mes), V = vigentes(mov);
  var s0 = saldos(V.filter(function (m) { return m.f < mm + '-01' || (m.cl === 'ape' && m.f.slice(0, 7) === mm); }), cat), s1 = saldos(V.filter(function (m) { return m.f <= fin; }), cat);
  var B = { anio: +anio, mes: +mes, ini: s0.caja, fin: s1.caja, fondoLocal: s1.fondoLocal, pendiente: s1.pendiente, entCaja: 0, entNac: 0, sal: 0, entg: 0, n: 0, sinRec: 0, sinPas: 0, sinTique: 0 };
  V.forEach(function (m) {
    if (m.f.slice(0, 7) !== mm || m.cl === 'ape') return;
    B.n++;
    if (!firmado(m, 'rec')) B.sinRec++;
    if (!firmado(m, 'pas')) B.sinPas++;
    if (m.cl === 'ent') B[m.cta === 'caja' ? 'entCaja' : 'entNac'] += m.imp;
    else if (m.cl === 'sal') { B.sal += m.imp; if (!(m.adj || []).length) B.sinTique++; }
    else if (m.cl === 'entg') B.entg += m.imp;
  });
  var d = resumenDiezmos(diezmos || [], anio).meses[mes - 1];
  B.diez = { imp: d.imp, dd: d.dd, pas: d.pas };
  return B;
}
/** Las cifras que se firman: si alguna cambia antes de asentar el balance, las firmas que tuviera dejan de valer. */
var CIFRAS = ['anio', 'mes', 'ini', 'entCaja', 'entNac', 'sal', 'entg', 'fin', 'fondoLocal', 'pendiente', 'n'];
function mismoBalance(a, b) { return !!a && !!b && CIFRAS.every(function (k) { return a[k] === b[k]; }) && (a.diez || {}).imp === (b.diez || {}).imp; }
function buscaCierre(cierres, anio, mes, est) { return (cierres || []).filter(function (c) { return c.est === est && c.anio === +anio && c.mes === +mes; })[0] || null; }
/** El balance asentado de un mes, si lo hay. */
function cierreDe(cierres, anio, mes) { return buscaCierre(cierres, anio, mes, 'ok'); }
/** El balance de un mes que ya tiene una firma y espera la otra. */
function pendienteDe(cierres, anio, mes) { return buscaCierre(cierres, anio, mes, 'pend'); }
/** Fecha hasta la que el libro está cerrado: el último día del último mes asentado ('' si no hay ninguno). */
function cerradoHasta(cierres, anio) {
  var u = 0;
  (cierres || []).forEach(function (c) { if (c.est === 'ok' && c.anio === +anio && c.mes > u) u = c.mes; });
  return u ? finDeMes(anio, u) : '';
}
function fechaCerrada(cierres, f) { var h = esFecha(f) ? cerradoHasta(cierres, f.slice(0, 4)) : ''; return !!h && f <= h; }
function avisoCerrado(cierres, f) {
  var h = cerradoHasta(cierres, f.slice(0, 4)), mes = MESES[+h.slice(5, 7) - 1];
  return 'El balance de ' + mes + ' está asentado: el libro está cerrado hasta el ' + (+h.slice(8)) + ' de ' + mes + '. Para apuntar o cambiar algo de esas fechas hay que reabrir el mes.';
}
/** Meses anteriores a uno que tienen apuntes y están sin asentar (el saldo anterior, él solo, no cuenta). */
function sinAsentar(mov, cierres, anio, mes) {
  var con = {}, h = cerradoHasta(cierres, anio), R = [], k;
  vigentes(mov).forEach(function (m) { if (m.cl !== 'ape' && +m.f.slice(0, 4) === +anio && m.f > h) con[+m.f.slice(5, 7)] = 1; });
  for (k = 1; k < mes; k++) if (con[k]) R.push(k);
  return R;
}
/** Firma el balance de un mes. Con una firma queda a la espera de la otra; con las dos, asentado.
 *  previo: el balance pendiente de ese mes, si lo hay. Su firma vale mientras las cifras sigan siendo las que se firmaron.
 *  firmas: las que se ponen ahora, { rec: { por, t }, pas: { por, t } }, con el nombre de quien firma y el trazo dibujado.
 *  ctx: { lib, quien, ahora, hoy, mov, cierres, id }. */
function firmarBalance(previo, bal, firmas, ctx) {
  var mes = MESES[bal.mes - 1], fin = finDeMes(bal.anio, bal.mes), pend = previo && previo.est === 'pend' ? previo : null, fir = {};
  if (ctx.hoy && fin >= ctx.hoy) throw new Error('El balance se asienta cuando termina el mes.');
  if (fechaCerrada(ctx.cierres, fin)) throw new Error(cierreDe(ctx.cierres, bal.anio, bal.mes) ? 'El balance de ' + mes + ' ya está asentado.' : cap(mes) + ' quedó cerrado al asentar un mes posterior.');
  var antes = sinAsentar(ctx.mov, ctx.cierres, bal.anio, bal.mes);
  if (antes.length) throw new Error('Antes hay que asentar el balance de ' + MESES[antes[0] - 1] + ': los meses se asientan en orden.');
  if (!(bal.n > 0)) throw new Error('No hay apuntes en ' + mes + '.');
  if (!firmas || (!firmas.rec && !firmas.pas)) throw new Error('Dibuja la firma en el recuadro.');
  var vale = pend && mismoBalance(pend.bal, bal);
  ['rec', 'pas'].forEach(function (r) {
    var f = firmas[r];
    if (!f) { if (vale && pend.fir[r]) fir[r] = pend.fir[r]; return; }
    if (!String(f.por || '').trim()) throw new Error('Escribe el nombre de quien firma como ' + ROLES[r].toLowerCase() + '.');
    if (!f.t) throw new Error('Falta el dibujo de la firma.');
    fir[r] = { por: String(f.por).trim().slice(0, 80), en: ctx.ahora || '', t: f.t };
  });
  var las2 = !!(fir.rec && fir.pas), b = copia(bal);
  if (las2) b.sinRec = b.sinPas = 0;   // al asentarlo, sus firmas valen también para los apuntes (firmarConBalance)
  return { id: pend ? pend.id : ctx.id(), lib: ctx.lib, anio: bal.anio, mes: bal.mes, bal: b, fir: fir, est: las2 ? 'ok' : 'pend', por: ctx.quien || '', en: ctx.ahora || '', hist: pend ? pend.hist || [] : [], sinc: 0 };
}
function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
/** Al asentar el balance, sus dos firmas valen también para los apuntes que quedan cerrados y no las tenían. Devuelve solo los que cambian. */
function firmarConBalance(mov, cierre) {
  var fin = finDeMes(cierre.anio, cierre.mes), R = [];
  if (cierre.est !== 'ok') return R;
  vigentes(mov).forEach(function (m) {
    if (+m.f.slice(0, 4) !== cierre.anio || m.f > fin) return;
    var x = m;
    ['rec', 'pas'].forEach(function (r) { x = firmar(x, r, cierre.fir[r].por, cierre.fir[r].en, cierre.fir[r].t); });
    if (x !== m) R.push(x);
  });
  return R;
}
/** Reabre un mes asentado: el balance deja de valer y habrá que asentarlo de nuevo. Queda anotado quién, cuándo y por qué. */
function reabrir(c, motivo, quien, cuando, cierres) {
  var mot = String(motivo || '').trim();
  if (mot.length < 3) throw new Error('Escribe el motivo para reabrir el mes.');
  var post = (cierres || []).filter(function (x) { return x.est === 'ok' && x.anio === c.anio && x.mes > c.mes; }).sort(function (a, b) { return b.mes - a.mes; })[0];
  if (post) throw new Error('Antes hay que reabrir ' + MESES[post.mes - 1] + ': los meses se reabren del último hacia atrás.');
  var nuevo = copia(c);
  nuevo.est = 'reab'; nuevo.sinc = 0; nuevo.hist = (c.hist || []).concat([{ por: quien || '', en: cuando || '', reabierto: mot.slice(0, 200) }]);
  return nuevo;
}

// ── Presupuesto ─────────────────────────────────────────────────
var TIPOS_ENT = ['DONATIVOS', 'VOTO', 'PRO-TEMPLO', 'PRESTAMO', 'AHORRO'];
/** Lo ingresado por tipo de movimiento y lo que ha salido por concepto (gastos y entregas) en un año. */
function ejecucion(mov, cat, anio) {
  cat = cat || catalogo();
  var R = { ent: {}, sal: {}, totEnt: 0, totSal: 0 };
  TIPOS_ENT.forEach(function (t) { R.ent[t] = 0; });
  vigentes(mov).forEach(function (m) {
    if (+m.f.slice(0, 4) !== +anio) return;
    if (m.cl === 'ent') { var t = tipoExcel(m, cat); R.ent[t] = (R.ent[t] || 0) + m.imp; R.totEnt += m.imp; }
    else if (m.cl === 'sal' || m.cl === 'entg') { R.sal[m.c] = (R.sal[m.c] || 0) + m.imp; R.totSal += m.imp; }
  });
  return R;
}
/** Meses del año ya empezados a una fecha: 12 si el año pasó, 0 si no ha llegado. */
function mesesVividos(anio, hoy) { var a = +String(hoy).slice(0, 4); return a > +anio ? 12 : a < +anio ? 0 : +String(hoy).slice(5, 7); }
/** Propuesta mensual para el año siguiente: la media mensual real más un 5 %. El Excel dividía siempre entre 12. */
function propuesta(real, meses) { return meses > 0 ? Math.round(real / meses * 1.05) : 0; }

// ── Informes ────────────────────────────────────────────────────
function ordenado(obj) { return Object.keys(obj).map(function (k) { return [k, obj[k]]; }).sort(function (a, b) { return b[1] - a[1] || (a[0] < b[0] ? -1 : 1); }); }
/** Informe de un periodo. f: { anio, mes (0 = todo el año), cta, via }. La evolución por meses es siempre la del año entero. */
function informe(mov, cat, f) {
  cat = cat || catalogo(); f = f || {};
  var R = { ent: 0, sal: 0, entg: 0, n: 0, porTipo: {}, entConcepto: {}, salConcepto: {}, porCulto: {}, porMes: [] }, i;
  for (i = 0; i < 12; i++) R.porMes.push({ ent: 0, sal: 0 });
  vigentes(mov).forEach(function (m) {
    if (m.cl === 'ape' || (f.anio && +m.f.slice(0, 4) !== +f.anio)) return;
    if ((f.cta && m.cta !== f.cta) || (f.via && m.via !== f.via)) return;
    var k = +m.f.slice(5, 7) - 1, t = tipoExcel(m, cat);
    R.porMes[k][m.cl === 'ent' ? 'ent' : 'sal'] += m.imp;
    if (f.mes && k + 1 !== +f.mes) return;
    if (m.cl === 'entg' && t === 'GASTO') t = 'ENTREGA';
    var pt = R.porTipo[t] || (R.porTipo[t] = { ent: 0, sal: 0 });
    R.n++;
    if (m.cl === 'ent') {
      R.ent += m.imp; pt.ent += m.imp; R.entConcepto[m.c] = (R.entConcepto[m.c] || 0) + m.imp;
      if (m.lote && m.t) R.porCulto[m.t] = (R.porCulto[m.t] || 0) + m.imp;
    } else {
      R[m.cl === 'sal' ? 'sal' : 'entg'] += m.imp; pt.sal += m.imp; R.salConcepto[m.c] = (R.salConcepto[m.c] || 0) + m.imp;
    }
  });
  R.entConcepto = ordenado(R.entConcepto); R.salConcepto = ordenado(R.salConcepto); R.porCulto = ordenado(R.porCulto);
  return R;
}
/** Informe de misiones: los cinco aportes del Excel. ef: recogido en efectivo; dir: entró directo en la nacional; entg: entregado;
 *  cru: cubierto por cruce con algo local que ya estaba en la nacional; pend: en la caja, por entregar. */
var MISIONES = ['GC', 'OM', 'PDM', 'EV', 'SM'];
function misiones(mov, anio) {
  var R = {};
  MISIONES.forEach(function (id) { R[id] = { ef: 0, dir: 0, entg: 0, cru: 0, pend: 0 }; });
  vigentes(mov).forEach(function (m) {
    if (+m.f.slice(0, 4) !== +anio) return;
    var r = R[m.c];
    if (r) { if (m.cl === 'ent') r[m.cta === 'caja' ? 'ef' : 'dir'] += m.imp; else if (m.cl === 'entg') r.entg += m.imp; }
    else if (m.cl === 'ent' && m.cta === 'nac' && R[m.dn]) R[m.dn].cru += m.imp;
  });
  MISIONES.forEach(function (id) { R[id].pend = Math.max(0, R[id].ef - R[id].entg - R[id].cru); });
  return R;
}
/** Informe de votos: lo entrado de un concepto por nombre y mes. */
function votos(mov, concepto, anio) {
  var F = {}, R = { filas: [], meses: [], total: 0 }, i;
  for (i = 0; i < 12; i++) R.meses.push(0);
  vigentes(mov).forEach(function (m) {
    if (m.cl !== 'ent' || m.c !== concepto || +m.f.slice(0, 4) !== +anio) return;
    var k = m.t || '(sin nombre)', j = +m.f.slice(5, 7) - 1, f = F[k];
    if (!f) { f = F[k] = { t: k, meses: [], total: 0 }; for (var x = 0; x < 12; x++) f.meses.push(0); }
    f.meses[j] += m.imp; f.total += m.imp; R.meses[j] += m.imp; R.total += m.imp;
  });
  R.filas = Object.keys(F).sort(function (a, b) { return a.localeCompare(b, 'es'); }).map(function (k) { return F[k]; });
  return R;
}

export {
  ROLES, rolDe, firmado, firmar, sinFirma, conAdjunto, sinAdjunto, declarado, conEnvio, sinEnvio, nuevoDiezmo, validarDiezmo, resumenDiezmos, DENOMINACIONES, contado, nuevoArqueo,
  MESES, finDeMes, balanceMes, mismoBalance, cierreDe, pendienteDe, cerradoHasta, fechaCerrada, sinAsentar, firmarBalance, firmarConBalance, reabrir,
  TIPOS_ENT, ejecucion, mesesVividos, propuesta, MISIONES, informe, misiones, votos, GRUPOS, CONCEPTOS, VIAS, CUENTAS, CLASES, DESTINOS, CULTOS,
  CULTO_DIA, HABITUALES, catalogo, conceptoLocal, centimos, esFecha, diasEntre, diaSemana, vigentes, siguienteNumero, nuevoApunte, validar,
  esDestino, nombreDestino, destinoNacional, apuntesDeCulto, corregir, anular, saldos, resumenMeses, ordenar, filtrar, totales, tipoExcel
};
