<!-- Un envío en una lista. Al pulsarlo se abre su ficha. -->
<script>
	import { MES3, eur, fISO } from '../comun/formato.js';
	import { MET, MI } from './catalogo.js';
	import { estadoDe, mk } from './reglas.js';
	import { verEnvio } from './ventanas.svelte.js';

	let { e } = $props();
	const st = $derived(estadoDe(e)), m = $derived(mk(e)), f = $derived(fISO(e.fecha));
</script>

<button class="envio" data-env={e.id} onclick={() => verEnvio(e)}>
	<span class="mi {m}" aria-hidden="true">{MI[m]}</span>
	<span class="tx"><b>{m === 'ef' ? e.tipo : MET[m]}</b><small>{f.getDate()} {MES3[f.getMonth()]} · {e.id}</small></span>
	<span class="im">
		<b>{eur(e.total)}</b><span class="pill {st.c}">{st.t}</span>{#if e.fuera}{' '}<span class="pill p-fp">Fuera de plazo</span>{/if}
	</span>
</button>
