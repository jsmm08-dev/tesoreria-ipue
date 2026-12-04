/* Eje vertical de las gráficas de columnas: tope y marcas «redondas» para un máximo, en euros. */

/** Etiqueta de una marca: 0, 500, 2,5, 1k, 2,5k… */
export const etiquetaEje = (v) =>
	v >= 1000 ? (v / 1000).toLocaleString('es-ES', { maximumFractionDigits: 1 }) + 'k' : Number.isInteger(v) ? String(v) : v.toLocaleString('es-ES', { maximumFractionDigits: 2 });

/**
 * Para un máximo en euros, el paso, el tope del eje y sus marcas: entre dos y cuatro, la primera en 0.
 * Sin importes que enseñar (un libro recién estrenado, un filtro sin movimientos) el eje va de 0 a 1,
 * de modo que las etiquetas nunca se repiten.
 */
export function eje(max) {
	const m = Math.max(1, Number(max) || 0);
	const p = Math.pow(10, Math.floor(Math.log10(m)));
	const st = [1, 2, 2.5, 5, 10].map((k) => k * p).find((v) => v * 3 >= m) || 10 * p;
	const top = Math.ceil(m / st) * st;
	const marcas = [];
	for (let i = 0; i * st <= top + st / 1000; i++) marcas.push({ v: i * st, t: etiquetaEje(i * st) });
	return { st, top, marcas };
}
