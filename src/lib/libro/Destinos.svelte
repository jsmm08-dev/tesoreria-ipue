<!-- A dónde va en la nacional lo local que no pasa por la caja: a uno de los fondos de la congregación o, si es un cruce, a un aporte. -->
<script>
	import * as N from './nucleo.js';
	import { esAporte, libro, nombreC } from './libro.svelte.js';
	import Opciones from './Opciones.svelte';

	/** dato: nombre del atributo data- de los botones y del desplegable (dato + 'x'). */
	let { dato, sel, alElegir } = $props();
	const cruce = $derived(!N.DESTINOS[sel] && N.esDestino(sel, libro.L.cat));
</script>

<div class="fchips" role="group" aria-label="Fondo de la congregación en la nacional">
	{#each Object.keys(N.DESTINOS) as k (k)}
		<button type="button" class="fchip" {...{ ['data-' + dato]: k }} aria-pressed={sel === k} onclick={() => alElegir(k)}>{N.DESTINOS[k]}</button>
	{/each}
</div>
<select class="in lb-sel lb-cruce" id="{dato}x" aria-label="Otro destino: un aporte" value={cruce ? sel : ''} onchange={(ev) => ev.currentTarget.value && alElegir(ev.currentTarget.value)}>
	<option value="">Otro destino: un aporte (cruce)…</option>
	<Opciones filtro={esAporte} />
</select>
{#if cruce}
	<p class="lb-avisos" style="margin:0">Cruce: se declara a la nacional como «{nombreC(sel)}». Si en la caja había efectivo recogido para ese aporte, pasa a ser fondo local.</p>
{/if}
