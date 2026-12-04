<!-- Nombre de un concepto con lo que va entre paréntesis en pequeño, para que quepa en las rejillas. -->
<script>
	import { nombreC } from './libro.svelte.js';

	let { id } = $props();
	const n = $derived(nombreC(id)), i = $derived(n.indexOf(' ('));
</script>

{#if i > 0}{n.slice(0, i)}<small>{n.slice(i + 2).replace(/\)$/, '')}</small>{:else}{n}{/if}
