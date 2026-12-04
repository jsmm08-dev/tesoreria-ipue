<!-- Campo de fecha de un apunte: dentro del año del libro y nunca después de hoy. -->
<script>
	import { fmax, libro } from './libro.svelte.js';

	let { id, value = $bindable(), onchange } = $props();
</script>

<input class="in" {id} type="date" bind:value min="{libro.L.anio}-01-01" max={fmax()} {onchange} />
