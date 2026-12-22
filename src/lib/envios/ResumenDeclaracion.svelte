<!-- La declaración que se está haciendo, a la vista junto al asistente cuando hay sitio: en qué paso se está y lo que lleva puesto.
     Los pasos ya hechos se pueden pulsar para volver a ellos y cambiar algo: lo escrito se conserva.
     Solo se pinta en pantallas anchas; en el móvil el último paso («Revisar») enseña lo mismo. -->
<script>
	import { eur, fechaTxt } from '../comun/formato.js';
	import { sesion } from '../comun/sesion.svelte.js';
	import { MET, PASOS, TIPOS } from './catalogo.js';
	import { conceptoEsperado, lineasPorAmbito, totalDesglose } from './reglas.js';

	/** d: la declaración. n: el paso en el que se está, de 1 a 4. alIr(i): volver al paso i (de 0 a 3). */
	let { d, n, alIr } = $props();
	const ambitos = $derived(lineasPorAmbito(d)), total = $derived(totalDesglose(d));
	const hora = $derived(String(d.fecha || '').slice(11, 16));
</script>

<section class="card" id="resumen">
	<div class="shead"><h2>Tu declaración</h2></div>
	<ol class="pasos-v">
		{#each PASOS as p, i (p)}
			<li class:hecho={i + 1 < n} class:ahora={i + 1 === n} aria-current={i + 1 === n ? 'step' : undefined}>
				{#if i + 1 < n && alIr}
					<button data-ir={i} title="Volver a «{p}»" onclick={() => alIr(i)}><b>✓</b><span>{p}</span></button>
				{:else}
					<b>{i + 1 < n ? '✓' : i + 1}</b><span>{p}</span>
				{/if}
			</li>
		{/each}
	</ol>
	{#if n > 1 && alIr}<p class="nota pasos-nota">Pulsa un paso hecho para volver a él. Lo que llevas escrito no se pierde.</p>{/if}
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
			{#each ambitos.nac as l, i (i)}<div class="rl"><span>{l[0]}</span><span>{eur(l[1])}</span></div>{/each}
			{#if ambitos.dis.length}<div class="rl rl-dis"><span>Lo distrital</span></div>{#each ambitos.dis as l, i (i)}<div class="rl"><span>{l[0]}</span><span>{eur(l[1])}</span></div>{/each}{/if}
			{#if !ambitos.nac.length && !ambitos.dis.length}<p class="nota" style="margin:6px 0 0">Aún no hay importes.</p>{/if}
			<div class="rl tot"><span>Total</span><span>{eur(total)}</span></div>
		</div>
	{/if}
</section>
