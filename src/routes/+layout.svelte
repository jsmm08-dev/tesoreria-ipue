<!-- Raíz de la aplicación: cabecera, guardia de la sesión, avisos y ventanas que se abren desde cualquier pantalla.
     En pantallas anchas (tableta en horizontal, ordenador) el marco es un tablero: barra lateral y área principal, como el Panel de Recaudación.
     La pantalla en uso no se vuelve a crear al pasar de un marco a otro: lo que se esté escribiendo no se pierde al girar la tableta. -->
<script>
	import '#lib/libro/libro.css';
	import '../app.css';
	import '../anchos.css';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import logo from '#lib/assets/logo-ipue.png';
	import { DEMO, configurar } from '#lib/comun/api.js';
	import BarraLateral from '#lib/comun/BarraLateral.svelte';
	import { dePila, iniciales } from '#lib/comun/formato.js';
	import { IC } from '#lib/comun/iconos.js';
	import { ir } from '#lib/comun/ir.js';
	import MenuCuenta from '#lib/comun/MenuCuenta.svelte';
	import { pantalla } from '#lib/comun/pantalla.svelte.js';
	import { PREVIA, sesion } from '#lib/comun/sesion.svelte.js';
	import { aviso } from '#lib/comun/ui.svelte.js';
	import Campana from '#lib/envios/Campana.svelte';
	import ChatHoja from '#lib/envios/ChatHoja.svelte';
	import HojaEnvio from '#lib/envios/HojaEnvio.svelte';
	import { olvidar, pendientes } from '#lib/envios/envios.svelte.js';
	import { ventanas } from '#lib/envios/ventanas.svelte.js';
	import { cerrar as cerrarLibro, conLibro, entrada } from '#lib/libro/libro.svelte.js';
	import ZonaImpresion from '#lib/libro/ZonaImpresion.svelte';

	let { children } = $props();
	let menu = $state(false), campana = $state(false);

	const ruta = $derived(page.route.id || '/');
	const enLibro = $derived(ruta.startsWith('/libro'));
	const enEnvios = $derived(ruta.startsWith('/envios'));

	// Guardia: sin sesión se entra; sin congregación se elige; y el libro solo donde está disponible.
	const destino = $derived.by(() => {
		const u = sesion.u;
		if (!u) return ruta === '/entrar' ? '' : '/entrar';
		if (!u.c) return ruta === '/elegir' ? '' : '/elegir';
		if (ruta === '/' || ruta === '/entrar' || ruta === '/elegir') return entrada();
		if ((ruta === '/portal' || enLibro) && !conLibro()) return '/envios';
		return '';
	});
	$effect(() => {
		if (destino) ir(destino, { replace: true });
	});
	// Lo elegido al entrar sigue a la pantalla en uso: si desde el libro se pasa a Envíos (por un aviso, por ejemplo), queda Envíos.
	$effect(() => {
		if (destino || !sesion.dentro || !conLibro()) return;
		const modo = enLibro ? 'libro' : enEnvios ? 'envios' : sesion.modo;
		if (modo !== sesion.modo) sesion.ponerModo(modo);
	});
	// Al cambiar de congregación o salir se suelta lo que se había traído de la anterior.
	let codPrevio = sesion.c?.cod || '';
	$effect(() => {
		const cod = sesion.c?.cod || '';
		if (cod === codPrevio) return;
		codPrevio = cod;
		olvidar();
		cerrarLibro();
		ventanas.chat = '';
		ventanas.envio = null;
	});

	// Nombre de la pantalla en <html data-vista>: la hoja de estilos lo usa para la de entrada, que va a pantalla completa.
	const VISTAS = { '/entrar': 'login', '/elegir': 'elegir', '/portal': 'portal', '/envios': 'inicio', '/envios/mis-envios': 'envios', '/envios/incidencias': 'incidencias', '/envios/nuevo': 'declarar' };
	const vista = $derived(!sesion.u ? 'login' : enLibro ? 'libro' : VISTAS[ruta] || 'inicio');
	$effect(() => {
		document.documentElement.dataset.vista = vista;
	});
	const seccion = $derived(enLibro ? 'Libro diario' : ruta === '/portal' ? 'Recaudación' : 'Formulario Digital Envíos');
	const n = $derived(sesion.dentro ? pendientes() : 0);
	// El tablero, con su barra lateral, cuando hay ancho para ello y ya se sabe de qué congregación se trata.
	const tablero = $derived(pantalla.ancha && sesion.dentro);
	$effect(() => {
		document.documentElement.dataset.tramo = pantalla.tramo;
	});

	afterNavigate(() => {
		menu = false;
		campana = false;
	});
	configurar();
</script>

<svelte:head>
	<title>{(PREVIA ? 'Vista previa · ' : '') + (enLibro ? 'Libro diario' : 'Formulario Digital Envíos')} · Tesorería IPUE</title>
	<link rel="icon" href={logo} />
</svelte:head>

{#if DEMO}
	<div class="demo">
		{PREVIA ? 'Vista previa: no se envía nada y los datos son de ejemplo. Si sales, entra con cualquier usuario del tipo nombre.apellido.' : 'Versión de prueba: no se envía nada. Entra con cualquier usuario del tipo nombre.apellido.'}
	</div>
{/if}
<div class="marco" class:tablero class:plegado={tablero && pantalla.plegada}>
	{#if tablero}<BarraLateral {seccion} />{/if}
	<div class="mainc">
		<header class="top">
			<div class="top-in">
				<div class="marca">
					<img src={logo} alt="IPUE" /><span class="vr" aria-hidden="true"></span><span><b>Tesorería</b><small id="msub">{seccion}</small></span>
				</div>
				{#if tablero}
					<div class="tb-saludo" id="tbsaludo">
						<span>Dios te bendiga, {dePila(sesion.u.nombre)}.</span><b>{sesion.c.nombre}</b><small>{sesion.c.cod} · Distrito {sesion.c.dist} · {sesion.c.rol || 'Pastor'}</small>
					</div>
				{/if}
				<button class="campana" id="campana" hidden={!sesion.dentro} aria-label={n ? 'Incidencias y avisos: ' + n + ' pendiente' + (n === 1 ? '' : 's') : 'Incidencias y avisos'} aria-haspopup="dialog" aria-expanded={campana}
					onclick={() => { menu = false; campana = !campana; }}>
					{@html IC.campana}<i id="campn" hidden={!n}>{n > 99 ? '99+' : n}</i>
				</button>
				<button class="uchip" id="uchip" hidden={!sesion.u} aria-haspopup="true" aria-expanded={menu} onclick={() => { campana = false; menu = !menu; }}>
					<span class="av" id="uav">{iniciales(sesion.u?.nombre)}</span><span class="ut"><b id="ucod">{sesion.c ? sesion.c.cod : 'Elegir'}</b><small>Mi cuenta</small></span>
				</button>
			</div>
		</header>
		<main id="app" aria-live="polite">
			{#if !destino}{@render children()}{/if}
		</main>
	</div>
</div>
<div class="toast" class:on={aviso.visible} id="toast" role="status">{aviso.texto}</div>

{#if menu && sesion.u}<MenuCuenta alCerrar={() => (menu = false)} />{/if}
{#if campana && sesion.dentro}<Campana alCerrar={() => (campana = false)} />{/if}
{#if sesion.dentro}
	{#if ventanas.envio}<HojaEnvio e={ventanas.envio} />{/if}
	{#if ventanas.chat}<ChatHoja id={ventanas.chat} />{/if}
{/if}
<ZonaImpresion />
