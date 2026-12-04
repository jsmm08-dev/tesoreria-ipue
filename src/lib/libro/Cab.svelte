<!-- Cabecera de una pantalla del libro, con el botón de volver. En el tablero (pantallas anchas) no hay botón: se navega con la barra lateral,
     y la congregación ya está en la cabecera general. -->
<script>
	import { ir } from '../comun/ir.js';
	import { pantalla } from '../comun/pantalla.svelte.js';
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
	<div><h1>{titulo}</h1><p class="nota" style="margin:0">{#if pantalla.ancha}Libro de {libro.L?.anio}{:else}{c?.nombre} · {c?.cod} · {libro.L?.anio}{/if}</p></div>
</div>
