<!-- Resultado de un arqueo: «Cuadra», «Sobran 2,00 €» o «Faltan 2,00 €». -->
<script>
	import { eur } from './formato.js';

	let { dif } = $props();
</script>

{#if dif === 0}<span class="pill p-ok">Cuadra</span>{:else}<span class="pill {dif > 0 ? 'p-fp' : 'p-in'}">{dif > 0 ? 'Sobran ' : 'Faltan '}{eur(Math.abs(dif))}</span>{/if}
