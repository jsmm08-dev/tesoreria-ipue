<!-- Caja de errores y avisos de un formulario que guarda apuntes (g: Guardado). -->
<script>
	let { g, id } = $props();
</script>

<p class={g.avisos ? 'lb-avisos' : 'err'} {id} role="alert">{g.avisos || g.error}</p>
