<!-- Opciones de un desplegable de conceptos, agrupadas como en el catálogo. Va dentro de un <select>. -->
<script>
	import * as N from './nucleo.js';
	import { libro } from './libro.svelte.js';

	/** filtro: función que dice qué conceptos se ofrecen. */
	let { filtro } = $props();
	const grupos = $derived.by(() => {
		const porG = {}, cat = libro.L.cat;
		Object.keys(cat).forEach((k) => filtro(cat[k]) && (porG[cat[k].g] = porG[cat[k].g] || []).push(cat[k]));
		return Object.keys(N.GRUPOS).filter((g) => porG[g]).map((g) => ({ g, n: N.GRUPOS[g], lista: porG[g] }));
	});
</script>

{#each grupos as x (x.g)}
	<optgroup label={x.n}>
		{#each x.lista as c (c.id)}<option value={c.id}>{c.n}</option>{/each}
	</optgroup>
{/each}
