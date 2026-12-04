/* Envíos · ventanas que se abren desde cualquier pantalla: la conversación de una incidencia y la ficha de un envío.
 * Las pinta la raíz de la aplicación (routes/+layout.svelte). */
import { toast } from '../comun/ui.svelte.js';
import { avisoDe, marcarVista } from './envios.svelte.js';

class Ventanas {
	/** Identificador de la incidencia cuya conversación está abierta, o ''. */
	chat = $state('');
	/** Envío cuya ficha está abierta, o null. */
	envio = $state.raw(null);
}
export const ventanas = new Ventanas();

export function abrirChat(id) {
	if (!avisoDe(id)) return toast('No se encontró la incidencia.');
	marcarVista(id);
	ventanas.chat = id;
}
export const verEnvio = (e) => (ventanas.envio = e);
