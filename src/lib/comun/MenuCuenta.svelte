<!-- Menú de la cuenta: cambiar de congregación, pasar de Envíos al Libro, tema y salir. -->
<script>
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { IC } from './iconos.js';
	import { alPulsarFuera, enCuerpo } from './dom.js';
	import { sesion } from './sesion.svelte.js';
	import { cambiarTema, tema } from './ui.svelte.js';
	import { conLibro } from '../libro/libro.svelte.js';

	let { alCerrar } = $props();
	const u = $derived(sesion.u);
	let arriba = $state(0), derecha = $state(12);

	/** Se coloca debajo del botón de la cuenta, alineado por la derecha. */
	function situar() {
		const rc = document.getElementById('uchip').getBoundingClientRect();
		arriba = Math.round(rc.bottom + 8);
		derecha = Math.max(12, Math.round(innerWidth - rc.right));
	}
	function hacer(a) {
		alCerrar();
		if (a === 'tema') cambiarTema();
		else if (a === 'salir') sesion.salir();
		else if (a === 'otra') sesion.elegir(null);
		else if (a === 'portal') {
			sesion.ponerModo(null);
			goto(resolve('/portal'));
		}
	}
</script>

<svelte:document onkeydown={(ev) => ev.key === 'Escape' && alCerrar()} />
{#if u}
	<div class="menu" id="menu" role="menu" style:top="{arriba}px" style:right="{derecha}px" {@attach enCuerpo} {@attach situar} {@attach alPulsarFuera(alCerrar, '#uchip')}>
		<div class="mh">
			<b>{u.nombre || ''}</b>
			<small>{u.c ? u.c.nombre + ' · ' + u.c.cod + ' · ' + (u.c.rol || 'Pastor') : 'Elija una congregación'}</small>
		</div>
		<div class="mb">
			{#if u.c && u.cs.length > 1}
				<button role="menuitem" data-a="otra" onclick={() => hacer('otra')}>{@html IC.casa}Cambiar de congregación</button>
			{/if}
			{#if conLibro()}
				<button role="menuitem" data-a="portal" onclick={() => hacer('portal')}>{@html IC.cambio}Envíos o Libro diario</button>
			{/if}
			<button role="menuitem" data-a="tema" onclick={() => hacer('tema')}>{@html tema.actual === 'dark' ? IC.sol : IC.luna}{tema.actual === 'dark' ? 'Modo día' : 'Modo noche'}</button>
			<button role="menuitem" class="dan" data-a="salir" onclick={() => hacer('salir')}>{@html IC.salir}Salir</button>
		</div>
	</div>
{/if}
