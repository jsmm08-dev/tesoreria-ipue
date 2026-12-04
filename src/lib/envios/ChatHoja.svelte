<!-- Conversación de una incidencia en una ventana: desde la campana o desde la ficha del envío. -->
<script>
	import Hoja from '../comun/Hoja.svelte';
	import Chat from './Chat.svelte';
	import { toast } from '../comun/ui.svelte.js';
	import { avisoDe, cargarHistorial } from './envios.svelte.js';
	import { ventanas, verEnvio } from './ventanas.svelte.js';

	let { id } = $props();
	const a = $derived(avisoDe(id));
	let buscando = $state(false);
	const cerrar = () => (ventanas.chat = '');

	function verElEnvio() {
		buscando = true;
		cargarHistorial().then(
			(h) => {
				const e = ((h && h.envios) || []).filter((x) => x.id === a.envio)[0];
				buscando = false;
				if (!e) return toast('No se encontró el envío ' + a.envio);
				cerrar();
				verEnvio(e);
			},
			(err) => {
				toast(err.message);
				buscando = false;
			}
		);
	}
</script>

{#if a}
	<Hoja lado alCerrar={cerrar} etiqueta={'Incidencia del envío ' + (a.envio || '')}>
		<div class="shead">
			<div><p class="nota" style="margin:0">Envío {a.envio || ''}</p><h2 style="font-size:21px">Conversación con Recaudación</h2></div>
			<button class="btn sm" data-x onclick={cerrar}>Cerrar</button>
		</div>
		<Chat {a} conCaja />
		<button class="btn full" style="margin-top:14px" data-verenv disabled={buscando} onclick={verElEnvio}>Ver el envío</button>
	</Hoja>
{/if}
