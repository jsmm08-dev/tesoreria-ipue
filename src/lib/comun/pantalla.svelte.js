/* La pantalla: su ancho, su alto y si está en vertical o en horizontal.
 * Cómo se reparte cada pantalla (columnas, tablas, rejillas) lo decide la hoja de estilos, con estas mismas medidas (src/anchos.css).
 * Aquí están para lo poco que cambia de estructura: la barra lateral y lo que solo se enseña cuando hay sitio para ello.
 * Nada de lo que se está escribiendo depende de esto: al girar una tableta o cambiar el tamaño de la ventana no se pierde. */

/** Anchos de la ventana, en píxeles, a partir de los cuales cambia la distribución. Si se tocan, hay que tocarlos también en src/anchos.css. */
export const TRAMOS = { media: 700, ancha: 1024, extra: 1500 };
/** Por debajo de este ancho, la barra lateral empieza plegada (solo iconos) para dejar sitio al contenido. En una pantalla táctil no:
 *  sin ratón no hay rótulo al pasar por encima de un icono, así que empieza con los nombres a la vista. */
const BARRA_ENTERA = 1280;
const CLAVE = 'tes.barra';

const hay = typeof window !== 'undefined';
const tactil = hay && navigator.maxTouchPoints > 0;
function recordada() {
	try {
		const v = localStorage.getItem(CLAVE);
		return v === '1' ? true : v === '0' ? false : null;
	} catch {
		return null;
	}
}

class Pantalla {
	ancho = $state(hay ? window.innerWidth : 390);
	alto = $state(hay ? window.innerHeight : 844);
	/** Lo que eligió la persona para la barra lateral: true (plegada), false (entera) o null (lo que convenga al ancho). */
	elegida = $state(hay ? recordada() : null);

	/** 'movil'; 'media' (tableta en vertical, móvil apaisado); 'ancha' (tableta en horizontal, ordenador) o 'extra' (monitor grande). */
	tramo = $derived(this.ancho >= TRAMOS.extra ? 'extra' : this.ancho >= TRAMOS.ancha ? 'ancha' : this.ancho >= TRAMOS.media ? 'media' : 'movil');
	media = $derived(this.ancho >= TRAMOS.media);
	ancha = $derived(this.ancho >= TRAMOS.ancha);
	extra = $derived(this.ancho >= TRAMOS.extra);
	horizontal = $derived(this.ancho > this.alto);
	plegada = $derived(this.elegida ?? (this.ancho < BARRA_ENTERA && !tactil));

	plegar() {
		this.elegida = !this.plegada;
		try {
			localStorage.setItem(CLAVE, this.elegida ? '1' : '0');
		} catch {
			// sin almacenamiento: vale mientras dure la página
		}
	}
}
export const pantalla = new Pantalla();

if (hay) {
	const medir = () => {
		pantalla.ancho = window.innerWidth;
		pantalla.alto = window.innerHeight;
	};
	window.addEventListener('resize', medir, { passive: true });
	window.addEventListener('orientationchange', medir, { passive: true });
}
