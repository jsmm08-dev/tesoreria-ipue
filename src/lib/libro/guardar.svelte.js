/* Libro diario · estado de un formulario que guarda apuntes: error, avisos y la segunda pulsación que piden los avisos. */
import { guardarApuntes, revisar } from './libro.svelte.js';

export class Guardado {
	error = $state('');
	avisos = $state('');
	/** Hay avisos a la vista: la siguiente pulsación guarda de todos modos. */
	confirmar = $state(false);
	ocupado = $state(false);
	/** Ya se ha intentado guardar: los importes mal escritos se señalan. */
	revisado = $state(false);

	/** Si se cambia algo después de un aviso, hay que volver a revisar. */
	tocar() {
		if (this.confirmar) {
			this.confirmar = false;
			this.avisos = '';
		}
	}
	fallo(texto) {
		this.confirmar = false;
		this.avisos = '';
		this.error = texto;
		return false;
	}
	/** Revisa y guarda. `malos`: importes que no se entienden; `previo`: se hace justo antes de guardar (los archivos de los justificantes).
	 *  Devuelve una promesa con true si se guardó. */
	async intentar(lista, { malos = 0, previo = null } = {}) {
		this.revisado = true;
		if (malos) return this.fallo('Hay un importe que no se entiende. Escríbelo con dos decimales como mucho, por ejemplo 125,50.');
		if (!lista.length) return this.fallo('Escribe al menos un importe.');
		const r = revisar(lista);
		if (r.errores.length) return this.fallo(r.errores.join(' '));
		if (r.avisos.length && !this.confirmar) {
			this.confirmar = true;
			this.error = '';
			this.avisos = r.avisos.join(' ');
			return false;
		}
		this.ocupado = true;
		try {
			if (previo) await previo();
			await guardarApuntes(lista);
			return true;
		} catch (e) {
			this.ocupado = false;
			return this.fallo(e.message);
		}
	}
}
