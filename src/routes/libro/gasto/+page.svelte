<!-- Gasto o compra: se paga con el efectivo de la caja. Puede llevar la foto del tique o de la factura. -->
<script>
	import { alIntro } from '#lib/comun/dom.js';
	import { idTemp } from '#lib/comun/formato.js';
	import { ir } from '#lib/comun/ir.js';
	import { pantalla } from '#lib/comun/pantalla.svelte.js';
	import { toast } from '#lib/comun/ui.svelte.js';
	import { prepararArchivos, urlDe } from '#lib/libro/archivos.js';
	import Aviso from '#lib/libro/Aviso.svelte';
	import BotonArchivo from '#lib/libro/BotonArchivo.svelte';
	import Cab from '#lib/libro/Cab.svelte';
	import Contexto from '#lib/libro/Contexto.svelte';
	import ConceptoNuevo from '#lib/libro/ConceptoNuevo.svelte';
	import Fecha from '#lib/libro/Fecha.svelte';
	import { importeMalo, peso, plural } from '#lib/libro/formato.js';
	import { Guardado } from '#lib/libro/guardar.svelte.js';
	import { ctxN, fmax, libro, ponerAdjunto } from '#lib/libro/libro.svelte.js';
	import Miniatura from '#lib/libro/Miniatura.svelte';
	import * as N from '#lib/libro/nucleo.js';
	import Opciones from '#lib/libro/Opciones.svelte';

	const L = $derived(libro.L), g = new Guardado();
	let d = $state({ f: fmax(), c: 'GV', t: '', d: '', imp: '' });
	let adj = $state.raw([]);   // justificantes aún sin guardar: { id, n, t, b, datos, url }
	let nuevo = $state(false);
	const ancha = $derived(pantalla.ancha);

	const esGasto = (c) => c.nat !== 'E' && c.dest === 'local';
	const quienes = $derived([...new Set(L.mov.filter((m) => m.cl === 'sal' && m.t).map((m) => m.t))].slice(0, 60));

	function anadir(lista) {
		prepararArchivos(lista).then(
			(nuevos) => (adj = adj.concat(nuevos.map((a) => ({ ...a, url: /^image\//.test(a.t) ? urlDe(a.t, a.datos) : '' })))),
			(e) => g.fallo(e.message)
		);
	}
	async function guardar() {
		let m = N.nuevoApunte({ id: idTemp(), n: N.siguienteNumero(L.mov), f: d.f, cl: 'sal', via: 'ef', c: d.c, t: d.t, d: d.d, imp: N.centimos(d.imp) }, ctxN());
		adj.forEach((a) => (m = N.conAdjunto(m, a)));
		const previo = () => Promise.all(adj.map((a) => ponerAdjunto({ id: a.id, mov: m.id, tipo: a.t, datos: a.datos })));   // los archivos se guardan justo antes que el apunte
		if (await g.intentar(m.imp > 0 ? [m] : [], { malos: importeMalo(d.imp) ? 1 : 0, previo })) {
			toast('Gasto guardado' + (adj.length ? ' con ' + plural(adj.length, 'justificante', 'justificantes') : ''));
			ir('/libro');
		}
	}
</script>

<div class="pg" class:una={!ancha}>
	<div class="pg-top"><Cab titulo="Gasto o compra" dentro /></div>
	<div class="pg-main">
		<form class="card lb-form" id="gform" novalidate {@attach alIntro(guardar, () => g.tocar())}>
			<div class="grid2">
				<div><label class="lbl" for="gf">Fecha</label><Fecha id="gf" bind:value={d.f} /></div>
				<div>
					<label class="lbl" for="gi">Importe</label>
					<input class="in" id="gi" inputmode="decimal" placeholder="0,00" autocomplete="off" bind:value={d.imp} aria-invalid={g.revisado && importeMalo(d.imp) ? 'true' : undefined} />
				</div>
			</div>
			<div>
				<label class="lbl" for="gc">Concepto</label>
				<select class="in lb-sel" id="gc" bind:value={d.c} onchange={() => g.tocar()}><Opciones filtro={esGasto} /></select>
				<button type="button" class="lnk" id="gnuevo" onclick={() => (nuevo = true)}>Concepto nuevo</button>
			</div>
			<div>
				<label class="lbl" for="gt">A quién se pagó</label>
				<input class="in" id="gt" list="lquien" maxlength="80" autocomplete="off" bind:value={d.t} />
				<datalist id="lquien">{#each quienes as q (q)}<option value={q}></option>{/each}</datalist>
			</div>
			<div><label class="lbl" for="gd">Para qué</label><input class="in" id="gd" maxlength="200" autocomplete="off" bind:value={d.d} /></div>
			<div>
				<span class="lbl">Tique o factura</span>
				{#if adj.length}
					<div class="lb-adjs">
						{#each adj as a, i (a.id)}
							<span class="lb-adj"><Miniatura {a} url={a.url} /><span>{a.n}<small>{peso(a.b)}</small></span><button type="button" data-qa={i} aria-label="Quitar {a.n}" onclick={() => (adj = adj.filter((x) => x !== a))}>×</button></span>
						{/each}
					</div>
				{/if}
				<BotonArchivo id="gfile" texto={adj.length ? 'Añadir otro' : 'Hacer la foto o elegir el archivo'} alElegir={anadir} />
				<p class="nota" style="margin:6px 0 0 4px">Se paga con el efectivo de la caja. La foto se guarda en este dispositivo.</p>
			</div>
			<Aviso {g} id="gerr" />
			<button type="button" class="btn pri full" id="gg" disabled={g.ocupado} onclick={guardar}>{g.confirmar ? 'Guardar de todos modos' : 'Guardar el gasto'}</button>
		</form>
	</div>
	{#if ancha}<div class="pg-side"><Contexto cl="sal" titulo="Últimos gastos y compras" /></div>{/if}
</div>
{#if nuevo}<ConceptoNuevo nat="S" vale={esGasto} hecho={(c) => (d.c = c.id)} alCerrar={() => (nuevo = false)} />{/if}
