<!-- Lo que conviene tener a la vista al apuntar, cuando hay sitio al lado del formulario: cómo está la caja y los últimos apuntes de esa clase.
     Solo se pinta en pantallas anchas; en el móvil esos datos están en el inicio del libro. -->
<script>
	import Fila from './Fila.svelte';
	import { eur } from './formato.js';
	import { libro } from './libro.svelte.js';
	import * as N from './nucleo.js';

	/** cl: 'ent', 'sal' o 'entg'. titulo: el de la lista. filtro: cuáles de esa clase se enseñan. n: cuántos. */
	let { cl, titulo, filtro = () => true, n = 6 } = $props();
	const L = $derived(libro.L), s = $derived(N.saldos(L.mov, L.cat));
	const ultimos = $derived(N.ordenar(N.vigentes(L.mov)).filter((m) => m.cl === cl && filtro(m)).slice(0, n));
</script>

<section class="card" id="ctxcaja">
	<div class="shead"><h2>La caja, ahora</h2></div>
	<div class="lb-mes" style="margin:0">
		<div><span>Efectivo en caja</span><b>{eur(s.caja)}</b></div>
		<div><span>Fondo local</span><b>{eur(s.fondoLocal)}</b></div>
		<div><span>Pendiente de entregar</span><b>{eur(s.pendiente)}</b></div>
	</div>
</section>
<section class="card" id="ctxultimos">
	<div class="shead"><h2>{titulo}</h2></div>
	{#each ultimos as m (m.id)}<Fila {m} />{:else}<p class="vacio">Todavía no hay ninguno.</p>{/each}
</section>
