/* Ir a otra pantalla. Las rutas se escriben como en src/routes ('/libro/culto'); `resolve` les pone el «#» de la dirección. */
import { goto } from '$app/navigation';
import { resolve } from '$app/paths';

export const ir = (ruta, opciones) => goto(resolve(ruta), opciones);
