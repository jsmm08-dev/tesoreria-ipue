<!-- Entrega: efectivo que sale de la caja hacia la nacional o el distrito. Por el cajero (a la cuenta nacional, donde también se ingresan los
     aportes distritales) o en mano. Lo que va por el cajero se declara después en Envíos, con el desglose ya puesto. -->
<script>
	import { tick } from 'svelte';
	import { alIntro } from '#lib/comun/dom.js';
	import { idTemp } from '#lib/comun/formato.js';
	import { ir } from '#lib/comun/ir.js';
	import { pantalla } from '#lib/comun/pantalla.svelte.js';
	import { sesion } from '#lib/comun/sesion.svelte.js';
	import { copiar, toast } from '#lib/comun/ui.svelte.js';
	import { TIPOS } from '#lib/envios/catalogo.js';
	import { conceptoEsperado } from '#lib/envios/reglas.js';
	import Aviso from '#lib/libro/Aviso.svelte';
	import Cab from '#lib/libro/Cab.svelte';
	import Contexto from '#lib/libro/Contexto.svelte';
	import { ingresos } from '#lib/libro/enlace.js';
	import Etq from '#lib/libro/Etq.svelte';
	import Fecha from '#lib/libro/Fecha.svelte';
	import { eur, importeMalo, plural, txt } from '#lib/libro/formato.js';
	import { Guardado } from '#lib/libro/guardar.svelte.js';
	import { ctxN, fmax, libro } from '#lib/libro/libro.svelte.js';
	import * as N from '#lib/libro/nucleo.js';
	import Opciones from '#lib/libro/Opciones.svelte';
	import Seg from '#lib/libro/Seg.svelte';

	const L = $derived(libro.L), g = new Guardado();
	const s = $derived(N.saldos(L.mov, L.cat));
	const ancha = $derived(pantalla.ancha);
	// modo: 'cajero' o 'mano'. a: a quién, cuando es en mano ('nac' o 'dis'); por el cajero van juntos los aportes nacionales y los distritales.
	let d = $state({ f: fmax(), modo: 'cajero', a: 'dis', filas: [], imp: {} });

	const sirve = (c) => c.dest !== 'local' && (d.modo === 'cajero' || c.dest === d.a);
	const resto = (c) => sirve(c) && !d.filas.includes(c.id);
	/** De entrada, lo que está pendiente de entregar por esa vía, con su importe. */
	function proponer() {
		const p = N.saldos(libro.L.mov, libro.L.cat).porEntregar;
		d.filas = Object.keys(p).filter((k) => sirve(libro.L.cat[k]));
		d.imp = {};
		d.filas.forEach((k) => (d.imp[k] = txt(p[k])));
		g.tocar();
	}
	proponer();

	const lineas = $derived(d.filas.map((c) => ({ c, imp: N.centimos(d.imp[c]) })).filter((l) => l.imp > 0));
	const total = $derived(lineas.reduce((t, l) => t + l.imp, 0));
	const plan = $derived(d.modo === 'cajero' ? ingresos(lineas) : []);
	const hayNacional = $derived(d.filas.some((c) => L.cat[c].dest === 'nac'));

	function anadir(id) {
		d.filas.push(id);
		tick().then(() => document.querySelector('[data-ent="' + id + '"]')?.focus());
	}
	async function guardar() {
		const ctx = ctxN(), lote = 'e' + idTemp().slice(0, 12);
		let n = N.siguienteNumero(L.mov);
		const lista = lineas.map((l) => N.nuevoApunte({ id: idTemp(), n: n++, f: d.f, cl: 'entg', via: 'ef', c: l.c, imp: l.imp, lote, modo: d.modo, t: L.cat[l.c].dest === 'dis' ? 'Recaudación distrital' : 'Recaudación nacional' }, ctx));
		if (!(await g.intentar(lista, { malos: d.filas.filter((c) => importeMalo(d.imp[c])).length }))) return;
		toast('Entrega guardada: ' + plural(lista.length, 'concepto', 'conceptos'));
		ir(d.modo === 'cajero' ? '/libro/envios' : '/libro');   // lo que va por el cajero se declara a continuación
	}
</script>

<div class="pg" class:una={!ancha}>
	<div class="pg-top"><Cab titulo="Entrega" dentro /></div>
	<form id="eform" novalidate style="display:contents" {@attach alIntro(guardar, () => g.tocar())}>
		<div class="pg-main">
			<section class="card lb-form">
				<div>
					<span class="lbl">Cómo se entrega</span>
					<Seg dato="modo" sel={d.modo} pares={[['cajero', 'Por el cajero'], ['mano', 'En mano']]} alElegir={(v) => ((d.modo = v), proponer())} />
				</div>
				<div class="grid2">
					<div><label class="lbl" for="ef">Fecha</label><Fecha id="ef" bind:value={d.f} /></div>
					{#if d.modo === 'mano'}
						<div><span class="lbl">A quién</span><Seg dato="dest" sel={d.a} pares={[['dis', 'Al distrito'], ['nac', 'A la nacional']]} alElegir={(v) => ((d.a = v), proponer())} /></div>
					{/if}
				</div>
				<p class="nota" style="margin:0">
					{d.modo === 'cajero' ? 'En la cuenta nacional se ingresan juntos los aportes nacionales y los distritales. Después se declara en Envíos desde aquí, con el desglose ya puesto.' : 'Efectivo que se da en mano. No pasa por el cajero ni se declara en Envíos.'}
				</p>
			</section>
			<section class="card">
				<div class="shead"><h2>Qué se entrega</h2></div>
				{#if d.filas.length}
					<div class="lb-grid lb-n1" style:--n="1">
						{#each d.filas as c (c)}
							<label for="e-{c}"><Etq id={c} />{#if s.porEntregar[c]}<small>Pendiente: {eur(s.porEntregar[c])}</small>{/if}</label>
							<input class="in" id="e-{c}" inputmode="decimal" placeholder="0,00" autocomplete="off" data-ent={c} bind:value={d.imp[c]} aria-invalid={g.revisado && importeMalo(d.imp[c]) ? 'true' : undefined} />
						{/each}
						<b class="tl">Total</b><b class="t" id="etot">{eur(total)}</b>
					</div>
				{:else}
					<p class="vacio">No hay nada pendiente de entregar {d.modo === 'cajero' ? 'por el cajero' : d.a === 'dis' ? 'al distrito' : 'a la nacional'}. Puedes añadir un concepto.</p>
				{/if}
				<div class="row" style="margin-top:12px">
					<select class="in lb-sel" id="emas" aria-label="Añadir un concepto" onchange={(ev) => { const v = ev.currentTarget.value; ev.currentTarget.value = ''; if (v) anadir(v); }}>
						<option value="">+ Añadir un concepto</option>
						<Opciones filtro={resto} />
					</select>
				</div>
				{#if hayNacional || d.modo === 'cajero'}
					<p class="nota" style="margin:10px 0 0">Las cuotas fijas (seguros, FEREDE, pro-sede) y lo que ingreses para alquiler, suministros o ahorro salen del fondo local.</p>
				{/if}
			</section>
		</div>
		<!-- Los ingresos que hay que hacer en el cajero y guardar. Con sitio, a la derecha, con las últimas entregas. -->
		<div class="pg-side">
			{#if plan.length}
				<section class="card lb-form" id="eplan">
					<div>
						<h2>{plan.length === 1 ? 'Es un ingreso en el cajero' : 'Son ' + plan.length + ' ingresos en el cajero'}</h2>
						<p class="nota" style="margin:4px 0 0">Escribe esto en el concepto del cajero.{plan.length > 1 ? ' El alquiler va siempre en un ingreso aparte.' : ''}</p>
					</div>
					{#each plan as p (p.t)}
						{@const concepto = conceptoEsperado(p.t, sesion.c)}
						<div class="lb-ingreso" data-ingreso={p.t}>
							<p><b>{TIPOS[p.t].n}</b><span>{eur(p.total)}</span></p>
							<div class="conc"><code>{concepto}</code><button type="button" class="btn" onclick={() => copiar(concepto)}>Copiar</button></div>
						</div>
					{/each}
				</section>
			{/if}
			<Aviso {g} id="eerr" />
			<button type="button" class="btn pri full" id="eg" disabled={g.ocupado} onclick={guardar}>{g.confirmar ? 'Guardar de todos modos' : 'Guardar la entrega'}</button>
			{#if ancha}<Contexto cl="entg" titulo="Últimas entregas" n={5} />{/if}
		</div>
	</form>
</div>
