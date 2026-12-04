<!-- Saludo con la congregación en uso. -->
<script>
	import { dePila } from './formato.js';
	import { sesion } from './sesion.svelte.js';

	let { cambiar = false } = $props();
	const u = $derived(sesion.u), c = $derived(sesion.c);
</script>

{#if c}
	<div class="hola">
		<p class="gsm">Dios te bendiga, {dePila(u.nombre)}.</p>
		<h1>{c.nombre}</h1>
		<div class="chips">
			<span class="chip">{c.cod}</span><span class="chip">Distrito {c.dist}</span><span class="chip">{c.rol || 'Pastor'}</span>
			{#if cambiar && u.cs.length > 1}<button class="lnk" id="otra" style="padding:0 4px" onclick={() => sesion.elegir(null)}>Cambiar de congregación</button>{/if}
		</div>
	</div>
{/if}
