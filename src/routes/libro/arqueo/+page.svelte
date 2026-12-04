<!-- Arqueo de caja: se cuentan billetes y monedas y se compara con el efectivo que da el libro. Es la hoja «Arqueo de Caja» del Excel. -->
<script>
	import { alIntro } from '#lib/comun/dom.js';
	import { idTemp } from '#lib/comun/formato.js';
	import Hoja from '#lib/comun/Hoja.svelte';
	import { IC } from '#lib/comun/iconos.js';
	import { toast } from '#lib/comun/ui.svelte.js';
	import Cab from '#lib/libro/Cab.svelte';
	import { cuando, eur, importeMalo } from '#lib/libro/formato.js';
	import { imprimir } from '#lib/libro/impresion.svelte.js';
	import { ctxN, guardarArqueos, libro } from '#lib/libro/libro.svelte.js';
	import * as N from '#lib/libro/nucleo.js';
	import TablaArqueo from '#lib/libro/TablaArqueo.svelte';
	import Veredicto from '#lib/libro/Veredicto.svelte';

	const L = $derived(libro.L);
	const caja = $derived(N.saldos(L.mov, L.cat).caja);
	const anteriores = $derived(L.arq.slice().sort((a, b) => (a.en < b.en ? 1 : -1)));
	let d = $state({ cant: {}, apartado: '', nota: '' });
	let error = $state(''), revisado = $state(false), ocupado = $state(false), viendo = $state('');
	const visto = $derived(L.arq.filter((x) => x.id === viendo)[0]);

	const moneda = (x) => (x >= 100 ? x / 100 + ' €' : x + ' cts');
	const mala = (v) => !!String(v || '').trim() && !/^\d{1,5}$/.test(String(v).trim());   // las cantidades son números enteros
	const cant = $derived.by(() => {
		const c = {};
		N.DENOMINACIONES.forEach((x) => {
			const v = String(d.cant[x] || '').trim();
			if (v && !mala(v)) c[x] = +v;
		});
		return c;
	});
	const total = $derived(N.contado(cant)), apartado = $derived(N.centimos(d.apartado));

	function guardar() {
		revisado = true;
		if (N.DENOMINACIONES.some((x) => mala(d.cant[x]))) return (error = 'Las cantidades son números enteros: cuántos billetes o monedas hay de cada clase.');
		if (importeMalo(d.apartado)) return (error = 'El importe apartado no se entiende. Escríbelo como 125,50.');
		if (!total && caja !== 0) return (error = 'Escribe cuántos billetes y monedas hay.');
		const a = N.nuevoArqueo({ id: idTemp(), cant, apartado, esperado: caja, nota: d.nota }, ctxN());
		ocupado = true;
		guardarArqueos([a]).then(
			() => {
				toast('Arqueo guardado');
				d = { cant: {}, apartado: '', nota: '' };
				revisado = ocupado = false;
				viendo = a.id;   // se enseña el que se acaba de guardar
			},
			(e) => {
				ocupado = false;
				error = e.message;
			}
		);
	}
</script>

{#snippet filas(lista)}
	<div class="lb-arq lb-grid">
		{#each lista as x (x)}
			<label for="aq{x}">{moneda(x)}</label>
			<input class="in" id="aq{x}" inputmode="numeric" placeholder="0" autocomplete="off" data-den={x} bind:value={d.cant[x]} aria-invalid={mala(d.cant[x]) ? 'true' : undefined} />
			<b data-sub={x}>{eur((cant[x] || 0) * x)}</b>
		{/each}
	</div>
{/snippet}
{#snippet docArqueo()}
	<section class="lb-doc">
		<h1>Arqueo de caja</h1>
		<TablaArqueo a={visto} />
		<div class="firmas"><div><i></i><b>Recaudador local</b></div><div><i></i><b>Pastor</b></div></div>
	</section>
{/snippet}

<div class="pg">
	<div class="pg-top"><Cab titulo="Arqueo de caja" dentro /></div>
	<form id="qform" novalidate style="display:contents" {@attach alIntro(guardar, () => (error = ''))}>
		<div class="pg-main">
			<section class="card">
				<div class="lb-entre"><h2>Efectivo según el libro</h2><b class="lb-cifra2">{eur(caja)}</b></div>
				<p class="nota" style="margin:6px 0 0">Cuenta lo que hay en la caja ahora. Si guardas diezmos u otro dinero que no es del libro, apártalo o anótalo abajo.</p>
			</section>
			<section class="card">
				<div class="arq2">
					<div>
						<div class="shead"><h2>Billetes</h2></div>
						{@render filas(N.DENOMINACIONES.filter((x) => x >= 500))}
					</div>
					<div>
						<div class="shead" style="margin-top:16px"><h2>Monedas</h2></div>
						{@render filas(N.DENOMINACIONES.filter((x) => x < 500))}
					</div>
				</div>
			</section>
		</div>
		<div class="pg-side">
			<section class="card lb-form">
				<div>
					<label class="lbl" for="aap">Dinero de la caja que no es del libro</label>
					<input class="in" id="aap" inputmode="decimal" placeholder="0,00" autocomplete="off" bind:value={d.apartado} aria-invalid={revisado && importeMalo(d.apartado) ? 'true' : undefined} />
				</div>
				<div class="lb-mes" style="margin:0">
					<div><span>Contado</span><b id="atot">{eur(total)}</b></div>
					<div><span>Menos lo que no es del libro</span><b id="aapv">{eur(-apartado)}</b></div>
					<div><span>Según el libro</span><b>{eur(caja)}</b></div>
					<div><span>Arqueo</span><b id="adif">{#if total || apartado}<Veredicto dif={total - apartado - caja} />{:else}—{/if}</b></div>
				</div>
				<div><label class="lbl" for="ano">Nota</label><input class="in" id="ano" maxlength="200" autocomplete="off" bind:value={d.nota} /></div>
				<p class="err" id="aerr" role="alert">{error}</p>
				<button type="button" class="btn pri full" id="ag" disabled={ocupado} onclick={guardar}>Guardar el arqueo</button>
			</section>
			<section class="card">
				<div class="shead"><h2>Arqueos anteriores</h2></div>
				{#each anteriores as a (a.id)}
					<button type="button" class="envio lb-fila" data-arq={a.id} onclick={() => (viendo = a.id)}>
						<span class="tx"><b>{cuando(a.en)}</b><small>{a.por || ''}</small></span>
						<span class="im"><b>{eur(a.total - a.apartado)}</b><Veredicto dif={a.dif} /></span>
					</button>
				{:else}
					<p class="vacio">Todavía no hay arqueos.</p>
				{/each}
			</section>
		</div>
	</form>
</div>
{#if visto}
	<Hoja lado alCerrar={() => (viendo = '')}>
		<p class="sec" style="margin-top:0">Arqueo de caja</p>
		<h2 class="lb-h">{cuando(visto.en)}</h2>
		<p style="margin:8px 0 12px"><Veredicto dif={visto.dif} /></p>
		<TablaArqueo a={visto} />
		<button class="btn full lb-ico" id="qimp" style="margin-top:14px" onclick={() => imprimir(docArqueo)}>{@html IC.imprimir}Imprimir el arqueo</button>
	</Hoja>
{/if}
