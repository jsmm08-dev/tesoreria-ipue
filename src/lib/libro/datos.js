/* Libro diario local · datos en el dispositivo.
 * Cada libro es una congregación y un año («I137-2026»). Se guarda en IndexedDB; si el navegador no lo permite, queda en memoria
 * hasta cerrar la página. Lo que aún no ha llegado al servidor lleva sinc = 0. */
import * as N from './nucleo.js';

var NOMBRE = 'libro-ipue', VERSION = 2;
// Almacenes por libro, todos con clave «id» e índice «lib»: apuntes, diezmos, arqueos, archivos de los justificantes,
// trazos de las firmas y balances asentados.
// «libros» guarda las preferencias de cada libro (conceptos propios, presupuesto, costumbres).
var POR_LIBRO = ['mov', 'diez', 'arq', 'adj', 'traz', 'cier'];
var bd = null, abriendoBD = null;
var mem = {};        // libros abiertos: { lib, meta, mov, diez, arq, traz, cier, persistente, nueva }
var archivos = {};   // justificantes cuando no hay IndexedDB y en el libro de ejemplo: id → { tipo, datos }

/** Abre la base de datos una sola vez; quien la pida mientras se abre espera a la misma respuesta. Sin IndexedDB devuelve null. */
function abrirBD() {
  if (!abriendoBD) abriendoBD = new Promise(function (ok) {
    try {
      var r = globalThis.indexedDB.open(NOMBRE, VERSION);
      r.onupgradeneeded = function () {
        var d = r.result;
        POR_LIBRO.forEach(function (a) { if (!d.objectStoreNames.contains(a)) d.createObjectStore(a, { keyPath: 'id' }).createIndex('lib', 'lib'); });
        if (!d.objectStoreNames.contains('libros')) d.createObjectStore('libros', { keyPath: 'lib' });
      };
      r.onsuccess = function () {
        bd = r.result;
        bd.onversionchange = function () { bd.close(); bd = null; abriendoBD = null; };   // otra pestaña trae una versión nueva: se le deja paso
        ok(bd);
      };
      r.onerror = r.onblocked = function () { ok(null); };
    } catch (e) { ok(null); }
  });
  return abriendoBD;
}
function pedir(req) { return new Promise(function (ok, mal) { req.onsuccess = function () { ok(req.result); }; req.onerror = function () { mal(req.error); }; }); }
function metaNueva() { return { conceptos: [], regla: 'AL', habituales: N.HABITUALES.slice(), vias: ['ef', 'tpv'], presu: { ent: {}, sal: {} } }; }
function vacio(lib) { return { lib: lib, meta: metaNueva(), mov: [], diez: [], arq: [], traz: [], cier: [], persistente: false, nueva: true }; }
function abierto(lib) { return mem[lib] ? Promise.resolve(mem[lib]) : Promise.reject(new Error('El libro no está abierto.')); }

/** Abre un libro: lo trae del dispositivo o lo crea vacío. */
function abrir(lib) {
  if (mem[lib]) return Promise.resolve(mem[lib]);
  return abrirBD().then(function (d) {
    if (!d) return (mem[lib] = vacio(lib));
    var tx = d.transaction(['mov', 'diez', 'arq', 'traz', 'cier', 'libros'], 'readonly');
    var de = function (a) { return pedir(tx.objectStore(a).index('lib').getAll(lib)); };
    return Promise.all([de('mov'), de('diez'), de('arq'), de('traz'), de('cier'), pedir(tx.objectStore('libros').get(lib))]).then(function (x) {
      // nueva: aún no se han guardado sus preferencias
      return (mem[lib] = { lib: lib, meta: Object.assign(metaNueva(), (x[5] && x[5].meta) || {}), mov: x[0] || [], diez: x[1] || [], arq: x[2] || [], traz: x[3] || [], cier: x[4] || [], persistente: true, nueva: !x[5] });
    });
  }).catch(function () { return (mem[lib] = vacio(lib)); });
}

/** Guarda registros nuevos o cambiados (por su id) en un almacén del libro: 'mov', 'diez', 'arq', 'traz' o 'cier'. */
function guardar(almacen, lib, lista) {
  return abierto(lib).then(function (L) {
    // El libro abierto solo cambia cuando el dispositivo ha guardado: si falla, la pantalla no enseña lo que no existe.
    var aplicar = function () {
      lista.forEach(function (m) {
        var i = L[almacen].findIndex(function (x) { return x.id === m.id; });
        if (i >= 0) L[almacen][i] = m; else L[almacen].push(m);
      });
      return L;
    };
    if (!L.persistente || !bd) return aplicar();
    return new Promise(function (ok, mal) {
      var tx = bd.transaction(almacen, 'readwrite'), st = tx.objectStore(almacen);
      lista.forEach(function (m) { st.put(m); });
      tx.oncomplete = function () { conservar(); ok(aplicar()); };
      tx.onerror = tx.onabort = function () { mal(new Error('No se pudo guardar en este dispositivo. Comprueba el espacio libre.')); };
    });
  });
}
function guardarApuntes(lib, lista) { return guardar('mov', lib, lista); }
function guardarDiezmos(lib, lista) { return guardar('diez', lib, lista); }
function guardarArqueos(lib, lista) { return guardar('arq', lib, lista); }
function guardarTrazos(lib, lista) { return guardar('traz', lib, lista); }
function guardarCierres(lib, lista) { return guardar('cier', lib, lista); }
function guardarMeta(lib, meta) {
  return abierto(lib).then(function (L) {
    L.meta = meta; L.nueva = false;
    if (!L.persistente || !bd) return L;
    return pedir(bd.transaction('libros', 'readwrite').objectStore('libros').put({ lib: lib, meta: meta })).then(function () { return L; });
  });
}

// ── Archivos de los justificantes ───────────────────────────────
/** Guarda el archivo de un justificante. a: { id, mov, tipo, datos (ArrayBuffer) }. La ficha (nombre, tamaño) va en el apunte. */
function ponerAdjunto(lib, a) {
  return abierto(lib).then(function (L) {
    var reg = { id: a.id, lib: lib, mov: a.mov || '', tipo: a.tipo || '', datos: a.datos };
    if (!L.persistente || !bd) { archivos[a.id] = reg; return; }
    return pedir(bd.transaction('adj', 'readwrite').objectStore('adj').put(reg)).then(conservar, function () { throw new Error('No se pudo guardar el justificante en este dispositivo. Comprueba el espacio libre.'); });
  });
}
/** Devuelve { tipo, datos } o null si el archivo no está en este dispositivo. */
function leerAdjunto(lib, id) {
  return abierto(lib).then(function (L) {
    if (!L.persistente || !bd) return archivos[id] || null;
    return pedir(bd.transaction('adj', 'readonly').objectStore('adj').get(id)).then(function (r) { return r || null; });
  });
}
function quitarAdjunto(lib, id) {
  return abierto(lib).then(function (L) {
    delete archivos[id];
    if (L.persistente && bd) return pedir(bd.transaction('adj', 'readwrite').objectStore('adj').delete(id));
  });
}

/** Borra del dispositivo todo lo apuntado en un libro. Solo tiene sentido en la etapa de prueba, mientras nada sale del dispositivo. */
function vaciar(lib) {
  return abierto(lib).then(function (L) {
    var fin = function () { L.mov = []; L.diez = []; L.arq = []; L.traz = []; L.cier = []; return L; };
    if (!L.persistente || !bd) return fin();
    return new Promise(function (ok, mal) {
      var tx = bd.transaction(POR_LIBRO, 'readwrite');
      POR_LIBRO.forEach(function (a) {
        var st = tx.objectStore(a), cur = st.index('lib').openKeyCursor(IDBKeyRange.only(lib));
        cur.onsuccess = function () { var c = cur.result; if (c) { st.delete(c.primaryKey); c.continue(); } };
      });
      tx.oncomplete = function () { ok(fin()); };
      tx.onerror = tx.onabort = function () { mal(new Error('No se pudo vaciar el libro.')); };
    });
  });
}
function pendientes(lib) { var L = mem[lib]; return L ? L.mov.filter(function (m) { return !m.sinc; }).length : 0; }

/** Pide al navegador que no borre estos datos por su cuenta cuando ande justo de espacio o pase tiempo sin visitar la página. */
var pedido = false;
function conservar() {
  if (pedido) return; pedido = true;
  try { if (globalThis.navigator && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () { }); } catch (e) { }
}

/** Libro de ejemplo para el modo de prueba (?demo): diez semanas de cultos, gastos, entregas, diezmos y arqueos. No se guarda. */
function demo(lib, anio, hoy) {
  var mov = [], diez = [], arq = [], n = 1, sec = 0, cat = N.catalogo();
  var ctx = { lib: lib, quien: 'Recaudador de Prueba', ahora: hoy + 'T10:00', cat: cat, id: function () { return 'demo' + (++sec); } };
  // Dos firmas de muestra, dibujadas como las guarda el recuadro de firmar.
  var traz = [
    { id: 'demo-rec', lib: lib, rol: 'rec', por: 'Recaudador de Prueba', en: hoy + 'T10:00', d: 'M24 78L40 40L52 86L66 48L80 84L96 52L108 80L130 60L150 76L176 58L198 74L232 62L270 70M60 100L236 94' },
    { id: 'demo-pas', lib: lib, rol: 'pas', por: 'Pastor de Prueba', en: hoy + 'T10:00', d: 'M30 60L48 30L50 92L72 44L96 78L118 40L124 88L150 56L176 80L196 48L222 76L262 54M40 104L120 98L200 104L268 96' }
  ];
  function en(f, hora) { return Object.assign({}, ctx, { ahora: f + 'T' + hora }); }
  function add(d) { var m = N.nuevoApunte(Object.assign({ id: ctx.id(), n: n++ }, d), en(d.f, '13:30')); mov.push(m); return m; }
  function culto(f, t, lineas) {
    N.apuntesDeCulto({ f: f, t: t, lote: 'c' + f + t, regla: 'AL', lineas: lineas.map(function (l) { return { c: l[0], via: l[1], imp: l[2] }; }) }, Object.assign(en(f, '13:30'), { n: n }))
      .forEach(function (m) { mov.push(m); n++; });
  }
  add({ f: anio + '-01-01', cl: 'ape', imp: 85000, d: 'Saldo que viene del año anterior' });
  var fin = Date.parse(hoy + 'T12:00:00Z'), tique = null;
  for (var k = 70; k >= 0; k--) {
    var x = new Date(fin - k * 864e5); if (x.getUTCFullYear() !== anio) continue;
    var f = x.toISOString().slice(0, 10), w = x.getUTCDay(), r = (k * 37) % 17;
    if (w === 0) {
      culto(f, 'Culto domingo', [['OL', 'ef', 9000 + r * 350], ['OL', 'tpv', 6000 + r * 500], ['PT', 'ef', 3000 + r * 100], ['VPA', 'tpv', 10000], ['OM', 'ef', 1500 + r * 50]].concat(k % 28 < 7 ? [['SM', 'ef', 4000], ['SM', 'tpv', 3500]] : []));
      if (k < 7) add({ f: f, cl: 'ent', via: 'biz', c: 'OL', dn: 'OM', imp: 2500, t: 'Culto domingo', d: 'Cruce con la ofrenda misionera' });   // lo local se declara como ofrenda misionera
      diez.push(N.nuevoDiezmo({ id: ctx.id(), f: f, via: 'ef', imp: 21000 + r * 900 }, en(f, '13:40')));
      diez.push(N.nuevoDiezmo({ id: ctx.id(), f: f, via: 'tpv', imp: 14000 + r * 700 }, en(f, '13:40')));
    }
    if (w === 4) culto(f, 'Culto jueves', [['OL', 'ef', 3500 + r * 120], ['OL', 'tpv', 2000 + r * 200]]);
    if (w === 2 && k % 14 < 7) tique = add({ f: f, cl: 'sal', c: ['GV', 'PAP', 'INT', 'CV'][k % 4], t: ['Mercadona', 'Papelería', 'Movistar', 'Leroy Merlin'][k % 4], d: ['Agua y vasos', 'Folios y sobres', 'Fibra del local', 'Bombillas'][k % 4], imp: 1800 + r * 210 });
    if (x.getUTCDate() === 15) {
      var s = N.saldos(mov, cat), lote = 'e' + f;
      Object.keys(s.porEntregar).forEach(function (c) { add({ f: f, cl: 'entg', c: c, imp: s.porEntregar[c], lote: lote, t: 'Recaudación nacional' }); });
      [['RC', 3500], ['SV', 3000], ['FE', 2000]].forEach(function (q) { add({ f: f, cl: 'entg', c: q[0], imp: q[1], lote: lote, t: 'Recaudación nacional' }); });
      add({ f: f, cl: 'entg', c: 'PDM', imp: 8000, lote: lote + 'd', t: 'Recaudación distrital', modo: 'mano' });
      // Arqueo de ese día: cuadra con el libro.
      var caja = N.saldos(mov, cat).caja, resto = caja, cant = {};
      N.DENOMINACIONES.forEach(function (d) { if (d <= 5000) { cant[d] = Math.floor(resto / d); resto -= cant[d] * d; } });
      arq.push(N.nuevoArqueo({ id: ctx.id(), cant: cant, esperado: caja }, en(f, '20:15')));
    }
  }
  // El recaudador firma todo lo que apunta. El pastor ya firmó lo de hace más de tres semanas; lo reciente está pendiente de su firma.
  mov = mov.map(function (m) {
    var f = N.firmar(m, 'rec', 'Recaudador de Prueba', m.f + 'T13:35', 'demo-rec');
    return N.diasEntre(m.f, hoy) > 21 ? N.firmar(f, 'pas', 'Pastor de Prueba', m.f + 'T21:00', 'demo-pas') : f;
  });
  // Envíos: lo entregado por el cajero y lo cobrado por TPV o Bizum hace más de una semana ya está declarado. Lo de estos días está por declarar.
  var cod = String(lib).split('-')[0], nEnv = {}, envios = {};
  function envioDe(clave, f) {
    if (!envios[clave]) { var ym = f.slice(2, 4) + f.slice(5, 7); nEnv[ym] = (nEnv[ym] || 0) + 1; envios[clave] = cod + '-' + ym + '-' + ('00' + nEnv[ym]).slice(-3); }
    return envios[clave];
  }
  function claveEnvio(x, esDiezmo) {
    if (N.diasEntre(x.f, hoy) <= 7) return '';
    if (!esDiezmo && x.cl === 'entg' && x.modo !== 'mano') return 'e' + (x.lote || x.id) + (x.c === 'AL' ? 'a' : '');
    return (esDiezmo || x.cl === 'ent') && (x.via === 'tpv' || x.via === 'biz') ? 'c' + x.f + x.via : '';
  }
  mov = mov.map(function (m) { var k = claveEnvio(m, false); return k ? N.conEnvio(m, envioDe(k, m.f), 'Recaudador de Prueba', m.f + 'T18:00') : m; });
  diez = diez.map(function (x) { var k = claveEnvio(x, true); return k ? N.conEnvio(x, envioDe(k, x.f), 'Recaudador de Prueba', x.f + 'T18:00') : x; });
  // El último gasto lleva un tique de ejemplo.
  if (tique) {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="360" height="460" font-family="monospace" font-size="16"><rect width="360" height="460" fill="#fff"/><text x="180" y="50" text-anchor="middle" font-size="22" font-weight="bold">' + tique.t.toUpperCase() + '</text>' +
      '<text x="180" y="78" text-anchor="middle">TIQUE DE EJEMPLO</text><text x="30" y="140">' + tique.f.slice(8) + '/' + tique.f.slice(5, 7) + '/' + tique.f.slice(0, 4) + '</text><text x="30" y="190">' + tique.d + '</text>' +
      '<text x="330" y="190" text-anchor="end">' + (tique.imp / 100).toFixed(2).replace('.', ',') + '</text><path d="M30 220h300" stroke="#000" stroke-dasharray="4 4"/><text x="30" y="260" font-weight="bold">TOTAL</text>' +
      '<text x="330" y="260" text-anchor="end" font-weight="bold">' + (tique.imp / 100).toFixed(2).replace('.', ',') + ' €</text><text x="180" y="400" text-anchor="middle">GRACIAS POR SU COMPRA</text></svg>';
    var datos = new TextEncoder().encode(svg).buffer, idj = ctx.id();
    archivos[idj] = { id: idj, lib: lib, mov: tique.id, tipo: 'image/svg+xml', datos: datos };
    mov = mov.map(function (m) { return m.id === tique.id ? N.conAdjunto(m, { id: idj, n: 'tique.svg', t: 'image/svg+xml', b: datos.byteLength }) : m; });
  }
  // Balances: los meses anteriores al pasado ya están asentados, con las dos firmas. El del mes pasado lo ha firmado
  // el recaudador y espera la firma del pastor.
  var cier = [], hm = +hoy.slice(5, 7), firR = { por: 'Recaudador de Prueba', t: 'demo-rec' }, firP = { por: 'Pastor de Prueba', t: 'demo-pas' };
  var conApuntes = function (k) { return mov.some(function (m) { return m.cl !== 'ape' && +m.f.slice(5, 7) === k; }); };
  if (+hoy.slice(0, 4) === anio) {
    for (var k2 = 1; k2 < hm; k2++) {
      if (!conApuntes(k2)) continue;
      var cx = { lib: lib, quien: 'Recaudador de Prueba', ahora: anio + '-' + ('0' + (k2 + 1)).slice(-2) + '-02T20:30', mov: mov, cierres: cier, id: function () { return 'demo-cierre' + k2; } };
      var c = N.firmarBalance(null, N.balanceMes(mov, cat, anio, k2, diez), k2 < hm - 1 ? { rec: firR, pas: firP } : { rec: firR }, cx);
      cier.push(c);
      N.firmarConBalance(mov, c).forEach(function (x) { mov[mov.map(function (m) { return m.id; }).indexOf(x.id)] = x; });
    }
  }
  [mov, diez, arq, cier].forEach(function (l) { l.forEach(function (m) { m.sinc = 1; }); });
  var meta = metaNueva();
  meta.presu = { ent: { DONATIVOS: 90000, VOTO: 40000, 'PRO-TEMPLO': 15000 }, sal: { GV: 3000, PAP: 2000, INT: 4000, CV: 4000, OM: 8000, SM: 16000, PDM: 8000, RC: 3500, SV: 3000, FE: 2000 } };
  return (mem[lib] = { lib: lib, meta: meta, mov: mov, diez: diez, arq: arq, traz: traz, cier: cier, persistente: false, demo: true });
}

export {
  abrir, guardarApuntes, guardarDiezmos, guardarArqueos, guardarTrazos, guardarCierres, guardarMeta, ponerAdjunto, leerAdjunto, quitarAdjunto,
  vaciar, pendientes, demo
};
