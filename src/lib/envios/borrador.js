/* Declaración que otra pantalla deja preparada para el asistente de Envíos (por ejemplo, una entrega del libro diario). */
let pendiente = null;

export function preparar(d) {
	pendiente = d;
}
/** La recoge el asistente al abrirse; solo vale una vez. */
export function recoger() {
	const d = pendiente;
	pendiente = null;
	return d;
}
