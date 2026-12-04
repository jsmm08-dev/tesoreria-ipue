<!-- Registrar un culto: lo recogido, por conceptos y por vías (efectivo, TPV y Bizum). -->
<script>
	import { tick } from 'svelte';
	import { alIntro } from '#lib/comun/dom.js';
	import { idTemp } from '#lib/comun/formato.js';
	import { ir } from '#lib/comun/ir.js';
	import { pantalla } from '#lib/comun/pantalla.svelte.js';
	import { toast } from '#lib/comun/ui.svelte.js';
	import Aviso from '#lib/libro/Aviso.svelte';
	import Cab from '#lib/libro/Cab.svelte';
	import ConceptoNuevo from '#lib/libro/ConceptoNuevo.svelte';
	import Destinos from '#lib/libro/Destinos.svelte';
	import Etq from '#lib/libro/Etq.svelte';
	import Fecha from '#lib/libro/Fecha.svelte';
	import { eur, importeMalo, plural } from '#lib/libro/formato.js';
	import { Guardado } from '#lib/libro/guardar.svelte.js';
	import { ctxN, fmax, guardarMeta, libro, nombreC } from '#lib/libro/libro.svelte.js';
	import * as N from '#lib/libro/nucleo.js';
	import Opciones from '#lib/libro/Opciones.svelte';

	const L = $derived(libro.L), g = new Guardado();
	const meta = libro.L.meta, f0 = fmax();
	// auto: el nombre del culto sigue al día de la fecha mientras no se escriba otro.
	let d = $state({ f: f0, t: N.CULTO_DIA[N.diaSemana(f0)], vias: meta.vias.slice(), filas: meta.habituales.filter((c) => libro.L.cat[c]), imp: {}, regla: meta.regla, auto: true });
	let nuevo = $state(false);
	const ancha = $derived(pantalla.ancha);

	const vias = $derived(['ef', 'tpv', 'biz'].filter((v) => d.vias.includes(v)));
	const resto = (c) => c.nat !== 'S' && !d.filas.includes(c.id);
	const hayResto = $derived(Object.keys(L.cat).some((k) => resto(L.cat[k])));
	const totales = $derived.by(() => {
		const t = { todo: 0 };
		vias.forEach((v) => {
			t[v] = d.filas.reduce((s, c) => s + N.centimos(d.imp[c + '|' + v]), 0);
			t.todo += t[v];
		});
		return t;
	});
	const malos = $derived(d.filas.reduce((n, c) => n + vias.filter((v) => importeMalo(d.imp[c + '|' + v])).length, 0));

	function via(v) {
		const i = d.vias.indexOf(v);
		if (i < 0) d.vias.push(v);
		else if (d.vias.length > 1) d.vias.splice(i, 1);
		g.tocar();
	}
	function anadir(id) {
		if (!d.filas.includes(id)) d.filas.push(id);
		tick().then(() => document.querySelector('[data-imp^="' + id + '|"]')?.focus());
	}
	function alCambiarFecha() {
		if (d.auto && N.esFecha(d.f)) d.t = N.CULTO_DIA[N.diaSemana(d.f)];
	}
	async function guardar() {
		const lineas = [], usado = {};
		d.filas.forEach((c) => vias.forEach((v) => {
			const imp = N.centimos(d.imp[c + '|' + v]);
			if (imp > 0) {
				lineas.push({ c, via: v, imp });
				usado[c] = 1;
			}
		}));
		const t = d.t.trim() || (N.esFecha(d.f) ? N.CULTO_DIA[N.diaSemana(d.f)] : '');
		const lista = N.apuntesDeCulto({ f: d.f, t, lote: 'c' + idTemp().slice(0, 12), regla: d.regla, lineas }, { n: N.siguienteNumero(L.mov), ...ctxN() });
		if (!(await g.intentar(lista, { malos }))) return;
		// Se recuerda para el próximo culto: las vías, el fondo (un cruce no: es cosa de ese día) y los conceptos que ya eran habituales o se han usado hoy.
		await guardarMeta({ regla: N.DESTINOS[d.regla] ? d.regla : L.meta.regla, vias: d.vias.slice(), habituales: d.filas.filter((c) => usado[c] || L.meta.habituales.includes(c)) });
		toast('Culto guardado: ' + plural(lista.length, 'apunte', 'apuntes'));
		ir('/libro');
	}
</script>

<div class="pg" class:una={!ancha}>
	<div class="pg-top"><Cab titulo="Registrar un culto" dentro /></div>
	<form id="cform" novalidate style="display:contents" {@attach alIntro(guardar, () => g.tocar())}>
		<div class="pg-main">
			<section class="card">
				<div class="grid2">
					<div><label class="lbl" for="cf">Fecha</label><Fecha id="cf" bind:value={d.f} onchange={alCambiarFecha} /></div>
					<div>
						<label class="lbl" for="ct">Culto o actividad</label>
						<input class="in" id="ct" list="lcultos" maxlength="80" autocomplete="off" bind:value={d.t} oninput={() => (d.auto = false)} />
						<datalist id="lcultos">{#each N.CULTOS as c (c)}<option value={c}></option>{/each}</datalist>
					</div>
				</div>
			</section>
			<section class="card">
				<div class="shead lb-entre">
					<h2>Lo recogido</h2>
					<div class="fchips" role="group" aria-label="Vías que se usan">
						{#each ['ef', 'tpv', 'biz'] as v (v)}<button type="button" class="fchip" data-via={v} aria-pressed={d.vias.includes(v)} onclick={() => via(v)}>{N.VIAS[v]}</button>{/each}
					</div>
				</div>
				<div class="lb-grid lb-n{vias.length}" style:--n={vias.length}>
					<span class="h0"></span>
					{#each vias as v (v)}<span class="h">{N.VIAS[v]}</span>{/each}
					{#each d.filas as c (c)}
						<span class="c"><Etq id={c} /></span>
						{#each vias as v (v)}
							<span class="lb-celda">
								<small aria-hidden="true">{N.VIAS[v]}</small>
								<input class="in" inputmode="decimal" placeholder="0,00" autocomplete="off" data-imp="{c}|{v}" aria-label="{nombreC(c)}, {N.VIAS[v]}" bind:value={d.imp[c + '|' + v]}
									aria-invalid={g.revisado && importeMalo(d.imp[c + '|' + v]) ? 'true' : undefined} />
							</span>
						{/each}
					{/each}
					<b class="tl">Total</b>
					{#each vias as v (v)}<b class="t" data-tot={v}>{eur(totales[v])}</b>{/each}
				</div>
				{#if vias.length > 1}<p class="lb-total"><span>Total del culto</span><b id="ctot">{eur(totales.todo)}</b></p>{/if}
				<div class="row" style="margin-top:12px">
					{#if hayResto}
						<select class="in lb-sel" id="cmas" aria-label="Añadir otro concepto" onchange={(ev) => { const v = ev.currentTarget.value; ev.currentTarget.value = ''; if (v) anadir(v); }}>
							<option value="">+ Añadir otro concepto</option>
							<Opciones filtro={resto} />
						</select>
					{/if}
					<button type="button" class="lnk" id="cnuevo" onclick={() => (nuevo = true)}>Concepto nuevo</button>
				</div>
			</section>
		</div>
		<!-- A dónde va lo que no es efectivo, el resumen y guardar. Con sitio, a la derecha. -->
		<div class="pg-side">
			{#if vias.some((v) => v !== 'ef')}
				<section class="card lb-form">
					<div>
						<h2>Lo local que entra por TPV o Bizum</h2>
						<p class="nota" style="margin:4px 0 0">No pasa por la caja: llega a la cuenta nacional. Elige a dónde va lo que es local (ofrendas, protemplo, votos). Los aportes cobrados por TPV o Bizum (ofrenda misionera, socios misioneros, P.D.M.…) no lo necesitan: apúntalos en su fila y van directos, con su concepto.</p>
					</div>
					<Destinos dato="regla" sel={N.esDestino(d.regla, L.cat) ? d.regla : 'AL'} alElegir={(v) => ((d.regla = v), g.tocar())} />
				</section>
			{/if}
			{#if ancha}
				<section class="card" id="cresumen">
					<div class="shead"><h2>Resumen del culto</h2></div>
					<div class="lb-mes lb-bal" style="margin:0">
						{#each vias as v (v)}<div><span>{N.VIAS[v]} · {v === 'ef' ? 'entra en la caja' : 'llega a la nacional'}</span><b>{eur(totales[v])}</b></div>{/each}
						<div class="fin"><span>Total del culto</span><b>{eur(totales.todo)}</b></div>
					</div>
				</section>
			{/if}
			<Aviso {g} id="cerr" />
			<button type="button" class="btn pri full" id="cg" disabled={g.ocupado} onclick={guardar}>{g.confirmar ? 'Guardar de todos modos' : 'Guardar el culto'}</button>
		</div>
	</form>
</div>
{#if nuevo}<ConceptoNuevo nat="E" vale={(c) => c.nat !== 'S'} hecho={(c) => anadir(c.id)} alCerrar={() => (nuevo = false)} />{/if}
