<!-- Hoja que sube desde abajo (en la tableta, ventana centrada). Se cierra con Escape, con el fondo o con lo que ponga quien la use.
     Con «lado», en pantallas anchas se abre como panel a la derecha: es para las fichas que acompañan a una lista, que así sigue a la vista. -->
<script>
	import { enCuerpo } from './dom.js';

	let { alCerrar, children, etiqueta = '', tituloId = '', lado = false } = $props();
	let velo = $state();

	// Con dos hojas abiertas (la ficha y la foto de un justificante), Escape cierra solo la de arriba.
	function tecla(ev) {
		if (ev.key !== 'Escape') return;
		const todas = document.querySelectorAll('.velo');
		if (todas[todas.length - 1] === velo) alCerrar?.();
	}
</script>

<svelte:document onkeydown={tecla} />
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="velo" class:lado bind:this={velo} {@attach enCuerpo} onclick={(ev) => ev.target === velo && alCerrar?.()}>
	<div class="hoja" role="dialog" aria-modal="true" aria-label={etiqueta || undefined} aria-labelledby={tituloId || undefined}>
		<div class="asa"></div>
		{@render children()}
	</div>
</div>
