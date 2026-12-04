<!-- Un envío en una lista. Al pulsarlo se abre su ficha. Cuando la lista tiene sitio, la fila es la de una tabla: tipo, fecha, número, estado e importe. -->
<script>
	import { MES3, eur, fISO } from '../comun/formato.js';
	import { C, MET, MI } from './catalogo.js';
	import { estadoDe, mk } from './reglas.js';
	import { verEnvio } from './ventanas.svelte.js';

	let { e } = $props();
	const st = $derived(estadoDe(e)), m = $derived(mk(e)), f = $derived(fISO(e.fecha));
	// Lo declarado, de un vistazo (cuando el servicio da el desglose): los nombres de sus líneas.
	const conceptos = $derived((e.lineas || []).map((l) => l[1] || C[l[0]] || l[0]).join(' · '));
</script>

{#snippet estado()}
	<span class="pill {st.c}">{st.t}</span>{#if e.fuera}{' '}<span class="pill p-fp">Fuera de plazo</span>{/if}
{/snippet}

<button type="button" class="envio ft" data-env={e.id} onclick={() => verEnvio(e)}>
	<span class="mi {m}" aria-hidden="true">{MI[m]}</span>
	<span class="tx"><b>{m === 'ef' ? e.tipo : MET[m]}</b><small>{f.getDate()} {MES3[f.getMonth()]} · {e.id}</small></span>
	<span class="col">{f.getDate()} {MES3[f.getMonth()]}{f.getFullYear() !== new Date().getFullYear() ? ' ' + f.getFullYear() : ''}</span>
	<span class="col">{e.id}</span>
	<span class="col cmas" title={conceptos}>{conceptos}</span>
	<span class="col">{@render estado()}</span>
	<span class="im"><b>{eur(e.total)}</b>{@render estado()}</span>
</button>
