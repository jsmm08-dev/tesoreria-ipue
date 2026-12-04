<!-- Conversación de una incidencia con Recaudación. La congregación escribe las veces que haga falta; solo Recaudación la da por resuelta. -->
<script>
	import { horaChat } from '../comun/formato.js';
	import { toast } from '../comun/ui.svelte.js';
	import { resuelta, responderIncidencia } from './envios.svelte.js';

	/** a: { id, envio, estado, titulo, nuevos, hilo }. conCaja: con el recuadro para escribir. */
	let { a, conCaja = false } = $props();
	let texto = $state(''), enviando = $state(false), hilo = $state(), caja = $state();
	const cerrada = $derived(resuelta(a));

	// Siempre a la vista el último mensaje.
	$effect(() => {
		void a.hilo;
		if (hilo) hilo.scrollTop = hilo.scrollHeight;
	});
	const quien = (m) => (m.de === 'cong' ? (m.nombre ? m.nombre.replace(/\s*\(.*\)$/, '').split(' ')[0] : 'Usted') : 'Recaudación');
	function enviar() {
		const t = texto.trim();
		if (!t) {
			toast('Escribe tu mensaje');
			caja?.focus();
			return;
		}
		enviando = true;
		responderIncidencia(a.id, t).then(
			() => {
				texto = '';
				toast('Mensaje enviado a Recaudación');
			},
			(e) => toast(e.message)
		).finally(() => (enviando = false));
	}
</script>

<div class="aviso inc chat" data-chat={a.id}>
	<p class="et">
		Incidencia · {cerrada ? 'resuelta' : a.estado === 'Respondida' ? 'le toca a Recaudación' : 'Recaudación espera su respuesta'}{#if a.nuevos}
			· <span class="nuevo">{a.nuevos}{a.nuevos === 1 ? ' mensaje nuevo' : ' mensajes nuevos'}</span>{/if}
	</p>
	<h3>{a.titulo || 'Incidencia en su envío ' + (a.envio || '')}</h3>
	<div class="hilo" bind:this={hilo}>
		{#each a.hilo || [] as m, i (i)}
			<div class="msj {m.de === 'cong' ? 'mia' : 'suya'}">
				<div class="bur">{m.texto}</div>
				<small>{quien(m)}{m.fecha ? ' · ' + horaChat(m.fecha) : ''}{m.de === 'cong' && m.visto ? ' · visto' : ''}</small>
			</div>
		{/each}
	</div>
	{#if conCaja && !cerrada}
		<div class="caja">
			<textarea class="in" rows="2" aria-label="Escribe a Recaudación" placeholder="Escribe a Recaudación…" bind:value={texto} bind:this={caja} disabled={enviando}
				onkeydown={(ev) => ev.key === 'Enter' && (ev.metaKey || ev.ctrlKey) && enviar()}></textarea>
			<button class="btn pri sm" data-enviar={a.id} disabled={enviando} onclick={enviar}>Enviar</button>
		</div>
		<p class="nota" style="margin:8px 0 0">Puede escribir las veces que necesite. Recaudación cerrará la incidencia cuando esté resuelta.</p>
	{/if}
	{#if cerrada}<p class="nota" style="margin:8px 0 0">Recaudación dio esta incidencia por resuelta.</p>{/if}
</div>
