<!-- Un apunte en una lista. Al pulsarlo se abre su ficha. Cuando la lista tiene sitio (anchos.css, @container lista), la fila es la de una tabla:
     concepto, fecha, detalle, estado e importe, cada uno en su columna. -->
<script>
	import * as N from './nucleo.js';
	import { IC } from '../comun/iconos.js';
	import { ficha } from './ficha.svelte.js';
	import { MI, eur, fechaCorta } from './formato.js';
	import { libro, nombreC } from './libro.svelte.js';

	let { m } = $props();
	const cat = $derived(libro.L.cat), c = $derived(cat[m.c]), sal = $derived(m.cl === 'sal' || m.cl === 'entg'), anu = $derived(m.est === 'anu');
	const partes = $derived([
		m.cl === 'ent' && m.cta === 'nac' && c && c.dest === 'local' ? '→ ' + N.nombreDestino(m.dn, cat) : '',
		m.t || (m.cl === 'entg' ? (c && c.dest === 'dis' ? 'Al distrito' : 'A la nacional') : ''), m.d, m.env ? (m.env.id ? 'Envío ' + m.env.id : 'Declarado') : ''
	].filter(Boolean).join(' · '));
	const detalle = $derived(fechaCorta(m.f) + (partes ? ' · ' + partes : ''));
</script>

{#snippet estado()}
	{#if anu}<span class="pill p-in">Anulado</span>{:else if m.cl === 'sal'}<span class="pill p-re">Gasto</span>{:else if m.cl === 'entg'}<span class="pill p-fp">Entrega</span>{:else if m.cta === 'nac'}<span class="pill p-ok">En la nacional</span>{/if}
{/snippet}

<button type="button" class="envio lb-fila ft" class:lb-anu={anu} data-ap={m.id} onclick={() => (ficha.id = m.id)}>
	<span class="mi {m.via}" aria-hidden="true">{MI[m.via]}</span>
	<span class="tx">
		<b>{nombreC(m.c)}{#if (m.adj || []).length}{' '}<i class="lb-clip" title="Con justificante">{@html IC.clip}</i>{/if}</b><small>{detalle}</small>
	</span>
	<span class="col">{fechaCorta(m.f)}</span>
	<span class="col" title={partes}>{partes}</span>
	<span class="col cmas">{N.CUENTAS[m.cta] || ''}</span>
	<span class="col cmas lb-fir">
		{#if !anu && m.cl !== 'ape'}
			{#each ['rec', 'pas'] as r (r)}<i class:ok={N.firmado(m, r)} title="{N.ROLES[r]}: {N.firmado(m, r) ? 'firmado' : 'sin firmar'}">{r === 'rec' ? 'R' : 'P'}</i>{/each}
		{/if}
	</span>
	<span class="col">{@render estado()}</span>
	<span class="im"><b>{eur(sal ? -m.imp : m.imp, true)}</b>{@render estado()}</span>
</button>
