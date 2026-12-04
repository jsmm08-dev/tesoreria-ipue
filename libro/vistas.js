/* Libro diario local · pantallas del registro.
 * Se instala en la web de recaudacion.ipue.app a través del puente que le pasa app.js (vistas, usuario y utilidades).
 * Aquí están elegir, inicio, registrar (culto, otra entrada, gasto, entrega, saldo anterior), el libro y la ficha de cada apunte
 * (justificantes, firmas y recibo). Arqueo, diezmos y presupuesto están en control.js; los informes, en informes.js.
 * Etapa actual: todo se guarda en el dispositivo (datos.js). El envío al servidor llega en la etapa siguiente. */
(function (raiz) {
'use strict';
var N = raiz.LibroNucleo, D = raiz.LibroDatos;
// Congregaciones que ven el libro mientras dura la prueba. Con ?libro en la dirección lo ve cualquiera que entre.
var PILOTO = ['I137'];
var T = null, L = null, abriendo = '';   // T: puente con app.js · L: libro abierto { lib, anio, meta, mov, diez, arq, cat, persistente, otro }
var $, $$, esc, toast;
var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
var MES3 = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
var MI = { ef: '€', tpv: 'TPV', biz: 'Bz', tr: 'Tr' };
var METODO = { ef: 'Efectivo', tpv: 'TPV o datáfono', biz: 'Bizum', tr: 'Transferencia' };
var SVG = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
var IC = {
  envios: '<svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><rect x="4" y="9" width="32" height="22" rx="5" fill="#0e57b5"/><path d="M4 15h32" stroke="#4ea4ee" stroke-width="4"/><path d="M14 24l5 4 8-9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  libro: '<svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><rect x="7" y="4" width="26" height="32" rx="4" fill="#0a3a82"/><rect x="11" y="4" width="22" height="32" rx="3" fill="#1f7ad6"/><path d="M16 13h12M16 19h12M16 25h7" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>',
  lupa: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
  mas: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  entrada: SVG + '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/></svg>',
  gasto: SVG + '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9.5 8.5h5M9.5 12.5h5"/></svg>',
  entrega: SVG + '<path d="M3 12h11M10 7.5 14.5 12 10 16.5M20 5v14"/></svg>',
  arqueo: SVG + '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/></svg>',
  diezmo: SVG + '<circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/><path d="M19 5 5 19"/></svg>',
  presu: SVG + '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  informe: SVG + '<path d="M3 3v18h18"/><path d="m7 15 4-5 3 3 5-7"/></svg>',
  clip: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5 12.5 20a5 5 0 0 1-7-7L14 4.5a3.5 3.5 0 0 1 5 5L10.5 18a2 2 0 0 1-3-3L15 7.5"/></svg>',
  balance: SVG + '<path d="M12 3v18M5 7h14M5 7l-3 7a3.5 3.5 0 0 0 6 0zM19 7l-3 7a3.5 3.5 0 0 0 6 0zM8 21h8"/></svg>',
  imprimir: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 8V3h10v5M7 17H4v-7h16v7h-3"/><path d="M7 14h10v7H7z"/></svg>'
};

function eur(c, signo) { return (c < 0 ? '−' : signo && c > 0 ? '+' : '') + (Math.abs(c) / 100).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'; }
function txt(c) { return c > 0 ? (c / 100).toFixed(2).replace('.', ',') : ''; }
function local(d) { d = d || new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString(); }
function hoyISO() { return local().slice(0, 10); }
/** Última fecha que admite el libro abierto: hoy, o el 31 de diciembre si es el de un año pasado. */
function fmax() { var h = hoyISO(); return +h.slice(0, 4) === L.anio ? h : L.anio + '-12-31'; }
function fechaCorta(f) { return +f.slice(8, 10) + ' ' + MES3[+f.slice(5, 7) - 1]; }
function fechaLarga(f) { return DIAS[N.diaSemana(f)] + ', ' + +f.slice(8, 10) + ' de ' + MESES[+f.slice(5, 7) - 1]; }
function cuando(en) { return en ? fechaCorta(en.slice(0, 10)) + ' ' + en.slice(0, 4) + ', ' + en.slice(11, 16) : ''; }
function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
function plural(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }
function peso(b) { return b >= 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
function ir(p, extra) { soltar(); T.ir('libro', Object.assign({ p: p, anio: T.estado().anio }, extra || {})); }
/** Vuelve a pintar la misma pantalla sin perder la altura a la que estaba. */
function repintar(S) { var y = raiz.scrollY; T.ir('libro', S); raiz.scrollTo(0, y); }
function nombreC(id) { return (L.cat[id] || {}).n || 'Saldo anterior'; }
/** Nombre del concepto con lo que va entre paréntesis en pequeño, para que quepa en la rejilla. */
function etq(id) { var n = nombreC(id), i = n.indexOf(' ('); return i > 0 ? esc(n.slice(0, i)) + '<small>' + esc(n.slice(i + 2).replace(/\)$/, '')) + '</small>' : esc(n); }
/** Función con la que firma quien ha entrado: 'pas' (pastor) o 'rec' (recaudador local). */
function rolMio() { return N.rolDe(T.usuario().c.rol); }
function ctxN() { return { lib: L.lib, quien: T.usuario().nombre || '', ahora: local().slice(0, 16), cat: L.cat, id: T.util.idTemp }; }
function campoFecha(id, valor) { return '<input class="in" id="' + id + '" type="date" value="' + esc(valor) + '" min="' + L.anio + '-01-01" max="' + fmax() + '">'; }
/** A dónde va en la nacional lo local que no pasa por la caja: a uno de los fondos de la congregación o, si es un cruce, a un aporte. */
function esAporte(c) { return N.esDestino(c.id, L.cat) && !N.DESTINOS[c.id]; }
function destinos(dato, sel) {
  var cruce = !N.DESTINOS[sel] && N.esDestino(sel, L.cat);
  return '<div class="fchips" role="group" aria-label="Fondo de la congregación en la nacional">' + Object.keys(N.DESTINOS).map(function (k) { return '<button type="button" class="fchip" data-' + dato + '="' + k + '" aria-pressed="' + (sel === k) + '">' + N.DESTINOS[k] + '</button>'; }).join('') + '</div>' +
    '<select class="in lb-sel lb-cruce" id="' + dato + 'x" aria-label="Otro destino: un aporte"><option value="">Otro destino: un aporte (cruce)…</option>' + opciones(esAporte, cruce ? sel : '') + '</select>' +
    (cruce ? '<p class="lb-avisos" style="margin:0">Cruce: se declara a la nacional como «' + esc(nombreC(sel)) + '». Si en la caja había efectivo recogido para ese aporte, pasa a ser fondo local.</p>' : '');
}
/** Conecta los botones y el desplegable de destinos(): avisa con el destino elegido. */
function alElegirDestino(dato, elegir) {
  $$('[data-' + dato + ']').forEach(function (b) { b.onclick = function () { elegir(b.dataset[dato]); }; });
  if ($('#' + dato + 'x')) $('#' + dato + 'x').onchange = function () { if (this.value) elegir(this.value); };
}
function seg(dato, sel, pares) { return '<div class="lb-seg" role="group">' + pares.map(function (x) { return '<button type="button" data-' + dato + '="' + x[0] + '" aria-pressed="' + (sel === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>'; }

function disponible(c, demo) { return !!c && (demo || PILOTO.indexOf(c.cod) >= 0 || /[?&]libro(=|&|$)/.test(location.search)); }

// ── Elegir entre Envíos y Libro ─────────────────────────────────
function portal() {
  var U = T.usuario(), c = U.c;
  $('#app').innerHTML = '<div class="hola"><p class="gsm">Dios te bendiga, ' + esc(cap(String(U.nombre || '').split(' ')[0].toLowerCase())) + '.</p><h1>' + esc(c.nombre) + '</h1>' +
    '<div class="chips"><span class="chip">' + esc(c.cod) + '</span><span class="chip">Distrito ' + esc(c.dist) + '</span><span class="chip">' + esc(c.rol || 'Pastor') + '</span></div></div>' +
    '<h2>¿Qué vas a hacer?</h2><div class="metodos">' +
    '<button class="opt lb-opt" data-ir="envios">' + IC.envios + '<div><b>Envíos al fondo nacional</b><span>Declarar un ingreso de cajero, TPV o Bizum</span></div></button>' +
    '<button class="opt lb-opt" data-ir="libro">' + IC.libro + '<div><b>Libro diario</b><span>Ofrendas, gastos, diezmos y caja de la congregación</span></div></button></div>';
  $$('[data-ir]').forEach(function (b) { b.onclick = function () { T.modo(b.dataset.ir); T.ir(b.dataset.ir === 'libro' ? 'libro' : 'inicio'); }; });
}

// ── Entrada al libro ────────────────────────────────────────────
function pintar() {
  var c = T.usuario().c, hoyA = +hoyISO().slice(0, 4), anio = +T.estado().anio || hoyA, lib = c.cod + '-' + anio;
  if (L && L.lib === lib) return (PAG[T.estado().p] || PAG.inicio)(T.estado());
  $('#app').innerHTML = '<p class="nota">Abriendo el libro…</p>';
  if (abriendo === lib) return;
  abriendo = lib;
  // Junto al libro pedido se mira el del otro año (el anterior, o el actual si se está viendo uno pasado), para enlazarlos.
  var otroA = anio === hoyA ? hoyA - 1 : hoyA;
  Promise.all(T.demo ? [D.demo(lib, anio, hoyISO()), null] : [D.abrir(lib), D.abrir(c.cod + '-' + otroA)]).then(function (x) {
    var a = x[0], o = x[1];
    // Año nuevo: el libro hereda del anterior los conceptos propios, el presupuesto y las costumbres (vías, conceptos habituales).
    var hereda = o && a.nueva && !a.mov.length && o.mov.length && anio === hoyA;
    return (hereda ? D.guardarMeta(lib, JSON.parse(JSON.stringify(o.meta))) : Promise.resolve()).then(function () {
      L = a; L.anio = anio; L.cat = N.catalogo(L.meta.conceptos);
      L.otro = o && (o.mov.length || anio !== hoyA) ? { anio: otroA, n: o.mov.length, caja: N.saldos(o.mov, N.catalogo(o.meta.conceptos)).caja } : null;
    });
  }).then(function () { abriendo = ''; if (T.estado().v === 'libro') pintar(); }, function () {
    abriendo = ''; if (T.estado().v === 'libro') $('#app').innerHTML = '<p class="err">No se pudo abrir el libro en este dispositivo. Recarga la página.</p>';
  });
}
function cab(titulo, dentro) {
  var c = T.usuario().c;
  return '<div class="volver"><button id="lvol" aria-label="' + (dentro ? 'Volver al libro' : 'Volver a elegir') + '">‹</button><div><h1>' + esc(titulo) + '</h1><p class="nota" style="margin:0">' + esc(c.nombre) + ' · ' + esc(c.cod) + ' · ' + L.anio + '</p></div></div>';
}
function conectarCab(dentro) { $('#lvol').onclick = dentro ? function () { ir('inicio'); } : function () { T.modo(null); T.ir('portal'); }; }
function fila(m) {
  var sal = m.cl === 'sal' || m.cl === 'entg', anu = m.est === 'anu', c = L.cat[m.c];
  var det = [fechaCorta(m.f), m.cl === 'ent' && m.cta === 'nac' && c && c.dest === 'local' ? '→ ' + N.nombreDestino(m.dn, L.cat) : '',
    m.t || (m.cl === 'entg' ? (c && c.dest === 'dis' ? 'Al distrito' : 'A la nacional') : ''), m.d].filter(Boolean).join(' · ');
  return '<button class="envio lb-fila' + (anu ? ' lb-anu' : '') + '" data-ap="' + esc(m.id) + '"><span class="mi ' + m.via + '" aria-hidden="true">' + MI[m.via] + '</span>' +
    '<span class="tx"><b>' + esc(nombreC(m.c)) + ((m.adj || []).length ? ' <i class="lb-clip" title="Con justificante">' + IC.clip + '</i>' : '') + '</b><small>' + esc(det) + '</small></span>' +
    '<span class="im"><b>' + eur(sal ? -m.imp : m.imp, true) + '</b>' + (anu ? '<span class="pill p-in">Anulado</span>' : m.cl === 'sal' ? '<span class="pill p-re">Gasto</span>' : m.cl === 'entg' ? '<span class="pill p-fp">Entrega</span>' : m.cta === 'nac' ? '<span class="pill p-ok">En la nacional</span>' : '') + '</span></button>';
}
function conectarFilas() { $$('[data-ap]').forEach(function (b) { b.onclick = function () { detalle(b.dataset.ap); }; }); }
function opciones(filtro, sel) {
  var porG = {};
  Object.keys(L.cat).forEach(function (k) { var c = L.cat[k]; if (filtro(c)) (porG[c.g] = porG[c.g] || []).push(c); });
  return Object.keys(N.GRUPOS).filter(function (g) { return porG[g]; }).map(function (g) {
    return '<optgroup label="' + esc(N.GRUPOS[g]) + '">' + porG[g].map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === sel ? ' selected' : '') + '>' + esc(c.n) + '</option>'; }).join('') + '</optgroup>';
  }).join('');
}

// ── Revisar y guardar ───────────────────────────────────────────
function revisar(lista) {
  var E = [], A = [], ctx = { anio: L.anio, hoy: hoyISO(), cat: L.cat, mov: L.mov, cierres: L.cier };
  lista.forEach(function (m) {
    var r = N.validar(m, ctx);
    r.errores.forEach(function (e) { if (E.indexOf(e) < 0) E.push(e); });
    r.avisos.forEach(function (a) { if (A.indexOf(a) < 0) A.push(a); });
  });
  if (!E.length) {
    var ids = {}; lista.forEach(function (m) { ids[m.id] = 1; });
    var antes = N.saldos(L.mov, L.cat).caja, despues = N.saldos(L.mov.filter(function (m) { return !ids[m.id]; }).concat(lista), L.cat).caja;
    if (despues < 0 && despues < antes) A.push('Con esto la caja quedaría en negativo (' + eur(despues) + '). Comprueba el importe o el saldo anterior.');
  }
  return { errores: E, avisos: A };
}
/** Señala los importes que no se entienden (letras, más de dos decimales…) y dice cuántos hay. */
function importesMalos(form) {
  var n = 0;
  Array.prototype.forEach.call(form.querySelectorAll('input[inputmode=decimal]'), function (i) {
    var v = i.value.trim(), mal = !!v && !(N.centimos(v) > 0) && !/^0*([.,]0*)?$/.test(v);
    if (mal) { i.setAttribute('aria-invalid', 'true'); n++; } else i.removeAttribute('aria-invalid');
  });
  return n;
}
/** Revisa y guarda apuntes. Con avisos, pide una segunda pulsación. `previo` se hace justo antes de guardar (los archivos de los justificantes). */
function intentar(form, btn, caja, lista, hecho, previo) {
  var pinta = function (cls, t) { caja.className = cls; caja.textContent = t; };
  if (importesMalos(form)) { btn.dataset.ok = ''; return pinta('err', 'Hay un importe que no se entiende. Escríbelo con dos decimales como mucho, por ejemplo 125,50.'); }
  if (!lista.length) return pinta('err', 'Escribe al menos un importe.');
  var r = revisar(lista);
  if (r.errores.length) { btn.dataset.ok = ''; return pinta('err', r.errores.join(' ')); }
  if (r.avisos.length && btn.dataset.ok !== '1') { btn.dataset.ok = '1'; btn.dataset.t0 = btn.textContent; btn.textContent = 'Guardar de todos modos'; return pinta('lb-avisos', r.avisos.join(' ')); }
  btn.disabled = true;
  (previo ? previo() : Promise.resolve()).then(function () { return D.guardarApuntes(L.lib, lista); }).then(hecho, function (e) { btn.disabled = false; pinta('err', e.message); });
}
/** El botón guarda con un clic. Intro pasa al importe siguiente en las rejillas y guarda en los demás campos.
 *  No se usa el envío del formulario: dentro de un marco aislado (una vista previa, por ejemplo) el navegador lo bloquea. */
function alGuardar(form, btn, guardar) {
  btn.type = 'button'; btn.onclick = guardar;
  form.onsubmit = function (e) { e.preventDefault(); };
  form.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || e.target.tagName !== 'INPUT' || e.target.type === 'file') return;
    e.preventDefault();
    if (!e.target.closest('.lb-grid')) return guardar();
    var campos = Array.prototype.slice.call(form.querySelectorAll('.lb-grid input'));
    (campos[campos.indexOf(e.target) + 1] || btn).focus();
  });
}
/** Si se cambia algo después de un aviso, hay que volver a revisar. */
function alCambiar(form, btn, caja) {
  form.addEventListener('input', function () {
    if (btn.dataset.ok === '1') { btn.dataset.ok = ''; btn.textContent = btn.dataset.t0; caja.className = 'err'; caja.textContent = ''; }
  });
}
function hoja(html, alCerrar) {
  var v = document.createElement('div'); v.className = 'velo';
  v.innerHTML = '<div class="hoja" role="dialog" aria-modal="true"><div class="asa"></div>' + html + '</div>';
  document.body.appendChild(v);
  // Con dos hojas abiertas (la ficha y la foto de un justificante), Escape cierra solo la de arriba.
  var tecla = function (e) { var todas = document.querySelectorAll('.velo'); if (e.key === 'Escape' && todas[todas.length - 1] === v) cerrar(); };
  function cerrar() { if (!v.parentNode) return; v.remove(); document.removeEventListener('keydown', tecla); if (alCerrar) alCerrar(); }
  v.addEventListener('click', function (e) { if (e.target === v) cerrar(); });
  document.addEventListener('keydown', tecla);
  return { el: v.firstChild, cerrar: cerrar };
}
function conceptoNuevo(nat, vale, hecho) {
  var h = hoja('<h2 class="lb-h">Concepto nuevo</h2><p class="nota">Un concepto propio de tu congregación, ' + (nat === 'S' ? 'para gastos.' : 'para entradas locales.') + '</p>' +
    '<label class="lbl" for="cnn">Nombre</label><input class="in" id="cnn" maxlength="60" autocomplete="off"><p class="err" id="cne" role="alert"></p><button class="btn pri full" id="cnb" style="margin-top:12px">Añadir</button>');
  var q = function (s) { return h.el.querySelector(s); };
  q('#cnn').focus();
  q('#cnb').onclick = function () {
    try {
      var c = N.conceptoLocal(q('#cnn').value, nat, L.meta.conceptos);
      if (!vale(c)) throw new Error('Ya hay un concepto con ese nombre y no sirve aquí. Ponle otro nombre.');
      if (!c.local || L.cat[c.id]) { h.cerrar(); return hecho(c); }   // ya existía uno con ese nombre
      D.guardarMeta(L.lib, Object.assign({}, L.meta, { conceptos: L.meta.conceptos.concat([c]) })).then(function () { L.cat = N.catalogo(L.meta.conceptos); h.cerrar(); hecho(c); });
    } catch (e) { q('#cne').textContent = e.message; }
  };
}
/** Imprime un contenido aparte de la pantalla (recibos, arqueo, informes): la hoja de estilos esconde todo lo demás al imprimir. */
function imprimir(html) {
  var z = document.getElementById('lb-imp'); if (z) z.remove();
  z = document.createElement('div'); z.id = 'lb-imp'; z.innerHTML = html; document.body.appendChild(z);
  var hecho = false, fin = function () { hecho = true; z.remove(); raiz.removeEventListener('afterprint', fin); };
  raiz.addEventListener('afterprint', fin);
  try { raiz.print(); } catch (e) { fin(); toast('Este navegador no deja imprimir desde aquí.'); }
  // Dentro de un marco (una vista previa) el navegador puede ignorar la orden sin avisar.
  if (enMarco()) setTimeout(function () { if (!hecho) { fin(); toast('Desde una vista previa no se puede imprimir; en la web, sí.'); } }, 900);
}
function enMarco() { try { return raiz.top !== raiz; } catch (e) { return true; } }
/** Descarga un archivo hecho en el dispositivo. */
function bajar(nombre, partes, tipo) {
  var a = document.createElement('a'), u = URL.createObjectURL(new Blob(partes, { type: tipo }));
  a.href = u; a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(u); }, 5000);
  if (enMarco()) toast('Si la descarga no empieza, es por la vista previa: en la web funciona.');
}
function bajarExcel() {
  var c = T.usuario().c;
  bajar('Libro contable ' + c.cod + ' ' + L.anio + '.xlsx', [raiz.LibroExcel.libro({ lib: L.lib, anio: L.anio, congregacion: c.nombre, cod: c.cod, mov: L.mov, diez: L.diez, arq: L.arq, cier: L.cier, meta: L.meta, cat: L.cat, hoy: hoyISO() }, N)],
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}

// ── Archivos de los justificantes ───────────────────────────────
var MAX_ARCHIVO = 6 * 1048576, urls = [];
function urlDe(tipo, datos) { var u = URL.createObjectURL(new Blob([datos], { type: tipo || '' })); urls.push(u); return u; }
function soltar() { urls.forEach(function (u) { URL.revokeObjectURL(u); }); urls = []; }
function leerBuffer(blob) { return new Promise(function (ok, mal) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = function () { mal(new Error('No se pudo leer el archivo.')); }; r.readAsArrayBuffer(blob); }); }
/** Reduce una foto a 1.600 px de lado mayor, en JPEG: el tique se lee igual y ocupa mucho menos en el dispositivo. */
function reducir(file) {
  return new Promise(function (ok) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return ok(file);
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      var k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
      if (k === 1 && file.size < 400000) { URL.revokeObjectURL(url); return ok(file); }
      var c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      c.toBlob(function (b) { ok(b || file); }, 'image/jpeg', .8);
    };
    img.onerror = function () { URL.revokeObjectURL(url); ok(file); };
    img.src = url;
  });
}
/** Prepara los archivos elegidos: [{ id, n (nombre), t (tipo), b (bytes), datos }]. */
function prepararArchivos(lista) {
  return Promise.all(Array.prototype.map.call(lista, function (f) {
    if (!/^image\/|^application\/pdf$/.test(f.type)) return Promise.reject(new Error('Solo se admiten fotos y PDF.'));
    return reducir(f).then(function (b) {
      if (b.size > MAX_ARCHIVO) throw new Error('«' + f.name + '» pesa demasiado: el máximo son 6 MB.');
      return leerBuffer(b).then(function (datos) {
        return { id: T.util.idTemp(), n: b !== f ? String(f.name || 'foto').replace(/\.\w+$/, '') + '.jpg' : (f.name || 'justificante'), t: b.type || f.type, b: datos.byteLength, datos: datos };
      });
    });
  }));
}
function botonArchivo(id, texto) { return '<label class="btn sm lb-file">' + IC.clip + '<span>' + texto + '</span><input type="file" id="' + id + '" accept="image/*,application/pdf" multiple></label>'; }
function miniatura(a, url) { return /^image\//.test(a.t) && url ? '<img src="' + url + '" alt="">' : '<i>' + (/pdf/.test(a.t) ? 'PDF' : IC.clip) + '</i>'; }
function verArchivo(a, datos) {
  if (!/^image\//.test(a.t)) return bajar(a.n, [datos], a.t);
  var h = hoja('<h2 class="lb-h">' + esc(a.n) + '</h2><img class="lb-foto" src="' + urlDe(a.t, datos) + '" alt="Justificante"><button class="btn full" id="vbaja" style="margin-top:12px">Descargar</button>');
  h.el.querySelector('#vbaja').onclick = function () { bajar(a.n, [datos], a.t); };
}

// ── Firmas dibujadas ────────────────────────────────────────────
function trazoDe(id) { return id ? L.traz.filter(function (x) { return x.id === id; })[0] || null : null; }
/** Pinta un trazo guardado. Solo admite lo que escribe el recuadro de firmar: M, L, cifras, puntos y espacios. */
function dibujo(d) { return '<svg class="lb-trazo" viewBox="0 0 300 120" aria-hidden="true"><path d="' + String(d || '').replace(/[^ML0-9. ]/g, '') + '" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
/** Recuadro para firmar con el dedo o con el lápiz. Solo vale en pantallas táctiles: el ratón no firma.
 *  El trazo se guarda como líneas en una caja de 300 × 120: pesa poco y se imprime nítido a cualquier tamaño.
 *  Devuelve { vacia(), trazo() }. `alEmpezar` avisa cuando se empieza a dibujar. */
function firmaPad(caja, alEmpezar) {
  var tactil = (navigator.maxTouchPoints || 0) > 0;
  caja.innerHTML = '<div class="lb-lienzo"><canvas class="lb-pad' + (tactil ? '' : ' lb-sintacto') + '" width="600" height="240" aria-label="Recuadro para firmar"></canvas>' + (tactil ? '<button type="button" class="lnk lb-borra">Borrar</button>' : '') +
    '</div><p class="lb-padnota" role="status">' + (tactil ? '' : 'Para firmar hace falta una pantalla táctil: un móvil, una tableta o un ordenador táctil.') + '</p>';
  var cv = caja.querySelector('canvas'), cx = cv.getContext('2d'), lineas = [], actual = null, nota = caja.querySelector('.lb-padnota');
  var punto = function (e) { var r = cv.getBoundingClientRect(); return [Math.round((e.clientX - r.left) * 3000 / r.width) / 10, Math.round((e.clientY - r.top) * 1200 / r.height) / 10]; };
  var pinta = function () {
    cx.clearRect(0, 0, 600, 240); cx.lineWidth = 4.6; cx.lineCap = cx.lineJoin = 'round'; cx.strokeStyle = getComputedStyle(cv).color;
    lineas.forEach(function (l) { cx.beginPath(); cx.moveTo(l[0][0] * 2, l[0][1] * 2); l.forEach(function (p) { cx.lineTo(p[0] * 2, p[1] * 2); }); cx.stroke(); });
  };
  cv.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    if (e.pointerType !== 'touch' && e.pointerType !== 'pen') { if (tactil) nota.textContent = 'Con el ratón no se firma: usa el dedo o el lápiz.'; return; }
    nota.textContent = '';
    try { cv.setPointerCapture(e.pointerId); } catch (x) { }
    actual = [punto(e)]; lineas.push(actual); pinta(); if (alEmpezar) alEmpezar();
  });
  cv.addEventListener('pointermove', function (e) {
    if (!actual) return;
    var p = punto(e), u = actual[actual.length - 1];
    if (Math.abs(p[0] - u[0]) + Math.abs(p[1] - u[1]) >= 1.5) { actual.push(p); pinta(); }
  });
  var suelta = function () { actual = null; };
  cv.addEventListener('pointerup', suelta); cv.addEventListener('pointercancel', suelta);
  // En pantalla táctil, el toque es solo para firmar: así el navegador no lo toma por un desplazamiento, ni un trazo rápido por un
  // «lanzamiento» que le haría ignorar el toque siguiente (el del botón de firmar).
  ['touchstart', 'touchmove'].forEach(function (t) { cv.addEventListener(t, function (e) { e.preventDefault(); }, { passive: false }); });
  if (tactil) caja.querySelector('.lb-borra').onclick = function () { lineas = []; pinta(); };
  var largo = function () { var t = 0; lineas.forEach(function (l) { for (var i = 1; i < l.length; i++) t += Math.abs(l[i][0] - l[i - 1][0]) + Math.abs(l[i][1] - l[i - 1][1]); }); return t; };
  return {
    vacia: function () { return largo() < 30; },   // un toque suelto no es una firma
    trazo: function () { return lineas.filter(function (l) { return l.length > 1; }).map(function (l) { return 'M' + l.map(function (p) { return p[0] + ' ' + p[1]; }).join('L'); }).join(''); }
  };
}
/** Hoja para firmar uno o varios apuntes. Cada función dibuja su firma: la de quien ha entrado y, si está presente, la otra. */
function hojaFirmar(lista, hecho) {
  lista = N.vigentes(lista);
  var mio = rolMio(), U = T.usuario(), t = N.totales(lista), nombres = L.meta.nombres || {};
  var roles = [mio, mio === 'rec' ? 'pas' : 'rec'].filter(function (r) { return N.sinFirma(lista, r).length; });
  if (!roles.length) return toast('Ya está firmado por los dos.');
  var h = hoja('<h2 class="lb-h">' + (lista.length === 1 ? 'Firmar el apunte n.º ' + (lista[0].n || '') : 'Firmar ' + lista.length + ' apuntes') + '</h2>' +
    '<p class="nota">' + (lista.length === 1 ? esc(nombreC(lista[0].c)) + ' · ' + eur(lista[0].imp) : 'Entradas ' + eur(t.ent) + ' · gastos y entregas ' + eur(t.sal)) + '. Firma con el dedo o con el lápiz. Si después se corrige un apunte, habrá que firmarlo otra vez.</p>' +
    roles.map(function (r) {
      return '<div class="lb-firmante" data-rol="' + r + '"><label class="lbl" for="fn' + r + '">' + N.ROLES[r] + (r === mio ? '' : ', si está presente') + '</label>' +
        '<input class="in" id="fn' + r + '" maxlength="80" autocomplete="off" placeholder="Nombre de quien firma" value="' + esc(r === mio ? (U.nombre || '') : (nombres[r] || '')) + '"' + (r === mio ? ' readonly' : '') + '><div class="lb-padcaja"></div></div>';
    }).join('') + '<p class="err" id="ferr" role="alert"></p><div class="lb-acc"><button class="btn" id="fno">Cancelar</button><button class="btn pri" id="fsi">Firmar</button></div>');
  var q = function (x) { return h.el.querySelector(x); }, pads = {};
  roles.forEach(function (r) { pads[r] = firmaPad(q('[data-rol=' + r + '] .lb-padcaja'), function () { q('#ferr').textContent = ''; }); });
  q('#fno').onclick = h.cerrar;
  q('#fsi').onclick = function () {
    var ahora = local().slice(0, 16), firmas = [], err = q('#ferr'), i, r, nombre;
    for (i = 0; i < roles.length; i++) {
      r = roles[i]; if (pads[r].vacia()) continue;
      nombre = q('#fn' + r).value.trim();
      if (!nombre) return (err.textContent = 'Escribe el nombre de quien firma como ' + N.ROLES[r].toLowerCase() + '.');
      firmas.push({ id: T.util.idTemp(), lib: L.lib, rol: r, por: nombre.slice(0, 80), en: ahora, d: pads[r].trazo() });
    }
    if (!firmas.length) return (err.textContent = 'Dibuja la firma en el recuadro.');
    q('#fsi').disabled = true;
    var nuevos = lista.map(function (m) { firmas.forEach(function (f) { m = N.firmar(m, f.rol, f.por, ahora, f.id); }); return m; }).filter(function (m, k) { return m !== lista[k]; });
    var otra = firmas.filter(function (f) { return f.rol !== mio; })[0], recuerda = {};
    if (otra) recuerda[otra.rol] = otra.por;
    D.guardarTrazos(L.lib, firmas).then(function () { return D.guardarApuntes(L.lib, nuevos); })
      .then(function () { return otra ? D.guardarMeta(L.lib, Object.assign({}, L.meta, { nombres: Object.assign({}, nombres, recuerda) })) : null; })
      .then(function () { h.cerrar(); toast(plural(nuevos.length, 'apunte firmado', 'apuntes firmados') + (firmas.length > 1 ? ' por los dos' : '')); hecho(); }, function (e) { q('#fsi').disabled = false; err.textContent = e.message; });
  };
}

// ── Recibo de un movimiento ─────────────────────────────────────
function recibo(m) {
  var c = T.usuario().c, sal = m.cl === 'sal' || m.cl === 'entg', con = L.cat[m.c];
  var dd = function (k, v) { return v ? '<div><dt>' + k + '</dt><dd>' + esc(v) + '</dd></div>' : ''; };
  var firma = function (titulo, rol) {
    var f = rol && N.firmado(m, rol) ? m.fir[rol] : null, tz = f ? trazoDe(f.t) : null;
    return '<div>' + (tz ? dibujo(tz.d) : '<u></u>') + '<i></i><b>' + titulo + '</b><span>' + (f ? esc(f.por) + ' · ' + cuando(f.en) : '&nbsp;') + '</span></div>';
  };
  return '<section class="lb-recibo"><header><div><b>IGLESIA PENTECOSTAL UNIDA EN EUROPA</b><span>Congregación de ' + esc(c.nombre) + ' · ' + esc(c.cod) + '</span></div>' +
    '<div class="num"><span>Recibo n.º</span><b>' + (m.n || '—') + '</b><span>' + L.anio + '</span></div></header>' +
    '<p class="total"><span>' + (sal ? 'Salida −' : 'Entrada +') + '</span><b>' + eur(m.imp) + '</b></p><dl>' +
    dd('Fecha', cap(fechaLarga(m.f)) + ' de ' + m.f.slice(0, 4)) + dd(sal ? 'Recibe' : 'Entrega', m.t) + dd('Cuenta', m.cta === 'nac' ? 'Nacional' : 'Local') + dd('Método', METODO[m.via]) +
    dd('Tipo de movimiento', cap(N.tipoExcel(m, L.cat).toLowerCase())) + dd('Concepto', nombreC(m.c)) + dd('Descripción', m.d) +
    dd('Destino en la nacional', m.cta === 'nac' && con && con.dest === 'local' ? N.nombreDestino(m.dn, L.cat) : '') + '</dl>' +
    '<div class="firmas">' + firma('Recaudador local', 'rec') + firma('Pastor', 'pas') + firma(sal ? 'Recibí' : 'Entregué') + '</div></section>';
}

var PAG = {};

// ── Inicio del libro ────────────────────────────────────────────
PAG.inicio = function () {
  var s = N.saldos(L.mov, L.cat), mes = +fmax().slice(5, 7), R = N.resumenMeses(L.mov, L.anio), r = R[mes - 1];
  var vig = N.vigentes(L.mov), vac = !L.mov.length, ult = N.ordenar(vig).slice(0, 5), o = L.otro, pasado = L.anio !== +hoyISO().slice(0, 4);
  var conApe = vig.some(function (m) { return m.cl === 'ape'; }), sigue = !pasado && o && o.n > 0, rol = rolMio(), porFirmar = N.sinFirma(L.mov, rol).length;
  var pend = Object.keys(s.porEntregar).sort(function (a, b) { return s.porEntregar[b] - s.porEntregar[a]; });
  var nac = Object.keys(N.DESTINOS).filter(function (k) { return s.nacional[k] > 0; }), mxN = Math.max.apply(null, nac.map(function (k) { return s.nacional[k]; }).concat([1]));
  var m6 = [5, 4, 3, 2, 1, 0].map(function (k) { return mes - 1 - k; }).filter(function (i) { return i >= 0; }), mx = Math.max.apply(null, m6.map(function (i) { return R[i].ent; }).concat([1]));
  var ficha = function (id, ico, t, sub) { return '<button class="card lb-tile2" id="' + id + '">' + ico + '<span><b>' + t + '</b><small>' + sub + '</small></span></button>'; };
  var ua = L.arq.length ? L.arq.slice().sort(function (a, b) { return a.en < b.en ? 1 : -1; })[0] : null;
  // El balance que toca: el mes terminado más antiguo que esté por asentar; si no hay ninguno, el último asentado.
  var cola = N.sinAsentar(L.mov, L.cier, L.anio, pasado ? 13 : mes), hasta = N.cerradoHasta(L.cier, L.anio), mb = cola[0] || (hasta ? +hasta.slice(5, 7) : 0);
  var cb = mb && !cola.length ? N.cierreDe(L.cier, L.anio, mb) : null, pb = cola.length ? N.pendienteDe(L.cier, L.anio, mb) : null;
  if (pb && !N.mismoBalance(pb.bal, N.balanceMes(L.mov, L.cat, L.anio, mb, L.diez))) pb = null;   // las cifras cambiaron: esa firma ya no vale
  var falta = pb ? (pb.fir.rec ? 'pas' : 'rec') : '';
  $('#app').innerHTML = cab('Libro diario') +
    (pasado ? '<p class="lb-aviso">Estás en el libro de ' + L.anio + '. <button class="lnk" id="lotro">Volver al de ' + o.anio + '</button></p>' : '') +
    (L.demo ? '' : '<p class="lb-aviso"><b>Versión de prueba.</b> Lo que apuntes se guarda solo en este dispositivo' + (L.persistente ? '.' : ' y se pierde al cerrar la página.') + '</p>') +
    (vac ? '<section class="card"><h2>Empieza por el efectivo que hay en la caja</h2><p class="nota">' +
      (sigue ? 'El libro de ' + o.anio + ' cerró con <b>' + eur(o.caja) + '</b> en la caja. Compruébalo con el efectivo que hay y anótalo como saldo anterior de ' + L.anio + '.'
        : 'Es el saldo con el que arranca el libro de ' + L.anio + '. Después podrás apuntar cultos, gastos y entregas.') +
      '</p><button class="btn pri full" id="lape">Anotar el saldo anterior</button></section>' : '') +
    '<section class="card"><div class="lb-entre"><h2>Efectivo en caja</h2>' + (!vac && !conApe ? '<button class="lnk" id="lape">Anotar el saldo anterior</button>' : '') + '</div>' +
    '<div class="cifra' + (s.caja < 0 ? ' lb-neg' : '') + '">' + eur(s.caja) + '</div>' +
    '<div class="lb-dos"><div class="' + (s.fondoLocal < 0 ? 'neg' : '') + '"><b>' + eur(s.fondoLocal) + '</b><span>Fondo local</span></div><div><b>' + eur(s.pendiente) + '</b><span>Pendiente de entregar</span></div></div>' +
    (pend.length ? '<p class="nota lb-pend">Por entregar: ' + pend.slice(0, 4).map(function (k) { return esc(nombreC(k)) + ' ' + eur(s.porEntregar[k]); }).join(' · ') + (pend.length > 4 ? ' · y ' + (pend.length - 4) + ' más' : '') + '</p>' : '') +
    (s.fondoLocal < 0 ? '<p class="lb-avisos">Lo pendiente de entregar supera al efectivo de la caja. Revisa los apuntes o el saldo anterior.</p>' : '') + '</section>' +
    '<button class="cta" id="lculto"><span class="ico">' + IC.mas + '</span><span><b>Registrar un culto</b><span>Ofrendas en efectivo, TPV o Bizum</span></span><span class="fl" aria-hidden="true">›</span></button>' +
    '<div class="lb-acc3"><button class="card lb-tile" id="lentrada">' + IC.entrada + '<span>Otra entrada</span></button><button class="card lb-tile" id="lgasto">' + IC.gasto + '<span>Gasto o compra</span></button><button class="card lb-tile" id="lentrega">' + IC.entrega + '<span>Entrega</span></button></div>' +
    (porFirmar ? '<section class="card lb-entre lb-porfirmar"><div><h2>' + plural(porFirmar, 'apunte sin tu firma', 'apuntes sin tu firma') + '</h2><p class="nota">Firmas como ' + N.ROLES[rol].toLowerCase() + '.</p></div><button class="btn sm pri" id="lfirmar">Revisar</button></section>' : '') +
    (vac ? '' : '<button class="card lb-tile2 lb-ancha' + (cola.length ? ' lb-falta' : '') + '" id="lbalance">' + IC.balance + '<span><b>' + (mb ? 'Balance de ' + MESES[mb - 1] : 'Balance del mes') + '</b><small>' +
      (cb ? 'Asentado el ' + fechaCorta(cb.en.slice(0, 10)) + ', con las dos firmas'
        : pb ? 'Firmado por ' + esc(pb.fir[falta === 'pas' ? 'rec' : 'pas'].por) + '. Falta la firma del ' + N.ROLES[falta].toLowerCase()
        : cola.length ? 'Por asentar: hacen falta las dos firmas' + (cola.length > 1 ? '. Hay ' + cola.length + ' meses por asentar' : '') : 'Se asienta al terminar el mes, con las dos firmas') + '</small></span></button>') +
    '<div class="lb-acc4">' + ficha('larqueo', IC.arqueo, 'Arqueo de caja', ua ? 'Último: ' + fechaCorta(ua.en.slice(0, 10)) : 'Contar billetes y monedas') + ficha('ldiezmos', IC.diezmo, 'Diezmos', '10 % y 90 %') +
    ficha('lpresu', IC.presu, 'Presupuesto', 'Previsto y real') + ficha('linformes', IC.informe, 'Informes', 'Gráficas y Excel') + '</div>' +
    (vac ? '' :
      '<section class="card mes"><div class="cab"><h2>' + cap(MESES[mes - 1]) + ' ' + L.anio + '</h2><button class="lnk" id="lvermes">Ver detalle</button></div>' +
      '<div class="lb-mes"><div><span>Entradas</span><b>' + eur(r.ent) + '</b></div><div><span>Gastos y compras</span><b>' + eur(r.sal) + '</b></div><div><span>Entregas</span><b>' + eur(r.entg) + '</b></div></div>' +
      '<div class="mini" role="img" aria-label="Entradas de los últimos meses">' + m6.map(function (i) { return '<div title="' + esc(cap(MESES[i]) + ': ' + eur(R[i].ent)) + '"><i class="' + (i === mes - 1 ? 'on' : '') + '" style="height:' + Math.max(4, Math.round(40 * R[i].ent / mx)) + 'px"></i><small>' + MES3[i] + '</small></div>'; }).join('') + '</div></section>' +
      (nac.length ? '<section class="card"><div class="shead"><h2>Aportado al fondo en la nacional en ' + L.anio + '</h2></div>' + nac.map(function (k) { return '<div class="hb"><span>' + N.DESTINOS[k] + '</span><b>' + eur(s.nacional[k]) + '</b><div class="t"><i style="width:' + Math.round(100 * s.nacional[k] / mxN) + '%"></i></div></div>'; }).join('') +
        '<p class="nota" style="margin:8px 0 0">Suma lo que entra por TPV, Bizum o transferencia para fines locales y lo que se ingresa de la caja. Los pagos que hace la nacional se verán más adelante.</p></section>' : '') +
      '<section class="card"><div class="shead"><h2>Últimos apuntes</h2></div>' + (ult.length ? ult.map(fila).join('') : '<p class="vacio">No hay apuntes en vigor.</p>') + '</section>' +
      '<button class="btn full" id="llibro">Ver el libro completo</button>') +
    (sigue ? '<button class="lnk lb-pie" id="lotro">Ver el libro de ' + o.anio + '</button>' : '') +
    (!L.demo && !vac ? '<button class="lnk lb-pie lb-gris" id="lvaciar">Vaciar este libro de prueba</button>' : '');
  conectarCab(false); conectarFilas();
  var en = function (id, f) { var b = $(id); if (b) b.onclick = f; };
  var todo = function (mesF, extra) { return { f: Object.assign({ mes: mesF, cta: '', cl: '', q: '', anulados: false, firma: false, tique: false, lim: 80 }, extra || {}) }; };
  en('#lape', function () { ir('apertura', { pre: vac && sigue ? o.caja : 0 }); });
  en('#lculto', function () { ir('culto'); });
  en('#lentrada', function () { ir('entrada'); });
  en('#lgasto', function () { ir('gasto'); });
  en('#lentrega', function () { ir('entrega'); });
  en('#lfirmar', function () { ir('lista', todo(0, { firma: true })); });
  en('#lbalance', function () { ir('balance', mb ? { mes: mb } : {}); });   // se abre en el mes que anuncia el botón
  en('#larqueo', function () { ir('arqueo'); });
  en('#ldiezmos', function () { ir('diezmos'); });
  en('#lpresu', function () { ir('presupuesto'); });
  en('#linformes', function () { ir('informes'); });
  en('#llibro', function () { ir('lista', todo(0)); });
  en('#lvermes', function () { ir('lista', todo(mes)); });
  en('#lotro', function () { soltar(); T.ir('libro', { p: 'inicio', anio: o.anio }); });
  en('#lvaciar', vaciarLibro);
};
function vaciarLibro() {
  var n = L.mov.length + L.diez.length + L.arq.length;
  var h = hoja('<h2 class="lb-h">Vaciar el libro de prueba</h2><p class="nota">Se borra de este dispositivo todo lo apuntado en el libro de ' + L.anio + ' de ' + esc(T.usuario().c.nombre) + ': ' + plural(L.mov.length, 'apunte', 'apuntes') + ', ' +
    plural(L.diez.length, 'diezmo', 'diezmos') + ', ' + plural(L.arq.length, 'arqueo', 'arqueos') + ', los justificantes, las firmas y los balances. No se puede deshacer. Si quieres conservarlo, descárgalo antes en Excel desde «Informes».</p><p class="err" id="verr" role="alert"></p>' +
    '<div class="lb-acc"><button class="btn" id="vno">Cancelar</button><button class="btn bad" id="vsi">Borrar todo (' + n + ')</button></div>');
  h.el.querySelector('#vno').onclick = h.cerrar;
  h.el.querySelector('#vsi').onclick = function () {
    this.disabled = true;
    D.vaciar(L.lib).then(function () { h.cerrar(); toast('Libro vaciado'); ir('inicio'); }, function (e) { h.el.querySelector('#verr').textContent = e.message; });
  };
}

// ── Saldo anterior ──────────────────────────────────────────────
PAG.apertura = function (S) {
  if (N.vigentes(L.mov).some(function (m) { return m.cl === 'ape'; })) return ir('inicio');
  $('#app').innerHTML = cab('Saldo anterior', true) + '<form class="card lb-form" id="af" novalidate><p class="nota" style="margin:0">El efectivo que había en la caja al empezar el libro de ' + L.anio + '.</p>' +
    '<div class="grid2"><div><label class="lbl" for="afe">Fecha</label>' + campoFecha('afe', L.anio + '-01-01') + '</div>' +
    '<div><label class="lbl" for="aim">Efectivo en caja</label><input class="in" id="aim" inputmode="decimal" placeholder="0,00" autocomplete="off" value="' + txt(S.pre || 0) + '"></div></div>' +
    '<p class="err" id="aerr" role="alert"></p><button class="btn pri full" id="ag">Guardar</button></form>';
  conectarCab(true); alCambiar($('#af'), $('#ag'), $('#aerr'));
  alGuardar($('#af'), $('#ag'), function () {
    var m = N.nuevoApunte({ id: T.util.idTemp(), n: N.siguienteNumero(L.mov), f: $('#afe').value, cl: 'ape', via: 'ef', imp: N.centimos($('#aim').value), d: 'Saldo anterior' }, ctxN());
    intentar($('#af'), $('#ag'), $('#aerr'), m.imp > 0 ? [m] : [], function () { toast('Saldo anterior guardado'); ir('inicio'); });
  });
};

// ── Registrar un culto ──────────────────────────────────────────
PAG.culto = function (S) {
  var d = S.d;
  if (!d) { d = S.d = { f: fmax(), vias: L.meta.vias.slice(), filas: L.meta.habituales.filter(function (c) { return L.cat[c]; }), imp: {}, regla: L.meta.regla, auto: true }; d.t = N.CULTO_DIA[N.diaSemana(d.f)]; }
  var vias = ['ef', 'tpv', 'biz'].filter(function (v) { return d.vias.indexOf(v) >= 0; });
  var resto = function (c) { return c.nat !== 'S' && d.filas.indexOf(c.id) < 0; };
  var hayResto = Object.keys(L.cat).some(function (k) { return resto(L.cat[k]); });
  $('#app').innerHTML = cab('Registrar un culto', true) + '<form id="cform" novalidate style="display:contents">' +
    '<section class="card"><div class="grid2"><div><label class="lbl" for="cf">Fecha</label>' + campoFecha('cf', d.f) + '</div>' +
    '<div><label class="lbl" for="ct">Culto o actividad</label><input class="in" id="ct" list="lcultos" maxlength="80" autocomplete="off" value="' + esc(d.t) + '"><datalist id="lcultos">' + N.CULTOS.map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist></div></div></section>' +
    '<section class="card"><div class="shead lb-entre"><h2>Lo recogido</h2><div class="fchips" role="group" aria-label="Vías que se usan">' + ['ef', 'tpv', 'biz'].map(function (v) { return '<button type="button" class="fchip" data-via="' + v + '" aria-pressed="' + (d.vias.indexOf(v) >= 0) + '">' + N.VIAS[v] + '</button>'; }).join('') + '</div></div>' +
    '<div class="lb-grid lb-n' + vias.length + '" style="--n:' + vias.length + '"><span class="h0"></span>' + vias.map(function (v) { return '<span class="h">' + N.VIAS[v] + '</span>'; }).join('') +
    d.filas.map(function (c) {
      return '<span class="c">' + etq(c) + '</span>' + vias.map(function (v) {
        return '<span class="lb-celda"><small aria-hidden="true">' + N.VIAS[v] + '</small><input class="in" inputmode="decimal" placeholder="0,00" autocomplete="off" data-imp="' + esc(c) + '|' + v + '" aria-label="' + esc(nombreC(c) + ', ' + N.VIAS[v]) + '" value="' + esc(d.imp[c + '|' + v] || '') + '"></span>';
      }).join('');
    }).join('') +
    '<b class="tl">Total</b>' + vias.map(function (v) { return '<b class="t" data-tot="' + v + '">0,00 €</b>'; }).join('') + '</div>' +
    (vias.length > 1 ? '<p class="lb-total"><span>Total del culto</span><b id="ctot">0,00 €</b></p>' : '') +
    '<div class="row" style="margin-top:12px">' + (hayResto ? '<select class="in lb-sel" id="cmas" aria-label="Añadir otro concepto"><option value="">+ Añadir otro concepto</option>' + opciones(resto) + '</select>' : '') + '<button type="button" class="lnk" id="cnuevo">Concepto nuevo</button></div></section>' +
    (vias.some(function (v) { return v !== 'ef'; }) ? '<section class="card lb-form"><div><h2>Lo local que entra por TPV o Bizum</h2><p class="nota" style="margin:4px 0 0">No pasa por la caja: llega a la cuenta nacional. Elige a dónde va lo que es local (ofrendas, protemplo, votos). Los aportes cobrados por TPV o Bizum (ofrenda misionera, socios misioneros, P.D.M.…) no lo necesitan: apúntalos en su fila y van directos, con su concepto.</p></div>' + destinos('regla', N.esDestino(d.regla, L.cat) ? d.regla : 'AL') + '</section>' : '') +
    '<p class="err" id="cerr" role="alert"></p><button class="btn pri full" id="cg">Guardar el culto</button></form>';
  conectarCab(true);
  var leer = function () { d.f = $('#cf').value; d.t = $('#ct').value.trim(); $$('[data-imp]').forEach(function (i) { d.imp[i.dataset.imp] = i.value; }); };
  var sumar = function () {
    var todo = 0;
    vias.forEach(function (v) { var s = 0; $$('[data-imp$="|' + v + '"]').forEach(function (i) { s += N.centimos(i.value); }); todo += s; $('[data-tot="' + v + '"]').textContent = eur(s); });
    if ($('#ctot')) $('#ctot').textContent = eur(todo);
  };
  sumar(); alCambiar($('#cform'), $('#cg'), $('#cerr'));
  $('#cform').addEventListener('input', sumar);
  $('#ct').oninput = function () { d.auto = false; };
  $('#cf').onchange = function () { if (d.auto && N.esFecha(this.value)) $('#ct').value = N.CULTO_DIA[N.diaSemana(this.value)]; };   // el nombre sigue al día mientras no se escriba otro
  $$('[data-via]').forEach(function (b) { b.onclick = function () { leer(); var v = b.dataset.via, i = d.vias.indexOf(v); if (i < 0) d.vias.push(v); else if (d.vias.length > 1) d.vias.splice(i, 1); repintar(S); }; });
  alElegirDestino('regla', function (v) { leer(); d.regla = v; repintar(S); });
  var anadir = function (id) { if (d.filas.indexOf(id) < 0) d.filas.push(id); repintar(S); var i = $('[data-imp^="' + id + '|"]'); if (i) i.focus(); };
  if ($('#cmas')) $('#cmas').onchange = function () { if (this.value) { leer(); anadir(this.value); } };
  $('#cnuevo').onclick = function () { leer(); conceptoNuevo('E', function (c) { return c.nat !== 'S'; }, function (c) { anadir(c.id); }); };
  alGuardar($('#cform'), $('#cg'), function () {
    leer();
    var lineas = [], usado = {};
    d.filas.forEach(function (c) { vias.forEach(function (v) { var imp = N.centimos(d.imp[c + '|' + v]); if (imp > 0) { lineas.push({ c: c, via: v, imp: imp }); usado[c] = 1; } }); });
    var lista = N.apuntesDeCulto({ f: d.f, t: d.t || (N.esFecha(d.f) ? N.CULTO_DIA[N.diaSemana(d.f)] : ''), lote: 'c' + T.util.idTemp().slice(0, 12), regla: d.regla, lineas: lineas }, Object.assign({ n: N.siguienteNumero(L.mov) }, ctxN()));
    intentar($('#cform'), $('#cg'), $('#cerr'), lista, function () {
      // Se recuerda para el próximo culto: las vías, el fondo (un cruce no: es cosa de ese día) y los conceptos que ya eran habituales o se han usado hoy.
      var hab = d.filas.filter(function (c) { return usado[c] || L.meta.habituales.indexOf(c) >= 0; });
      D.guardarMeta(L.lib, Object.assign({}, L.meta, { regla: N.DESTINOS[d.regla] ? d.regla : L.meta.regla, vias: d.vias.slice(), habituales: hab })).then(function () { toast('Culto guardado: ' + plural(lista.length, 'apunte', 'apuntes')); ir('inicio'); });
    });
  });
};

// ── Otra entrada: lo que no viene de un culto ───────────────────
PAG.entrada = function (S) {
  var d = S.d || (S.d = { f: fmax(), c: 'OL', via: 'ef', dn: N.DESTINOS[L.meta.regla] ? L.meta.regla : 'AL', t: '', d: '', imp: '' });
  var esEntrada = function (c) { return c.nat !== 'S'; };
  var fondo = d.via !== 'ef' && L.cat[d.c] && L.cat[d.c].dest === 'local';
  var quienes = []; L.mov.forEach(function (m) { if (m.cl === 'ent' && !m.lote && m.t && quienes.indexOf(m.t) < 0) quienes.push(m.t); });
  $('#app').innerHTML = cab('Otra entrada', true) + '<form class="card lb-form" id="nform" novalidate>' +
    '<p class="nota" style="margin:0">Un ingreso que no viene de un culto: una transferencia, un préstamo, un voto o un donativo aparte.</p>' +
    '<div class="grid2"><div><label class="lbl" for="nf">Fecha</label>' + campoFecha('nf', d.f) + '</div>' +
    '<div><label class="lbl" for="ni">Importe</label><input class="in" id="ni" inputmode="decimal" placeholder="0,00" autocomplete="off" value="' + esc(d.imp) + '"></div></div>' +
    '<div><label class="lbl" for="nc">Concepto</label><select class="in lb-sel" id="nc">' + opciones(esEntrada, d.c) + '</select><button type="button" class="lnk" id="nnuevo">Concepto nuevo</button></div>' +
    '<div><span class="lbl">Cómo entra</span><div class="fchips" role="group" aria-label="Vía">' + ['ef', 'tpv', 'biz', 'tr'].map(function (v) { return '<button type="button" class="fchip" data-via="' + v + '" aria-pressed="' + (d.via === v) + '">' + N.VIAS[v] + '</button>'; }).join('') + '</div>' +
    '<p class="nota" style="margin:6px 0 0 4px">' + (d.via === 'ef' ? 'Entra en la caja.' : 'No pasa por la caja: entra directamente en la nacional.') + '</p></div>' +
    (fondo ? '<div class="lb-form"><span class="lbl" style="margin:0">A dónde va en la nacional</span>' + destinos('dn', d.dn) + '</div>' : '') +
    '<div><label class="lbl" for="nt">De quién o de qué actividad</label><input class="in" id="nt" list="lde" maxlength="80" autocomplete="off" value="' + esc(d.t) + '"><datalist id="lde">' + quienes.slice(0, 60).map(function (q) { return '<option value="' + esc(q) + '">'; }).join('') + '</datalist></div>' +
    '<div><label class="lbl" for="nd">Descripción</label><input class="in" id="nd" maxlength="200" autocomplete="off" value="' + esc(d.d) + '"></div>' +
    '<p class="err" id="nerr" role="alert"></p><button class="btn pri full" id="ng">Guardar la entrada</button></form>';
  conectarCab(true); alCambiar($('#nform'), $('#ng'), $('#nerr'));
  var leer = function () { d.f = $('#nf').value; d.c = $('#nc').value; d.t = $('#nt').value; d.d = $('#nd').value; d.imp = $('#ni').value; };
  $('#nc').onchange = function () { leer(); repintar(S); };
  $$('[data-via]').forEach(function (b) { b.onclick = function () { leer(); d.via = b.dataset.via; repintar(S); }; });
  alElegirDestino('dn', function (v) { leer(); d.dn = v; repintar(S); });
  $('#nnuevo').onclick = function () { leer(); conceptoNuevo('E', esEntrada, function (c) { d.c = c.id; repintar(S); }); };
  alGuardar($('#nform'), $('#ng'), function () {
    leer();
    var m = N.nuevoApunte({ id: T.util.idTemp(), n: N.siguienteNumero(L.mov), f: d.f, cl: 'ent', via: d.via, c: d.c, dn: d.via === 'ef' ? '' : N.destinoNacional(L.cat[d.c], d.dn, L.cat), t: d.t, d: d.d, imp: N.centimos(d.imp) }, ctxN());
    intentar($('#nform'), $('#ng'), $('#nerr'), m.imp > 0 ? [m] : [], function () { toast('Entrada guardada'); ir('inicio'); });
  });
};

// ── Gasto o compra ──────────────────────────────────────────────
PAG.gasto = function (S) {
  var d = S.d || (S.d = { f: fmax(), c: 'GV', t: '', d: '', imp: '', adj: [] });
  var esGasto = function (c) { return c.nat !== 'E' && c.dest === 'local'; };
  var quienes = []; L.mov.forEach(function (m) { if (m.cl === 'sal' && m.t && quienes.indexOf(m.t) < 0) quienes.push(m.t); });
  $('#app').innerHTML = cab('Gasto o compra', true) + '<form class="card lb-form" id="gform" novalidate>' +
    '<div class="grid2"><div><label class="lbl" for="gf">Fecha</label>' + campoFecha('gf', d.f) + '</div>' +
    '<div><label class="lbl" for="gi">Importe</label><input class="in" id="gi" inputmode="decimal" placeholder="0,00" autocomplete="off" value="' + esc(d.imp) + '"></div></div>' +
    '<div><label class="lbl" for="gc">Concepto</label><select class="in lb-sel" id="gc">' + opciones(esGasto, d.c) + '</select><button type="button" class="lnk" id="gnuevo">Concepto nuevo</button></div>' +
    '<div><label class="lbl" for="gt">A quién se pagó</label><input class="in" id="gt" list="lquien" maxlength="80" autocomplete="off" value="' + esc(d.t) + '"><datalist id="lquien">' + quienes.slice(0, 60).map(function (q) { return '<option value="' + esc(q) + '">'; }).join('') + '</datalist></div>' +
    '<div><label class="lbl" for="gd">Para qué</label><input class="in" id="gd" maxlength="200" autocomplete="off" value="' + esc(d.d) + '"></div>' +
    '<div><span class="lbl">Tique o factura</span>' + (d.adj.length ? '<div class="lb-adjs">' + d.adj.map(function (a, i) { return '<span class="lb-adj">' + miniatura(a, /^image\//.test(a.t) ? urlDe(a.t, a.datos) : '') + '<span>' + esc(a.n) + '<small>' + peso(a.b) + '</small></span><button type="button" data-qa="' + i + '" aria-label="Quitar ' + esc(a.n) + '">×</button></span>'; }).join('') + '</div>' : '') +
    botonArchivo('gfile', d.adj.length ? 'Añadir otro' : 'Hacer la foto o elegir el archivo') + '<p class="nota" style="margin:6px 0 0 4px">Se paga con el efectivo de la caja. La foto se guarda en este dispositivo.</p></div>' +
    '<p class="err" id="gerr" role="alert"></p><button class="btn pri full" id="gg">Guardar el gasto</button></form>';
  conectarCab(true); alCambiar($('#gform'), $('#gg'), $('#gerr'));
  var leer = function () { d.f = $('#gf').value; d.c = $('#gc').value; d.t = $('#gt').value; d.d = $('#gd').value; d.imp = $('#gi').value; };
  $('#gnuevo').onclick = function () { leer(); conceptoNuevo('S', esGasto, function (c) { d.c = c.id; repintar(S); }); };
  $('#gfile').onchange = function () {
    leer();
    prepararArchivos(this.files).then(function (lista) { d.adj = d.adj.concat(lista); repintar(S); }, function (e) { $('#gerr').className = 'err'; $('#gerr').textContent = e.message; });
  };
  $$('[data-qa]').forEach(function (b) { b.onclick = function () { leer(); d.adj.splice(+b.dataset.qa, 1); repintar(S); }; });
  alGuardar($('#gform'), $('#gg'), function () {
    leer();
    var m = N.nuevoApunte({ id: T.util.idTemp(), n: N.siguienteNumero(L.mov), f: d.f, cl: 'sal', via: 'ef', c: d.c, t: d.t, d: d.d, imp: N.centimos(d.imp) }, ctxN());
    d.adj.forEach(function (a) { m = N.conAdjunto(m, a); });
    intentar($('#gform'), $('#gg'), $('#gerr'), m.imp > 0 ? [m] : [], function () { toast('Gasto guardado' + (d.adj.length ? ' con ' + plural(d.adj.length, 'justificante', 'justificantes') : '')); ir('inicio'); },
      function () { return Promise.all(d.adj.map(function (a) { return D.ponerAdjunto(L.lib, { id: a.id, mov: m.id, tipo: a.t, datos: a.datos }); })); });
  });
};

// ── Entrega a la nacional o al distrito ─────────────────────────
PAG.entrega = function (S) {
  var s = N.saldos(L.mov, L.cat);
  var d = S.d || (S.d = { f: fmax(), a: 'nac', modo: 'cajero', filas: null, imp: {} });
  var deA = function (c) { return c.dest === d.a; };
  if (!d.filas) {   // de entrada, lo que está pendiente de entregar a ese destino, con su importe
    d.filas = Object.keys(s.porEntregar).filter(function (k) { return deA(L.cat[k]); });
    d.imp = {}; d.filas.forEach(function (k) { d.imp[k] = txt(s.porEntregar[k]); });
  }
  var resto = function (c) { return deA(c) && d.filas.indexOf(c.id) < 0; };
  var aQuien = d.a === 'dis' ? 'al distrito' : 'a la nacional';
  $('#app').innerHTML = cab('Entrega', true) + '<form id="eform" novalidate style="display:contents"><section class="card lb-form">' +
    '<div><span class="lbl">A quién se entrega</span>' + seg('dest', d.a, [['nac', 'A la nacional'], ['dis', 'Al distrito']]) + '</div>' +
    '<div class="grid2"><div><label class="lbl" for="ef">Fecha</label>' + campoFecha('ef', d.f) + '</div>' +
    '<div><span class="lbl">Cómo</span>' + seg('modo', d.modo, [['cajero', 'Por el cajero'], ['mano', 'En mano']]) + '</div></div>' +
    (d.modo === 'cajero' ? '<p class="nota" style="margin:0">Después de ingresarlo en el cajero, declara el desglose en Envíos, como hasta ahora.</p>' : '') + '</section>' +
    '<section class="card"><div class="shead"><h2>Qué se entrega</h2></div>' +
    (d.filas.length ? '<div class="lb-grid lb-n1" style="--n:1">' + d.filas.map(function (c) { return '<label for="e-' + esc(c) + '">' + etq(c) + (s.porEntregar[c] ? '<small>Pendiente: ' + eur(s.porEntregar[c]) + '</small>' : '') + '</label><input class="in" id="e-' + esc(c) + '" inputmode="decimal" placeholder="0,00" autocomplete="off" data-ent="' + esc(c) + '" value="' + esc(d.imp[c] || '') + '">'; }).join('') + '<b class="tl">Total</b><b class="t" id="etot">0,00 €</b></div>'
      : '<p class="vacio">No hay nada pendiente de entregar ' + aQuien + '. Puedes añadir un concepto.</p>') +
    '<div class="row" style="margin-top:12px"><select class="in lb-sel" id="emas" aria-label="Añadir un concepto"><option value="">+ Añadir un concepto</option>' + opciones(resto) + '</select></div>' +
    (d.a === 'nac' ? '<p class="nota" style="margin:10px 0 0">Las cuotas fijas (seguros, FEREDE, pro-sede) y lo que ingreses para alquiler, suministros o ahorro salen del fondo local.</p>' : '') + '</section>' +
    '<p class="err" id="eerr" role="alert"></p><button class="btn pri full" id="eg">Guardar la entrega</button></form>';
  conectarCab(true); alCambiar($('#eform'), $('#eg'), $('#eerr'));
  var leer = function () { d.f = $('#ef').value; $$('[data-ent]').forEach(function (i) { d.imp[i.dataset.ent] = i.value; }); };
  var sumar = function () { var t = $('#etot'); if (!t) return; var x = 0; $$('[data-ent]').forEach(function (i) { x += N.centimos(i.value); }); t.textContent = eur(x); };
  sumar(); $('#eform').addEventListener('input', sumar);
  $$('[data-dest]').forEach(function (b) { b.onclick = function () { leer(); if (d.a !== b.dataset.dest) { d.a = b.dataset.dest; d.filas = null; if (!d.tocado) d.modo = d.a === 'dis' ? 'mano' : 'cajero'; } repintar(S); }; });
  $$('[data-modo]').forEach(function (b) { b.onclick = function () { leer(); d.modo = b.dataset.modo; d.tocado = true; repintar(S); }; });
  $('#emas').onchange = function () { if (!this.value) return; leer(); var id = this.value; d.filas.push(id); repintar(S); var i = $('[data-ent="' + id + '"]'); if (i) i.focus(); };
  alGuardar($('#eform'), $('#eg'), function () {
    leer();
    var c = ctxN(), n = N.siguienteNumero(L.mov), lote = 'e' + T.util.idTemp().slice(0, 12), lista = [];
    d.filas.forEach(function (k) { var imp = N.centimos(d.imp[k]); if (imp > 0) lista.push(N.nuevoApunte({ id: T.util.idTemp(), n: n++, f: d.f, cl: 'entg', via: 'ef', c: k, imp: imp, lote: lote, modo: d.modo, t: d.a === 'dis' ? 'Recaudación distrital' : 'Recaudación nacional' }, c)); });
    intentar($('#eform'), $('#eg'), $('#eerr'), lista, function () { toast('Entrega guardada: ' + plural(lista.length, 'concepto', 'conceptos')); ir('inicio'); });
  });
};

// ── El libro: lista con filtros ─────────────────────────────────
PAG.lista = function (S) {
  var f = S.f || (S.f = { mes: 0, cta: '', cl: '', q: '', anulados: false, firma: false, tique: false, lim: 80 }), rol = rolMio();
  var meses = []; L.mov.forEach(function (m) { var k = +m.f.slice(5, 7); if (meses.indexOf(k) < 0) meses.push(k); }); meses.sort(function (a, b) { return b - a; });
  var chip = function (grupo, valor, texto) { return '<button class="fchip" data-' + grupo + '="' + valor + '" aria-pressed="' + (String(f[grupo]) === String(valor)) + '">' + texto + '</button>'; };
  var si = function (id, on, texto) { return '<button class="fchip" id="' + id + '" aria-pressed="' + !!on + '">' + texto + '</button>'; };
  $('#app').innerHTML = cab('El libro', true) +
    '<div class="buscar">' + IC.lupa + '<input class="in" id="lq" type="search" placeholder="Buscar concepto, nombre o importe" aria-label="Buscar" value="' + esc(f.q) + '"></div>' +
    '<div class="seg" role="group" aria-label="Mes"><button data-mes="0" aria-pressed="' + (!f.mes) + '">Todo el año</button>' + meses.map(function (k) { return '<button data-mes="' + k + '" aria-pressed="' + (+f.mes === k) + '">' + cap(MESES[k - 1]) + '</button>'; }).join('') + '</div>' +
    '<div class="fchips">' + chip('cta', '', 'Todas las cuentas') + chip('cta', 'caja', 'Caja') + chip('cta', 'nac', 'En la nacional') + '<span class="sep"></span>' +
    chip('cl', '', 'Todo') + chip('cl', 'ent', 'Entradas') + chip('cl', 'sal', 'Gastos') + chip('cl', 'entg', 'Entregas') + '<span class="sep"></span>' +
    si('lsf', f.firma, 'Sin mi firma') + si('lst', f.tique, 'Gastos sin tique') + si('lanu', f.anulados, 'Anulados') + '</div>' +
    '<div id="lres" class="lb-res"></div>';
  conectarCab(true);
  var lista = function () {
    var R = N.filtrar(L.mov, f, L.cat).filter(function (m) {
      return (!f.firma || (m.est !== 'anu' && !N.firmado(m, rol))) && (!f.tique || (m.cl === 'sal' && m.est !== 'anu' && !(m.adj || []).length));
    }), t = N.totales(R), html = '', dia = '';
    R.slice(0, f.lim).forEach(function (m) { if (m.f !== dia) { dia = m.f; html += '<p class="sec">' + esc(cap(fechaLarga(m.f))) + '</p>'; } html += fila(m); });
    $('#lres').innerHTML = '<div class="kp"><div><b>' + eur(t.ent, true) + '</b><span>Entradas</span></div><div><b>' + eur(-t.sal, true) + '</b><span>Gastos y entregas</span></div></div>' +
      (f.firma && R.length ? '<button class="btn pri full" id="lfirmar">Firmar ' + (R.length === 1 ? 'este apunte' : 'estos ' + R.length + ' apuntes') + '</button>' : '') +
      '<section class="card">' + (R.length ? '<p class="nota" style="margin:0">' + plural(t.n, 'apunte', 'apuntes') + '</p>' + html : '<p class="vacio">' + (f.firma ? 'No hay apuntes sin tu firma.' : 'No hay apuntes con esos filtros.') + '</p>') + '</section>' +
      (R.length > f.lim ? '<button class="btn full" id="lmas">Ver más</button>' : '') +
      (R.length ? '<div class="lb-enlaces"><button class="lnk" id="lxls">Descargar el libro en Excel</button><button class="lnk" id="lcsv">Descargar estos apuntes (CSV)</button><button class="lnk" id="lrec">Imprimir sus recibos</button></div>' : '');
    conectarFilas();
    var en = function (id, fn) { var b = $(id); if (b) b.onclick = fn; };
    en('#lmas', function () { f.lim += 80; lista(); });
    en('#lcsv', function () { descargar(R); });
    en('#lxls', bajarExcel);
    en('#lrec', function () { var v = R.filter(function (m) { return m.est !== 'anu' && m.cl !== 'ape'; }); if (v.length > 60) return toast('Son ' + v.length + ' recibos: filtra por mes para imprimirlos por partes.'); imprimir(v.slice().reverse().map(recibo).join('')); });
    en('#lfirmar', function () { hojaFirmar(R, function () { repintar(T.estado()); }); });
  };
  lista();
  var tq; $('#lq').oninput = function () { var v = this.value; clearTimeout(tq); tq = setTimeout(function () { f.q = v; f.lim = 80; lista(); }, 180); };
  $$('[data-mes]').forEach(function (b) { b.onclick = function () { f.mes = +b.dataset.mes; f.lim = 80; repintar(S); }; });
  $$('[data-cta]').forEach(function (b) { b.onclick = function () { f.cta = b.dataset.cta; f.lim = 80; repintar(S); }; });
  $$('[data-cl]').forEach(function (b) { b.onclick = function () { f.cl = b.dataset.cl; f.lim = 80; repintar(S); }; });
  $('#lsf').onclick = function () { f.firma = !f.firma; repintar(S); };
  $('#lst').onclick = function () { f.tique = !f.tique; repintar(S); };
  $('#lanu').onclick = function () { f.anulados = !f.anulados; repintar(S); };
};
/** Descarga los apuntes en un archivo que abre Excel (punto y coma, coma decimal). Del más antiguo al más reciente, como el libro en papel. */
function descargar(R) {
  var celda = function (v) { v = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return /[";\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };   // el apóstrofo evita que Excel lo tome por una fórmula
  var num = function (c) { return (c / 100).toFixed(2).replace('.', ','); };
  var filas = [['N.º', 'Fecha', 'Clase', 'Tipo de movimiento', 'Cuenta', 'Vía', 'Concepto', 'Nombre o culto', 'Descripción', 'Destino en la nacional', 'Entrada', 'Salida', 'Estado']];
  R.slice().reverse().forEach(function (m) {
    var sal = m.cl === 'sal' || m.cl === 'entg', c = L.cat[m.c];
    filas.push([m.n || '', m.f.slice(8, 10) + '/' + m.f.slice(5, 7) + '/' + m.f.slice(0, 4), N.CLASES[m.cl], N.tipoExcel(m, L.cat), N.CUENTAS[m.cta], N.VIAS[m.via], nombreC(m.c), m.t, m.d, m.cl === 'ent' && m.cta === 'nac' && c && c.dest === 'local' ? N.nombreDestino(m.dn, L.cat) : '', sal ? '' : num(m.imp), sal ? num(m.imp) : '', m.est === 'anu' ? 'Anulado' : '']);
  });
  bajar('Libro diario ' + L.lib + '.csv', ['\ufeff' + filas.map(function (x) { return x.map(celda).join(';'); }).join('\r\n')], 'text/csv;charset=utf-8');
}

// ── Ficha de un apunte: ver, justificantes, firmas, recibo, corregir y anular ──
function detalle(id) {
  var m, cambiado = false;
  var carga = function () { m = L.mov.filter(function (x) { return x.id === id; })[0]; return m; };
  if (!carga()) return;
  var dd = function (k, v) { return v ? '<dt>' + k + '</dt><dd>' + esc(v) + '</dd>' : ''; };
  var campo = { f: 'fecha', c: 'concepto', dn: 'destino en la nacional', t: 'nombre', d: 'descripción', imp: 'importe', via: 'vía', modo: 'forma de entrega' };
  var valor = function (k, v) { return k === 'imp' ? eur(v) : k === 'c' ? nombreC(v) : k === 'dn' ? (N.nombreDestino(v, L.cat) || '—') : k === 'via' ? N.VIAS[v] : k === 'f' ? fechaCorta(v) : k === 'modo' ? (v === 'mano' ? 'en mano' : 'por el cajero') : (v || '—'); };
  var firma = function (por, en) { return (por || '—') + (en ? ' · ' + cuando(en) : ''); };
  var h = hoja('<div id="hcont"></div>', function () { if (cambiado) repintar(T.estado()); }), q = function (s) { return h.el.querySelector(s); };
  var guarda = function (nuevo, aviso) { return D.guardarApuntes(L.lib, [nuevo]).then(function () { cambiado = true; carga(); if (aviso) toast(aviso); ver(); }, function (e) { toast(e.message); }); };
  var ver = function () {
    var c = L.cat[m.c], sal = m.cl === 'sal' || m.cl === 'entg', anu = m.est === 'anu', adj = m.adj || [], cerrado = N.fechaCerrada(L.cier, m.f), hasta = N.cerradoHasta(L.cier, L.anio);
    var lineaFirma = function (r) {
      var x = m.fir && m.fir[r], ok = N.firmado(m, r), tz = ok ? trazoDe(x.t) : null;
      return '<div class="lb-firma' + (ok ? ' ok' : '') + '"><b>' + N.ROLES[r] + '</b><span>' + (ok ? esc(firma(x.por, x.en)) : x ? 'Hay que volver a firmarlo: se corrigió después' : 'Sin firmar') + '</span>' + (tz ? dibujo(tz.d) : '') + '</div>';
    };
    q('#hcont').innerHTML = '<p class="sec" style="margin-top:0">' + N.CLASES[m.cl] + ' · n.º ' + (m.n || '—') + (anu ? ' · anulado' : '') + '</p><h2 class="lb-h">' + esc(nombreC(m.c)) + '</h2>' +
      '<div class="cifra' + (anu ? ' lb-tach' : '') + '" style="margin:6px 0 12px">' + eur(sal ? -m.imp : m.imp, true) + '</div><dl class="lb-det">' +
      dd('Fecha', cap(fechaLarga(m.f)) + ' de ' + m.f.slice(0, 4)) + dd('Vía', N.VIAS[m.via] + (m.cta === 'nac' ? ', entra en la nacional' : ', de la caja')) +
      dd(m.cl === 'sal' ? 'Pagado a' : m.cl === 'entg' ? 'Entregado a' : 'Culto o nombre', m.t) + dd('Descripción', m.d) +
      dd(N.DESTINOS[m.dn] ? 'Fondo en la nacional' : 'Se declara a la nacional como', m.cl === 'ent' && m.cta === 'nac' && c && c.dest === 'local' ? N.nombreDestino(m.dn, L.cat) + (N.DESTINOS[m.dn] ? '' : ' (cruce)') : '') + dd('Forma de entrega', m.cl === 'entg' ? (m.modo === 'mano' ? 'En mano' : 'Por el cajero') : '') +
      dd('Apuntado por', firma(m.por, m.en)) + '</dl>' +
      (adj.length || (!anu && m.cl !== 'ape') ? '<p class="sec">Justificantes</p>' + (adj.length ? '<div class="lb-adjs">' + adj.map(function (a) {
        return '<span class="lb-adj"><button type="button" class="ver" data-ver="' + esc(a.id) + '" aria-label="Ver ' + esc(a.n) + '">' + miniatura(a, '') + '</button><span>' + esc(a.n) + '<small>' + peso(a.b) + '</small></span>' + (anu || cerrado ? '' : '<button type="button" data-quitar="' + esc(a.id) + '" aria-label="Quitar ' + esc(a.n) + '">×</button>') + '</span>';
      }).join('') + '</div>' : '') + (anu ? '' : botonArchivo('hfile', adj.length ? 'Añadir otro' : 'Hacer la foto o elegir el archivo')) : '') +
      (anu ? '' : '<p class="sec">Firmas</p>' + lineaFirma('rec') + lineaFirma('pas') + (N.firmado(m, 'rec') && N.firmado(m, 'pas') ? '' : '<button class="btn pri full" id="hfir" style="margin-top:10px">Firmar</button>')) +
      ((m.hist || []).length ? '<p class="sec">Cambios</p>' + m.hist.map(function (x) {
        return '<p class="nota" style="margin:0 0 6px">' + esc(firma(x.por, x.en)) + '<br>' + (x.anulado ? 'Anulado: ' + esc(x.anulado) : x.adjunto ? esc(x.adjunto) : Object.keys(x.antes).map(function (k) { return 'Antes, ' + campo[k] + ': ' + esc(valor(k, x.antes[k])); }).join(' · ')) + '</p>';
      }).join('') : '') +
      (anu || m.cl === 'ape' ? '' : '<button class="btn full lb-ico" id="hrec" style="margin-top:14px">' + IC.imprimir + 'Imprimir el recibo</button>') +
      (anu ? '' : cerrado ? '<p class="nota" style="margin:10px 0 0;text-align:center">El libro está cerrado hasta el ' + (+hasta.slice(8)) + ' de ' + MESES[+hasta.slice(5, 7) - 1] + ' (balance asentado). Para corregir o anular hay que reabrir el mes.</p>'
        : '<div class="lb-acc" style="margin-top:10px"><button class="btn" id="hcor">Corregir</button><button class="btn bad" id="hanu">Anular</button></div>');
    // Miniaturas: se piden al dispositivo y se pintan cuando llegan.
    adj.forEach(function (a) {
      D.leerAdjunto(L.lib, a.id).then(function (r) {
        var b = q('[data-ver="' + a.id + '"]'); if (!b) return;
        if (!r) { b.disabled = true; b.innerHTML = '<i title="No está en este dispositivo">?</i>'; return; }
        if (/^image\//.test(a.t)) b.innerHTML = '<img src="' + urlDe(a.t, r.datos) + '" alt="">';
        b.onclick = function () { verArchivo(a, r.datos); };
      });
    });
    Array.prototype.forEach.call(h.el.querySelectorAll('[data-quitar]'), function (b) {
      b.onclick = function () { var ida = b.dataset.quitar; D.quitarAdjunto(L.lib, ida).then(function () { return guarda(N.sinAdjunto(m, ida, T.usuario().nombre || '', local().slice(0, 16)), 'Justificante quitado'); }); };
    });
    if (q('#hfile')) q('#hfile').onchange = function () {
      prepararArchivos(this.files).then(function (lista) {
        var nuevo = m;
        return Promise.all(lista.map(function (a) { nuevo = N.conAdjunto(nuevo, a); return D.ponerAdjunto(L.lib, { id: a.id, mov: m.id, tipo: a.t, datos: a.datos }); })).then(function () { return guarda(nuevo, plural(lista.length, 'justificante añadido', 'justificantes añadidos')); });
      }).catch(function (e) { toast(e.message); });
    };
    if (q('#hfir')) q('#hfir').onclick = function () { hojaFirmar([m], function () { cambiado = true; carga(); ver(); }); };
    if (q('#hrec')) q('#hrec').onclick = function () { imprimir(recibo(m)); };
    if (q('#hcor')) { q('#hcor').onclick = editar; q('#hanu').onclick = quitar; }
  };
  var cierraYpinta = function (aviso) { cambiado = true; h.cerrar(); toast(aviso); };
  var editar = function () {
    var filtro = m.cl === 'sal' ? function (x) { return x.nat !== 'E' && x.dest === 'local'; } : m.cl === 'entg' ? function (x) { return x.dest !== 'local'; } : function (x) { return x.nat !== 'S'; };
    var enNac = m.cta === 'nac' && m.cl === 'ent';
    q('#hcont').innerHTML = '<h2 class="lb-h">Corregir el apunte n.º ' + (m.n || '') + '</h2><form class="lb-form" id="hf" novalidate style="margin-top:12px">' +
      '<div class="grid2"><div><label class="lbl" for="hfe">Fecha</label>' + campoFecha('hfe', m.f) + '</div>' +
      '<div><label class="lbl" for="him">Importe</label><input class="in" id="him" inputmode="decimal" autocomplete="off" value="' + txt(m.imp) + '"></div></div>' +
      (m.cl === 'ape' ? '' : '<div><label class="lbl" for="hc">Concepto</label><select class="in lb-sel" id="hc">' + opciones(filtro, m.c) + '</select></div>') +
      (enNac ? '<div><label class="lbl" for="hdn">Destino en la nacional, si el concepto es local</label><select class="in lb-sel" id="hdn"><optgroup label="Fondos de la congregación">' + Object.keys(N.DESTINOS).map(function (k) { return '<option value="' + k + '"' + ((N.esDestino(m.dn, L.cat) ? m.dn : 'AL') === k ? ' selected' : '') + '>' + N.DESTINOS[k] + '</option>'; }).join('') + '</optgroup>' + opciones(esAporte, m.dn) + '</select></div>' : '') +
      (m.cl === 'entg' ? '<div><label class="lbl" for="hmd">Cómo se entregó</label><select class="in lb-sel" id="hmd"><option value="cajero"' + (m.modo !== 'mano' ? ' selected' : '') + '>Por el cajero</option><option value="mano"' + (m.modo === 'mano' ? ' selected' : '') + '>En mano</option></select></div>' : '') +
      (m.cl === 'ape' ? '' : '<div><label class="lbl" for="ht">' + (m.cl === 'sal' ? 'A quién se pagó' : m.cl === 'entg' ? 'Entregado a' : 'Culto o nombre') + '</label><input class="in" id="ht" maxlength="80" autocomplete="off" value="' + esc(m.t) + '"></div>') +
      '<div><label class="lbl" for="hd">Descripción</label><input class="in" id="hd" maxlength="200" autocomplete="off" value="' + esc(m.d) + '"></div>' +
      '<p class="nota" style="margin:0">Lo que había antes queda guardado en el historial del apunte. Si ya estaba firmado, habrá que firmarlo de nuevo.</p><p class="err" id="herr" role="alert"></p>' +
      '<div class="lb-acc"><button type="button" class="btn" id="hno">Cancelar</button><button class="btn pri" id="hsi">Guardar</button></div></form>';
    alCambiar(q('#hf'), q('#hsi'), q('#herr')); q('#hno').onclick = ver;
    alGuardar(q('#hf'), q('#hsi'), function () {
      var cid = q('#hc') ? q('#hc').value : m.c, cc = L.cat[cid];
      var cambios = { f: q('#hfe').value, imp: N.centimos(q('#him').value), c: cid, d: q('#hd').value.trim().slice(0, 200) };
      if (q('#ht')) cambios.t = q('#ht').value.trim().slice(0, 80);
      if (q('#hmd')) cambios.modo = q('#hmd').value;
      if (enNac) cambios.dn = cc && cc.dest === 'local' ? q('#hdn').value : cid;
      var nuevo = N.corregir(m, cambios, T.usuario().nombre || '', local().slice(0, 16));
      if (nuevo === m && !importesMalos(q('#hf'))) return ver();   // no ha cambiado nada
      intentar(q('#hf'), q('#hsi'), q('#herr'), nuevo.imp > 0 ? [nuevo] : [], function () { cierraYpinta('Apunte corregido'); });
    });
  };
  var quitar = function () {
    q('#hcont').innerHTML = '<h2 class="lb-h">Anular el apunte n.º ' + (m.n || '') + '</h2><p class="nota">' + esc(nombreC(m.c)) + ' · ' + eur(m.imp) + ' · ' + fechaCorta(m.f) + '. Deja de contar en los saldos, pero no se borra.</p>' +
      '<label class="lbl" for="hmo">Motivo</label><textarea class="in" id="hmo" maxlength="200"></textarea><p class="err" id="herr" role="alert"></p>' +
      '<div class="lb-acc" style="margin-top:12px"><button type="button" class="btn" id="hno">Cancelar</button><button class="btn bad" id="hsi">Anular el apunte</button></div>';
    q('#hno').onclick = ver; q('#hmo').focus();
    q('#hsi').onclick = function () {
      var a;
      try { a = N.anular(m, q('#hmo').value, T.usuario().nombre || '', local().slice(0, 16)); }
      catch (e) { q('#herr').textContent = e.message; return; }
      this.disabled = true;
      D.guardarApuntes(L.lib, [a]).then(function () { cierraYpinta('Apunte anulado'); }, function (e) { q('#herr').textContent = e.message; });
    };
  };
  ver();
}

/** app.js llama a esto antes de pintar por primera vez. */
function instalar(puente) {
  T = puente; $ = T.util.$; $$ = T.util.$$; esc = T.util.esc; toast = T.util.toast;
  T.VIEWS.portal = portal;
  T.VIEWS.libro = pintar;
}
// Lo que comparten las demás pantallas del libro (control.js e informes.js).
var kit = { PAG: PAG, N: N, D: D, IC: IC, MESES: MESES, MES3: MES3, libro: function () { return L; }, puente: function () { return T; },
  eur: eur, txt: txt, local: local, hoyISO: hoyISO, fmax: fmax, fechaCorta: fechaCorta, fechaLarga: fechaLarga, cuando: cuando, cap: cap, plural: plural, ir: ir, repintar: repintar,
  nombreC: nombreC, ctxN: ctxN, campoFecha: campoFecha, seg: seg, cab: cab, conectarCab: conectarCab, hoja: hoja, alGuardar: alGuardar, alCambiar: alCambiar, importesMalos: importesMalos,
  opciones: opciones, imprimir: imprimir, bajar: bajar, bajarExcel: bajarExcel, rolMio: rolMio, firmaPad: firmaPad, dibujo: dibujo, trazoDe: trazoDe, conectarFilas: conectarFilas };
raiz.LibroIPUE = { disponible: disponible, instalar: instalar, cerrar: function () { soltar(); L = null; abriendo = ''; }, kit: kit };
})(typeof self !== 'undefined' ? self : this);
