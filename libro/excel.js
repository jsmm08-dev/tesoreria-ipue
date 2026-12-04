/* Libro diario local · libro de Excel.
 * Escribe un .xlsx de verdad (un zip con las hojas en XML) sin librerías: la página no carga código de fuera.
 * `crear(hojas)` vale para cualquier tabla; `libro(datos, N)` monta las hojas del Excel de contabilidad local. */
(function (raiz, fabrica) {
  var api = fabrica();
  if (typeof module === 'object' && module.exports) module.exports = api; else raiz.LibroExcel = api;
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';

// ── Zip sin comprimir ───────────────────────────────────────────
var TABLA = (function () { var t = [], n, c, k; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = TABLA[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function utf8(s) { return new TextEncoder().encode(s); }
function u16(a, o, v) { a[o] = v & 255; a[o + 1] = (v >>> 8) & 255; }
function u32(a, o, v) { u16(a, o, v & 0xFFFF); u16(a, o + 2, (v >>> 16) & 0xFFFF); }
/** archivos: [{ nombre, datos (Uint8Array) }] → Uint8Array con el zip. */
function zip(archivos) {
  var partes = [], central = [], pos = 0, tamC = 0;
  archivos.forEach(function (f) {
    var nom = utf8(f.nombre), crc = crc32(f.datos), n = f.datos.length;
    var loc = new Uint8Array(30 + nom.length), cen = new Uint8Array(46 + nom.length);
    // Cabecera local: firma, versión, nombres en UTF-8, sin compresión, hora y fecha (1-1-1980), CRC y tamaños.
    u32(loc, 0, 0x04034b50); u16(loc, 4, 20); u16(loc, 6, 0x0800); u16(loc, 12, 0x21); u32(loc, 14, crc); u32(loc, 18, n); u32(loc, 22, n); u16(loc, 26, nom.length);
    loc.set(nom, 30);
    u32(cen, 0, 0x02014b50); u16(cen, 4, 20); u16(cen, 6, 20); u16(cen, 8, 0x0800); u16(cen, 14, 0x21); u32(cen, 16, crc); u32(cen, 20, n); u32(cen, 24, n); u16(cen, 28, nom.length); u32(cen, 42, pos);
    cen.set(nom, 46);
    partes.push(loc, f.datos); central.push(cen); pos += loc.length + n; tamC += cen.length;
  });
  var fin = new Uint8Array(22);
  u32(fin, 0, 0x06054b50); u16(fin, 8, archivos.length); u16(fin, 10, archivos.length); u32(fin, 12, tamC); u32(fin, 16, pos);
  var todo = partes.concat(central, [fin]), sal = new Uint8Array(pos + tamC + 22), o = 0;
  todo.forEach(function (p) { sal.set(p, o); o += p.length; });
  return sal;
}

// ── Hojas ───────────────────────────────────────────────────────
var CAB = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
var ESTILO = { t: 1, f: 2, e: 3, et: 4, n: 5 };   // t título de columna · f fecha · e euros · et euros en negrita · n negrita
function esc(s) { return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function letra(i) { var s = ''; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; }
/** Días desde el 30-12-1899: así guarda Excel las fechas. */
function serie(f) { return Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10)) / 864e5 + 25569; }
/** Celda: texto, número, vacío o { v, s }. Con s = 'f', v es 'AAAA-MM-DD'; con 'e' o 'et', v va en céntimos. */
function celda(c, ref) {
  var s = 0, v = c;
  if (c != null && typeof c === 'object') {
    s = ESTILO[c.s] || 0; v = c.v;
    if (v != null && v !== '') { if (c.s === 'f') v = serie(v); else if (c.s === 'e' || c.s === 'et') v = v / 100; }
  }
  if (v == null || v === '') return s ? '<c r="' + ref + '" s="' + s + '"/>' : '';
  if (typeof v === 'number') return '<c r="' + ref + '"' + (s ? ' s="' + s + '"' : '') + '><v>' + v + '</v></c>';
  return '<c r="' + ref + '" t="inlineStr"' + (s ? ' s="' + s + '"' : '') + '><is><t xml:space="preserve">' + esc(v) + '</t></is></c>';
}
function hojaXml(h) {
  return CAB + '<worksheet xmlns="' + NS + '">' +
    (h.fijar ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="' + h.fijar + '" topLeftCell="A' + (h.fijar + 1) + '" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' : '') +
    (h.anchos ? '<cols>' + h.anchos.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols>' : '') +
    '<sheetData>' + h.filas.map(function (f, i) { return '<row r="' + (i + 1) + '">' + f.map(function (c, j) { return celda(c, letra(j) + (i + 1)); }).join('') + '</row>'; }).join('') + '</sheetData></worksheet>';
}
var ESTILOS = CAB + '<styleSheet xmlns="' + NS + '"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
  '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD8E8FB"/><bgColor indexed="64"/></patternFill></fill></fills>' +
  '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>' +
  '<xf numFmtId="14" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
  '<xf numFmtId="4" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

/** hojas: [{ nombre, filas: [[celda…]], anchos: [n…], fijar: filas de cabecera que se quedan arriba }] → Uint8Array con el .xlsx. */
function crear(hojas) {
  var REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', PKG = 'http://schemas.openxmlformats.org/package/2006/', TIPO = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
  var nombre = function (h, i) { return esc(String(h.nombre || 'Hoja ' + (i + 1)).replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 31)); };
  var archivos = [
    { nombre: '[Content_Types].xml', datos: CAB + '<Types xmlns="' + PKG + 'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="' + TIPO + 'sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="' + TIPO + 'styles+xml"/>' +
      hojas.map(function (h, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="' + TIPO + 'worksheet+xml"/>'; }).join('') + '</Types>' },
    { nombre: '_rels/.rels', datos: CAB + '<Relationships xmlns="' + PKG + 'relationships"><Relationship Id="rId1" Type="' + REL + '/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
    { nombre: 'xl/workbook.xml', datos: CAB + '<workbook xmlns="' + NS + '" xmlns:r="' + REL + '"><sheets>' + hojas.map(function (h, i) { return '<sheet name="' + nombre(h, i) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>' },
    { nombre: 'xl/_rels/workbook.xml.rels', datos: CAB + '<Relationships xmlns="' + PKG + 'relationships">' + hojas.map(function (h, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + REL + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') +
      '<Relationship Id="rId' + (hojas.length + 1) + '" Type="' + REL + '/styles" Target="styles.xml"/></Relationships>' },
    { nombre: 'xl/styles.xml', datos: ESTILOS }
  ].concat(hojas.map(function (h, i) { return { nombre: 'xl/worksheets/sheet' + (i + 1) + '.xml', datos: hojaXml(h) }; }));
  return zip(archivos.map(function (a) { return { nombre: a.nombre, datos: utf8(a.datos) }; }));
}

// ── El libro de la congregación, con las hojas del Excel de contabilidad local ──
var METODO = { ef: 'EFECTIVO', tpv: 'TPV/DATAFONO', biz: 'BIZUM', tr: 'TRANSFERENCIA' }, CUENTA = { caja: 'LOCAL', nac: 'NACIONAL' };
var MESES = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
/** datos: { lib, anio, congregacion, cod, mov, diez, arq, cier, meta, cat, hoy }. N: el núcleo de reglas. */
function libro(d, N) {
  var T = function (v) { return { v: v, s: 't' }; }, E = function (v) { return { v: v, s: 'e' }; }, ET = function (v) { return { v: v, s: 'et' }; }, B = function (v) { return { v: v, s: 'n' }; }, F = function (v) { return { v: v, s: 'f' }; };
  var cat = d.cat, nom = function (id) { return (cat[id] || {}).n || 'Saldo anterior'; }, presu = (d.meta && d.meta.presu) || { ent: {}, sal: {} };
  var asc = N.vigentes(d.mov).slice().sort(function (a, b) { return a.f < b.f ? -1 : a.f > b.f ? 1 : (a.n || 0) - (b.n || 0); });
  var firma = function (m, rol) { var f = m.fir && m.fir[rol]; return N.firmado(m, rol) ? f.por : ''; };
  var hoyTxt = d.hoy.slice(8, 10) + '/' + d.hoy.slice(5, 7) + '/' + d.hoy.slice(0, 4), titulo = 'CONG. ' + String(d.congregacion || '').toUpperCase() + ' (' + d.cod + ') · AÑO ' + d.anio;
  var hojas = [], saldo = 0, caja = 0, tEnt = 0, tSal = 0;

  // Libro Contable: las mismas doce columnas del Excel y, a la derecha, lo que el Excel no tenía.
  var filas = asc.map(function (m) {
    var sal = m.cl === 'sal' || m.cl === 'entg';
    saldo += sal ? -m.imp : m.imp; if (m.cta === 'caja') caja += sal ? -m.imp : m.imp;
    if (sal) tSal += m.imp; else tEnt += m.imp;
    return [m.n || '', CUENTA[m.cta], METODO[m.via], F(m.f), N.tipoExcel(m, cat), m.t, m.cl === 'ape' ? 'SALDO QUE VIENE' : nom(m.c), m.d, m.n || '', sal ? E(m.imp) : '', sal ? '' : E(m.imp), E(saldo),
      E(caja), (m.adj || []).length || '', firma(m, 'rec'), firma(m, 'pas'), m.cl === 'ent' && m.cta === 'nac' && (cat[m.c] || {}).dest === 'local' ? N.nombreDestino(m.dn, cat).toUpperCase() : ''];
  });
  hojas.push({ nombre: 'Libro Contable', fijar: 4, anchos: [6, 11, 16, 11, 16, 26, 34, 34, 8, 13, 13, 13, 14, 9, 24, 24, 26], filas: [
    [B('LIBRO CONTABLE · ' + titulo)], ['Descargado el ' + hoyTxt + ' de recaudacion.ipue.app. No incluye los apuntes anulados.'],
    ['', '', '', '', '', '', '', '', B('TOTALES'), ET(tSal), ET(tEnt), ET(tEnt - tSal)],
    ['Nº', 'CUENTA', 'METODO DE INGRESO/SALIDA', 'FECHA', 'TIPO DE MOVIMIENTO', 'NOMBRE', 'CONCEPTO', 'DESCRIPCION', 'RECIBO', 'SALIDAS (-)', 'ENTRADAS (+)', 'SALDO', 'SALDO DE CAJA', 'JUSTIF.', 'FIRMA RECAUDADOR LOCAL', 'FIRMA PASTOR', 'DESTINO EN LA NACIONAL'].map(T)
  ].concat(filas) });

  // Diezmos
  var rd = N.resumenDiezmos(d.diez || [], d.anio), dz = N.vigentes(d.diez || []).slice().sort(function (a, b) { return a.f < b.f ? -1 : a.f > b.f ? 1 : 0; });
  hojas.push({ nombre: 'Diezmos', fijar: 3, anchos: [12, 12, 20, 14, 18, 24], filas: [
    [B('DIEZMOS · ' + titulo)], ['', '', B('TOTALES'), ET(rd.total.imp), ET(rd.total.dd), ET(rd.total.pas)],
    ['FECHA', 'CUENTA', 'METODO DE INGRESO', 'IMPORTE', 'DIEZMO DE DIEZMO', 'TOTAL DIEZMOS PASTOR'].map(T)
  ].concat(dz.map(function (x) { return [F(x.f), CUENTA[x.cta], METODO[x.via], E(x.imp), E(x.dd), E(x.pas)]; })) });

  // Informe Mensual: por tipo de movimiento y por meses.
  var inf = N.informe(d.mov, cat, { anio: d.anio }), tipos = ['DONATIVOS', 'VOTO', 'PRO-TEMPLO', 'PRESTAMO', 'AHORRO', 'GASTO', 'COMPRA', 'ENTREGA'].filter(function (t) { return inf.porTipo[t]; });
  hojas.push({ nombre: 'Informe Mensual', anchos: [34, 14, 14, 14], filas: [
    [B('INFORME MENSUAL · ' + titulo)], [],
    ['TIPO DE MOVIMIENTO', 'SALIDAS (-)', 'ENTRADAS (+)'].map(T)
  ].concat(tipos.map(function (t) { return [t === 'ENTREGA' ? 'ENTREGAS A LA NACIONAL Y AL DISTRITO' : t, E(inf.porTipo[t].sal), E(inf.porTipo[t].ent)]; }),
    [[B('TOTAL'), ET(inf.sal + inf.entg), ET(inf.ent)], [B('BALANCE'), '', ET(inf.ent - inf.sal - inf.entg)], [], ['MES', 'SALIDAS (-)', 'ENTRADAS (+)', 'BALANCE'].map(T)],
    inf.porMes.map(function (r, i) { return [MESES[i], E(r.sal), E(r.ent), E(r.ent - r.sal)]; })) });

  // Informe Misiones
  var mis = N.misiones(d.mov, d.anio);
  hojas.push({ nombre: 'Informe Misiones', anchos: [40, 18, 22, 16, 20, 18, 20], filas: [
    [B('INFORME MISIONES · ' + titulo)], [],
    ['CONCEPTO', 'RECOGIDO EN EFECTIVO', 'POR TPV, BIZUM O TRANSF.', 'ENTREGADO', 'CUBIERTO POR CRUCE', 'PENDIENTE EN CAJA', 'PRESUPUESTO MENSUAL'].map(T)
  ].concat(N.MISIONES.map(function (id) { var r = mis[id]; return [nom(id), E(r.ef), E(r.dir), E(r.entg), E(r.cru), E(r.pend), presu.sal[id] ? E(presu.sal[id]) : '']; })) });

  // Informe Ahorro: lo aportado al ahorro de la congregación en la nacional.
  var ah = MESES.map(function () { return { dir: 0, caja: 0 }; });
  N.vigentes(d.mov).forEach(function (m) {
    if (+m.f.slice(0, 4) !== +d.anio) return;
    var r = ah[+m.f.slice(5, 7) - 1];
    if (m.cl === 'ent' && m.cta === 'nac' && m.dn === 'AC') r.dir += m.imp; else if (m.cl === 'entg' && m.c === 'AC') r.caja += m.imp;
  });
  hojas.push({ nombre: 'Informe Ahorro', anchos: [16, 26, 22, 14], filas: [
    [B('INFORME AHORRO · ' + titulo)], [], ['MES', 'POR TPV, BIZUM O TRANSF.', 'INGRESADO DE LA CAJA', 'TOTAL'].map(T)
  ].concat(ah.map(function (r, i) { return [MESES[i], E(r.dir), E(r.caja), E(r.dir + r.caja)]; }),
    [[B('TOTAL'), ET(ah.reduce(function (s, r) { return s + r.dir; }, 0)), ET(ah.reduce(function (s, r) { return s + r.caja; }, 0)), ET(ah.reduce(function (s, r) { return s + r.dir + r.caja; }, 0))]]) });

  // Informe Votos: voto pro-alquiler por nombre y mes.
  var vt = N.votos(d.mov, 'VPA', d.anio);
  hojas.push({ nombre: 'Informe Votos', fijar: 3, anchos: [30].concat(MESES.map(function () { return 11; }), [13]), filas: [
    [B('INFORME VOTOS · VOTO PRO-ALQUILER · ' + titulo)], [], ['NOMBRE'].concat(MESES, ['TOTAL']).map(T)
  ].concat(vt.filas.map(function (f) { return [f.t].concat(f.meses.map(function (x) { return x ? E(x) : ''; }), [E(f.total)]); }), [[B('TOTAL')].concat(vt.meses.map(ET), [ET(vt.total)])]) });

  // Control Presupuesto-Balance
  var ej = N.ejecucion(d.mov, cat, d.anio), meses = N.mesesVividos(d.anio, d.hoy), sig = 'PRESUPUESTO DEL AÑO ' + (+d.anio + 1), pe = 0, ps = 0;
  var conceptos = Object.keys(cat).filter(function (id) { return presu.sal[id] || ej.sal[id]; });
  N.TIPOS_ENT.forEach(function (t) { pe += presu.ent[t] || 0; }); conceptos.forEach(function (id) { ps += presu.sal[id] || 0; });
  hojas.push({ nombre: 'Control Presupuesto-Balance', anchos: [40, 14, 14, 14, 26], filas: [
    [B('CONTROL PRESUPUESTO-BALANCE · ' + titulo)], [],
    ['ENTRADAS', 'MENSUAL', 'ANUAL', 'INGRESADO', sig].map(T)
  ].concat(N.TIPOS_ENT.map(function (t) { return [t, E(presu.ent[t] || 0), E((presu.ent[t] || 0) * 12), E(ej.ent[t] || 0), E(N.propuesta(ej.ent[t] || 0, meses))]; }),
    [[B('TOTAL ENTRADAS'), ET(pe), ET(pe * 12), ET(ej.totEnt), ET(N.propuesta(ej.totEnt, meses))], [], ['SALIDAS', 'MENSUAL', 'ANUAL', 'EJECUTADO', sig].map(T)],
    conceptos.map(function (id) { return [nom(id), E(presu.sal[id] || 0), E((presu.sal[id] || 0) * 12), E(ej.sal[id] || 0), E(N.propuesta(ej.sal[id] || 0, meses))]; }),
    [[B('TOTAL SALIDAS'), ET(ps), ET(ps * 12), ET(ej.totSal), ET(N.propuesta(ej.totSal, meses))], [], [B('RESULTADO'), ET(pe - ps), ET((pe - ps) * 12), ET(ej.totEnt - ej.totSal)]]) });

  // Arqueo de Caja: un arqueo por fila.
  var den = N.DENOMINACIONES, arq = (d.arq || []).slice().sort(function (a, b) { return a.en < b.en ? -1 : 1; });
  hojas.push({ nombre: 'Arqueo de Caja', fijar: 3, anchos: [12, 8, 14, 14, 16, 14, 26, 30].concat(den.map(function () { return 8; })), filas: [
    [B('ARQUEO DE CAJA · ' + titulo)], [],
    ['FECHA', 'HORA', 'CONTADO', 'APARTADO', 'SEGÚN EL LIBRO', 'ARQUEO', 'RESPONSABLE', 'NOTA'].concat(den.map(function (x) { return x >= 100 ? x / 100 + ' €' : x + ' cts'; })).map(T)
  ].concat(arq.map(function (a) { return [F(a.en.slice(0, 10)), a.en.slice(11, 16), E(a.total), E(a.apartado), E(a.esperado), E(a.dif), a.por, a.nota].concat(den.map(function (x) { return a.cant[x] || ''; })); })) });

  // Balances asentados, con quién los firmó.
  var cier = (d.cier || []).filter(function (c) { return c.est === 'ok'; }).sort(function (a, b) { return a.mes - b.mes; });
  hojas.push({ nombre: 'Balances', fijar: 3, anchos: [14, 14, 18, 24, 12, 12, 14, 28, 28, 14], filas: [
    [B('BALANCES ASENTADOS · ' + titulo)], [],
    ['MES', 'CAJA INICIAL', 'ENTRADAS EN CAJA', 'ENTRADAS EN LA NACIONAL', 'GASTOS', 'ENTREGAS', 'CAJA FINAL', 'FIRMA RECAUDADOR LOCAL', 'FIRMA PASTOR', 'ASENTADO EL'].map(T)
  ].concat(cier.map(function (c) { var b = c.bal; return [MESES[c.mes - 1], E(b.ini), E(b.entCaja), E(b.entNac), E(b.sal), E(b.entg), E(b.fin), c.fir.rec.por, c.fir.pas.por, F(c.en.slice(0, 10))]; })) });

  return crear(hojas);
}

return { zip: zip, crc32: crc32, crear: crear, libro: libro };
});
