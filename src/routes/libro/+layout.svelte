<!-- Libro diario: abre el libro de la congregación y del año en uso antes de pintar cualquiera de sus pantallas. -->
<script>
	import { beforeNavigate } from '$app/navigation';
	import { sesion } from '#lib/comun/sesion.svelte.js';
	import { soltar } from '#lib/libro/archivos.js';
	import Detalle from '#lib/libro/Detalle.svelte';
	import { ficha } from '#lib/libro/ficha.svelte.js';
	import { abrir, conLibro, libro } from '#lib/libro/libro.svelte.js';

	let { children } = $props();
	// Se abre al entrar y cada vez que se cambia de año (el libro se cierra y se abre el otro).
	$effect(() => {
		void libro.anio;
		if (sesion.c && conLibro() && !libro.L) abrir().catch(() => {});
	});
	beforeNavigate(() => {
		soltar();   // las fotos que se estuvieran enseñando
		ficha.id = '';
	});
</script>

{#if libro.L}
	{@render children()}
	{#if ficha.id}<Detalle id={ficha.id} alCerrar={() => (ficha.id = '')} />{/if}
{:else if libro.error}
	<p class="err">{libro.error}</p>
{:else}
	<p class="nota">Abriendo el libro…</p>
{/if}
