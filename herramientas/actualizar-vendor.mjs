#!/usr/bin/env node
/**
 * Librerías propias de recaudacion.ipue.app (carpeta static/vendor/, que se publica como vendor/).
 *
 * La web no carga código de otros servidores: el lector de justificantes (Tesseract), sus datos en
 * español y la tipografía se sirven desde el propio dominio. Este programa los descarga del registro
 * oficial de npm, comprueba que son los publicados (huella sha512 del registro) y anota en
 * static/vendor/versiones.json la huella sha256 de cada archivo.
 * (Svelte, SvelteKit y Vite son otra cosa: se usan para compilar, van en package.json y los lleva npm.)
 *
 *   node herramientas/actualizar-vendor.mjs verificar          Comprueba que los archivos de static/vendor/ no han cambiado.
 *   node herramientas/actualizar-vendor.mjs comprobar          Dice si hay versiones nuevas (no cambia nada).
 *   node herramientas/actualizar-vendor.mjs instalar           Instala la última versión compatible (misma versión principal).
 *   node herramientas/actualizar-vendor.mjs instalar tesseract.js@5.1.1 tesseract.js-core@5.1.1
 *                                                              Instala versiones concretas.
 *
 * Una versión principal nueva (por ejemplo, de 5.x a 6.x) nunca se instala sola: «comprobar» la anuncia
 * y hay que pedirla expresamente, porque puede cambiar el funcionamiento del lector.
 * Necesita Node 18 o posterior y ninguna dependencia. También se llama con «npm run vendor -- <orden>».
 */
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, readdirSync, appendFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ESTATICO = join(RAIZ, 'static');   // lo que se publica tal cual; en versiones.json las carpetas van como se sirven (vendor/…)
const VENDOR = join(ESTATICO, 'vendor');
const MANIFIESTO = join(VENDOR, 'versiones.json');

const PESOS = ['300', '400', '600', '700'];
// Qué se toma de cada paquete y dónde se deja (carpeta con la versión, para que cada cambio tenga su propia dirección).
const PAQUETES = {
  'tesseract.js': {
    carpeta: 'tesseract', uso: 'Lector de justificantes en el móvil (lectura B)',
    archivos: { 'package/dist/tesseract.min.js': 'tesseract.min.js', 'package/dist/worker.min.js': 'worker.min.js', 'package/LICENSE.md': 'LICENSE.md' }
  },
  'tesseract.js-core': {
    carpeta: 'tesseract-core', uso: 'Motor del lector (WebAssembly)',
    archivos: Object.fromEntries(['tesseract-core.wasm.js', 'tesseract-core-simd.wasm.js', 'tesseract-core-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js', 'LICENSE']
      .map(f => ['package/' + f, f]))
  },
  '@tesseract.js-data/spa': {
    carpeta: 'tessdata-spa', uso: 'Datos del idioma español para el lector',
    archivos: { 'package/4.0.0_best_int/spa.traineddata.gz': '4.0.0_best_int/spa.traineddata.gz' }
  },
  '@fontsource/source-sans-3': {
    carpeta: 'source-sans-3', uso: 'Tipografía Source Sans 3 (licencia OFL)',
    archivos: Object.fromEntries(['latin', 'latin-ext'].flatMap(s => PESOS.flatMap(w => ['normal', 'italic'].map(e => {
      const f = `source-sans-3-${s}-${w}-${e}.woff2`;
      return ['package/files/' + f, f];
    }))).concat([['package/LICENSE', 'LICENSE']]))
  }
};

const sha = (alg, buf, enc = 'hex') => createHash(alg).update(buf).digest(enc);
const leerJSON = (f, def) => existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : def;
const cmp = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };
const estable = v => /^\d+\.\d+\.\d+$/.test(v);

async function registro(nombre) {
  const r = await fetch('https://registry.npmjs.org/' + nombre.replace('/', '%2f'));
  if (!r.ok) throw new Error(`npm no responde para ${nombre} (${r.status})`);
  return r.json();
}
function ultimas(info, actual) {
  const vs = Object.keys(info.versions).filter(estable).sort(cmp);
  const mayor = actual ? actual.split('.')[0] : null;
  return { compatible: vs.filter(v => !mayor || v.split('.')[0] === mayor).pop(), ultima: vs.pop() };
}
// Lector mínimo de .tar (los paquetes de npm son .tgz).
function leerTar(buf) {
  const out = {};
  for (let p = 0; p + 512 <= buf.length;) {
    const cab = buf.subarray(p, p + 512);
    if (cab.every(b => b === 0)) break;
    const txt = (a, n) => cab.subarray(a, a + n).toString('utf8').replace(/\0.*$/s, '');
    const nombre = (txt(345, 155) ? txt(345, 155) + '/' : '') + txt(0, 100), tam = parseInt(txt(124, 12).trim() || '0', 8), tipo = txt(156, 1);
    if (tipo === '0' || tipo === '') out[nombre] = buf.subarray(p + 512, p + 512 + tam);
    p += 512 + Math.ceil(tam / 512) * 512;
  }
  return out;
}

async function instalar(nombre, version) {
  const def = PAQUETES[nombre], info = await registro(nombre), meta = info.versions[version];
  if (!meta) throw new Error(`${nombre}@${version} no existe en npm`);
  const tgz = Buffer.from(await (await fetch(meta.dist.tarball)).arrayBuffer());
  const integ = 'sha512-' + sha('sha512', tgz, 'base64');
  if (integ !== meta.dist.integrity) throw new Error(`${nombre}@${version}: la descarga no coincide con la huella publicada en npm. No se instala.`);
  const tar = leerTar(gunzipSync(tgz)), base = join(VENDOR, def.carpeta, version), archivos = {};
  for (const [origen, destino] of Object.entries(def.archivos)) {
    if (!tar[origen]) throw new Error(`${nombre}@${version}: falta ${origen} en el paquete`);
    mkdirSync(dirname(join(base, destino)), { recursive: true });
    writeFileSync(join(base, destino), tar[origen]);
    archivos[destino] = sha('sha256', tar[origen]);
  }
  for (const v of existsSync(join(VENDOR, def.carpeta)) ? readdirSync(join(VENDOR, def.carpeta)) : [])
    if (v !== version) rmSync(join(VENDOR, def.carpeta, v), { recursive: true, force: true });
  return { version, uso: def.uso, carpeta: `vendor/${def.carpeta}/${version}/`, licencia: meta.license || '', integridadNpm: integ, archivos };
}

// Lo que depende de las versiones: las rutas que usa el lector (src/lib/vendor.js) y la hoja de estilos de la tipografía.
function enlazar(m) {
  const app = join(RAIZ, 'src', 'lib', 'vendor.js');
  const sri = 'sha384-' + sha('sha384', readFileSync(join(VENDOR, 'tesseract', m['tesseract.js'].version, 'tesseract.min.js')), 'base64');
  const linea = `export const VENDOR = { tesseract: '${m['tesseract.js'].version}', core: '${m['tesseract.js-core'].version}', datos: '${m['@tesseract.js-data/spa'].version}/4.0.0_best_int', sri: '${sri}' };`;
  const txt = readFileSync(app, 'utf8');
  if (!/^export const VENDOR = .*$/m.test(txt)) throw new Error('No encuentro la línea «export const VENDOR = …» en src/lib/vendor.js');
  writeFileSync(app, txt.replace(/^export const VENDOR = .*$/m, linea));
  const v = m['@fontsource/source-sans-3'].version;
  const rangos = {
    latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
    'latin-ext': 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF'
  };
  const css = ['/* Generado por herramientas/actualizar-vendor.mjs: no editar a mano. Source Sans 3 (OFL-1.1). */']
    .concat(['latin-ext', 'latin'].flatMap(s => PESOS.flatMap(w => ['normal', 'italic'].map(e =>
      `@font-face{font-family:'Source Sans 3';font-style:${e};font-weight:${w};font-display:swap;src:url(source-sans-3/${v}/source-sans-3-${s}-${w}-${e}.woff2) format('woff2');unicode-range:${rangos[s]}}`))));
  writeFileSync(join(VENDOR, 'fuentes.css'), css.join('\n') + '\n');
}

function verificar() {
  const m = leerJSON(MANIFIESTO, null);
  if (!m) throw new Error('Falta static/vendor/versiones.json');
  const fallos = [];
  for (const [nombre, p] of Object.entries(m.paquetes)) for (const [f, h] of Object.entries(p.archivos)) {
    const ruta = join(ESTATICO, p.carpeta, f);
    if (!existsSync(ruta)) fallos.push(`${nombre}: falta ${p.carpeta}${f}`);
    else if (sha('sha256', readFileSync(ruta)) !== h) fallos.push(`${nombre}: ${p.carpeta}${f} ha cambiado`);
  }
  if (fallos.length) { console.error('✕ ' + fallos.join('\n✕ ')); process.exit(1); }
  console.log(`✓ ${Object.keys(m.paquetes).length} paquetes y sus archivos coinciden con static/vendor/versiones.json`);
}

async function comprobar(salida) {
  const m = leerJSON(MANIFIESTO, { paquetes: {} }), lineas = [], nuevas = [], mayores = [];
  for (const nombre of Object.keys(PAQUETES)) {
    const actual = m.paquetes[nombre]?.version, u = ultimas(await registro(nombre), actual);
    if (actual && cmp(u.compatible, actual) > 0) nuevas.push(`${nombre}@${u.compatible}`);
    const mayor = actual && u.ultima.split('.')[0] !== actual.split('.')[0];
    if (mayor) mayores.push(`${nombre} ${u.ultima}`);
    lineas.push(`- **${nombre}**: instalada ${actual || '—'} · compatible ${u.compatible}` + (mayor ? ` · versión principal nueva ${u.ultima} (revisar antes de cambiar)` : ''));
  }
  const hay = nuevas.length > 0 || mayores.length > 0;
  const titulo = nuevas.length ? `Librerías: hay versiones nuevas (${nuevas.join(', ')})` : mayores.length ? `Librerías: versión principal nueva (${mayores.join(', ')}), revisar` : 'Librerías al día';
  const texto = [titulo, '', ...lineas, '',
    nuevas.length ? 'Versiones compatibles: `node herramientas/actualizar-vendor.mjs instalar`, `npm run build`, probar la lectura de un justificante (`?demo`) y publicar.' : '',
    mayores.length ? 'Las versiones principales nuevas pueden cambiar cómo funciona el lector: no se instalan solas. Se piden expresamente (por ejemplo `instalar tesseract.js@7.0.0`) y se prueban antes.' : ''].filter(Boolean).join('\n');
  console.log(texto);
  if (salida) writeFileSync(salida, texto + '\n');
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `hay=${hay ? 'si' : 'no'}\n`);
}

const [orden = 'verificar', ...args] = process.argv.slice(2);
try {
  if (orden === 'verificar') verificar();
  else if (orden === 'comprobar') await comprobar(args[args.indexOf('--salida') + 1] && args.includes('--salida') ? args[args.indexOf('--salida') + 1] : '');
  else if (orden === 'instalar') {
    const m = leerJSON(MANIFIESTO, { paquetes: {} }), pedidas = Object.fromEntries(args.map(a => { const i = a.lastIndexOf('@'); return [a.slice(0, i), a.slice(i + 1)]; }));
    for (const nombre of Object.keys(PAQUETES)) {
      let v = pedidas[nombre] || (args.length ? m.paquetes[nombre]?.version : null) || ultimas(await registro(nombre), m.paquetes[nombre]?.version).compatible;
      // El motor va con la versión que pide el lector (no con la última que haya).
      if (nombre === 'tesseract.js-core' && !pedidas[nombre]) {
        const rango = (await registro('tesseract.js')).versions[m.paquetes['tesseract.js'].version].dependencies['tesseract.js-core'] || '';
        const min = rango.replace(/^[\^~]/, ''), vs = Object.keys((await registro(nombre)).versions).filter(estable).sort(cmp);
        v = vs.filter(x => x.split('.')[0] === min.split('.')[0] && cmp(x, min) >= 0 && (rango[0] !== '~' || x.split('.')[1] === min.split('.')[1])).pop() || v;
      }
      if (m.paquetes[nombre]?.version === v && existsSync(join(ESTATICO, m.paquetes[nombre].carpeta))) { console.log(`= ${nombre}@${v}`); continue; }
      m.paquetes[nombre] = await instalar(nombre, v);
      console.log(`✓ ${nombre}@${v}`);
    }
    m.actualizado = new Date().toISOString().slice(0, 10);
    writeFileSync(MANIFIESTO, JSON.stringify(m, null, 2) + '\n');
    enlazar(m.paquetes);
    verificar();
  } else throw new Error('Orden desconocida: ' + orden);
} catch (e) { console.error('✕ ' + e.message); process.exit(1); }
