<!-- Concepto propio de la congregación. nat: 'S' para gastos, 'E' para entradas. vale: dice si el concepto sirve donde se pide. hecho: recibe el concepto. -->
<script>
	import * as N from './nucleo.js';
	import { enfocar } from '../comun/dom.js';
	import Hoja from '../comun/Hoja.svelte';
	import { guardarMeta, libro } from './libro.svelte.js';

	let { nat, vale, hecho, alCerrar } = $props();
	let nombre = $state(''), error = $state('');

	async function anadir() {
		try {
			const L = libro.L, c = N.conceptoLocal(nombre, nat, L.meta.conceptos);
			if (!vale(c)) throw new Error('Ya hay un concepto con ese nombre y no sirve aquí. Ponle otro nombre.');
			if (c.local && !L.cat[c.id]) await guardarMeta({ conceptos: L.meta.conceptos.concat([c]) });   // si ya existía uno con ese nombre, se usa ese
			alCerrar();
			hecho(c);
		} catch (e) {
			error = e.message;
		}
	}
</script>

<Hoja {alCerrar}>
	<h2 class="lb-h">Concepto nuevo</h2>
	<p class="nota">Un concepto propio de tu congregación, {nat === 'S' ? 'para gastos.' : 'para entradas locales.'}</p>
	<label class="lbl" for="cnn">Nombre</label>
	<input class="in" id="cnn" maxlength="60" autocomplete="off" bind:value={nombre} onkeydown={(ev) => ev.key === 'Enter' && anadir()} {@attach enfocar} />
	<p class="err" id="cne" role="alert">{error}</p>
	<button class="btn pri full" id="cnb" style="margin-top:12px" onclick={anadir}>Añadir</button>
</Hoja>
