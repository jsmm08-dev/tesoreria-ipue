<!-- De Envíos al libro: anota como entrega por el cajero un envío ya declarado, o lo enlaza con la entrega que ya estaba apuntada. -->
<script>
	import { idTemp } from '../comun/formato.js';
	import Aviso from './Aviso.svelte';
	import { enlazar } from './declarar.js';
	import { entregasComo, lineasDeEnvio } from './enlace.js';
	import { cap, eur, fechaLarga, plural } from './formato.js';
	import { Guardado } from './guardar.svelte.js';
	import { ctxN, libro } from './libro.svelte.js';
	import * as N from './nucleo.js';
	import Opciones from './Opciones.svelte';

	/** e: el envío, { id, fecha, total (euros), lineas: [casilla, nombre, euros] }. hecho: avisa cuando queda anotado. */
	let { e, hecho = null } = $props();
	const L = $derived(libro.L), g = new Guardado();
	// svelte-ignore state_referenced_locally (el envío que se anota no cambia mientras la pieza está abierta)
	const f = String(e.fecha).slice(0, 10);
	// svelte-ignore state_referenced_locally
	let lineas = $state(lineasDeEnvio(e.lineas, libro.L.cat));
	// Si en el libro hay una entrega por el cajero de ese importe sin declarar, lo más probable es que sea la misma.
	// svelte-ignore state_referenced_locally
	let iguales = $state.raw(entregasComo(e, libro.L.mov));
	let resultado = $state(''), ocupado = $state(false);

	const esEntregable = (c) => c.dest !== 'local';
	async function enlazarCon(x) {
		ocupado = true;
		try {
			await enlazar({ lib: L.lib, ids: x.apuntes.map((m) => m.id), dz: [] }, e.id);
			resultado = 'La entrega del ' + fechaLarga(x.f) + ' queda enlazada con este envío.';
			hecho?.();
		} catch (err) {
			g.fallo(err.message);
		}
		ocupado = false;
	}
	async function anotar() {
		if (lineas.some((l) => !l.c)) return g.fallo('Elige a qué concepto del libro corresponde cada línea.');
		const ctx = ctxN(), lote = 'e' + idTemp().slice(0, 12);
		let n = N.siguienteNumero(L.mov);
		const lista = lineas.map((l) => {
			const m = N.nuevoApunte({ id: idTemp(), n: n++, f, cl: 'entg', via: 'ef', c: l.c, imp: l.imp, lote, modo: 'cajero', t: L.cat[l.c].dest === 'dis' ? 'Recaudación distrital' : 'Recaudación nacional', d: /^O[TD]$/.test(l.cas) ? l.n : '' }, ctx);
			return N.conEnvio(m, e.id, ctx.quien, ctx.ahora);
		});
		if (await g.intentar(lista)) {
			resultado = 'Anotado en el libro: ' + plural(lista.length, 'apunte', 'apuntes') + ' de entrega por ' + eur(lista.reduce((s, m) => s + m.imp, 0)) + '.';
			hecho?.();
		}
	}
</script>

<section class="card lb-form lb-decl" data-anotar={e.id}>
	{#if resultado}
		<div><h2>En el libro diario</h2><p class="nota" style="margin:4px 0 0" id="anhecho">{resultado}</p></div>
	{:else if iguales.length}
		<div>
			<h2>¿Es esta entrega del libro?</h2>
			<p class="nota" style="margin:4px 0 0">En el libro diario hay una entrega por el cajero de ese mismo importe que está sin declarar.</p>
		</div>
		{#each iguales.slice(0, 3) as x (x.clave)}
			<button class="envio" data-igual={x.clave} disabled={ocupado} onclick={() => enlazarCon(x)}>
				<span class="tx"><b>{cap(fechaLarga(x.f))}</b><small>{plural(x.apuntes.length, 'concepto', 'conceptos')}</small></span>
				<span class="im"><b>{eur(x.total)}</b><span class="pill p-re">Es esta</span></span>
			</button>
		{/each}
		<Aviso {g} id="anerr" />
		<button class="lnk" id="anotra" onclick={() => (iguales = [])}>No: es otra entrega, anotarla nueva</button>
	{:else}
		<div>
			<h2>Anotarlo en el libro diario</h2>
			<p class="nota" style="margin:4px 0 0">Este efectivo salió de la caja. Se anota como entrega por el cajero del {fechaLarga(f)}, ya enlazada con el envío {e.id}.</p>
		</div>
		<div class="lb-lineas">
			{#each lineas as l, i (i)}
				{#if !l.elegir}
					<div class="rl"><span>{(L.cat[l.c] || {}).n}</span><span>{eur(l.imp)}</span></div>
				{:else}
					<div class="lb-elegir">
						<span>{l.n}</span><b>{eur(l.imp)}</b>
						<select class="in lb-sel" data-elige={i} aria-label="Concepto del libro para {l.n}" bind:value={l.c} onchange={() => ((g.error = ''), g.tocar())}>
							<option value="">¿Qué concepto del libro es?</option>
							<Opciones filtro={esEntregable} />
						</select>
					</div>
				{/if}
			{/each}
		</div>
		<Aviso {g} id="anerr" />
		<button type="button" class="btn pri full" id="ansi" disabled={g.ocupado} onclick={anotar}>{g.confirmar ? 'Anotar de todos modos' : 'Anotar la entrega en el libro'}</button>
	{/if}
</section>
