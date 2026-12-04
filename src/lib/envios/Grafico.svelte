<!-- Columnas apiladas por método (cajero, TPV, Bizum). B: [{ l (etiqueta), full (nombre completo), v: { ef, tpv, biz } }]. -->
<script>
	import { eur } from '../comun/formato.js';
	import { MET } from './catalogo.js';

	let { B } = $props();
	let ancho = $state(0), svg = $state(), tip = $state.raw(null);
	const CLAVES = ['ef', 'tpv', 'biz'], H = 196, pl = 38, pr = 4, pt = 8, pb = 24, ih = H - pt - pb;
	const tot = (b) => b.v.ef + b.v.tpv + b.v.biz;
	const kfmt = (v) => (v >= 1000 ? (v / 1000).toLocaleString('es-ES', { maximumFractionDigits: 1 }) + 'k' : String(Math.round(v)));
	/** Tope y paso «redondos» para el eje. */
	function tope(max) {
		const p = Math.pow(10, Math.floor(Math.log10(max || 1))), st = [1, 2, 2.5, 5, 10].map((k) => k * p).filter((v) => v * 3 >= max)[0] || 10 * p;
		return { st, top: Math.ceil(max / st) * st };
	}
	const G = $derived.by(() => {
		const W = Math.max(280, ancho), nt = tope(Math.max(1, ...B.map(tot))), bw = (W - pl - pr) / B.length, w = Math.max(3, Math.min(34, bw * 0.66));
		const ejes = [];
		for (let v = 0; v <= nt.top + 0.001; v += nt.st) ejes.push({ y: H - pb - (ih * v) / nt.top, t: kfmt(v) });
		const cada = Math.ceil(B.length / (W < 420 ? 6 : 10));
		const cols = B.map((b, i) => {
			const x = pl + i * bw + (bw - w) / 2, vis = CLAVES.filter((k) => b.v[k] > 0);
			let y = H - pb;
			const trozos = vis.map((k, j) => {
				const h = (ih * b.v[k]) / nt.top, hh = Math.max(1, h - (j > 0 ? 2 : 0)), arriba = j === vis.length - 1, r = arriba ? Math.min(4, w / 2, hh) : 0, y0 = y - h;
				y -= h;
				// El trozo de arriba lleva las esquinas redondeadas.
				return arriba ? { k, d: `M${x},${y0 + hh}V${y0 + r}Q${x},${y0} ${x + r},${y0}H${x + w - r}Q${x + w},${y0} ${x + w},${y0 + r}V${y0 + hh}Z` } : { k, x, y: y0, w, h: hh };
			});
			return { trozos, zx: pl + i * bw, cx: pl + i * bw + bw / 2, etiqueta: i % cada === 0 || (i === B.length - 1 && B.length < 14) ? b.l : '' };
		});
		return { W, bw, ejes, cols };
	});
	function ver(ev) {
		const i = ev.target.dataset?.i;
		if (i == null) return (tip = null);
		const b = B[+i], anchoReal = svg.getBoundingClientRect().width, s = G.W / anchoReal, x = pl + +i * G.bw + G.bw / 2;
		tip = { b, px: Math.min(Math.max(x / s, 80), anchoReal - 80) };
	}
</script>

<div class="graf" id="g" bind:clientWidth={ancho}>
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions (el detalle de cada columna es un extra; las cifras están en la lista) -->
	<svg viewBox="0 0 {G.W} {H}" height={H} role="img" aria-label="Importe declarado por {B.length > 13 ? 'día o mes' : 'periodo'} y método" bind:this={svg} onpointermove={ver} onclick={ver} onpointerleave={() => (tip = null)}>
		{#each G.ejes as e, i (i)}
			<line x1={pl} x2={G.W} y1={e.y} y2={e.y} stroke="var(--line)" stroke-width="1" /><text x={pl - 6} y={e.y + 4} text-anchor="end" font-size="11" fill="var(--muted)">{e.t}</text>
		{/each}
		{#each G.cols as c, i (i)}
			{#each c.trozos as t (t.k)}
				{#if t.d}<path d={t.d} fill="var(--m-{t.k})" />{:else}<rect x={t.x} y={t.y} width={t.w} height={t.h} fill="var(--m-{t.k})" />{/if}
			{/each}
			{#if c.etiqueta}<text x={c.cx} y={H - 6} text-anchor="middle" font-size="11" fill="var(--muted)">{c.etiqueta}</text>{/if}
			<rect x={c.zx} y="0" width={G.bw} height={H - pb} fill="transparent" data-i={i} />
		{/each}
	</svg>
	{#if tip}
		<div class="tip" style:left="{tip.px}px" style:top="6px">
			<b>{tip.b.full}</b>
			{#each CLAVES.filter((k) => tip.b.v[k]) as k (k)}<span><em style="font-style:normal">{MET[k]}</em>{eur(tip.b.v[k])}</span>{/each}
			<span><em style="font-style:normal">Total</em><strong>{eur(tot(tip.b))}</strong></span>
		</div>
	{/if}
</div>
