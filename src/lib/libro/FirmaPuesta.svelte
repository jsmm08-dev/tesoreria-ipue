<!-- Una firma en un documento: el dibujo (o la raya para firmar a mano), la función, y quién y cuándo. f: { por, en, t } o nada. -->
<script>
	import { cuando } from './formato.js';
	import { trazoDe } from './libro.svelte.js';
	import Trazo from './Trazo.svelte';

	let { f = null, titulo } = $props();
	const tz = $derived(f ? trazoDe(f.t) : null);
</script>

<div>
	{#if tz}<Trazo d={tz.d} />{:else}<u></u>{/if}<i></i><b>{titulo}</b><span>{#if f}{f.por} · {cuando(f.en)}{:else}&nbsp;{/if}</span>
</div>
