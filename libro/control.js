/* Libro diario local · control: arqueo de caja, diezmos, presupuesto y balance del mes.
 * Son las hojas «Arqueo de Caja», «Diezmos» y «Control Presupuesto-Balance» del Excel, y el balance que se asienta con las dos firmas. Usa lo que comparte vistas.js (LibroIPUE.kit). */
(function (raiz) {
'use strict';
var K = raiz.LibroIPUE.kit, N = K.N, D = K.D, PAG = K.PAG, eur = K.eur;
function u() { return K.puente().util; }
function $(s) { return u().$(s); }
function $$(s) { return u().$$(s); }
function esc(v) { return u().esc(v); }
function toast(t) { u().toast(t); }
function L() { return K.libro(); }
function moneda(d) { return d >= 100 ? d / 100 + ' €' : d + ' cts'; }
function pct(a, b) { return b > 0 ? Math.round(100 * a / b) : 0; }
function reciente(lista) { return lista.slice().sort(function (a, b) { return a.en < b.en ? 1 : -1; }); }
/** «Cuadra», «Sobran 2,00 €» o «Faltan 2,00 €». */
function veredicto(dif) { return dif === 0 ? '<span class="pill p-ok">Cuadra</span>' : '<span class="pill ' + (dif > 0 ? 'p-fp' : 'p-in') + '">' + (dif > 0 ? 'Sobran ' : 'Faltan ') + eur(Math.abs(dif)) + '</span>'; }

// ── Arqueo de caja ──────────────────────────────────────────────
PAG.arqueo = function (S) {
  var d = S.d || (S.d = { cant: {}, apartado: '', nota: '' }), caja = N.saldos(L().mov, L().cat).caja, hist = reciente(L().arq);
  var fila = function (x) {
    return '<label for="aq' + x + '">' + moneda(x) + '</label><input class="in" id="aq' + x + '" inputmode="numeric" placeholder="0" autocomplete="off" data-den="' + x + '" value="' + esc(d.cant[x] || '') + '"><b data-sub="' + x + '">0,00 €</b>';
  };
  $('#app').innerHTML = K.cab('Arqueo de caja', true) + '<form id="qform" novalidate style="display:contents">' +
    '<section class="card"><div class="lb-entre"><h2>Efectivo según el libro</h2><b class="lb-cifra2">' + eur(caja) + '</b></div>' +
    '<p class="nota" style="margin:6px 0 0">Cuenta lo que hay en la caja ahora. Si guardas diezmos u otro dinero que no es del libro, apártalo o anótalo abajo.</p></section>' +
    '<section class="card"><div class="shead"><h2>Billetes</h2></div><div class="lb-arq lb-grid">' + N.DENOMINACIONES.filter(function (x) { return x >= 500; }).map(fila).join('') + '</div>' +
    '<div class="shead" style="margin-top:16px"><h2>Monedas</h2></div><div class="lb-arq lb-grid">' + N.DENOMINACIONES.filter(function (x) { return x < 500; }).map(fila).join('') + '</div></section>' +
    '<section class="card lb-form"><div><label class="lbl" for="aap">Dinero de la caja que no es del libro</label><input class="in" id="aap" inputmode="decimal" placeholder="0,00" autocomplete="off" value="' + esc(d.apartado) + '"></div>' +
    '<div class="lb-mes" style="margin:0"><div><span>Contado</span><b id="atot">0,00 €</b></div><div><span>Menos lo que no es del libro</span><b id="aapv">0,00 €</b></div><div><span>Según el libro</span><b>' + eur(caja) + '</b></div><div><span>Arqueo</span><b id="adif"></b></div></div>' +
    '<div><label class="lbl" for="ano">Nota</label><input class="in" id="ano" maxlength="200" autocomplete="off" value="' + esc(d.nota) + '"></div>' +
    '<p class="err" id="aerr" role="alert"></p><button class="btn pri full" id="ag">Guardar el arqueo</button></section></form>' +
    '<section class="card"><div class="shead"><h2>Arqueos anteriores</h2></div>' + (hist.length ? hist.map(function (a) {
      return '<button class="envio lb-fila" data-arq="' + esc(a.id) + '"><span class="tx"><b>' + K.cuando(a.en) + '</b><small>' + esc(a.por || '') + '</small></span><span class="im"><b>' + eur(a.total - a.apartado) + '</b>' + veredicto(a.dif) + '</span></button>';
    }).join('') : '<p class="vacio">Todavía no hay arqueos.</p>') + '</section>';
  K.conectarCab(true);
  var leer = function () {
    var cant = {}, mal = 0;
    $$('[data-den]').forEach(function (i) {
      var v = i.value.trim(); d.cant[i.dataset.den] = v;
      if (v && !/^\d{1,5}$/.test(v)) { i.setAttribute('aria-invalid', 'true'); mal++; } else { i.removeAttribute('aria-invalid'); if (v) cant[i.dataset.den] = +v; }
    });
    d.apartado = $('#aap').value; d.nota = $('#ano').value;
    return { cant: cant, mal: mal };
  };
  var sumar = function () {
    var r = leer(), total = N.contado(r.cant), ap = N.centimos(d.apartado);
    N.DENOMINACIONES.forEach(function (x) { $('[data-sub="' + x + '"]').textContent = eur((r.cant[x] || 0) * x); });
    $('#atot').textContent = eur(total); $('#aapv').textContent = eur(-ap); $('#adif').innerHTML = total || ap ? veredicto(total - ap - caja) : '—';
  };
  sumar(); $('#qform').addEventListener('input', function () { sumar(); $('#aerr').textContent = ''; });
  K.alGuardar($('#qform'), $('#ag'), function () {
    var r = leer(), err = $('#aerr');
    if (r.mal) return (err.textContent = 'Las cantidades son números enteros: cuántos billetes o monedas hay de cada clase.');
    if (K.importesMalos($('#qform'))) return (err.textContent = 'El importe apartado no se entiende. Escríbelo como 125,50.');
    if (!N.contado(r.cant) && caja !== 0) return (err.textContent = 'Escribe cuántos billetes y monedas hay.');
    var a = N.nuevoArqueo({ id: u().idTemp(), cant: r.cant, apartado: N.centimos(d.apartado), esperado: caja, nota: d.nota }, K.ctxN());
    $('#ag').disabled = true;
    D.guardarArqueos(L().lib, [a]).then(function () { toast('Arqueo guardado'); K.ir('arqueo', { ver: a.id }); }, function (e) { $('#ag').disabled = false; err.textContent = e.message; });
  });
  $$('[data-arq]').forEach(function (b) { b.onclick = function () { verArqueo(b.dataset.arq); }; });
  if (S.ver) { var id = S.ver; S.ver = null; verArqueo(id); }
};
function tablaArqueo(a) {
  var c = K.puente().usuario().c;
  return '<table class="lb-tabla"><thead><tr><th>Billete o moneda</th><th>Cantidad</th><th>Importe</th></tr></thead><tbody>' +
    N.DENOMINACIONES.filter(function (x) { return a.cant[x]; }).map(function (x) { return '<tr><td>' + moneda(x) + '</td><td>' + a.cant[x] + '</td><td>' + eur(a.cant[x] * x) + '</td></tr>'; }).join('') +
    '</tbody><tfoot><tr><td colspan="2">Contado</td><td>' + eur(a.total) + '</td></tr>' + (a.apartado ? '<tr><td colspan="2">Menos lo que no es del libro</td><td>' + eur(-a.apartado) + '</td></tr>' : '') +
    '<tr><td colspan="2">Efectivo según el libro</td><td>' + eur(a.esperado) + '</td></tr><tr><td colspan="2">Arqueo</td><td>' + eur(a.dif, true) + '</td></tr></tfoot></table>' +
    '<p class="nota" style="margin:8px 0 0">' + esc(c.nombre) + ' · ' + esc(c.cod) + ' · ' + K.cuando(a.en) + ' · ' + esc(a.por || '') + (a.nota ? '<br>' + esc(a.nota) : '') + '</p>';
}
function verArqueo(id) {
  var a = L().arq.filter(function (x) { return x.id === id; })[0]; if (!a) return;
  var h = K.hoja('<p class="sec" style="margin-top:0">Arqueo de caja</p><h2 class="lb-h">' + K.cuando(a.en) + '</h2><p style="margin:8px 0 12px">' + veredicto(a.dif) + '</p>' + tablaArqueo(a) +
    '<button class="btn full lb-ico" id="qimp" style="margin-top:14px">' + K.IC.imprimir + 'Imprimir el arqueo</button>');
  h.el.querySelector('#qimp').onclick = function () {
    K.imprimir('<section class="lb-doc"><h1>Arqueo de caja</h1>' + tablaArqueo(a) + '<div class="firmas"><div><i></i><b>Recaudador local</b></div><div><i></i><b>Pastor</b></div></div></section>');
  };
}

// ── Diezmos ─────────────────────────────────────────────────────
PAG.diezmos = function (S) {
  var d = S.d || (S.d = { f: K.fmax(), via: 'ef', imp: '' }), B = L(), R = N.resumenDiezmos(B.diez, B.anio);
  var mx = Math.max.apply(null, R.meses.map(function (m) { return m.imp; }).concat([1])), conDatos = R.meses.map(function (m, i) { return i; }).filter(function (i) { return R.meses[i].n; });
  var lista = N.vigentes(B.diez).slice().sort(function (a, b) { return a.f < b.f ? 1 : a.f > b.f ? -1 : (a.en < b.en ? 1 : -1); });
  var ver = S.todos ? lista : lista.slice(0, 12);
  $('#app').innerHTML = K.cab('Diezmos', true) +
    '<form class="card lb-form" id="dform" novalidate><p class="nota" style="margin:0">Van aparte del libro, como en el Excel: no cuentan en la caja y no llevan nombres.</p>' +
    '<div class="grid2"><div><label class="lbl" for="df">Fecha</label>' + K.campoFecha('df', d.f) + '</div>' +
    '<div><label class="lbl" for="di">Importe</label><input class="in" id="di" inputmode="decimal" placeholder="0,00" autocomplete="off" value="' + esc(d.imp) + '"></div></div>' +
    '<div><span class="lbl">Cómo entra</span><div class="fchips" role="group" aria-label="Vía">' + ['ef', 'tpv', 'biz', 'tr'].map(function (v) { return '<button type="button" class="fchip" data-via="' + v + '" aria-pressed="' + (d.via === v) + '">' + N.VIAS[v] + '</button>'; }).join('') + '</div></div>' +
    '<div class="lb-dos" style="margin:0"><div><b id="ddd">0,00 €</b><span>Diezmo de diezmos (10 %)</span></div><div><b id="dpa">0,00 €</b><span>Para el pastor (90 %)</span></div></div>' +
    '<p class="err" id="derr" role="alert"></p><button class="btn pri full" id="dg">Guardar el diezmo</button></form>' +
    '<section class="card"><div class="shead"><h2>Diezmos de ' + B.anio + '</h2></div><div class="lb-mes lb-anio"><div><span>Recibido</span><b>' + eur(R.total.imp) + '</b></div><div><span>Diezmo de diezmos (10 %)</span><b>' + eur(R.total.dd) + '</b></div><div><span>Para el pastor (90 %)</span><b>' + eur(R.total.pas) + '</b></div></div>' +
    (conDatos.length ? '<div class="mini" role="img" aria-label="Diezmos por meses" style="margin-top:14px">' + R.meses.map(function (m, i) { return '<div title="' + esc(K.cap(K.MESES[i]) + ': ' + eur(m.imp)) + '"><i class="on" style="height:' + (m.imp ? Math.max(4, Math.round(40 * m.imp / mx)) : 2) + 'px"></i><small>' + K.MES3[i] + '</small></div>'; }).join('') + '</div>' +
      '<table class="lb-tabla" style="margin-top:12px"><thead><tr><th>Mes</th><th>Recibido</th><th>10 %</th><th>90 %</th></tr></thead><tbody>' + conDatos.map(function (i) { var m = R.meses[i]; return '<tr><td>' + K.cap(K.MESES[i]) + '</td><td>' + eur(m.imp) + '</td><td>' + eur(m.dd) + '</td><td>' + eur(m.pas) + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="vacio">Todavía no hay diezmos apuntados.</p>') + '</section>' +
    (lista.length ? '<section class="card"><div class="shead"><h2>Apuntados</h2></div>' + ver.map(function (x) {
      return '<button class="envio lb-fila" data-dz="' + esc(x.id) + '"><span class="mi ' + x.via + '" aria-hidden="true">' + { ef: '€', tpv: 'TPV', biz: 'Bz', tr: 'Tr' }[x.via] + '</span><span class="tx"><b>' + K.cap(K.fechaLarga(x.f)) + '</b><small>10 %: ' + eur(x.dd) + ' · 90 %: ' + eur(x.pas) + '</small></span><span class="im"><b>' + eur(x.imp) + '</b></span></button>';
    }).join('') + (lista.length > ver.length ? '<button class="lnk" id="dmas">Ver los ' + lista.length + '</button>' : '') + '</section>' : '');
  K.conectarCab(true); K.alCambiar($('#dform'), $('#dg'), $('#derr'));
  var leer = function () { d.f = $('#df').value; d.imp = $('#di').value; };
  var partes = function () { var x = N.nuevoDiezmo({ imp: N.centimos($('#di').value) }, {}); $('#ddd').textContent = eur(x.dd); $('#dpa').textContent = eur(x.pas); };
  partes(); $('#di').oninput = function () { partes(); $('#derr').textContent = ''; };
  $$('[data-via]').forEach(function (b) { b.onclick = function () { leer(); d.via = b.dataset.via; K.repintar(S); }; });
  if ($('#dmas')) $('#dmas').onclick = function () { leer(); S.todos = true; K.repintar(S); };
  K.alGuardar($('#dform'), $('#dg'), function () {
    leer();
    var err = $('#derr'), x = N.nuevoDiezmo({ id: u().idTemp(), f: d.f, via: d.via, imp: N.centimos(d.imp) }, K.ctxN());
    if (K.importesMalos($('#dform'))) return (err.textContent = 'El importe no se entiende. Escríbelo como 125,50.');
    var E = N.validarDiezmo(x, { anio: B.anio, hoy: K.hoyISO(), cierres: B.cier });
    if (E.length) return (err.textContent = E.join(' '));
    $('#dg').disabled = true;
    D.guardarDiezmos(B.lib, [x]).then(function () { toast('Diezmo guardado'); K.ir('diezmos', { todos: S.todos }); }, function (e) { $('#dg').disabled = false; err.textContent = e.message; });
  });
  $$('[data-dz]').forEach(function (b) { b.onclick = function () { verDiezmo(b.dataset.dz, S); }; });
};
function verDiezmo(id, S) {
  var x = L().diez.filter(function (y) { return y.id === id; })[0]; if (!x) return;
  var h = K.hoja('<p class="sec" style="margin-top:0">Diezmo</p><h2 class="lb-h">' + K.cap(K.fechaLarga(x.f)) + ' de ' + x.f.slice(0, 4) + '</h2><div class="cifra" style="margin:6px 0 12px">' + eur(x.imp) + '</div>' +
    '<dl class="lb-det"><dt>Vía</dt><dd>' + N.VIAS[x.via] + (x.cta === 'nac' ? ', entra en la nacional' : '') + '</dd><dt>Diezmo de diezmos</dt><dd>' + eur(x.dd) + '</dd><dt>Para el pastor</dt><dd>' + eur(x.pas) + '</dd><dt>Apuntado por</dt><dd>' + esc((x.por || '—') + ' · ' + K.cuando(x.en)) + '</dd></dl>' +
    (N.fechaCerrada(L().cier, x.f) ? '<p class="nota" style="margin:14px 0 0;text-align:center">El libro está cerrado en esa fecha (balance asentado): para anularlo hay que reabrir el mes.</p>'
      : '<label class="lbl" for="zmo" style="margin-top:14px">Para anularlo, escribe el motivo</label><input class="in" id="zmo" maxlength="200" autocomplete="off"><p class="err" id="zerr" role="alert"></p><button class="btn bad full" id="zan" style="margin-top:10px">Anular este diezmo</button>'));
  if (h.el.querySelector('#zan')) h.el.querySelector('#zan').onclick = function () {
    var a, U = K.puente().usuario();
    try { a = N.anular(x, h.el.querySelector('#zmo').value, U.nombre || '', K.local().slice(0, 16)); }
    catch (e) { h.el.querySelector('#zerr').textContent = e.message; return; }
    this.disabled = true;
    D.guardarDiezmos(L().lib, [a]).then(function () { h.cerrar(); toast('Diezmo anulado'); K.repintar(S); }, function (e) { h.el.querySelector('#zerr').textContent = e.message; });
  };
}

// ── Presupuesto y balance ───────────────────────────────────────
var TIPO = { DONATIVOS: 'Donativos y ofrendas', VOTO: 'Votos', 'PRO-TEMPLO': 'Pro-templo', PRESTAMO: 'Préstamos', AHORRO: 'Ahorro' };
PAG.presupuesto = function (S) {
  var B = L(), ej = N.ejecucion(B.mov, B.cat, B.anio), meses = N.mesesVividos(B.anio, K.hoyISO()), pr = B.meta.presu || { ent: {}, sal: {} }, d = S.d;
  if (!d) {
    d = S.d = { ent: {}, sal: {}, filas: Object.keys(B.cat).filter(function (id) { return pr.sal[id] || ej.sal[id]; }) };
    N.TIPOS_ENT.forEach(function (t) { d.ent[t] = K.txt(pr.ent[t] || 0); });
    d.filas.forEach(function (id) { d.sal[id] = K.txt(pr.sal[id] || 0); });
  }
  var resto = function (c) { return c.nat !== 'E' && d.filas.indexOf(c.id) < 0; };
  // Una fila: lo previsto al mes, lo real del año frente a lo previsto para el año y la propuesta para el siguiente.
  var fila = function (clave, dato, nombre, real, salida) {
    var mensual = N.centimos(d[clave][dato]), anual = mensual * 12, p = pct(real, anual);
    return '<div class="lb-pre"><div><b>' + esc(nombre) + '</b><small>' + (salida ? 'Ejecutado ' : 'Ingresado ') + eur(real) + (anual ? ' de ' + eur(anual) + ' (' + p + ' %)' : '') + ' · propuesta ' + (B.anio + 1) + ': ' + eur(N.propuesta(real, meses)) + ' al mes</small>' +
      '<div class="t' + (salida && anual && real > anual ? ' pasa' : '') + '"><i style="width:' + Math.min(100, anual ? p : (real ? 100 : 0)) + '%"></i></div></div>' +
      '<input class="in" inputmode="decimal" placeholder="0,00" autocomplete="off" data-' + (salida ? 'ps' : 'pe') + '="' + esc(dato) + '" aria-label="Presupuesto mensual de ' + esc(nombre) + '" value="' + esc(d[clave][dato] || '') + '"></div>';
  };
  $('#app').innerHTML = K.cab('Presupuesto y balance', true) + '<form id="pform" novalidate style="display:contents">' +
    '<p class="nota" style="margin:0">Escribe lo previsto para cada mes. Lo real sale del libro; la propuesta para ' + (B.anio + 1) + ' es la media mensual real más un 5 %.</p>' +
    '<section class="card"><div class="shead lb-entre"><h2>Entradas</h2><span class="lb-rot">Al mes</span></div>' + N.TIPOS_ENT.map(function (t) { return fila('ent', t, TIPO[t], ej.ent[t] || 0, false); }).join('') + '</section>' +
    '<section class="card"><div class="shead lb-entre"><h2>Salidas</h2><span class="lb-rot">Al mes</span></div>' + (d.filas.length ? d.filas.map(function (id) { return fila('sal', id, K.nombreC(id), ej.sal[id] || 0, true); }).join('') : '<p class="vacio">Añade los conceptos que quieras presupuestar.</p>') +
    '<div class="row" style="margin-top:12px"><select class="in lb-sel" id="pmas" aria-label="Añadir un concepto"><option value="">+ Añadir un concepto</option>' + K.opciones(resto) + '</select></div></section>' +
    '<section class="card"><div class="shead"><h2>Balance</h2></div><table class="lb-tabla"><thead><tr><th></th><th>Al mes</th><th>Al año</th><th>Real</th></tr></thead><tbody>' +
    '<tr><td>Entradas</td><td id="rem"></td><td id="rea"></td><td>' + eur(ej.totEnt) + '</td></tr><tr><td>Salidas</td><td id="rsm"></td><td id="rsa"></td><td>' + eur(ej.totSal) + '</td></tr></tbody>' +
    '<tfoot><tr><td>Resultado</td><td id="rrm"></td><td id="rra"></td><td>' + eur(ej.totEnt - ej.totSal) + '</td></tr></tfoot></table></section>' +
    '<p class="err" id="perr" role="alert"></p><button class="btn pri full" id="pg">Guardar el presupuesto</button></form>';
  K.conectarCab(true);
  var leer = function () { $$('[data-pe]').forEach(function (i) { d.ent[i.dataset.pe] = i.value; }); $$('[data-ps]').forEach(function (i) { d.sal[i.dataset.ps] = i.value; }); };
  var resumen = function () {
    leer();
    var e = 0, s = 0;
    N.TIPOS_ENT.forEach(function (t) { e += N.centimos(d.ent[t]); }); d.filas.forEach(function (id) { s += N.centimos(d.sal[id]); });
    $('#rem').textContent = eur(e); $('#rea').textContent = eur(e * 12); $('#rsm').textContent = eur(s); $('#rsa').textContent = eur(s * 12); $('#rrm').textContent = eur(e - s); $('#rra').textContent = eur((e - s) * 12);
  };
  resumen(); $('#pform').addEventListener('input', function () { resumen(); $('#perr').textContent = ''; });
  $('#pmas').onchange = function () { if (!this.value) return; leer(); var id = this.value; d.filas.push(id); K.repintar(S); var i = $('[data-ps="' + id + '"]'); if (i) i.focus(); };
  K.alGuardar($('#pform'), $('#pg'), function () {
    leer();
    if (K.importesMalos($('#pform'))) return ($('#perr').textContent = 'Hay un importe que no se entiende. Escríbelo como 125,50.');
    var presu = { ent: {}, sal: {} };
    N.TIPOS_ENT.forEach(function (t) { var v = N.centimos(d.ent[t]); if (v > 0) presu.ent[t] = v; });
    d.filas.forEach(function (id) { var v = N.centimos(d.sal[id]); if (v > 0) presu.sal[id] = v; });
    $('#pg').disabled = true;
    D.guardarMeta(B.lib, Object.assign({}, B.meta, { presu: presu })).then(function () { toast('Presupuesto guardado'); K.ir('presupuesto'); }, function (e) { $('#pg').disabled = false; $('#perr').textContent = e.message; });
  });
};

// ── Balance del mes: se asienta con las dos firmas y cierra el libro hasta ese día ──
function filasBalance(b) {
  return '<div><span>Caja al empezar el mes</span><b>' + eur(b.ini) + '</b></div><div><span>Entradas en efectivo</span><b>' + eur(b.entCaja, true) + '</b></div>' +
    '<div><span>Gastos y compras</span><b>' + eur(-b.sal, true) + '</b></div><div><span>Entregas</span><b>' + eur(-b.entg, true) + '</b></div>' +
    '<div class="fin"><span>Caja al terminar el mes</span><b>' + eur(b.fin) + '</b></div>';
}
/** Una firma ya puesta: el dibujo, la función, el nombre y cuándo. f: { por, en, t }. */
function firmaPuesta(f, rol) {
  var tz = K.trazoDe(f.t);
  return '<div>' + (tz ? K.dibujo(tz.d) : '<u></u>') + '<i></i><b>' + N.ROLES[rol] + '</b><span>' + esc(f.por) + ' · ' + K.cuando(f.en) + '</span></div>';
}
PAG.balance = function (S) {
  var B = L(), hoy = K.hoyISO(), U = K.puente().usuario(), mio = K.rolMio(), nombres = B.meta.nombres || {}, conDatos = [];
  N.vigentes(B.mov).forEach(function (m) { var k = +m.f.slice(5, 7); if (m.cl !== 'ape' && conDatos.indexOf(k) < 0) conDatos.push(k); });
  conDatos.sort(function (a, b) { return b - a; });
  var finMes = function (k) { return N.finDeMes(B.anio, k); }, terminado = function (k) { return finMes(k) < hoy; };
  // De entrada, el mes terminado más antiguo que esté por asentar; si no hay ninguno, el último con apuntes.
  var cola = N.sinAsentar(B.mov, B.cier, B.anio, 13).filter(terminado);
  var mes = +S.mes || cola[0] || conDatos[0] || +K.fmax().slice(5, 7), nm = K.MESES[mes - 1], fin = terminado(mes);
  var c = N.cierreDe(B.cier, B.anio, mes), calc = N.balanceMes(B.mov, B.cat, B.anio, mes, B.diez), b = c ? c.bal : calc;
  var pend = c ? null : N.pendienteDe(B.cier, B.anio, mes), vale = !!pend && N.mismoBalance(pend.bal, calc);   // la firma que ya hay vale mientras las cifras no cambien
  var antes = c ? [] : N.sinAsentar(B.mov, B.cier, B.anio, mes), hasta = N.cerradoHasta(B.cier, B.anio);
  var puesta = function (r) { return vale && pend.fir[r] ? pend.fir[r] : null; };
  var ua = B.arq.slice().sort(function (x, y) { return x.en < y.en ? 1 : -1; })[0];
  var firmante = function (r) {
    var f = puesta(r);
    if (f) return '<div class="lb-firmas2 lb-una">' + firmaPuesta(f, r) + '</div>';
    return '<div class="lb-firmante" data-rol="' + r + '"><label class="lbl" for="bn' + r + '">' + N.ROLES[r] + '</label><input class="in" id="bn' + r + '" maxlength="80" autocomplete="off" placeholder="Nombre de quien firma" value="' +
      esc(r === mio ? (U.nombre || '') : (nombres[r] || '')) + '"' + (r === mio && U.nombre ? ' readonly' : '') + '><div class="lb-padcaja"></div></div>';
  };
  var estado = c ? '<span class="pill p-ok">Asentado</span>' : !fin ? '<span class="pill p-re">Mes en curso</span>' : puesta('rec') || puesta('pas') ? '<span class="pill p-fp">Falta una firma</span>' : '<span class="pill p-fp">Por asentar</span>';
  $('#app').innerHTML = K.cab('Balance del mes', true) +
    (conDatos.length ? '<div class="seg" role="group" aria-label="Mes">' + conDatos.map(function (k) { return '<button data-bmes="' + k + '" aria-pressed="' + (k === mes) + '">' + K.cap(K.MESES[k - 1]) + (N.cierreDe(B.cier, B.anio, k) ? ' ✓' : '') + '</button>'; }).join('') + '</div>' : '') +
    '<section class="card"><div class="shead lb-entre"><h2>' + K.cap(nm) + ' de ' + B.anio + '</h2>' + estado + '</div>' +
    '<div class="lb-mes lb-bal">' + filasBalance(b) + '</div>' +
    '<p class="nota" style="margin:0">De esa caja, ' + eur(b.fondoLocal) + ' son fondo local y ' + eur(b.pendiente) + ' estaban pendientes de entregar.' + (b.entNac ? ' Además entraron ' + eur(b.entNac) + ' directamente en la nacional, por TPV, Bizum o transferencia.' : '') + '</p></section>' +
    (b.diez.imp ? '<section class="card"><div class="shead"><h2>Diezmos del mes</h2></div><div class="lb-mes" style="margin:0"><div><span>Recibido</span><b>' + eur(b.diez.imp) + '</b></div><div><span>Diezmo de diezmos (10 %)</span><b>' + eur(b.diez.dd) + '</b></div><div><span>Para el pastor (90 %)</span><b>' + eur(b.diez.pas) + '</b></div></div></section>' : '') +
    (c ? '<section class="card"><div class="shead"><h2>Asentado el ' + K.cuando(c.en) + '</h2></div><div class="lb-firmas2">' + firmaPuesta(c.fir.rec, 'rec') + firmaPuesta(c.fir.pas, 'pas') + '</div>' +
        '<p class="nota" style="margin:12px 0 0">' + K.plural(b.n, 'apunte', 'apuntes') + (b.sinTique ? ', ' + K.plural(b.sinTique, 'gasto sin tique', 'gastos sin tique') : '') + '. El libro quedó cerrado hasta el ' + (+finMes(mes).slice(8)) + ' de ' + nm + '.</p>' +
        '<button class="btn full lb-ico" id="bimp" style="margin-top:12px">' + K.IC.imprimir + 'Imprimir el balance</button></section>' +
        (hasta === finMes(mes) ? '<button class="lnk lb-pie lb-gris" id="breab">Reabrir ' + nm + '</button>' : '<p class="nota" style="text-align:center;margin:0">Para reabrir ' + nm + ' hay que reabrir antes los meses posteriores.</p>')
      : '<section class="card"><div class="shead"><h2>Antes de asentarlo</h2></div><div class="lb-mes" style="margin:0"><div><span>Apuntes del mes</span><b>' + b.n + '</b></div>' +
        '<div><span>Sin la firma del recaudador local</span><b>' + b.sinRec + '</b></div><div><span>Sin la firma del pastor</span><b>' + b.sinPas + '</b></div><div><span>Gastos sin tique</span><b>' + b.sinTique + '</b></div>' +
        '<div><span>Último arqueo</span><b>' + (ua ? K.fechaCorta(ua.en.slice(0, 10)) + ' · ' + (ua.dif === 0 ? 'cuadra' : (ua.dif > 0 ? 'sobran ' : 'faltan ') + eur(Math.abs(ua.dif))) : 'ninguno') + '</b></div></div></section>' +
        (!b.n ? '<p class="vacio">No hay apuntes en ' + nm + '.</p>'
          : !fin ? '<p class="nota" style="text-align:center;margin:0">' + K.cap(nm) + ' aún no ha terminado. El balance se asienta cuando acabe el mes, con las dos firmas.</p>'
          : antes.length ? '<section class="card lb-form"><p class="lb-avisos" style="margin:0">Antes hay que asentar el balance de ' + K.MESES[antes[0] - 1] + ': los meses se asientan en orden.</p><button class="btn pri full" id="bantes">Ir al balance de ' + K.MESES[antes[0] - 1] + '</button></section>'
          : '<form class="card lb-form" id="bform" novalidate><div><h2>Asentar el balance de ' + nm + '</h2><p class="nota" style="margin:4px 0 0">Hacen falta las dos firmas, dibujadas con el dedo o con el lápiz. Pueden firmar los dos ahora o cada uno en su momento. Con la segunda, el balance queda asentado, el libro cerrado hasta el ' + (+finMes(mes).slice(8)) + ' de ' + nm + ' y sus apuntes firmados por los dos.</p></div>' +
            (pend && !vale ? '<p class="lb-avisos" style="margin:0">Las cifras de ' + nm + ' han cambiado desde que se firmó el ' + K.cuando((pend.fir.rec || pend.fir.pas).en) + ': hay que firmar de nuevo.</p>' : '') +
            firmante('rec') + firmante('pas') + '<p class="err" id="berr" role="alert"></p><button class="btn pri full" id="bg">Firmar el balance</button></form>'));
  K.conectarCab(true);
  $$('[data-bmes]').forEach(function (x) { x.onclick = function () { K.ir('balance', { mes: +x.dataset.bmes }); }; });
  if ($('#bantes')) $('#bantes').onclick = function () { K.ir('balance', { mes: antes[0] }); };
  if ($('#bform')) {
    var pads = {};
    ['rec', 'pas'].forEach(function (r) { var caja = $('[data-rol=' + r + '] .lb-padcaja'); if (caja) pads[r] = K.firmaPad(caja, function () { $('#berr').textContent = ''; }); });
    K.alGuardar($('#bform'), $('#bg'), function () {
      var err = $('#berr'), ahora = K.local().slice(0, 16), firmas = {}, trazos = [], cierre;
      Object.keys(pads).forEach(function (r) {
        if (pads[r].vacia()) return;
        var id = u().idTemp(), por = $('#bn' + r).value.trim();
        trazos.push({ id: id, lib: B.lib, rol: r, por: por.slice(0, 80), en: ahora, d: pads[r].trazo() }); firmas[r] = { por: por, t: id };
      });
      try { cierre = N.firmarBalance(pend, calc, firmas, Object.assign(K.ctxN(), { hoy: hoy, mov: B.mov, cierres: B.cier })); }
      catch (e) { return (err.textContent = e.message); }
      var asentado = cierre.est === 'ok', falta = cierre.fir.rec ? 'pas' : 'rec', n2 = Object.assign({}, nombres);
      Object.keys(firmas).forEach(function (r) { n2[r] = cierre.fir[r].por; });
      $('#bg').disabled = true;
      D.guardarTrazos(B.lib, trazos).then(function () { return D.guardarApuntes(B.lib, N.firmarConBalance(B.mov, cierre)); }).then(function () { return D.guardarCierres(B.lib, [cierre]); })
        .then(function () { return D.guardarMeta(B.lib, Object.assign({}, B.meta, { nombres: n2 })); })
        .then(function () { toast(asentado ? 'Balance de ' + nm + ' asentado' : 'Firma guardada. Falta la del ' + N.ROLES[falta].toLowerCase()); K.ir('balance', { mes: mes }); },
          function (e) { $('#bg').disabled = false; err.textContent = e.message; });
    });
  }
  if ($('#bimp')) $('#bimp').onclick = function () {
    var cg = U.c;
    K.imprimir('<section class="lb-doc"><h1>Balance de ' + nm + ' de ' + B.anio + '</h1><p>' + esc(cg.nombre) + ' · ' + esc(cg.cod) + ' · asentado el ' + K.cuando(c.en) + '</p><div class="lb-mes lb-bal">' + filasBalance(b) + '</div>' +
      '<p>Fondo local: ' + eur(b.fondoLocal) + ' · pendiente de entregar: ' + eur(b.pendiente) + (b.entNac ? ' · entró directamente en la nacional: ' + eur(b.entNac) : '') + (b.diez.imp ? '<br>Diezmos: ' + eur(b.diez.imp) + ' · diezmo de diezmos: ' + eur(b.diez.dd) + ' · para el pastor: ' + eur(b.diez.pas) : '') +
      '<br>' + K.plural(b.n, 'apunte', 'apuntes') + (b.sinTique ? ' · ' + K.plural(b.sinTique, 'gasto sin tique', 'gastos sin tique') : '') + '</p>' +
      '<div class="firmas">' + firmaPuesta(c.fir.rec, 'rec') + firmaPuesta(c.fir.pas, 'pas') + '</div></section>');
  };
  if ($('#breab')) $('#breab').onclick = function () {
    var h = K.hoja('<h2 class="lb-h">Reabrir ' + nm + '</h2><p class="nota">El balance deja de estar asentado y el libro vuelve a admitir cambios en ' + nm + '. Después habrá que asentarlo otra vez, con las dos firmas.</p>' +
      '<label class="lbl" for="rmo">Motivo</label><input class="in" id="rmo" maxlength="200" autocomplete="off"><p class="err" id="rerr" role="alert"></p><div class="lb-acc" style="margin-top:12px"><button class="btn" id="rno">Cancelar</button><button class="btn bad" id="rsi">Reabrir</button></div>');
    var q = function (x) { return h.el.querySelector(x); };
    q('#rno').onclick = h.cerrar;
    q('#rsi').onclick = function () {
      var r;
      try { r = N.reabrir(c, q('#rmo').value, U.nombre || '', K.local().slice(0, 16), B.cier); }
      catch (e) { q('#rerr').textContent = e.message; return; }
      q('#rsi').disabled = true;
      D.guardarCierres(B.lib, [r]).then(function () { h.cerrar(); toast(K.cap(nm) + ' reabierto'); K.ir('balance', { mes: mes }); }, function (e) { q('#rsi').disabled = false; q('#rerr').textContent = e.message; });
    };
  };
};
})(typeof self !== 'undefined' ? self : this);
