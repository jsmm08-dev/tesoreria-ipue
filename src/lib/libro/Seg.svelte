<!-- Dos o tres opciones excluyentes. pares: [[valor, texto]…]; `dato` es el nombre del atributo data- de cada botón. -->
<script>
	let { dato, sel, pares, alElegir } = $props();
</script>

<div class="lb-seg" role="group">
	{#each pares as x (x[0])}<button type="button" {...{ ['data-' + dato]: x[0] }} aria-pressed={sel === x[0]} onclick={() => alElegir(x[0])}>{x[1]}</button>{/each}
</div>
