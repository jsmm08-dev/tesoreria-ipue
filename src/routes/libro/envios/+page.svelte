<!-- Libro y Envíos, de la mano: lo que sale por el cajero y lo que entra por TPV o Bizum se declara a Recaudación desde aquí, con el desglose
     ya puesto. Y al revés: los envíos de cajero que no están en el libro se anotan como entrega. -->
<script>
	import Hoja from '#lib/comun/Hoja.svelte';
	import { MES3, eur as euros, fISO } from '#lib/comun/formato.js';
	import { sesion } from '#lib/comun/sesion.svelte.js';
	import { toast } from '#lib/comun/ui.svelte.js';
	import { C, TIPOS } from '#lib/envios/catalogo.js';
	import { cargarHistorial } from '#lib/envios/envios.svelte.js';
	import { conceptoEsperado } from '#lib/envios/reglas.js';
	import AnotarEntrega from '#lib/libro/AnotarEntrega.svelte';
	import Cab from '#lib/libro/Cab.svelte';
	import { declarar, desenlazar, enlazar } from '#lib/libro/declarar.js';
	import { cobros, depositos, desglose, enviosSinAnotar, lineasDe, porDeclarar } from '#lib/libro/enlace.js';
	import { cap, eur, fechaCorta, fechaLarga, plural } from '#lib/libro/formato.js';
	import { libro } from '#lib/libro/libro.svelte.js';
	import * as N from '#lib/libro/nucleo.js';
	import YaDeclarado from '#lib/libro/YaDeclarado.svelte';

	const L = $derived(libro.L), c = $derived(sesion.c);
	const hasta = $derived(N.cerradoHasta(L.cier, L.anio));
	const pendientes = $derived(porDeclarar(L.mov, L.diez, hasta));
	// Lo de meses ya asentados no se reclama en el inicio, pero aquí se dice: puede ser de antes de usar el libro para declarar.
	const antiguos = $derived(hasta ? porDeclarar(L.mov, L.diez, '').filter((g) => g.f <= hasta) : []);
	let verAntiguos = $state(false), ocupado = $state(false);
	async function marcarAntiguos() {
		ocupado = true;
		try {
			for (const g of antiguos) await enlazar({ lib: L.lib, ids: g.apuntes.map((x) => x.id), dz: g.diezmos.map((x) => x.id) }, '');
			toast('Marcados como declarados');
		} catch (e) {
			toast(e.message);
		}
		ocupado = false;
	}
	let todos = $state(false);
	const hechos = $derived(depositos(L.mov).concat(cobros(L.mov, L.diez)).filter((g) => g.env).sort((a, b) => (a.f < b.f ? 1 : a.f > b.f ? -1 : 0)));

	// El historial de Envíos sirve para enlazar lo que se declaró por otro lado y para ver qué envíos de cajero no están en el libro.
	// Si no hay conexión, esa parte no se enseña.
	let historial = $state.raw(null);
	cargarHistorial().then((h) => (historial = h.envios || []), () => (historial = []));
	const sinAnotar = $derived.by(() => {
		if (!historial) return [];
		// Solo los del año del libro, desde su primer apunte y posteriores a lo que ya está cerrado.
		const primero = N.vigentes(L.mov).filter((m) => m.cl !== 'ape').map((m) => m.f).sort()[0];
		if (!primero) return [];
		const vispera = new Date(Date.parse(primero + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10), corte = hasta > vispera ? hasta : vispera;
		return enviosSinAnotar(historial, L.mov, corte).filter((e) => +String(e.fecha).slice(0, 4) === L.anio);
	});

	const titulo = (g) => (g.t === 'tpv' ? 'TPV' : g.t === 'biz' ? 'Bizum' : 'Cajero · ' + TIPOS[g.t].n);
	/** Las líneas tal como irán en Envíos: [nombre, céntimos]. */
	function lineas(g) {
		const x = desglose(lineasDe(g), L.cat, g.t);
		return Object.keys(x.lin).map((k) => [C[k], x.lin[k]]).concat(x.otros.map((o) => ['Otros: ' + o.desc, o.imp]), x.otrosD.map((o) => ['Otros distritales: ' + o.desc, o.imp]));
	}
	let ya = $state.raw(null), anotando = $state.raw(null);
	function quitar(g) {
		desenlazar(g).then(() => toast('Enlace quitado: vuelve a estar por declarar'), (e) => toast(e.message));
	}
</script>

{#snippet tarjeta(g)}
	<section class="card lb-form lb-decl" data-decl={g.clave}>
		<div class="lb-entre">
			<div><h2>{titulo(g)}</h2><p class="nota" style="margin:2px 0 0">{cap(fechaLarga(g.f))}</p></div>
			<b class="lb-cifra2">{eur(g.total)}</b>
		</div>
		<div class="lb-lineas">
			{#each lineas(g) as l, i (i)}<div class="rl"><span>{l[0]}</span><span>{eur(l[1])}</span></div>{/each}
		</div>
		{#if g.t !== 'tpv' && g.t !== 'biz'}
			<p class="nota" style="margin:0">Concepto del cajero: <b>{conceptoEsperado(g.t, c)}</b></p>
		{/if}
		<div class="lb-acc">
			<button class="btn" data-ya onclick={() => (ya = g)}>Ya está declarado</button><button class="btn pri" data-declarar onclick={() => declarar(g)}>Declarar en Envíos</button>
		</div>
	</section>
{/snippet}

<Cab titulo="Envíos del libro" dentro />
<p class="nota" style="margin:0">Lo que sale de la caja por el cajero y lo que entra por TPV o Bizum es lo mismo que se declara a Recaudación. Desde aquí se declara con el desglose ya puesto: solo falta la foto del justificante.</p>

<h2 style="margin:6px 0 0">Por declarar</h2>
<div class="rj r2" class:r3={pendientes.length > 2}>
	{#each pendientes as g (g.clave)}
		{@render tarjeta(g)}
	{:else}
		<section class="card todo"><p class="vacio" style="margin:0">No hay nada por declarar. Lo que se entregue por el cajero o se cobre por TPV o Bizum aparecerá aquí.</p></section>
	{/each}
</div>
{#if antiguos.length}
	<section class="card lb-form" id="lantiguos">
		<p class="nota" style="margin:0">Además, {antiguos.length === 1 ? 'hay un ingreso' : 'hay ' + antiguos.length + ' ingresos'} de meses ya asentados sin declarar ({eur(antiguos.reduce((t, g) => t + g.total, 0))}).</p>
		<div class="lb-acc">
			<button class="btn" id="lverantiguos" onclick={() => (verAntiguos = !verAntiguos)}>{verAntiguos ? 'Ocultarlos' : 'Verlos'}</button>
			<button class="btn" id="lyatodos" disabled={ocupado} onclick={marcarAntiguos}>Ya están declarados</button>
		</div>
	</section>
	{#if verAntiguos}<div class="rj r2" class:r3={antiguos.length > 2}>{#each antiguos as g (g.clave)}{@render tarjeta(g)}{/each}</div>{/if}
{/if}

<div class="rj r2 alto">
{#if sinAnotar.length}
	<div class="rj">
	<h2 style="margin:6px 0 0">Envíos de cajero que no están en el libro</h2>
	<section class="card" id="lsinanotar">
		<p class="nota" style="margin:0 0 6px">Se declararon en Envíos, pero el libro no tiene su entrega: ese efectivo salió de la caja.</p>
		{#each sinAnotar as e, i (e.id + ':' + i)}
			{@const f = fISO(e.fecha)}
			<button class="envio" data-sinanotar={e.id} onclick={() => (anotando = e)}>
				<span class="mi ef" aria-hidden="true">€</span>
				<span class="tx"><b>{e.tipo}</b><small>{f.getDate()} {MES3[f.getMonth()]} · {e.id}</small></span>
				<span class="im"><b>{euros(e.total)}</b><span class="pill p-fp">Anotar</span></span>
			</button>
		{/each}
	</section>
	</div>
{/if}

{#if hechos.length}
	<div class="rj">
	<h2 style="margin:6px 0 0">Declarado</h2>
	<section class="card" id="ldeclarado">
		{#each hechos.slice(0, todos ? 200 : 6) as g (g.clave)}
			<div class="rl" data-hecho={g.clave}>
				<span>{titulo(g)}<br /><small class="nota">{fechaCorta(g.f)} · {g.env.id ? 'envío ' + g.env.id : 'marcado como declarado'} · <button class="lnk" style="padding:0;font-size:inherit" data-quitarenlace onclick={() => quitar(g)}>quitar el enlace</button></small></span>
				<span>{eur(g.total)}</span>
			</div>
		{/each}
		{#if hechos.length > 6 && !todos}<button class="lnk" id="lvertodos" onclick={() => (todos = true)}>Ver los {hechos.length}</button>{/if}
	</section>
	</div>
{/if}
</div>

{#if ya}<YaDeclarado g={ya} envios={historial || []} alCerrar={() => (ya = null)} />{/if}
{#if anotando}
	<Hoja alCerrar={() => (anotando = null)}>
		<p class="sec" style="margin-top:0">Envío {anotando.id}</p>
		<h2 class="lb-h">{anotando.tipo} · {euros(anotando.total)}</h2>
		<div style="margin-top:12px"><AnotarEntrega e={anotando} /></div>
		<button class="btn full" id="ancerrar" style="margin-top:12px" onclick={() => (anotando = null)}>Cerrar</button>
	</Hoja>
{/if}
