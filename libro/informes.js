/* Libro diario local · informes y gráficas.
 * Son las hojas «Informe Mensual», «Informe Misiones», «Informe Ahorro» e «Informe Votos» del Excel, siempre al día y con filtros de
 * periodo, cuenta y vía. Desde aquí se descarga el libro en Excel. Usa lo que comparte vistas.js (LibroIPUE.kit). */
(function (raiz) {
'use strict';
var K = raiz.LibroIPUE.kit, N = K.N, PAG = K.PAG, eur = K.eur;
function u() { return K.puente().util; }
function $(s) { return u().$(s); }
function $$(s) { return u().$$(s); }
function esc(v) { return u().esc(v); }
var TIPO = { DONATIVOS: 'Donativos y ofrendas', VOTO: 'Votos', 'PRO-TEMPLO': 'Pro-templo', PRESTAMO: 'Préstamos', AHORRO: 'Ahorro', GASTO: 'Gastos', COMPRA: 'Compras', ENTREGA: 'Entregas a la nacional y al distrito' };
var ORDEN = ['DONATIVOS', 'VOTO', 'PRO-TEMPLO', 'PRESTAMO', 'AHORRO', 'GASTO', 'COMPRA', 'ENTREGA'];

/** Barras horizontales: [[nombre, céntimos]…]. Enseña las primeras y junta el resto. */
function barras(pares, max) {
  if (!pares.length) return '<p class="vacio">Nada en este periodo.</p>';
  var ver = pares.slice(0, max || 8), resto = pares.slice(ver.length).reduce(function (s, p) { return s + p[1]; }, 0);
  if (resto) ver.push(['Los demás (' + (pares.length - ver.length) + ')', resto]);
  var mx = Math.max.apply(null, ver.map(function (p) { return p[1]; }).concat([1])), total = pares.reduce(function (s, p) { return s + p[1]; }, 0);
  return ver.map(function (p) { return '<div class="hb"><span>' + esc(p[0]) + '</span><b>' + eur(p[1]) + '<em>' + Math.round(100 * p[1] / total) + ' %</em></b><div class="t"><i style="width:' + Math.max(1, Math.round(100 * p[1] / mx)) + '%"></i></div></div>'; }).join('');
}
/** Entradas y salidas de los doce meses, en columnas. El mes elegido va resaltado; al pulsar una columna se elige ese mes. */
function columnas(porMes, mes) {
  var mx = Math.max.apply(null, porMes.map(function (r) { return Math.max(r.ent, r.sal); }).concat([1])), W = 360, H = 150, base = 124, paso = W / 12, alto = function (v) { return v ? Math.max(2, Math.round(104 * v / mx)) : 0; };
  return '<svg class="lb-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Entradas y salidas por meses">' +
    '<line x1="0" y1="' + base + '" x2="' + W + '" y2="' + base + '" class="eje"/>' +
    porMes.map(function (r, i) {
      var x = i * paso, he = alto(r.ent), hs = alto(r.sal);
      return '<g class="' + (mes && mes !== i + 1 ? 'off' : '') + '" data-mesg="' + (i + 1) + '" tabindex="0" role="button" aria-label="' + esc(K.cap(K.MESES[i]) + ': entradas ' + eur(r.ent) + ', salidas ' + eur(r.sal)) + '">' +
        '<title>' + esc(K.cap(K.MESES[i]) + ' · entradas ' + eur(r.ent) + ' · salidas ' + eur(r.sal)) + '</title><rect x="' + x + '" y="0" width="' + paso + '" height="' + H + '" class="zona"/>' +
        '<rect x="' + (x + 5) + '" y="' + (base - he) + '" width="9" height="' + he + '" rx="2" class="e"/><rect x="' + (x + 16) + '" y="' + (base - hs) + '" width="9" height="' + hs + '" rx="2" class="s"/>' +
        '<text x="' + (x + paso / 2) + '" y="' + (H - 8) + '" text-anchor="middle">' + K.MES3[i] + '</text></g>';
    }).join('') + '</svg><p class="lb-ley"><span><i class="e"></i>Entradas</span><span><i class="s"></i>Gastos y entregas</span></p>';
}
function tabla(cab, filas, pie) {
  return '<table class="lb-tabla"><thead><tr>' + cab.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody>' +
    filas.map(function (f) { return '<tr>' + f.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody>' +
    (pie ? '<tfoot><tr>' + pie.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr></tfoot>' : '') + '</table>';
}

PAG.informes = function (S) {
  var B = K.libro(), f = S.f || (S.f = { mes: 0, cta: '', via: '', voto: 'VPA' });
  var R = N.informe(B.mov, B.cat, { anio: B.anio, mes: f.mes, cta: f.cta, via: f.via }), mis = N.misiones(B.mov, B.anio), s = N.saldos(B.mov, B.cat);
  var meses = R.porMes.map(function (r, i) { return i + 1; }).filter(function (k) { return R.porMes[k - 1].ent || R.porMes[k - 1].sal; }).reverse();
  var chip = function (dato, valor, texto) { return '<button class="fchip" data-' + dato + '="' + valor + '" aria-pressed="' + (String(f[dato]) === String(valor)) + '">' + texto + '</button>'; };
  var nom = function (p) { return [K.nombreC(p[0]), p[1]]; }, periodo = (f.mes ? K.cap(K.MESES[f.mes - 1]) + ' de ' : 'Año ') + B.anio;
  var tipos = ORDEN.filter(function (t) { return R.porTipo[t]; }), salidas = R.sal + R.entg;
  // Votos: por el nombre con que se apuntó cada entrada (una persona, una familia o el culto en que se recogió), como la hoja del Excel.
  var conVoto = Object.keys(B.cat).filter(function (id) { return B.cat[id].g === 'vp'; }), vt = N.votos(B.mov, f.voto, B.anio);
  var mv = vt.meses.map(function (x, i) { return i; }).filter(function (i) { return vt.meses[i]; });
  var bloques = {
    tipo: tabla(['Tipo de movimiento', 'Entradas', 'Salidas'], tipos.map(function (t) { return [TIPO[t], R.porTipo[t].ent ? eur(R.porTipo[t].ent) : '', R.porTipo[t].sal ? eur(R.porTipo[t].sal) : '']; }), ['Total', eur(R.ent), eur(salidas)]),
    mis: tabla(['Aporte', 'Recogido', 'Entregado', 'En caja'], N.MISIONES.map(function (id) { var r = mis[id]; return [esc(K.nombreC(id).replace(/ \(.*/, '')), eur(r.ef + r.dir), eur(r.entg + r.dir + r.cru), eur(r.pend)]; })),
    votos: vt.filas.length ? tabla(['Nombre'].concat(mv.map(function (i) { return K.MES3[i]; }), ['Total']), vt.filas.map(function (x) { return [esc(x.t)].concat(mv.map(function (i) { return x.meses[i] ? eur(x.meses[i]) : ''; }), [eur(x.total)]); }), ['Total'].concat(mv.map(function (i) { return eur(vt.meses[i]); }), [eur(vt.total)]))
      : '<p class="vacio">No hay entradas de este voto. Las de una persona o familia se apuntan desde «Otra entrada», con su nombre.</p>'
  };
  $('#app').innerHTML = K.cab('Informes', true) +
    '<div class="seg" role="group" aria-label="Periodo"><button data-mes="0" aria-pressed="' + (!f.mes) + '">Todo el año</button>' + meses.map(function (k) { return '<button data-mes="' + k + '" aria-pressed="' + (+f.mes === k) + '">' + K.cap(K.MESES[k - 1]) + '</button>'; }).join('') + '</div>' +
    '<div class="fchips">' + chip('cta', '', 'Todas las cuentas') + chip('cta', 'caja', 'Caja') + chip('cta', 'nac', 'En la nacional') + '<span class="sep"></span>' +
    chip('via', '', 'Todas las vías') + chip('via', 'ef', 'Efectivo') + chip('via', 'tpv', 'TPV') + chip('via', 'biz', 'Bizum') + chip('via', 'tr', 'Transferencia') + '</div>' +
    '<div class="kp lb-kp"><div><b>' + eur(R.ent) + '</b><span>Entradas</span></div><div><b>' + eur(salidas) + '</b><span>Gastos y entregas</span></div>' +
    '<div><b>' + eur(R.ent - salidas, true) + '</b><span>Resultado</span></div><div><b>' + eur(s.caja) + '</b><span>En caja hoy</span></div></div>' +
    '<section class="card"><div class="shead"><h2>Entradas y salidas por meses</h2></div>' + columnas(R.porMes, +f.mes) + '</section>' +
    '<section class="card"><div class="shead"><h2>Por tipo de movimiento · ' + periodo + '</h2></div>' + (tipos.length ? bloques.tipo : '<p class="vacio">Nada en este periodo.</p>') + '</section>' +
    '<section class="card"><div class="shead"><h2>Entradas por concepto</h2></div>' + barras(R.entConcepto.map(nom)) + '</section>' +
    '<section class="card"><div class="shead"><h2>Salidas por concepto</h2></div>' + barras(R.salConcepto.map(nom)) + '</section>' +
    '<section class="card"><div class="shead"><h2>Entradas por culto</h2></div>' + barras(R.porCulto) + '</section>' +
    '<section class="card"><div class="shead"><h2>Misiones · año ' + B.anio + '</h2></div>' + bloques.mis + '<p class="nota" style="margin:8px 0 0">Cuenta como entregado lo que entra directo por TPV o Bizum y lo que se cubre con un cruce.</p></section>' +
    '<section class="card"><div class="shead lb-entre"><h2>Votos por nombre · año ' + B.anio + '</h2></div><select class="in lb-sel" id="ivoto" aria-label="Voto">' + conVoto.map(function (id) { return '<option value="' + esc(id) + '"' + (id === f.voto ? ' selected' : '') + '>' + esc(K.nombreC(id)) + '</option>'; }).join('') + '</select>' +
    '<div class="lb-ancho" style="margin-top:10px">' + bloques.votos + '</div></section>' +
    '<button class="btn pri full" id="ixls">Descargar el libro en Excel</button><button class="btn full lb-ico" id="iimp">' + K.IC.imprimir + 'Imprimir este informe</button>' +
    '<p class="nota" style="margin:0;text-align:center">El Excel lleva las hojas de siempre: libro contable, diezmos, informes, presupuesto y arqueo.</p>';
  K.conectarCab(true);
  var pon = function (dato, valor) { f[dato] = valor; K.repintar(S); };
  $$('[data-mes]').forEach(function (b) { b.onclick = function () { pon('mes', +b.dataset.mes); }; });
  $$('[data-cta]').forEach(function (b) { b.onclick = function () { pon('cta', b.dataset.cta); }; });
  $$('[data-via]').forEach(function (b) { b.onclick = function () { pon('via', b.dataset.via); }; });
  $$('[data-mesg]').forEach(function (g) {
    var elige = function () { pon('mes', +f.mes === +g.dataset.mesg ? 0 : +g.dataset.mesg); };
    g.addEventListener('click', elige); g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); elige(); } });
  });
  $('#ivoto').onchange = function () { pon('voto', this.value); };
  $('#ixls').onclick = K.bajarExcel;
  $('#iimp').onclick = function () {
    var c = K.puente().usuario().c, filtros = [f.cta ? N.CUENTAS[f.cta] : '', f.via ? N.VIAS[f.via] : ''].filter(Boolean).join(' · ');
    var lista = function (pares) { return tabla(['Concepto', 'Importe'], pares.map(function (p) { return [esc(K.nombreC(p[0])), eur(p[1])]; })); };
    K.imprimir('<section class="lb-doc"><h1>Informe · ' + esc(periodo) + '</h1><p>' + esc(c.nombre) + ' · ' + esc(c.cod) + (filtros ? ' · ' + esc(filtros) : '') + ' · impreso el ' + K.fechaCorta(K.hoyISO()) + ' ' + K.hoyISO().slice(0, 4) + '</p>' +
      tabla(['', 'Importe'], [['Entradas', eur(R.ent)], ['Gastos y compras', eur(R.sal)], ['Entregas', eur(R.entg)]], ['Resultado', eur(R.ent - salidas, true)]) +
      '<h2>Por tipo de movimiento</h2>' + bloques.tipo + '<h2>Entradas por concepto</h2>' + lista(R.entConcepto) + '<h2>Salidas por concepto</h2>' + lista(R.salConcepto) +
      '<h2>Misiones · año ' + B.anio + '</h2>' + bloques.mis + '<div class="firmas"><div><i></i><b>Recaudador local</b></div><div><i></i><b>Pastor</b></div></div></section>');
  };
};
})(typeof self !== 'undefined' ? self : this);
