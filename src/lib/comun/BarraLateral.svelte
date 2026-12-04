<!-- Barra lateral de las pantallas anchas (tableta en horizontal y ordenador), como la del Panel de Recaudación: todas las secciones a la vista.
     Se pliega a solo iconos; por debajo de 1280 px empieza plegada. En el móvil y en la tableta en vertical no existe: allí se navega con los
     botones de cada pantalla. -->
<script>
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import logo from '#lib/assets/logo-ipue.png';
	import { IC } from './iconos.js';
	import { pantalla } from './pantalla.svelte.js';
	import { sesion } from './sesion.svelte.js';
	import { cambiarTema, tema } from './ui.svelte.js';
	import { incAbiertas, pendienteInc } from '../envios/envios.svelte.js';
	import { porDeclarar } from '../libro/enlace.js';
	import { hoyISO } from '../libro/formato.js';
	import { conLibro, fmax, libro } from '../libro/libro.svelte.js';
	import * as N from '../libro/nucleo.js';

	let { seccion } = $props();
	const ruta = $derived(page.route.id || '/');

	// Lo pendiente, para avisarlo junto a su sección. Lo del libro solo se sabe con el libro abierto.
	const aviso = $derived.by(() => {
		const L = libro.L, a = { decl: 0, bal: 0, inc: incAbiertas().filter(pendienteInc).length };
		if (!L) return a;
		const pasado = L.anio !== +hoyISO().slice(0, 4);
		a.decl = porDeclarar(L.mov, L.diez, N.cerradoHasta(L.cier, L.anio)).length;
		a.bal = N.sinAsentar(L.mov, L.cier, L.anio, pasado ? 13 : +fmax().slice(5, 7)).length;
		return a;
	});

	// [ruta, nombre, icono, aviso]
	const LIBRO = [
		{ t: 'Libro diario', items: [['/libro', 'Panel', IC.inicio]] },
		{ t: 'Registrar', items: [['/libro/culto', 'Culto', IC.culto], ['/libro/entrada', 'Otra entrada', IC.entrada], ['/libro/gasto', 'Gasto o compra', IC.gasto], ['/libro/entrega', 'Entrega', IC.entrega]] },
		{
			t: 'Control',
			items: [
				['/libro/apuntes', 'Libro completo', IC.lista], ['/libro/envios', 'Envíos del libro', IC.enviar, 'decl'], ['/libro/balance', 'Balance del mes', IC.balance, 'bal'], ['/libro/arqueo', 'Arqueo de caja', IC.arqueo],
				['/libro/diezmos', 'Diezmos', IC.diezmo], ['/libro/presupuesto', 'Presupuesto', IC.presu], ['/libro/informes', 'Informes', IC.informe]
			]
		}
	];
	const ENVIOS = { t: 'Envíos al fondo nacional', items: [['/envios', 'Inicio', IC.inicio], ['/envios/nuevo', 'Declarar un ingreso', IC.nuevo], ['/envios/mis-envios', 'Mis envíos', IC.recibos], ['/envios/incidencias', 'Incidencias', IC.chat, 'inc']] };
	const grupos = $derived(conLibro() ? [...LIBRO, ENVIOS] : [ENVIOS]);
	const activa = (r) => ruta === r;
</script>

<aside class="side" id="side" aria-label="Menú">
	<div class="sb-head"><img src={logo} alt="IPUE" /><span class="vr" aria-hidden="true"></span><span class="sb-brand"><b>Tesorería</b><small>{seccion}</small></span></div>
	<button class="sb-toggle" id="plegar" aria-label={pantalla.plegada ? 'Desplegar el menú' : 'Plegar el menú'} aria-expanded={!pantalla.plegada} onclick={() => pantalla.plegar()}>{@html IC.plegar}</button>
	<nav id="nav" aria-label="Secciones">
		{#each grupos as g (g.t)}
			<span class="g">{g.t}</span>
			{#each g.items as it (it[0])}
				{@const n = it[3] ? aviso[it[3]] : 0}
				<a href={resolve(it[0])} data-nav={it[0]} aria-current={activa(it[0]) ? 'page' : undefined} title={pantalla.plegada ? it[1] : undefined}>
					{@html it[2]}<span class="nl">{it[1]}</span>{#if n}<i aria-label={it[3] === 'bal' ? 'por asentar' : n + ' pendientes'}>{it[3] === 'bal' ? '!' : n > 99 ? '99+' : n}</i>{/if}
				</a>
			{/each}
		{/each}
	</nav>
	<div class="sb-foot">
		{#if sesion.u && sesion.u.cs.length > 1}
			<button id="sbotra" title="Cambiar de congregación" onclick={() => sesion.elegir(null)}>{@html IC.casa}<span class="bl">Cambiar de congregación</span></button>
		{/if}
		<button id="sbtema" title="Cambiar entre modo día y modo noche" onclick={cambiarTema}>{@html tema.actual === 'dark' ? IC.sol : IC.luna}<span class="bl">{tema.actual === 'dark' ? 'Modo día' : 'Modo noche'}</span></button>
		<button id="sbsalir" title="Cerrar la sesión" onclick={() => sesion.salir()}>{@html IC.salir}<span class="bl">Salir</span></button>
		<p class="proto">recaudacion.ipue.app</p>
	</div>
</aside>
