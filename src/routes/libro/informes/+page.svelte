<!-- Informes y gráficas: las hojas «Informe Mensual», «Informe Misiones», «Informe Ahorro» e «Informe Votos» del Excel, siempre al día y con
     filtros de periodo, cuenta y vía. Desde aquí se descarga el libro en Excel. -->
<script>
	import { IC } from '#lib/comun/iconos.js';
	import { sesion } from '#lib/comun/sesion.svelte.js';
	import Cab from '#lib/libro/Cab.svelte';
	import { MES3, MESES, cap, eur, fechaCorta, hoyISO } from '#lib/libro/formato.js';
	import { imprimir } from '#lib/libro/impresion.svelte.js';
	import { bajarExcel, libro, nombreC } from '#lib/libro/libro.svelte.js';
	import * as N from '#lib/libro/nucleo.js';

	const TIPO = { DONATIVOS: 'Donativos y ofrendas', VOTO: 'Votos', 'PRO-TEMPLO': 'Pro-templo', PRESTAMO: 'Préstamos', AHORRO: 'Ahorro', GASTO: 'Gastos', COMPRA: 'Compras', ENTREGA: 'Entregas a la nacional y al distrito' };
	const ORDEN = ['DONATIVOS', 'VOTO', 'PRO-TEMPLO', 'PRESTAMO', 'AHORRO', 'GASTO', 'COMPRA', 'ENTREGA'];
	const B = $derived(libro.L), cg = $derived(sesion.c);
	let f = $state({ mes: 0, cta: '', via: '', voto: 'VPA' });

	const R = $derived(N.informe(B.mov, B.cat, { anio: B.anio, mes: f.mes, cta: f.cta, via: f.via }));
	const mis = $derived(N.misiones(B.mov, B.anio)), caja = $derived(N.saldos(B.mov, B.cat).caja);
	const meses = $derived(R.porMes.map((r, i) => i + 1).filter((k) => R.porMes[k - 1].ent || R.porMes[k - 1].sal).reverse());
	const periodo = $derived((f.mes ? cap(MESES[f.mes - 1]) + ' de ' : 'Año ') + B.anio);
	const tipos = $derived(ORDEN.filter((t) => R.porTipo[t])), salidas = $derived(R.sal + R.entg);
	const conNombre = (pares) => pares.map((p) => [nombreC(p[0]), p[1]]);
	// Votos: por el nombre con que se apuntó cada entrada (una persona, una familia o el culto en que se recogió), como la hoja del Excel.
	const conVoto = $derived(Object.keys(B.cat).filter((id) => B.cat[id].g === 'vp'));
	const vt = $derived(N.votos(B.mov, f.voto, B.anio)), mv = $derived(vt.meses.map((x, i) => i).filter((i) => vt.meses[i]));

	// Columnas de los doce meses.
	const W = 360, H = 150, BASE = 124, PASO = W / 12;
	const mx = $derived(Math.max(1, ...R.porMes.map((r) => Math.max(r.ent, r.sal))));
	const alto = (v) => (v ? Math.max(2, Math.round((104 * v) / mx)) : 0);
	const elegirMes = (k) => (f.mes = +f.mes === k ? 0 : k);
</script>

{#snippet chip(dato, valor, texto)}
	<button class="fchip" {...{ ['data-' + dato]: valor }} aria-pressed={String(f[dato]) === String(valor)} onclick={() => (f[dato] = valor)}>{texto}</button>
{/snippet}
{#snippet tabla(cab, filas, pie)}
	<table class="lb-tabla">
		<thead><tr>{#each cab as x, i (i)}<th>{x}</th>{/each}</tr></thead>
		<tbody>
			{#each filas as fila, i (i)}<tr>{#each fila as x, j (j)}<td>{x}</td>{/each}</tr>{/each}
		</tbody>
		{#if pie}<tfoot><tr>{#each pie as x, i (i)}<td>{x}</td>{/each}</tr></tfoot>{/if}
	</table>
{/snippet}
<!-- Barras horizontales: [[nombre, céntimos]…]. Enseña las primeras y junta el resto. -->
{#snippet barras(pares)}
	{@const ver = pares.slice(0, 8)}
	{@const resto = pares.slice(8).reduce((s, p) => s + p[1], 0)}
	{@const lista = resto ? ver.concat([['Los demás (' + (pares.length - 8) + ')', resto]]) : ver}
	{@const tope = Math.max(1, ...lista.map((p) => p[1]))}
	{@const total = pares.reduce((s, p) => s + p[1], 0)}
	{#each lista as p (p[0])}
		<div class="hb"><span>{p[0]}</span><b>{eur(p[1])}<em>{Math.round((100 * p[1]) / total)} %</em></b><div class="t"><i style:width="{Math.max(1, Math.round((100 * p[1]) / tope))}%"></i></div></div>
	{:else}
		<p class="vacio">Nada en este periodo.</p>
	{/each}
{/snippet}
{#snippet porTipo()}
	{@render tabla(['Tipo de movimiento', 'Entradas', 'Salidas'], tipos.map((t) => [TIPO[t], R.porTipo[t].ent ? eur(R.porTipo[t].ent) : '', R.porTipo[t].sal ? eur(R.porTipo[t].sal) : '']), ['Total', eur(R.ent), eur(salidas)])}
{/snippet}
{#snippet misiones()}
	{@render tabla(['Aporte', 'Recogido', 'Entregado', 'En caja'], N.MISIONES.map((id) => [nombreC(id).replace(/ \(.*/, ''), eur(mis[id].ef + mis[id].dir), eur(mis[id].entg + mis[id].dir + mis[id].cru), eur(mis[id].pend)]))}
{/snippet}
{#snippet docInforme()}
	<section class="lb-doc">
		<h1>Informe · {periodo}</h1>
		<p>{cg.nombre} · {cg.cod}{[f.cta ? N.CUENTAS[f.cta] : '', f.via ? N.VIAS[f.via] : ''].filter(Boolean).map((x) => ' · ' + x).join('')} · impreso el {fechaCorta(hoyISO())} {hoyISO().slice(0, 4)}</p>
		{@render tabla(['', 'Importe'], [['Entradas', eur(R.ent)], ['Gastos y compras', eur(R.sal)], ['Entregas', eur(R.entg)]], ['Resultado', eur(R.ent - salidas, true)])}
		<h2>Por tipo de movimiento</h2>
		{@render porTipo()}
		<h2>Entradas por concepto</h2>
		{@render tabla(['Concepto', 'Importe'], conNombre(R.entConcepto).map((p) => [p[0], eur(p[1])]))}
		<h2>Salidas por concepto</h2>
		{@render tabla(['Concepto', 'Importe'], conNombre(R.salConcepto).map((p) => [p[0], eur(p[1])]))}
		<h2>Misiones · año {B.anio}</h2>
		{@render misiones()}
		<div class="firmas"><div><i></i><b>Recaudador local</b></div><div><i></i><b>Pastor</b></div></div>
	</section>
{/snippet}

<Cab titulo="Informes" dentro />
<div class="seg" role="group" aria-label="Periodo">
	<button data-mes="0" aria-pressed={!f.mes} onclick={() => (f.mes = 0)}>Todo el año</button>
	{#each meses as k (k)}<button data-mes={k} aria-pressed={+f.mes === k} onclick={() => (f.mes = k)}>{cap(MESES[k - 1])}</button>{/each}
</div>
<div class="fchips">
	{@render chip('cta', '', 'Todas las cuentas')}{@render chip('cta', 'caja', 'Caja')}{@render chip('cta', 'nac', 'En la nacional')}<span class="sep"></span>
	{@render chip('via', '', 'Todas las vías')}{@render chip('via', 'ef', 'Efectivo')}{@render chip('via', 'tpv', 'TPV')}{@render chip('via', 'biz', 'Bizum')}{@render chip('via', 'tr', 'Transferencia')}
</div>
<div class="kp lb-kp">
	<div><b>{eur(R.ent)}</b><span>Entradas</span></div>
	<div><b>{eur(salidas)}</b><span>Gastos y entregas</span></div>
	<div><b>{eur(R.ent - salidas, true)}</b><span>Resultado</span></div>
	<div><b>{eur(caja)}</b><span>En caja hoy</span></div>
</div>
<section class="card">
	<div class="shead"><h2>Entradas y salidas por meses</h2></div>
	<!-- El mes elegido va resaltado; al pulsar una columna se elige ese mes. -->
	<svg class="lb-chart" viewBox="0 0 {W} {H}" role="img" aria-label="Entradas y salidas por meses">
		<line x1="0" y1={BASE} x2={W} y2={BASE} class="eje" />
		{#each R.porMes as r, i (i)}
			{@const x = i * PASO}
			<g class:off={f.mes && f.mes !== i + 1} data-mesg={i + 1} tabindex="0" role="button" aria-label="{cap(MESES[i])}: entradas {eur(r.ent)}, salidas {eur(r.sal)}" onclick={() => elegirMes(i + 1)}
				onkeydown={(ev) => (ev.key === 'Enter' || ev.key === ' ') && (ev.preventDefault(), elegirMes(i + 1))}>
				<title>{cap(MESES[i])} · entradas {eur(r.ent)} · salidas {eur(r.sal)}</title>
				<rect {x} y="0" width={PASO} height={H} class="zona" />
				<rect x={x + 5} y={BASE - alto(r.ent)} width="9" height={alto(r.ent)} rx="2" class="e" />
				<rect x={x + 16} y={BASE - alto(r.sal)} width="9" height={alto(r.sal)} rx="2" class="s" />
				<text x={x + PASO / 2} y={H - 8} text-anchor="middle">{MES3[i]}</text>
			</g>
		{/each}
	</svg>
	<p class="lb-ley"><span><i class="e"></i>Entradas</span><span><i class="s"></i>Gastos y entregas</span></p>
</section>
<section class="card">
	<div class="shead"><h2>Por tipo de movimiento · {periodo}</h2></div>
	{#if tipos.length}{@render porTipo()}{:else}<p class="vacio">Nada en este periodo.</p>{/if}
</section>
<section class="card"><div class="shead"><h2>Entradas por concepto</h2></div>{@render barras(conNombre(R.entConcepto))}</section>
<section class="card"><div class="shead"><h2>Salidas por concepto</h2></div>{@render barras(conNombre(R.salConcepto))}</section>
<section class="card"><div class="shead"><h2>Entradas por culto</h2></div>{@render barras(R.porCulto)}</section>
<section class="card">
	<div class="shead"><h2>Misiones · año {B.anio}</h2></div>
	{@render misiones()}
	<p class="nota" style="margin:8px 0 0">Cuenta como entregado lo que entra directo por TPV o Bizum y lo que se cubre con un cruce.</p>
</section>
<section class="card">
	<div class="shead lb-entre"><h2>Votos por nombre · año {B.anio}</h2></div>
	<select class="in lb-sel" id="ivoto" aria-label="Voto" bind:value={f.voto}>
		{#each conVoto as id (id)}<option value={id}>{nombreC(id)}</option>{/each}
	</select>
	<div class="lb-ancho" style="margin-top:10px">
		{#if vt.filas.length}
			{@render tabla(['Nombre', ...mv.map((i) => MES3[i]), 'Total'], vt.filas.map((x) => [x.t, ...mv.map((i) => (x.meses[i] ? eur(x.meses[i]) : '')), eur(x.total)]), ['Total', ...mv.map((i) => eur(vt.meses[i])), eur(vt.total)])}
		{:else}
			<p class="vacio">No hay entradas de este voto. Las de una persona o familia se apuntan desde «Otra entrada», con su nombre.</p>
		{/if}
	</div>
</section>
<button class="btn pri full" id="ixls" onclick={bajarExcel}>Descargar el libro en Excel</button>
<button class="btn full lb-ico" id="iimp" onclick={() => imprimir(docInforme)}>{@html IC.imprimir}Imprimir este informe</button>
<p class="nota" style="margin:0;text-align:center">El Excel lleva las hojas de siempre: libro contable, diezmos, informes, presupuesto y arqueo.</p>
