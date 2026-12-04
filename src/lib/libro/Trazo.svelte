<!-- Pinta una firma guardada. Solo admite lo que escribe el recuadro de firmar: M, L, cifras, puntos y espacios. -->
<script>
	let { d } = $props();
</script>

<svg class="lb-trazo" viewBox="0 0 300 120" aria-hidden="true">
	<path d={String(d || '').replace(/[^ML0-9. ]/g, '')} fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
</svg>
