<!-- «Ya está declarado»: enlaza un ingreso del libro con el envío que se hizo por otro lado, o lo marca como declarado. -->
<script>
	import Hoja from '../comun/Hoja.svelte';
	import { MES3, eur as euros, fISO } from '../comun/formato.js';
	import { toast } from '../comun/ui.svelte.js';
	import { enlazar } from './declarar.js';
	import { eur } from './formato.js';
	import { libro } from './libro.svelte.js';
	import * as N from './nucleo.js';

	/** g: el ingreso o el cobro (de depositos() o cobros()). envios: el historial de Envíos, si se pudo traer. */
	let { g, envios = [], alCerrar } = $props();
	let numero = $state(''), error = $state(''), ocupado = $state(false);
	const METODO = { tpv: 'TPV', biz: 'Bizum' };
	// Los envíos que pueden ser este: mismo método, mismo importe, de esos días y sin enlazar todavía.
	const candidatos = $derived.by(() => {
		const usados = {};
		N.vigentes(libro.L.mov).forEach((m) => m.env && m.env.id && (usados[m.env.id] = 1));
		return envios.filter((e) => e.metodo === (METODO[g.t] || 'Cajero') && Math.round(e.total * 100) === g.total && !usados[e.id] && Math.abs(N.diasEntre(g.f, String(e.fecha).slice(0, 10))) <= 10).slice(0, 5);
	});

	function marcar(id) {
		ocupado = true;
		enlazar({ lib: libro.L.lib, ids: g.apuntes.map((x) => x.id), dz: g.diezmos.map((x) => x.id) }, id).then(
			() => {
				toast(id ? 'Enlazado con el envío ' + id : 'Marcado como declarado');
				alCerrar();
			},
			(e) => {
				ocupado = false;
				error = e.message;
			}
		);
	}
</script>

<Hoja {alCerrar}>
	<h2 class="lb-h">Ya está declarado</h2>
	<p class="nota">Si este ingreso de {eur(g.total)} ya se declaró en Envíos, enlázalo con su envío para que el libro lo sepa.</p>
	{#if candidatos.length}
		<p class="sec">Puede ser este envío</p>
		{#each candidatos as e, i (e.id + ':' + i)}
			{@const f = fISO(e.fecha)}
			<button class="envio" data-cand={e.id} disabled={ocupado} onclick={() => marcar(e.id)}>
				<span class="tx"><b>{e.id}</b><small>{f.getDate()} {MES3[f.getMonth()]} · {e.metodo}{e.metodo === 'Cajero' ? ' · ' + e.tipo : ''}</small></span>
				<span class="im"><b>{euros(e.total)}</b><span class="pill p-re">Es este</span></span>
			</button>
		{/each}
	{/if}
	<label class="lbl" for="ynum" style="margin-top:12px">N.º del envío (si lo sabes)</label>
	<input class="in" id="ynum" maxlength="40" autocomplete="off" placeholder="{libro.L.lib.split('-')[0]}-{g.f.slice(2, 4)}{g.f.slice(5, 7)}-001" bind:value={numero} />
	<p class="err" id="yerr" role="alert">{error}</p>
	<div class="lb-acc" style="margin-top:12px">
		<button class="btn" id="yno" onclick={alCerrar}>Cancelar</button><button class="btn pri" id="ysi" disabled={ocupado} onclick={() => marcar(numero.trim())}>Marcar como declarado</button>
	</div>
</Hoja>
