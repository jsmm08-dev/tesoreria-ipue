/* Justificantes: reducir la foto antes de subirla y leerla en el propio móvil (lectura B, con Tesseract). */
import { asset } from '$app/paths';
import { VENDOR } from '../vendor.js';
import { parsear } from './reglas.js';

const rutaVendor = (p) => new URL(asset('vendor/' + p), location.href).href;

/** Reduce una foto a 1.600 px de lado mayor, en JPEG: se lee igual (el servidor no usa más) y sube y se lee antes. Lo que no es foto (un PDF) se deja como está. */
export function reducir(file) {
	return new Promise((res) => {
		if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return res(file);
		const url = URL.createObjectURL(file), img = new Image();
		img.onload = () => {
			const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
			if (k === 1 && file.size < 1048576) {
				URL.revokeObjectURL(url);
				return res(file);
			}
			const c = document.createElement('canvas');
			c.width = Math.round(img.naturalWidth * k);
			c.height = Math.round(img.naturalHeight * k);
			c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
			URL.revokeObjectURL(url);
			c.toBlob((b) => res(b ? new File([b], 'justificante.jpg', { type: 'image/jpeg' }) : file), 'image/jpeg', 0.82);
		};
		img.onerror = () => {
			URL.revokeObjectURL(url);
			res(file);
		};
		img.src = url;
	});
}
export function base64(blob) {
	return new Promise((res, rej) => {
		const r = new FileReader();
		r.onload = () => res(String(r.result).split(',')[1]);
		r.onerror = rej;
		r.readAsDataURL(blob);
	});
}

let listo = null;
/** Carga el lector la primera vez que hace falta. Es una copia propia: la página no carga código de fuera. */
function cargarTesseract() {
	if (window.Tesseract) return Promise.resolve();
	if (listo) return listo;
	listo = new Promise((res, rej) => {
		const s = document.createElement('script');
		s.src = rutaVendor('tesseract/' + VENDOR.tesseract + '/tesseract.min.js');
		if (VENDOR.sri) s.integrity = VENDOR.sri;
		s.onload = res;
		s.onerror = () => {
			listo = null;
			rej(new Error('No se pudo cargar el lector.'));
		};
		document.head.appendChild(s);
	});
	return listo;
}
/** Lee una foto en el móvil y saca importe, fecha, hora y concepto. Si no se puede, devuelve null. */
export function leerEnMovil(blob) {
	return cargarTesseract()
		.then(() => window.Tesseract.recognize(blob, 'spa', { workerPath: rutaVendor('tesseract/' + VENDOR.tesseract + '/worker.min.js'), corePath: rutaVendor('tesseract-core/' + VENDOR.core + '/'), langPath: rutaVendor('tessdata-spa/' + VENDOR.datos), workerBlobURL: false }))
		.then((r) => parsear(r.data && r.data.text))
		.catch(() => null);
}
