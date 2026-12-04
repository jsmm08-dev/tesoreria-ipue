<!-- Otra entrada: lo que no viene de un culto (una transferencia, un préstamo, un voto o un donativo aparte). -->
<script>
	import { alIntro } from '#lib/comun/dom.js';
	import { idTemp } from '#lib/comun/formato.js';
	import { ir } from '#lib/comun/ir.js';
	import { pantalla } from '#lib/comun/pantalla.svelte.js';
	import { toast } from '#lib/comun/ui.svelte.js';
	import Aviso from '#lib/libro/Aviso.svelte';
	import Cab from '#lib/libro/Cab.svelte';
	import Contexto from '#lib/libro/Contexto.svelte';
	import ConceptoNuevo from '#lib/libro/ConceptoNuevo.svelte';
	import Destinos from '#lib/libro/Destinos.svelte';
	import Fecha from '#lib/libro/Fecha.svelte';
	import { importeMalo } from '#lib/libro/formato.js';
	import { Guardado } from '#lib/libro/guardar.svelte.js';
	import { ctxN, fmax, libro } from '#lib/libro/libro.svelte.js';
	import * as N from '#lib/libro/nucleo.js';
	import Opciones from '#lib/libro/Opciones.svelte';

	const L = $derived(libro.L), g = new Guardado();
	let d = $state({ f: fmax(), c: 'OL', via: 'ef', dn: N.DESTINOS[libro.L.meta.regla] ? libro.L.meta.regla : 'AL', t: '', d: '', imp: '' });
	let nuevo = $state(false);
	const ancha = $derived(pantalla.ancha);

	const esEntrada = (c) => c.nat !== 'S';
	// Lo local que no entra en efectivo va a la nacional: hay que decir a qué fondo o a qué aporte.
	const conDestino = $derived(d.via !== 'ef' && L.cat[d.c] && L.cat[d.c].dest === 'local');
	const quienes = $derived([...new Set(L.mov.filter((m) => m.cl === 'ent' && !m.lote && m.t).map((m) => m.t))].slice(0, 60));

	async function guardar() {
		const dn = d.via === 'ef' ? '' : N.destinoNacional(L.cat[d.c], d.dn, L.cat);
		const m = N.nuevoApunte({ id: idTemp(), n: N.siguienteNumero(L.mov), f: d.f, cl: 'ent', via: d.via, c: d.c, dn, t: d.t, d: d.d, imp: N.centimos(d.imp) }, ctxN());
		if (await g.intentar(m.imp > 0 ? [m] : [], { malos: importeMalo(d.imp) ? 1 : 0 })) {
			toast('Entrada guardada');
			ir('/libro');
		}
	}
</script>

<div class="pg" class:una={!ancha}>
	<div class="pg-top"><Cab titulo="Otra entrada" dentro /></div>
	<div class="pg-main">
		<form class="card lb-form" id="nform" novalidate {@attach alIntro(guardar, () => g.tocar())}>
			<p class="nota" style="margin:0">Un ingreso que no viene de un culto: una transferencia, un préstamo, un voto o un donativo aparte.</p>
			<div class="grid2">
				<div><label class="lbl" for="nf">Fecha</label><Fecha id="nf" bind:value={d.f} /></div>
				<div>
					<label class="lbl" for="ni">Importe</label>
					<input class="in" id="ni" inputmode="decimal" placeholder="0,00" autocomplete="off" bind:value={d.imp} aria-invalid={g.revisado && importeMalo(d.imp) ? 'true' : undefined} />
				</div>
			</div>
			<div>
				<label class="lbl" for="nc">Concepto</label>
				<select class="in lb-sel" id="nc" bind:value={d.c} onchange={() => g.tocar()}><Opciones filtro={esEntrada} /></select>
				<button type="button" class="lnk" id="nnuevo" onclick={() => (nuevo = true)}>Concepto nuevo</button>
			</div>
			<div>
				<span class="lbl">Cómo entra</span>
				<div class="fchips" role="group" aria-label="Vía">
					{#each ['ef', 'tpv', 'biz', 'tr'] as v (v)}<button type="button" class="fchip" data-via={v} aria-pressed={d.via === v} onclick={() => ((d.via = v), g.tocar())}>{N.VIAS[v]}</button>{/each}
				</div>
				<p class="nota" style="margin:6px 0 0 4px">{d.via === 'ef' ? 'Entra en la caja.' : 'No pasa por la caja: entra directamente en la nacional.'}</p>
			</div>
			{#if conDestino}
				<div class="lb-form"><span class="lbl" style="margin:0">A dónde va en la nacional</span><Destinos dato="dn" sel={d.dn} alElegir={(v) => ((d.dn = v), g.tocar())} /></div>
			{/if}
			<div>
				<label class="lbl" for="nt">De quién o de qué actividad</label>
				<input class="in" id="nt" list="lde" maxlength="80" autocomplete="off" bind:value={d.t} />
				<datalist id="lde">{#each quienes as q (q)}<option value={q}></option>{/each}</datalist>
			</div>
			<div><label class="lbl" for="nd">Descripción</label><input class="in" id="nd" maxlength="200" autocomplete="off" bind:value={d.d} /></div>
			<Aviso {g} id="nerr" />
			<button type="button" class="btn pri full" id="ng" disabled={g.ocupado} onclick={guardar}>{g.confirmar ? 'Guardar de todos modos' : 'Guardar la entrada'}</button>
		</form>
	</div>
	{#if ancha}<div class="pg-side"><Contexto cl="ent" titulo="Últimas entradas aparte" filtro={(m) => !m.lote} /></div>{/if}
</div>
{#if nuevo}<ConceptoNuevo nat="E" vale={esEntrada} hecho={(c) => (d.c = c.id)} alCerrar={() => (nuevo = false)} />{/if}
