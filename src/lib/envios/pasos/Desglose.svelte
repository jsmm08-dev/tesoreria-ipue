<!-- Paso 2: el desglose por conceptos. Si la declaración viene del libro diario (d.origen), se enseña tal cual: se corrige allí, no aquí. -->
<script>
	import { eur, num } from '../../comun/formato.js';
	import { toast } from '../../comun/ui.svelte.js';
	import { C, TIPOS } from '../catalogo.js';
	import { totalDesglose } from '../reglas.js';

	let { d = $bindable(), alVolver, alSeguir } = $props();
	const T = $derived(TIPOS[d.t]);
	const fijo = $derived(!!d.origen);
	const conImporte = (k) => !fijo || num(d.lin[k]) > 0;
	const nac = $derived(T.nac.concat(d.mixto ? ['DI', 'AL'] : []).filter(conImporte));
	const dis = $derived((T.dis || []).filter(conImporte));

	function mixto() {
		if (!d.mixto) {
			delete d.lin.DI;
			delete d.lin.AL;
		}
	}
	function seguir() {
		if (totalDesglose(d) <= 0) return toast('El desglose está vacío');
		if (d.otros.concat(d.otrosD).some((o) => num(o.imp) > 0 && !String(o.desc).trim())) return toast('Escribe qué es cada «otro concepto»');
		alSeguir();
	}
</script>

{#snippet linea(k)}
	<div class="linea"><label for="l-{k}">{C[k]}</label><input class="in" id="l-{k}" inputmode="decimal" data-l={k} bind:value={d.lin[k]} placeholder="0,00" readonly={fijo} /></div>
{/snippet}
{#snippet otros(clave)}
	{#each d[clave] as o, i (i)}
		{#if fijo}
			<!-- Lo que viene del libro se enseña como una línea más: no se edita aquí. -->
			<div class="linea"><label for="o-{clave}{i}">{clave === 'otrosD' ? 'Otros distritales' : 'Otros'}: {o.desc}</label><input class="in" id="o-{clave}{i}" data-o={clave} data-i={i} data-k="imp" value={o.imp} readonly /></div>
		{:else}
		<div class="otro">
			<input class="in" placeholder="Concepto a detallar" aria-label="Concepto" data-o={clave} data-i={i} data-k="desc" bind:value={o.desc} />
			<input class="in" inputmode="decimal" placeholder="0,00" aria-label="Importe" data-o={clave} data-i={i} data-k="imp" bind:value={o.imp} style="text-align:right" />
			<button class="x" data-q={clave} data-i={i} aria-label="Quitar" onclick={() => d[clave].splice(i, 1)}>✕</button>
		</div>
		{/if}
	{/each}
{/snippet}

<h1>Desglose: {T.n}</h1>
{#if fijo}
	<p class="regla" id="delibro">Este desglose viene del libro diario. Si algo no es correcto, corrígelo en el libro y vuelve a declararlo.</p>
{/if}
<section class="card">
	{#if nac.length || d.otros.length || !fijo}
		<p class="sec" style="margin-top:0">Aportes nacionales</p>
		{#each nac as k (k)}{@render linea(k)}{/each}
		{#if T.otros}
			{@render otros('otros')}
			{#if !fijo}<button class="btn" data-add="otros" style="margin-top:8px" onclick={() => d.otros.push({ desc: '', imp: '' })}>Añadir otro concepto</button>{/if}
		{/if}
	{/if}
	{#if T.dis && (dis.length || d.otrosD.length || !fijo)}
		<p class="sec" style={fijo && !nac.length && !d.otros.length ? 'margin-top:0' : ''}>Aportes distritales</p>
		{#each dis as k (k)}{@render linea(k)}{/each}
		{@render otros('otrosD')}
		{#if !fijo}<button class="btn" data-add="otrosD" style="margin-top:8px" onclick={() => d.otrosD.push({ desc: '', imp: '' })}>Añadir otro concepto distrital</button>{/if}
	{/if}
</section>
{#if d.t === 'gen' && !fijo}
	<label class="card" style="cursor:pointer;display:flex;gap:12px;align-items:flex-start">
		<input type="checkbox" id="mx" bind:checked={d.mixto} onchange={mixto} style="width:24px;height:24px;flex:none;margin-top:2px" />
		<span><strong>En este ingreso fue también alquiler o diezmos.</strong><br /><span class="nota">Debían ir aparte. Desglósalo todo igualmente: llegará a Recaudación como incidencia para separarlo.</span></span>
	</label>
{/if}
<div class="recibo"><h3>Total del desglose</h3><div class="big" id="tot">{eur(totalDesglose(d))}</div></div>
<div class="bar"><button class="btn" id="atr" onclick={alVolver}>Atrás</button><button class="btn pri" id="sig" onclick={seguir}>Siguiente</button></div>
