<!-- Mensaje de Recaudación en la pantalla de inicio: se marca como leído o se responde. -->
<script>
	import { tick } from 'svelte';
	import { toast } from '../comun/ui.svelte.js';
	import { leido } from './envios.svelte.js';

	let { a } = $props();
	let caja = $state(false), texto = $state(''), ocupado = $state(false), area = $state();
	const etiqueta = $derived(a.prioridad === 'Urgente' ? 'Urgente' : a.prioridad === 'Importante' ? 'Importante' : 'Mensaje de Recaudación');

	function marcar(respuesta = '') {
		ocupado = true;
		leido(a.id, a.tipo, respuesta).then(
			() => toast(respuesta ? 'Respuesta enviada a Recaudación' : 'Marcado como leído'),
			(e) => {
				toast(e.message);
				ocupado = false;
			}
		);
	}
	function responder() {
		const t = texto.trim();
		if (!t) return toast('Escribe la respuesta');
		marcar(t);
	}
	function abrirCaja() {
		caja = !caja;
		if (caja) tick().then(() => area?.focus());
	}
</script>

<div class="aviso {a.prioridad || 'Normal'}">
	<p class="et">{etiqueta}</p>
	<h3>{a.titulo}</h3>
	<p style="white-space:pre-line">{a.texto}</p>
	<div class="row">
		<button class="btn sm" class:pri={a.confirmar} data-leer={a.id} data-t={a.tipo} disabled={ocupado} onclick={() => marcar()}>{a.confirmar ? 'Confirmo que lo he leído' : 'Marcar como leído'}</button>
		<button class="btn sm" data-resp={a.id} onclick={abrirCaja}>Responder</button>
	</div>
	<div data-caja={a.id} hidden={!caja} style="margin-top:12px">
		<textarea class="in" aria-label="Respuesta" bind:value={texto} bind:this={area}></textarea>
		<button class="btn pri sm" style="margin-top:8px" data-envr={a.id} data-t={a.tipo} disabled={ocupado} onclick={responder}>Enviar respuesta</button>
	</div>
</div>
