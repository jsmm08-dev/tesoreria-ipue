<!-- Mis envíos: historial con periodos, búsqueda, filtros, gráfico por método, reparto por concepto y descarga. -->
<script>
	import { bajarCSV } from '#lib/comun/descargas.js';
	import { MES3, MESES, cap, eur, eur0, fISO, fechaTxt, r2 } from '#lib/comun/formato.js';
	import { IC } from '#lib/comun/iconos.js';
	import { ir } from '#lib/comun/ir.js';
	import { sesion } from '#lib/comun/sesion.svelte.js';
	import { toast } from '#lib/comun/ui.svelte.js';
	import { C, ESTADOS, MET } from '#lib/envios/catalogo.js';
	import { cargarHistorial, cargarInicio, envios, historialCorto, llevar } from '#lib/envios/envios.svelte.js';
	import CabFilas from '#lib/envios/CabFilas.svelte';
	import FilaEnvio from '#lib/envios/FilaEnvio.svelte';
	import Grafico from '#lib/envios/Grafico.svelte';
	import { enRango, estadoDe, mk, pasaFiltros, periodos, rango, suma } from '#lib/envios/reglas.js';

	const c = $derived(sesion.c);
	let f = $state({ per: llevar.per || 'anio', q: '', met: '', est: '', lim: 40, panel: false });
	llevar.per = '';
	let error = $state('');

	const listo = $derived(!!envios.hist && envios.hist.cod === c?.cod);
	if (!(envios.hist && envios.hist.cod === sesion.c?.cod)) {
		// Si falla el historial completo, valen los últimos envíos que trae la pantalla de inicio.
		cargarHistorial().catch(() => cargarInicio().then(historialCorto)).catch((e) => (error = e.message));
	}

	const METODOS = [['', 'Todos'], ['ef', 'Cajero'], ['tpv', 'TPV'], ['biz', 'Bizum']];
	const nombreLinea = (l) => C[l[0]] || l[1] || l[0];
	const V = $derived.by(() => {
		if (!listo) return null;
		const R = rango(f.per), E = envios.hist.envios;
		const L = E.filter((e) => enRango(e, R.a, R.b) && pasaFiltros(e, f));
		const P = R.pa ? E.filter((e) => enRango(e, R.pa, R.pb) && pasaFiltros(e, f)) : null;
		const T = suma(L), TP = P ? suma(P) : 0;
		// Cubos del gráfico: por días en un mes, por meses en lo demás.
		const B = [], vacio = () => ({ ef: 0, tpv: 0, biz: 0 });
		if (R.g === 'dia') {
			const dias = new Date(R.a.getFullYear(), R.a.getMonth() + 1, 0).getDate();
			for (let i = 1; i <= dias; i++) B.push({ l: String(i), full: i + ' de ' + MESES[R.a.getMonth()], v: vacio() });
			L.forEach((e) => (B[fISO(e.fecha).getDate() - 1].v[mk(e)] += e.total));
		} else {
			const hoy = new Date(), ini = f.per === 'todo' && L.length ? fISO(L[L.length - 1].fecha) : R.a;
			const a0 = f.per === 'anio' ? new Date(R.a.getFullYear(), 0, 1) : new Date(ini.getFullYear(), ini.getMonth(), 1);
			const b0 = f.per === 'anioAnt' ? new Date(R.a.getFullYear(), 11, 1) : new Date(hoy.getFullYear(), hoy.getMonth(), 1);
			const idx = {};
			for (const d = new Date(a0); d <= b0; d.setMonth(d.getMonth() + 1)) {
				idx[d.getFullYear() * 12 + d.getMonth()] = B.length;
				B.push({ l: MES3[d.getMonth()] + (f.per === 'todo' && d.getMonth() === 0 ? ' ' + String(d.getFullYear()).slice(2) : ''), full: cap(MESES[d.getMonth()]) + ' ' + d.getFullYear(), v: vacio() });
			}
			L.forEach((e) => {
				const x = fISO(e.fecha), j = idx[x.getFullYear() * 12 + x.getMonth()];
				if (j != null) B[j].v[mk(e)] += e.total;
			});
		}
		const porMet = vacio(), porC = {};
		L.forEach((e) => {
			porMet[mk(e)] += e.total;
			(e.lineas || []).forEach((l) => {
				const n = l[0] === 'OT' || l[0] === 'OD' ? 'Otros conceptos' : nombreLinea(l);
				porC[n] = (porC[n] || 0) + l[2];
			});
		});
		let conc = Object.keys(porC).map((k) => [k, r2(porC[k])]).sort((a, b) => b[1] - a[1]);
		if (conc.length > 8) conc = conc.slice(0, 7).concat([['Resto de conceptos', r2(conc.slice(7).reduce((s, x) => s + x[1], 0))]]);
		// Lista agrupada por mes.
		const filas = [];
		let mesAct = '';
		L.slice(0, f.lim).forEach((e) => {
			const x = fISO(e.fecha), km = x.getFullYear() + '-' + x.getMonth();
			if (km !== mesAct) {
				mesAct = km;
				const delMes = L.filter((z) => {
					const y = fISO(z.fecha);
					return y.getFullYear() === x.getFullYear() && y.getMonth() === x.getMonth();
				});
				filas.push({ k: 'm' + km, mes: MESES[x.getMonth()] + ' ' + x.getFullYear(), total: suma(delMes) });
			}
			filas.push({ k: e.id, e });
		});
		// Si se busca un concepto, cuánto suma en lo filtrado.
		const qc = String(f.q || '').trim().toLowerCase();
		let qConc = null;
		if (qc.length > 2 && !/^[\d.,\s€]+$/.test(qc)) {
			let sumC = 0;
			const nombres = {};
			L.forEach((e) => (e.lineas || []).forEach((l) => {
				const n = C[l[0]] || l[1] || '';
				if (n.toLowerCase().indexOf(qc) >= 0) {
					sumC += l[2];
					nombres[n] = 1;
				}
			}));
			const ns = Object.keys(nombres);
			if (sumC) qConc = [ns.slice(0, 2).join(', ') + (ns.length > 2 ? '…' : ''), r2(sumC)];
		}
		return {
			R, L, P, T, TP, B, porMet, conc, filas, qConc, dp: P && TP ? Math.round((100 * (T - TP)) / TP) : null,
			enPlazo: L.length ? Math.round((100 * L.filter((e) => !e.fuera).length) / L.length) : null, incs: L.filter((e) => e.estado === 'Incidencia').length,
			cmax: conc.length ? conc[0][1] : 1, ctot: conc.reduce((s, x) => s + x[1], 0) || 1
		};
	});
	const nFil = $derived((f.met ? 1 : 0) + (f.est ? 1 : 0));

	let tq;
	function buscar(ev) {
		const v = ev.currentTarget.value;
		clearTimeout(tq);
		tq = setTimeout(() => {
			f.q = v;
			f.lim = 40;
		}, 220);
	}
	function pon(clave, valor) {
		f[clave] = valor;
		f.lim = 40;
	}
	function limpiar() {
		Object.assign(f, { q: '', met: '', est: '', panel: false });
	}
	function csv() {
		const filas = [['Nº', 'Fecha', 'Método', 'Tipo', 'Concepto', 'Importe', 'Estado', 'Fuera de plazo']];
		V.L.forEach((e) => {
			const st = estadoDe(e).t;
			(e.lineas && e.lineas.length ? e.lineas : [['', '(sin desglose)', e.total]]).forEach((l) => filas.push([e.id, fechaTxt(e.fecha), e.metodo, e.tipo, l[1] || C[l[0]] || l[0], r2(l[2]).toFixed(2).replace('.', ','), st, e.fuera ? 'Sí' : 'No']));
		});
		toast('Descargando ' + V.L.length + ' envíos');
		bajarCSV('envios-' + c.cod + '.csv', filas);
	}
</script>

{#if !V || !c}
	{#if error}<p class="card err">{error}</p>{:else}<p class="nota">Cargando…</p>{/if}
{:else}
	<div class="volver">
		<button id="vol" aria-label="Volver al inicio" onclick={() => ir('/envios')}>‹</button>
		<div><h1>Mis envíos</h1><p class="nota" style="margin:0">{c.nombre} · {c.cod}</p></div>
	</div>
	<div class="filtros">
		<div class="seg" role="group" aria-label="Periodo">
			{#each periodos() as p (p[0])}<button data-per={p[0]} aria-pressed={f.per === p[0]} onclick={() => pon('per', p[0])}>{p[1]}</button>{/each}
		</div>
		<div class="brow">
			<div class="buscar">{@html IC.lupa}<input class="in" id="q" type="search" placeholder="Buscar nº, concepto, importe…" value={f.q} oninput={buscar} aria-label="Buscar en mis envíos" autocomplete="off" /></div>
			<button class="fbtn" id="fbtn" aria-expanded={f.panel} aria-controls="fpanel" onclick={() => (f.panel = !f.panel)}>{@html IC.filtros}Filtros{#if nFil}<i>{nFil}</i>{/if}</button>
		</div>
	</div>
	{#if f.panel}
		<div class="card fpanel" id="fpanel">
			<p class="sec">Método</p>
			<div class="fchips">
				{#each METODOS as o (o[0])}<button class="fchip" data-met={o[0]} aria-pressed={f.met === o[0]} onclick={() => pon('met', o[0])}>{#if o[0]}<i style:background="var(--m-{o[0]})"></i>{/if}{o[1]}</button>{/each}
			</div>
			<p class="sec">Estado</p>
			<div class="fchips">
				{#each ESTADOS as o (o[0])}<button class="fchip" data-est={o[0]} aria-pressed={f.est === o[0]} onclick={() => pon('est', o[0])}>{o[1]}</button>{/each}
			</div>
		</div>
	{:else if nFil}
		<div class="activos">
			{#if f.met}<button data-quitar="met" aria-label="Quitar filtro {MET[f.met]}" onclick={() => pon('met', '')}>{MET[f.met]} ✕</button>{/if}
			{#if f.est}<button data-quitar="est" aria-label="Quitar filtro" onclick={() => pon('est', '')}>{ESTADOS.filter((o) => o[0] === f.est)[0][1]} ✕</button>{/if}
		</div>
	{/if}
	{#if nFil || f.q}
		<p class="nota" style="margin:-6px 0 0">{V.L.length} envíos con estos filtros · <button class="lnk" id="limpiar" style="padding:0" onclick={limpiar}>Quitar filtros</button></p>
	{/if}
	<div class="kp seis">
		<div class="big1">
			<span>Declarado · {V.R.n}</span><b>{eur(V.T)}</b>
			{#if V.qConc}<span class="sub">De ello, {V.qConc[0]}: <b style="display:inline;font-size:inherit">{eur(V.qConc[1])}</b></span>{/if}
			<span class="delta" class:up={V.dp > 0} class:down={V.dp < 0}>
				{#if V.dp == null}{#if V.P}Sin envíos en {V.R.pn} para comparar{:else}&nbsp;{/if}{:else}{V.dp > 0 ? '▲ ' : V.dp < 0 ? '▼ ' : ''}{Math.abs(V.dp)} % frente a {V.R.pn} ({eur0(V.TP)}){/if}
			</span>
		</div>
		<div><b>{V.L.length}</b><span>envíos</span></div>
		<div><b>{V.L.length ? eur0(V.T / V.L.length) : '—'}</b><span>media por envío</span></div>
		<div><b>{V.enPlazo == null ? '—' : V.enPlazo + ' %'}</b><span>enviados en plazo</span></div>
		<div><b>{V.incs}</b><span>con incidencia abierta</span></div>
	</div>
	{#if V.L.length}
		<div class="rj r21 alto">
		<section class="card">
			<div class="shead"><h2>{V.R.g === 'dia' ? 'Cada día' : 'Cada mes'}</h2></div>
			<Grafico B={V.B} />
			<div class="ley">
				{#each ['ef', 'tpv', 'biz'].filter((k) => V.porMet[k] || !f.met) as k (k)}
					<span><i style:background="var(--m-{k})"></i>{MET[k]} <em>{eur0(V.porMet[k])}{V.T ? ' · ' + Math.round((100 * V.porMet[k]) / V.T) + ' %' : ''}</em></span>
				{/each}
			</div>
		</section>
		<section class="card">
			<div class="shead"><h2>Por concepto</h2></div>
			{#each V.conc as x (x[0])}
				<div class="hb"><span>{x[0]}</span><b>{eur(x[1])}<em>{Math.round((100 * x[1]) / V.ctot)} %</em></b><span class="t"><i style:width="{Math.max(1, (100 * x[1]) / V.cmax)}%"></i></span></div>
			{:else}
				<p class="nota">El desglose por concepto aparecerá cuando se actualice el servicio.</p>
			{/each}
		</section>
		</div>
	{/if}
	<section class="card lista t-envios">
		<div class="shead"><h2>{V.L.length === 1 ? '1 envío' : V.L.length + ' envíos'}</h2>{#if V.L.length}<button class="lnk" id="csv" onclick={csv}>Descargar (CSV)</button>{/if}</div>
		{#if V.L.length}<CabFilas />{/if}
		{#each V.filas as x, i (x.k + ':' + i)}
			{#if x.e}<FilaEnvio e={x.e} />{:else}<div class="mesg"><span>{x.mes}</span><span>{eur(x.total)}</span></div>{/if}
		{:else}
			<p class="vacio">No hay envíos {nFil || f.q ? 'con estos filtros' : 'en este periodo'}.</p>
		{/each}
		{#if V.L.length > f.lim}<button class="btn full" id="mas" style="margin-top:12px" onclick={() => (f.lim += 40)}>Ver {Math.min(40, V.L.length - f.lim)} más</button>{/if}
	</section>
	{#if !envios.hist.completo}<p class="proto">Se muestran los últimos envíos. El historial completo llegará con la próxima actualización del servicio.</p>{/if}
{/if}
