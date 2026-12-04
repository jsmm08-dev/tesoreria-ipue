<!-- Justificante de un apunte ya guardado: el archivo se pide al dispositivo y se enseña cuando llega. -->
<script>
	import Hoja from '../comun/Hoja.svelte';
	import { bajar, urlDe } from './archivos.js';
	import { peso } from './formato.js';
	import { leerAdjunto } from './libro.svelte.js';
	import Miniatura from './Miniatura.svelte';

	/** a: { id, n (nombre), t (tipo), b (bytes) }. alQuitar: si se pasa, se puede quitar. */
	let { a, alQuitar = null } = $props();
	let datos = $state.raw(undefined), url = $state(''), viendo = $state(false);   // datos: undefined mientras se pide; null si no está en este dispositivo
	// svelte-ignore state_referenced_locally (el justificante de una ficha no cambia)
	leerAdjunto(a.id).then((r) => {
		datos = r ? r.datos : null;
		if (r && /^image\//.test(a.t)) url = urlDe(a.t, r.datos);
	});
	function ver() {
		if (!datos) return;
		if (/^image\//.test(a.t)) viendo = true;
		else bajar(a.n, [datos], a.t);
	}
</script>

<span class="lb-adj">
	<button type="button" class="ver" data-ver={a.id} aria-label="Ver {a.n}" disabled={datos === null} onclick={ver}>
		{#if datos === null}<i title="No está en este dispositivo">?</i>{:else}<Miniatura {a} {url} />{/if}
	</button>
	<span>{a.n}<small>{peso(a.b)}</small></span>
	{#if alQuitar}<button type="button" data-quitar={a.id} aria-label="Quitar {a.n}" onclick={alQuitar}>×</button>{/if}
</span>
{#if viendo}
	<Hoja alCerrar={() => (viendo = false)} etiqueta={a.n}>
		<h2 class="lb-h">{a.n}</h2>
		<img class="lb-foto" src={url} alt="Justificante" />
		<button class="btn full" id="vbaja" style="margin-top:12px" onclick={() => bajar(a.n, [datos], a.t)}>Descargar</button>
	</Hoja>
{/if}
