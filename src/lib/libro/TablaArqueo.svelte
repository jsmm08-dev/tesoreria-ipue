<!-- Detalle de un arqueo guardado: lo contado, lo que da el libro y la diferencia. -->
<script>
	import { sesion } from '../comun/sesion.svelte.js';
	import { cuando, eur } from './formato.js';
	import * as N from './nucleo.js';

	let { a } = $props();
	const c = $derived(sesion.c);
	const moneda = (d) => (d >= 100 ? d / 100 + ' €' : d + ' cts');
</script>

<table class="lb-tabla">
	<thead><tr><th>Billete o moneda</th><th>Cantidad</th><th>Importe</th></tr></thead>
	<tbody>
		{#each N.DENOMINACIONES.filter((x) => a.cant[x]) as x (x)}<tr><td>{moneda(x)}</td><td>{a.cant[x]}</td><td>{eur(a.cant[x] * x)}</td></tr>{/each}
	</tbody>
	<tfoot>
		<tr><td colspan="2">Contado</td><td>{eur(a.total)}</td></tr>
		{#if a.apartado}<tr><td colspan="2">Menos lo que no es del libro</td><td>{eur(-a.apartado)}</td></tr>{/if}
		<tr><td colspan="2">Efectivo según el libro</td><td>{eur(a.esperado)}</td></tr>
		<tr><td colspan="2">Arqueo</td><td>{eur(a.dif, true)}</td></tr>
	</tfoot>
</table>
<p class="nota" style="margin:8px 0 0">{c.nombre} · {c.cod} · {cuando(a.en)} · {a.por || ''}{#if a.nota}<br />{a.nota}{/if}</p>
