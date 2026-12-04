<!-- La declaración que se está haciendo, a la vista junto al asistente cuando hay sitio: en qué paso se está y lo que lleva puesto.
     Solo se pinta en pantallas anchas; en el móvil el último paso («Revisar») enseña lo mismo. -->
<script>
	import { eur, fechaTxt } from '../comun/formato.js';
	import { sesion } from '../comun/sesion.svelte.js';
	import { MET, PASOS, TIPOS } from './catalogo.js';
	import { conceptoEsperado, lineasDe, totalDesglose } from './reglas.js';

	/** d: la declaración. n: el paso en el que se está, de 1 a 4. */
	let { d, n } = $props();
	const lineas = $derived(lineasDe(d)), total = $derived(totalDesglose(d));
	const hora = $derived(String(d.fecha || '').slice(11, 16));
</script>

<section class="card" id="resumen">
	<div class="shead"><h2>Tu declaración</h2></div>
	<ol class="pasos-v">
		{#each PASOS as p, i (p)}
			<li class:hecho={i + 1 < n} class:ahora={i + 1 === n} aria-current={i + 1 === n ? 'step' : undefined}><b>{i + 1 < n ? '✓' : i + 1}</b><span>{p}</span></li>
		{/each}
	</ol>
	<dl class="lb-det" style="margin-top:14px">
		<dt>Método</dt>
		<dd>{d.m ? MET[d.m] + (d.m === 'ef' ? ' · ' + TIPOS[d.t].n : '') : 'Sin elegir'}</dd>
		{#if d.m === 'ef'}<dt>Concepto del cajero</dt><dd><b>{conceptoEsperado(d.t, sesion.c)}</b></dd>{/if}
		{#if d.m}<dt>Fecha</dt><dd>{fechaTxt(d.fecha) || '—'}{hora ? ' · ' + hora : ''}</dd>{/if}
		{#if n > 2}<dt>Justificante</dt><dd>{d.archivos.length ? (d.archivos.length === 1 ? '1 archivo' : d.archivos.length + ' archivos') : 'Falta la foto'}</dd>{/if}
	</dl>
	{#if n > 1}
		<div class="recibo" style="margin-top:14px">
			<h3>Desglose</h3>
			{#each lineas as l, i (i)}<div class="rl"><span>{l[0]}</span><span>{eur(l[1])}</span></div>{:else}<p class="nota" style="margin:6px 0 0">Aún no hay importes.</p>{/each}
			<div class="rl tot"><span>Total</span><span>{eur(total)}</span></div>
		</div>
	{/if}
</section>
