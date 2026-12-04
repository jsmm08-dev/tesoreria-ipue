<!-- Inicio de Envíos: avisos de Recaudación, declarar un ingreso, el mes en curso y los últimos envíos. -->
<script>
	import { MES3, MESES, cap, eur, fISO } from '#lib/comun/formato.js';
	import { IC } from '#lib/comun/iconos.js';
	import { ir } from '#lib/comun/ir.js';
	import Saludo from '#lib/comun/Saludo.svelte';
	import AvisoMsg from '#lib/envios/AvisoMsg.svelte';
	import Chat from '#lib/envios/Chat.svelte';
	import { cargarHistorial, cargarInicio, envios, historialCorto, llevar } from '#lib/envios/envios.svelte.js';
	import FilaEnvio from '#lib/envios/FilaEnvio.svelte';
	import { suma } from '#lib/envios/reglas.js';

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
	<Saludo cambiar />
	{#each envios.avisos || [] as a (a.id)}
		{#if a.tipo === 'inc'}<Chat {a} conCaja />{:else}<AvisoMsg {a} />{/if}
	{/each}
	<button class="cta" id="nuevo" onclick={() => ir('/envios/nuevo')}>
		<span class="ico">{@html IC.mas}</span><span><b>Declarar un ingreso</b><span>Cajero, TPV o Bizum · 4 pasos</span></span><span class="fl" aria-hidden="true">›</span>
	</button>
	<section class="card mes">
		<div class="cab"><h2>{cap(MESES[R.m])} {R.y}</h2><button class="lnk" id="vermes" onclick={() => verEnvios('mes')}>Ver detalle</button></div>
		<div>
			<div class="cifra">{eur(R.tEste)}</div>
			<div class="delta" class:up={R.dp > 0} class:down={R.dp < 0}>
				{R.dp == null ? 'Declarado este mes' : (R.dp > 0 ? '▲ ' : R.dp < 0 ? '▼ ' : '') + Math.abs(R.dp) + ' % frente a ' + R.mesPrevio + ' a estas alturas'}
			</div>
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
	<section class="card">
		<div class="shead"><h2>Últimos envíos</h2>{#if R.E.length}<button class="lnk" id="todos" onclick={() => verEnvios('anio')}>Ver todos</button>{/if}</div>
		{#each R.E.slice(0, 4) as e (e.id)}
			<FilaEnvio {e} />
		{:else}
			<p class="vacio">Aún no hay envíos. Cuando declares uno, aparecerá aquí.</p>
		{/each}
	</section>
	{#if R.E.length}<button class="btn full" id="todos2" onclick={() => verEnvios('anio')}>Ver todos mis envíos, balances y gráficos</button>{/if}
{/if}
