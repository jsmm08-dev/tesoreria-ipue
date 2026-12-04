<!-- Saldo anterior: el efectivo que había en la caja al empezar el libro del año. -->
<script>
	import { alIntro } from '#lib/comun/dom.js';
	import { idTemp } from '#lib/comun/formato.js';
	import { ir } from '#lib/comun/ir.js';
	import { toast } from '#lib/comun/ui.svelte.js';
	import Aviso from '#lib/libro/Aviso.svelte';
	import Cab from '#lib/libro/Cab.svelte';
	import Fecha from '#lib/libro/Fecha.svelte';
	import { importeMalo, txt } from '#lib/libro/formato.js';
	import { Guardado } from '#lib/libro/guardar.svelte.js';
	import { ctxN, libro, llevar } from '#lib/libro/libro.svelte.js';
	import * as N from '#lib/libro/nucleo.js';

	const L = $derived(libro.L), g = new Guardado();
	let f = $state(libro.L.anio + '-01-01'), imp = $state(txt(llevar.pre || 0));
	llevar.pre = 0;
	// Un libro solo tiene un saldo anterior: si ya está anotado, se corrige desde su ficha.
	if (N.vigentes(libro.L.mov).some((m) => m.cl === 'ape')) ir('/libro', { replace: true });

	async function guardar() {
		const m = N.nuevoApunte({ id: idTemp(), n: N.siguienteNumero(L.mov), f, cl: 'ape', via: 'ef', imp: N.centimos(imp), d: 'Saldo anterior' }, ctxN());
		if (await g.intentar(m.imp > 0 ? [m] : [], { malos: importeMalo(imp) ? 1 : 0 })) {
			toast('Saldo anterior guardado');
			ir('/libro');
		}
	}
</script>

<div class="pg una">
	<div class="pg-top"><Cab titulo="Saldo anterior" dentro /></div>
	<div class="pg-main">
		<form class="card lb-form" id="af" novalidate {@attach alIntro(guardar, () => g.tocar())}>
			<p class="nota" style="margin:0">El efectivo que había en la caja al empezar el libro de {L.anio}.</p>
			<div class="grid2">
				<div><label class="lbl" for="afe">Fecha</label><Fecha id="afe" bind:value={f} /></div>
				<div>
					<label class="lbl" for="aim">Efectivo en caja</label>
					<input class="in" id="aim" inputmode="decimal" placeholder="0,00" autocomplete="off" bind:value={imp} aria-invalid={g.revisado && importeMalo(imp) ? 'true' : undefined} />
				</div>
			</div>
			<Aviso {g} id="aerr" />
			<button type="button" class="btn pri full" id="ag" disabled={g.ocupado} onclick={guardar}>{g.confirmar ? 'Guardar de todos modos' : 'Guardar'}</button>
		</form>
	</div>
</div>
