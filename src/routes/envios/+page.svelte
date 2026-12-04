<!-- Inicio de Envíos: avisos de Recaudación, declarar un ingreso, el mes en curso y los últimos envíos.
     En pantallas anchas es un tablero: indicadores arriba, los doce últimos meses por método y los últimos envíos en tabla; a la derecha,
     declarar y los avisos de Recaudación. -->
<script>
	import { MES3, MESES, cap, eur, fISO } from '#lib/comun/formato.js';
	import { IC } from '#lib/comun/iconos.js';
	import { ir } from '#lib/comun/ir.js';
	import { pantalla } from '#lib/comun/pantalla.svelte.js';
	import Saludo from '#lib/comun/Saludo.svelte';
	import AvisoMsg from '#lib/envios/AvisoMsg.svelte';
	import { MET } from '#lib/envios/catalogo.js';
	import CabFilas from '#lib/envios/CabFilas.svelte';
	import Chat from '#lib/envios/Chat.svelte';
	import { cargarHistorial, cargarInicio, envios, historialCorto, llevar } from '#lib/envios/envios.svelte.js';
	import FilaEnvio from '#lib/envios/FilaEnvio.svelte';
	import Grafico from '#lib/envios/Grafico.svelte';
	import { mk, suma } from '#lib/envios/reglas.js';

	let estado = $state('cargando'), error = $state('');
	function cargar() {
		estado = 'cargando';
		Promise.all([cargarInicio(), cargarHistorial().catch(() => null)]).then(
			([r, h]) => {
				if (!h) historialCorto(r);   // si falla el historial completo, valen los últimos envíos
				estado = 'listo';
			},
			(e) => {
				error = e.message;
				estado = 'error';
			}
		);
	}
	cargar();

	const R = $derived.by(() => {
		const E = envios.hist?.envios || [], hoy = new Date(), y = hoy.getFullYear(), m = hoy.getMonth();
		const deMes = (yy, mm, hastaDia) => E.filter((e) => {
			const f = fISO(e.fecha);
			return f.getFullYear() === yy && f.getMonth() === mm && (!hastaDia || f.getDate() <= hastaDia);
		});
		const este = deMes(y, m), pm = new Date(y, m - 1, 1), tEste = suma(este), tPrev = suma(deMes(pm.getFullYear(), pm.getMonth(), hoy.getDate()));
		const meses6 = [5, 4, 3, 2, 1, 0].map((k) => {
			const d = new Date(y, m - k, 1);
			return { l: MES3[d.getMonth()], t: suma(deMes(d.getFullYear(), d.getMonth())) };
		});
		return {
			E, y, m, este, tEste, mesPrevio: MESES[pm.getMonth()], dp: tPrev ? Math.round((100 * (tEste - tPrev)) / tPrev) : null, meses6, mx: Math.max(1, ...meses6.map((q) => q.t)),
			enPlazo: este.length ? Math.round((100 * este.filter((e) => !e.fuera).length) / este.length) : null, incs: E.filter((e) => e.estado === 'Incidencia').length
		};
	});
	// Para el tablero: los doce últimos meses, por método, y lo declarado en el año.
	const ancha = $derived(pantalla.ancha);
	const A = $derived.by(() => {
		const meses = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map((k) => {
			const d = new Date(R.y, R.m - k, 1), v = { ef: 0, tpv: 0, biz: 0 };
			R.E.forEach((e) => {
				const f = fISO(e.fecha);
				if (f.getFullYear() === d.getFullYear() && f.getMonth() === d.getMonth()) v[mk(e)] += e.total;
			});
			return { l: MES3[d.getMonth()], full: cap(MESES[d.getMonth()]) + ' ' + d.getFullYear(), v };
		});
		const porMet = { ef: 0, tpv: 0, biz: 0 };
		meses.forEach((b) => ['ef', 'tpv', 'biz'].forEach((k) => (porMet[k] += b.v[k])));
		const anio = R.E.filter((e) => fISO(e.fecha).getFullYear() === R.y);
		return { meses, porMet, total: porMet.ef + porMet.tpv + porMet.biz, anio: anio.length, tAnio: suma(anio) };
	});
	const delta = $derived(R.dp == null ? 'Declarado este mes' : (R.dp > 0 ? '▲ ' : R.dp < 0 ? '▼ ' : '') + Math.abs(R.dp) + ' % frente a ' + R.mesPrevio + ' a estas alturas');

	function verEnvios(per) {
		llevar.per = per;
		ir('/envios/mis-envios');
	}
</script>

{#if estado === 'cargando'}
	<p class="nota">Cargando…</p>
{:else if estado === 'error'}
	<p class="card err">{error}</p>
	<button class="btn" id="re" onclick={cargar}>Reintentar</button>
{:else}
	<div class="pg" class:con-kp={ancha}>
		<div class="pg-top">
			<Saludo cambiar />
			{#if ancha}
				<div class="volver"><div><h1>Envíos al fondo nacional</h1><p class="nota" style="margin:0">Lo que se declara a Recaudación y lo que Recaudación te escribe.</p></div></div>
			{/if}
		</div>
		{#if ancha}
			<div class="pg-a">
				<div class="kpis k5" id="ekpis">
					<button class="kpi pri" id="ekmes" onclick={() => verEnvios('mes')}><span>Declarado en {MESES[R.m]}</span><b>{eur(R.tEste)}</b><small>{delta}</small></button>
					<div class="kpi"><span>Envíos del mes</span><b>{R.este.length}</b><small>{A.anio === 1 ? '1 envío' : A.anio + ' envíos'} en {R.y}</small></div>
					<div class="kpi"><span>En plazo</span><b>{R.enPlazo == null ? '—' : R.enPlazo + ' %'}</b><small>Dentro de las 24 horas</small></div>
					<button class="kpi" class:r={R.incs > 0} id="ekinc" onclick={() => ir('/envios/incidencias')}><span>Incidencias</span><b>{R.incs}</b><small>{R.incs ? 'Con Recaudación, sin resolver' : 'Ninguna abierta'}</small></button>
					<button class="kpi" id="ekanio" onclick={() => verEnvios('anio')}><span>Declarado en {R.y}</span><b>{eur(A.tAnio)}</b><small>Todo el año</small></button>
				</div>
			</div>
		{/if}

		<!-- Declarar y los avisos de Recaudación. En el móvil los avisos van lo primero; con sitio, a la derecha. -->
		<div class="pg-side">
			{#each envios.avisos || [] as a (a.tipo + ':' + a.id)}
				{#if a.tipo === 'inc'}<Chat {a} conCaja />{:else}<AvisoMsg {a} />{/if}
			{/each}
			<button class="cta" id="nuevo" onclick={() => ir('/envios/nuevo')}>
				<span class="ico">{@html IC.mas}</span><span><b>Declarar un ingreso</b><span>Cajero, TPV o Bizum · 4 pasos</span></span><span class="fl" aria-hidden="true">›</span>
			</button>
		</div>

		<div class="pg-main">
			{#if ancha}
				<section class="card" id="edoce">
					<div class="shead"><h2>Los doce últimos meses</h2><button class="lnk" id="vermes" onclick={() => verEnvios('anio')}>Ver balances y gráficos</button></div>
					{#if A.total}
						<Grafico B={A.meses} />
						<div class="ley">
							{#each ['ef', 'tpv', 'biz'].filter((k) => A.porMet[k]) as k (k)}
								<span><i style:background="var(--m-{k})"></i>{MET[k]} <em>{eur(A.porMet[k])} · {Math.round((100 * A.porMet[k]) / A.total)} %</em></span>
							{/each}
						</div>
					{:else}
						<p class="vacio">Aún no hay envíos. Cuando declares uno, aparecerá aquí.</p>
					{/if}
				</section>
			{:else}
				<section class="card mes">
					<div class="cab"><h2>{cap(MESES[R.m])} {R.y}</h2><button class="lnk" id="vermes" onclick={() => verEnvios('mes')}>Ver detalle</button></div>
					<div>
						<div class="cifra">{eur(R.tEste)}</div>
						<div class="delta" class:up={R.dp > 0} class:down={R.dp < 0}>{delta}</div>
					</div>
					<div class="tres">
						<div><b>{R.este.length}</b><span>envíos</span></div>
						<div><b>{R.enPlazo == null ? '—' : R.enPlazo + ' %'}</b><span>en plazo</span></div>
						<div><b>{R.incs}</b><span>incidencias</span></div>
					</div>
					<div class="mini" role="img" aria-label="Declarado en los últimos seis meses">
						{#each R.meses6 as q, i (i)}
							<div title="{cap(q.l)}: {eur(q.t)}"><i class:on={i === 5} style:height="{Math.max(4, Math.round((40 * q.t) / R.mx))}px"></i><small>{q.l}</small></div>
						{/each}
					</div>
				</section>
			{/if}
			<section class="card lista t-envios">
				<div class="shead"><h2>Últimos envíos</h2>{#if R.E.length}<button class="lnk" id="todos" onclick={() => verEnvios('anio')}>Ver todos</button>{/if}</div>
				<CabFilas />
				{#each R.E.slice(0, ancha ? 8 : 4) as e, i (e.id + ':' + i)}
					<FilaEnvio {e} />
				{:else}
					<p class="vacio">Aún no hay envíos. Cuando declares uno, aparecerá aquí.</p>
				{/each}
			</section>
			{#if R.E.length && !ancha}<button class="btn full" id="todos2" onclick={() => verEnvios('anio')}>Ver todos mis envíos, balances y gráficos</button>{/if}
		</div>
	</div>
{/if}
