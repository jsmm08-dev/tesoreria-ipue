<!-- Quien lleva varias congregaciones elige de cuál es lo que va a hacer. -->
<script>
	import { sesion } from '#lib/comun/sesion.svelte.js';
</script>

<h1>¿De qué congregación es el ingreso?</h1>
<div class="metodos par">
	{#each sesion.u?.cs || [] as c, i (c.cod)}
		<button class="opt" data-i={i} onclick={() => sesion.elegir(c)}>
			<div><b>{c.nombre}</b><span>{c.cod} · Distrito {c.dist}</span></div>
		</button>
	{/each}
</div>
