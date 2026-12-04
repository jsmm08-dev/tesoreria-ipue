/* Avisos breves, tema día / noche y portapapeles. */

export const aviso = $state({ texto: '', visible: false });
let espera;
/** Aviso breve en la parte de abajo de la pantalla. */
export function toast(texto) {
	aviso.texto = texto;
	aviso.visible = true;
	clearTimeout(espera);
	espera = setTimeout(() => (aviso.visible = false), 2600);
}

function leerTema() {
	if (typeof document === 'undefined') return 'light';
	return document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
}
export const tema = $state({ actual: leerTema() });
/** Cambia entre día y noche y lo recuerda en este navegador (static/tema.js lo recupera al abrir la página). */
export function cambiarTema() {
	tema.actual = leerTema() === 'dark' ? 'light' : 'dark';
	document.documentElement.dataset.theme = tema.actual;
	try {
		localStorage.setItem('tes.tema', tema.actual);
	} catch {
		// sin almacenamiento (un marco aislado): el tema dura lo que la página
	}
}

export function copiar(texto) {
	(navigator.clipboard ? navigator.clipboard.writeText(texto) : Promise.reject()).then(
		() => toast('Copiado'),
		() => toast('Mantén pulsado el texto para copiarlo')
	);
}
