/* Libro diario · lo que se manda a imprimir (recibos, arqueo, balance, informe). Lo pinta ZonaImpresion.svelte, aparte de la pantalla. */
class Impresion {
	/** Fragmento ({#snippet}) con el documento, o null. */
	que = $state.raw(null);
	n = $state(0);
}
export const impresion = new Impresion();

/** Imprime un documento. `que` es un fragmento de la pantalla que lo pide: {#snippet documento()}…{/snippet}. */
export function imprimir(que) {
	impresion.que = que;
	impresion.n++;
}
