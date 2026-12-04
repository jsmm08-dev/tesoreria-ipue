<!-- Columnas de entradas y de salidas de los doce meses. Ocupa el ancho que tenga y mantiene su altura.
     porMes: [{ ent, sal }…] en céntimos. Con alElegir, cada mes se puede pulsar y el elegido (mes, de 1 a 12) queda resaltado. -->
<script>
	import { MES3, MESES, cap, eur } from './formato.js';

	let { porMes, mes = 0, alElegir = null, alto = 170 } = $props();
	let ancho = $state(0);
	const pl = 40, pr = 4, pt = 10, pb = 22;
	const miles = (v) => (v >= 1000 ? (v / 1000).toLocaleString('es-ES', { maximumFractionDigits: 1 }) + 'k' : String(Math.round(v)));
	/** Tope y paso «redondos» para el eje, en euros. */
	function tope(max) {
		const p = Math.pow(10, Math.floor(Math.log10(max || 1))), st = [1, 2, 2.5, 5, 10].map((k) => k * p).filter((v) => v * 3 >= max)[0] || 10 * p;
		return { st, top: Math.ceil(max / st) * st };
	}
	const G = $derived.by(() => {
		const W = Math.max(280, ancho), ih = alto - pt - pb, base = alto - pb;
		const nt = tope(Math.max(1, ...porMes.map((r) => Math.max(r.ent, r.sal))) / 100);
		const paso = (W - pl - pr) / 12, w = Math.max(5, Math.min(22, paso * 0.3)), hueco = Math.max(2, Math.min(5, w * 0.3));
		const h = (c) => (c ? Math.max(2, (ih * c) / 100 / nt.top) : 0);
		const ejes = [];
		for (let v = 0; v <= nt.top + 0.001; v += nt.st) ejes.push({ y: base - (ih * v) / nt.top, t: miles(v) });
		return { W, base, paso, w, ejes, cols: porMes.map((r, i) => ({ x: pl + i * paso, xe: pl + i * paso + paso / 2 - w - hueco / 2, xs: pl + i * paso + paso / 2 + hueco / 2, he: h(r.ent), hs: h(r.sal) })) };
	});
	const elegir = (k) => alElegir && alElegir(k);
</script>

<div class="lb-graf" bind:clientWidth={ancho}>
	<!-- La altura va fija: si dependiera del ancho, al medirlo cambiaría y habría que medir otra vez. -->
	<svg class="lb-chart" viewBox="0 0 {G.W} {alto}" style:height="{alto}px" role="img" aria-label="Entradas y salidas por meses">
		{#each G.ejes as e (e.t)}
			<line x1={pl} x2={G.W} y1={e.y} y2={e.y} class="eje" /><text x={pl - 6} y={e.y + 3.5} text-anchor="end">{e.t}</text>
		{/each}
		{#each porMes as r, i (i)}
			{@const c = G.cols[i]}
			<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_static_element_interactions -->
			<g class:off={mes && mes !== i + 1} class:fijo={!alElegir} data-mesg={i + 1} tabindex={alElegir ? 0 : undefined} role={alElegir ? 'button' : undefined}
				aria-label="{cap(MESES[i])}: entradas {eur(r.ent)}, salidas {eur(r.sal)}" onclick={() => elegir(i + 1)}
				onkeydown={(ev) => alElegir && (ev.key === 'Enter' || ev.key === ' ') && (ev.preventDefault(), elegir(i + 1))}>
				<title>{cap(MESES[i])} · entradas {eur(r.ent)} · salidas {eur(r.sal)}</title>
				<rect x={c.x} y="0" width={G.paso} height={alto} class="zona" />
				<rect x={c.xe} y={G.base - c.he} width={G.w} height={c.he} rx="2" class="e" />
				<rect x={c.xs} y={G.base - c.hs} width={G.w} height={c.hs} rx="2" class="s" />
				<text x={c.x + G.paso / 2} y={alto - 6} text-anchor="middle">{MES3[i]}</text>
			</g>
		{/each}
	</svg>
</div>
