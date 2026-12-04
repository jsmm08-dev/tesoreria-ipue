<!-- Hoja para firmar uno o varios apuntes. Cada función dibuja su firma: la de quien ha entrado y, si está presente, la otra. -->
<script>
	import { onMount } from 'svelte';
	import * as N from './nucleo.js';
	import Hoja from '../comun/Hoja.svelte';
	import { idTemp } from '../comun/formato.js';
	import { sesion } from '../comun/sesion.svelte.js';
	import { toast } from '../comun/ui.svelte.js';
	import FirmaPad from './FirmaPad.svelte';
	import { ahora, eur, plural } from './formato.js';
	import { guardarApuntes, guardarMeta, guardarTrazos, libro, nombreC, rolMio } from './libro.svelte.js';

	/** lista: los apuntes que se firman. hecho: avisa cuando quedan firmados. */
	let { lista: pedidos, alCerrar, hecho } = $props();
	// svelte-ignore state_referenced_locally (se firma lo que había al abrir la hoja)
	const lista = N.vigentes(pedidos), mio = rolMio(), t = N.totales(lista), recordados = libro.L.meta.nombres || {};
	const roles = [mio, mio === 'rec' ? 'pas' : 'rec'].filter((r) => N.sinFirma(lista, r).length);
	let nombres = $state({ rec: mio === 'rec' ? sesion.u.nombre || '' : recordados.rec || '', pas: mio === 'pas' ? sesion.u.nombre || '' : recordados.pas || '' });
	let pads = $state({}), error = $state(''), ocupado = $state(false);

	onMount(() => {
		if (roles.length) return;
		toast('Ya está firmado por los dos.');
		alCerrar();
	});
	async function firmar() {
		const en = ahora(), firmas = [];
		for (const r of roles) {
			if (pads[r].vacia()) continue;
			const nombre = nombres[r].trim();
			if (!nombre) return (error = 'Escribe el nombre de quien firma como ' + N.ROLES[r].toLowerCase() + '.');
			firmas.push({ id: idTemp(), lib: libro.L.lib, rol: r, por: nombre.slice(0, 80), en, d: pads[r].trazo() });
		}
		if (!firmas.length) return (error = 'Dibuja la firma en el recuadro.');
		ocupado = true;
		const nuevos = lista.map((m) => firmas.reduce((x, f) => N.firmar(x, f.rol, f.por, en, f.id), m)).filter((m, k) => m !== lista[k]);
		const otra = firmas.filter((f) => f.rol !== mio)[0];
		try {
			await guardarTrazos(firmas);
			await guardarApuntes(nuevos);
			if (otra) await guardarMeta({ nombres: { ...recordados, [otra.rol]: otra.por } });   // se recuerda el nombre para la próxima vez
			toast(plural(nuevos.length, 'apunte firmado', 'apuntes firmados') + (firmas.length > 1 ? ' por los dos' : ''));
			alCerrar();
			hecho?.();
		} catch (e) {
			ocupado = false;
			error = e.message;
		}
	}
</script>

{#if roles.length}
	<Hoja {alCerrar}>
		<h2 class="lb-h">{lista.length === 1 ? 'Firmar el apunte n.º ' + (lista[0].n || '') : 'Firmar ' + lista.length + ' apuntes'}</h2>
		<p class="nota">
			{lista.length === 1 ? nombreC(lista[0].c) + ' · ' + eur(lista[0].imp) : 'Entradas ' + eur(t.ent) + ' · gastos y entregas ' + eur(t.sal)}. Firma con el dedo o con el lápiz. Si después se corrige un apunte, habrá que firmarlo otra vez.
		</p>
		{#each roles as r (r)}
			<div class="lb-firmante" data-rol={r}>
				<label class="lbl" for="fn{r}">{N.ROLES[r]}{r === mio ? '' : ', si está presente'}</label>
				<input class="in" id="fn{r}" maxlength="80" autocomplete="off" placeholder="Nombre de quien firma" bind:value={nombres[r]} readonly={r === mio} />
				<FirmaPad bind:this={pads[r]} alEmpezar={() => (error = '')} />
			</div>
		{/each}
		<p class="err" id="ferr" role="alert">{error}</p>
		<div class="lb-acc"><button class="btn" id="fno" onclick={alCerrar}>Cancelar</button><button class="btn pri" id="fsi" disabled={ocupado} onclick={firmar}>Firmar</button></div>
	</Hoja>
{/if}
