<!-- Declarar un ingreso: asistente de cuatro pasos y resguardo. Se puede volver a cualquier paso hecho (botón «Atrás», la barra de pasos o,
     en pantallas anchas, «Tu declaración») sin perder lo escrito. La declaración vive en esta pantalla: si se sale, se descarta.
     Puede venir ya rellena del libro diario (una entrega por el cajero, o lo cobrado por TPV o Bizum): entonces, al enviarla, el libro queda
     enlazado con el envío. Y si se declara aquí un ingreso de cajero, al final se ofrece anotarlo en el libro. -->
<script>
	import { ahoraLocal, idTemp } from '#lib/comun/formato.js';
	import { ir } from '#lib/comun/ir.js';
	import { pantalla } from '#lib/comun/pantalla.svelte.js';
	import { recoger } from '#lib/envios/borrador.js';
	import { PASOS } from '#lib/envios/catalogo.js';
	import Desglose from '#lib/envios/pasos/Desglose.svelte';
	import Hecho from '#lib/envios/pasos/Hecho.svelte';
	import Justificante from '#lib/envios/pasos/Justificante.svelte';
	import Metodo from '#lib/envios/pasos/Metodo.svelte';
	import Revisar from '#lib/envios/pasos/Revisar.svelte';
	import ResumenDeclaracion from '#lib/envios/ResumenDeclaracion.svelte';
	import { lineasCod, nuevaDeclaracion } from '#lib/envios/reglas.js';
	import AnotarEntrega from '#lib/libro/AnotarEntrega.svelte';
	import { enlazar } from '#lib/libro/declarar.js';
	import { abrir, conLibro } from '#lib/libro/libro.svelte.js';

	const ORDEN = ['metodo', 'desglose', 'justificante', 'revisar'];
	const previa = recoger();
	let d = $state(previa ? previa.d : nuevaDeclaracion(idTemp(), ahoraLocal(0)));
	let paso = $state('metodo'), resguardo = $state.raw(null);
	const n = $derived(ORDEN.indexOf(paso) + 1);
	const ancha = $derived(pantalla.ancha);
	// Con el libro diario: lo que viene de él queda enlazado; lo que se declara aquí por el cajero se puede anotar en él (los diezmos van aparte).
	let enLibro = $state(''), envio = $state.raw(null);

	function a(p) {
		paso = p;
		scrollTo(0, 0);
	}
	/** Volver a un paso ya hecho (de 0 a 3) para cambiar algo. Lo escrito se conserva; hacia delante se va con «Siguiente». */
	function irA(i) {
		if (i >= 0 && i < n - 1) a(ORDEN[i]);
	}
	function enviado(r) {
		resguardo = r;
		if (d.origen) {
			enlazar(d.origen, r.id).then(
				() => (enLibro = 'El libro diario ya lo tiene anotado como declarado, con el n.º ' + r.id + '.'),
				(e) => (enLibro = 'No se pudo anotar en el libro diario (' + e.message + '). Márcalo allí como declarado, con el n.º ' + r.id + '.')
			);
		} else if (conLibro() && d.m === 'ef' && d.t !== 'die') {
			const e = { id: r.id, fecha: d.fecha, total: r.total, lineas: lineasCod(d) };
			abrir().then(() => (envio = e), () => {});
		}
		a('hecho');
	}
</script>

<div class="pg" class:una={!ancha || !n}>
	<div class="pg-top">
		{#if n}
			<div class="paso">
				<small>Paso {n} de 4 · {PASOS[n - 1]}</small>
				<div class="pasos">
					{#each ORDEN as p, i (p)}
						<button data-paso={i} disabled={i >= n - 1} aria-label={i < n - 1 ? 'Volver al paso ' + (i + 1) + ': ' + PASOS[i] : 'Paso ' + (i + 1) + ': ' + PASOS[i]} onclick={() => irA(i)}><i class:on={i < n}></i></button>
					{/each}
				</div>
			</div>
		{/if}
	</div>
	<div class="pg-main">
		{#if paso === 'metodo'}
			<Metodo bind:d alCancelar={() => ir(previa?.volver || '/envios')} alSeguir={() => a('desglose')} />
		{:else if paso === 'desglose'}
			<Desglose bind:d alVolver={() => a('metodo')} alSeguir={() => a('justificante')} />
		{:else if paso === 'justificante'}
			<Justificante bind:d alVolver={() => a('desglose')} alSeguir={() => a('revisar')} />
		{:else if paso === 'revisar'}
			<Revisar bind:d alVolver={() => a('justificante')} alEnviar={enviado} />
		{:else if resguardo}
			<Hecho r={resguardo} alVolver={() => ir('/envios')}>
				{#if enLibro}
					<section class="card lb-form" id="enlibro">
						<div><h2>En el libro diario</h2><p class="nota" style="margin:4px 0 0">{enLibro}</p></div>
						<button class="btn full" id="allibro" onclick={() => ir(previa?.volver || '/libro')}>Volver al libro diario</button>
					</section>
				{:else if envio}
					<AnotarEntrega e={envio} />
				{/if}
			</Hecho>
		{/if}
	</div>
	{#if ancha && n}<div class="pg-side pega"><ResumenDeclaracion {d} {n} alIr={irA} /></div>{/if}
</div>
