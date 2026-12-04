<!-- Incidencias: conversaciones con Recaudación sobre los envíos. -->
<script>
	import { ir } from '#lib/comun/ir.js';
	import { sesion } from '#lib/comun/sesion.svelte.js';
	import Chat from '#lib/envios/Chat.svelte';
	import { cargarInicio, envios, incAbiertas, pendienteInc, resuelta } from '#lib/envios/envios.svelte.js';

	const c = $derived(sesion.c);
	let error = $state('');
	function cargar() {
		error = '';
		cargarInicio().catch((e) => (error = e.message));
	}
	if (envios.avisos == null) cargar();

	const abiertas = $derived(incAbiertas().slice().sort((a, b) => pendienteInc(b) - pendienteInc(a)));
	const resueltas = $derived((envios.hist?.envios || []).filter((e) => e.incidencia && e.incidencia.hilo && e.incidencia.hilo.length && resuelta(e.incidencia)).slice(0, 10));
</script>

{#if envios.avisos == null}
	{#if error}
		<p class="card err">{error}</p>
		<button class="btn" id="re" onclick={cargar}>Reintentar</button>
	{:else}
		<p class="nota">Cargando…</p>
	{/if}
{:else if c}
	<div class="volver">
		<button id="vol" aria-label="Volver al inicio" onclick={() => ir('/envios')}>‹</button>
		<div><h1>Incidencias</h1><p class="nota" style="margin:0">{c.nombre} · {c.cod}</p></div>
	</div>
	<p class="nota" style="margin:0 0 14px">Conversaciones con Recaudación sobre sus envíos. Puede escribir las veces que necesite; Recaudación las da por resueltas cuando está todo aclarado.</p>
	<div class="rj r2 alto">
		{#each abiertas as a (a.id)}
			<Chat {a} conCaja />
		{:else}
			<section class="card todo"><p class="vacio" style="margin:0">No tiene incidencias abiertas.</p></section>
		{/each}
	</div>
	{#if resueltas.length}
		<h2 style="margin:22px 0 10px;font-size:19px">Resueltas</h2>
		<div class="rj r2 alto">
			{#each resueltas as e, i (e.id + ':' + i)}
				<Chat a={{ id: e.incidencia.id, envio: e.id, estado: e.incidencia.estado, titulo: 'Incidencia en su envío ' + e.id, hilo: e.incidencia.hilo }} />
			{/each}
		</div>
	{/if}
{/if}
