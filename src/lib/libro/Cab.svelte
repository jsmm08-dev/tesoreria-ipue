<!-- Cabecera de una pantalla del libro, con el botón de volver. -->
<script>
	import { ir } from '../comun/ir.js';
	import { sesion } from '../comun/sesion.svelte.js';
	import { libro } from './libro.svelte.js';

	/** dentro: la pantalla cuelga del inicio del libro; si no, se vuelve a elegir entre Envíos y Libro. */
	let { titulo, dentro = false } = $props();
	const c = $derived(sesion.c);
	function volver() {
		if (dentro) return ir('/libro');
		sesion.ponerModo(null);
		ir('/portal');
	}
</script>

<div class="volver">
	<button id="lvol" aria-label={dentro ? 'Volver al libro' : 'Volver a elegir'} onclick={volver}>‹</button>
	<div><h1>{titulo}</h1><p class="nota" style="margin:0">{c?.nombre} · {c?.cod} · {libro.L?.anio}</p></div>
</div>
