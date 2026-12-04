<!-- Campana: incidencias abiertas, como en el Panel de Recaudación. -->
<script>
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { alPulsarFuera, enCuerpo } from '../comun/dom.js';
	import { horaChat } from '../comun/formato.js';
	import { cargarInicio, envios, incAbiertas, pendienteInc, ultimoMsj } from './envios.svelte.js';
	import { abrirChat } from './ventanas.svelte.js';

	let { alCerrar } = $props();
	let arriba = $state(0), derecha = $state(12);
	const fe = (a) => {
		const u = ultimoMsj(a);
		return u ? String(u.fecha || '') : '';
	};
	const L = $derived(incAbiertas().slice().sort((a, b) => pendienteInc(b) - pendienteInc(a) || fe(b).localeCompare(fe(a))));
	const nm = $derived((envios.avisos || []).filter((a) => a.tipo !== 'inc').length);

	/** Alineada con la campana por la derecha, sin salirse de la pantalla en el móvil. */
	function situar(nodo) {
		const rc = document.getElementById('campana').getBoundingClientRect(), vw = document.documentElement.clientWidth;
		arriba = Math.round(rc.bottom + 8);
		derecha = Math.max(12, Math.min(Math.round(vw - rc.right), vw - nodo.offsetWidth - 12));
		(nodo.querySelector('[data-io]') || nodo.querySelector('#vtodas')).focus();
		// Si no hay avisos o son de hace más de un minuto, se piden otra vez.
		if (envios.avisos == null || Date.now() - envios.avT > 60000) cargarInicio().catch(() => envios.avisos == null && (envios.avisos = []));
	}
	function escape(ev) {
		if (ev.key !== 'Escape') return;
		alCerrar();
		document.getElementById('campana').focus();
	}
	const ir = (ruta) => (alCerrar(), goto(resolve(ruta)));
</script>

<svelte:document onkeydown={escape} />
<div class="pop" id="pop" role="dialog" aria-label="Incidencias" style:top="{arriba}px" style:right="{derecha}px" {@attach enCuerpo} {@attach situar} {@attach alPulsarFuera(alCerrar, '#campana')}>
	<div class="pop-cab"><b>Incidencias</b><small>{envios.avisos == null ? 'Cargando…' : L.length ? L.length + (L.length === 1 ? ' abierta' : ' abiertas') : 'al día'}</small></div>
	<div class="pop-l">
		{#each L.slice(0, 8) as a (a.id)}
			{@const u = ultimoMsj(a)}
			<button class="pop-i" data-io={a.id} onclick={() => (alCerrar(), abrirChat(a.id))}>
				<span class="pdot {pendienteInc(a) ? 'r' : ''}" aria-hidden="true"></span>
				<span class="pt">
					<span class="r1"><b>Envío {a.envio || ''}</b><small>{u ? horaChat(u.fecha) : ''}</small></span>
					<small class={a.nuevos ? 'nuevo' : ''}>{a.nuevos ? a.nuevos + (a.nuevos === 1 ? ' mensaje nuevo' : ' mensajes nuevos') : a.estado === 'Respondida' ? 'Le toca a Recaudación' : 'Recaudación espera su respuesta'}</small>
					{#if u}<span class="ult">{u.de === 'cong' ? 'Usted: ' : ''}{String(u.texto || '').replace(/\s+/g, ' ').slice(0, 120)}</span>{/if}
				</span>
			</button>
		{:else}
			<p class="nota" style="padding:12px 12px 6px;margin:0">{envios.avisos == null ? 'Cargando…' : 'No tiene incidencias abiertas. Si Recaudación encuentra algo en un envío, se lo dirá aquí.'}</p>
		{/each}
	</div>
	{#if nm}<button class="pop-otros" data-msgs onclick={() => ir('/envios')}>{nm}{nm === 1 ? ' mensaje de Recaudación' : ' mensajes de Recaudación'} en Inicio ›</button>{/if}
	<div class="pop-pie"><button class="btn full sm" id="vtodas" onclick={() => ir('/envios/incidencias')}>Ver todas las incidencias</button></div>
</div>
