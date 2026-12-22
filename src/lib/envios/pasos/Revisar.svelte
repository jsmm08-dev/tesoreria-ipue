<!-- Paso 4: comprobaciones, resumen y envío. Lo que no cuadra no impide enviar: llega a Recaudación como incidencia, con una explicación. -->
<script>
	import { CONF, cred, llamar } from '../../comun/api.js';
	import { eur, num } from '../../comun/formato.js';
	import { sesion } from '../../comun/sesion.svelte.js';
	import { toast } from '../../comun/ui.svelte.js';
	import { TIPOS } from '../catalogo.js';
	import { envios } from '../envios.svelte.js';
	import { comprobar, lineasPorAmbito, totalDesglose } from '../reglas.js';

	let { d = $bindable(), alVolver, alEnviar } = $props();
	let enviando = $state(false), error = $state(''), area = $state();
	const R = $derived(comprobar(d, sesion.c, CONF)), inc = $derived(R.filter((r) => r.k === 'no'));
	const titulo = $derived(d.m === 'ef' ? 'Ingreso en cajero · ' + TIPOS[d.t].n : d.m === 'tpv' ? 'TPV · ' + (d.tpv === 'otro' ? d.tpvOtro : d.tpv) : 'Bizum');
	const ambitos = $derived(lineasPorAmbito(d));
	const conImporte = (lista) => lista.filter((o) => num(o.imp)).map((o) => ({ desc: o.desc, imp: num(o.imp) }));

	function enviar() {
		if (inc.length && !String(d.expl || '').trim()) {
			toast('Escribe una explicación para Recaudación');
			area?.focus();
			return;
		}
		enviando = true;
		error = '';
		const lineas = {};
		Object.keys(d.lin).forEach((k) => num(d.lin[k]) && (lineas[k] = num(d.lin[k])));
		llamar('declarar', {
			...cred(), envio: d.envio, tipo: d.t, mixto: !!d.mixto, fecha: d.fecha, banco: d.banco,
			tpv: d.m === 'tpv' ? (d.tpv === 'otro' ? String(d.tpvOtro || '').replace(/\s/g, '').toUpperCase() : d.tpv) : '',
			lineas, otros: conImporte(d.otros), otrosDistritales: conImporte(d.otrosD),
			bizum: d.m === 'biz' ? d.biz.filter((b) => b.n.trim() || num(b.imp)).map((b) => ({ nombre: b.n, dni: b.dni, imp: num(b.imp) })) : [],
			justificantes: d.archivos.filter((a) => a.id).map((a) => a.id),
			importeJustificante: num(d.leido.imp), conceptoLeido: d.leido.conc || '', fechaLeida: d.leido.fecha || '',
			lecturaB: d.lecB ? { importe: d.lecB.importe, fecha: d.lecB.fecha, hora: d.lecB.hora, concepto: d.lecB.concepto } : null,
			explicacion: d.expl || ''
		}, d).then(
			(r) => {
				envios.hist = null;   // el historial se vuelve a pedir, ya con este envío
				alEnviar(r);
			},
			(e) => {
				enviando = false;
				error = e.message;
			}
		);
	}
</script>

<h1>Revisa y envía</h1>
<section class="card">
	{#each R as r, i (i)}
		<div class="chk {r.k}"><b>{r.k === 'ok' ? '✓' : r.k === 'no' ? '✕' : '!'}</b><span>{r.t}</span></div>
	{/each}
</section>
<div class="recibo">
	<h3>{titulo}</h3>
	{#each ambitos.nac as l, i (i)}<div class="rl"><span>{l[0]}</span><span>{eur(l[1])}</span></div>{/each}
	{#if ambitos.dis.length}<div class="rl rl-dis"><span>Lo distrital</span></div>{#each ambitos.dis as l, i (i)}<div class="rl"><span>{l[0]}</span><span>{eur(l[1])}</span></div>{/each}{/if}
	<div class="rl tot"><span>Total</span><span>{eur(totalDesglose(d))}</span></div>
</div>
{#if inc.length}
	<section class="card">
		<label class="lbl" for="ex">Explica la diferencia a Recaudación</label>
		<textarea class="in" id="ex" placeholder="Por ejemplo: faltó anotar 2 € de una ofrenda misionera" bind:value={d.expl} bind:this={area}></textarea>
		<p class="nota">Puedes volver atrás y corregir, o enviarlo así: llegará como incidencia.</p>
	</section>
{/if}
<p class="err" id="err" role="alert">{error}</p>
<div class="bar">
	<button class="btn" id="atr" onclick={alVolver}>Atrás</button>
	<button class="btn pri" id="env" disabled={enviando} onclick={enviar}>{enviando ? 'Enviando…' : inc.length ? 'Enviar con incidencia' : 'Enviar'}</button>
</div>
