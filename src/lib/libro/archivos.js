/* Libro diario · archivos: justificantes (fotos y PDF) y descargas hechas en el dispositivo. */
import { idTemp } from '../comun/formato.js';

export { bajar, enMarco } from '../comun/descargas.js';

export const MAX_ARCHIVO = 6 * 1048576;
let urls = [];
/** Dirección temporal para enseñar un archivo guardado. Se sueltan todas al cambiar de pantalla (soltar). */
export function urlDe(tipo, datos) {
	const u = URL.createObjectURL(new Blob([datos], { type: tipo || '' }));
	urls.push(u);
	return u;
}
export function soltar() {
	urls.forEach((u) => URL.revokeObjectURL(u));
	urls = [];
}
function leerBuffer(blob) {
	return new Promise((ok, mal) => {
		const r = new FileReader();
		r.onload = () => ok(r.result);
		r.onerror = () => mal(new Error('No se pudo leer el archivo.'));
		r.readAsArrayBuffer(blob);
	});
}
/** Reduce una foto a 1.600 px de lado mayor, en JPEG: el tique se lee igual y ocupa mucho menos en el dispositivo. */
function reducir(file) {
	return new Promise((ok) => {
		if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return ok(file);
		const url = URL.createObjectURL(file), img = new Image();
		img.onload = () => {
			const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
			if (k === 1 && file.size < 400000) {
				URL.revokeObjectURL(url);
				return ok(file);
			}
			const c = document.createElement('canvas');
			c.width = Math.round(img.naturalWidth * k);
			c.height = Math.round(img.naturalHeight * k);
			c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
			URL.revokeObjectURL(url);
			c.toBlob((b) => ok(b || file), 'image/jpeg', 0.8);
		};
		img.onerror = () => {
			URL.revokeObjectURL(url);
			ok(file);
		};
		img.src = url;
	});
}
/** Prepara los archivos elegidos: [{ id, n (nombre), t (tipo), b (bytes), datos }]. */
export function prepararArchivos(lista) {
	return Promise.all(
		Array.prototype.map.call(lista, (f) => {
			if (!/^image\/|^application\/pdf$/.test(f.type)) return Promise.reject(new Error('Solo se admiten fotos y PDF.'));
			return reducir(f).then((b) => {
				if (b.size > MAX_ARCHIVO) throw new Error('«' + f.name + '» pesa demasiado: el máximo son 6 MB.');
				return leerBuffer(b).then((datos) => ({ id: idTemp(), n: b !== f ? String(f.name || 'foto').replace(/\.\w+$/, '') + '.jpg' : f.name || 'justificante', t: b.type || f.type, b: datos.byteLength, datos }));
			});
		})
	);
}
