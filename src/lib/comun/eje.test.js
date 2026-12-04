import { describe, it, expect } from 'vitest';
import { eje } from './eje.js';

const MAXIMOS = [0, 0.001, 0.01, 0.5, 0.99, 1, 1.5, 2, 3, 3.5, 4, 7, 7.5, 9.99, 10, 12, 35, 76, 99, 100, 250, 845, 999, 1000, 1234.56, 2500, 7499, 7500, 10000, 30309.2, 99999, 123456, 1e6, 12345678];

describe('eje de las gráficas', () => {
	it('las etiquetas de las marcas nunca se repiten, tampoco con el libro vacío', () => {
		for (const m of MAXIMOS) {
			const t = eje(m).marcas.map((x) => x.t);
			expect(new Set(t).size, 'máximo ' + m + ': ' + t.join(' · ')).toBe(t.length);
		}
	});
	it('empieza en 0, cubre el máximo y tiene entre dos y cuatro marcas', () => {
		for (const m of MAXIMOS) {
			const e = eje(m);
			expect(e.marcas[0].v).toBe(0);
			expect(e.top).toBeGreaterThanOrEqual(m);
			expect(e.marcas.at(-1).v).toBeCloseTo(e.top, 6);
			expect(e.marcas.length).toBeGreaterThanOrEqual(2);
			expect(e.marcas.length).toBeLessThanOrEqual(4);
		}
	});
	it('sin importes, el eje va de 0 a 1', () => {
		expect(eje(0).marcas.map((x) => x.t)).toEqual(['0', '1']);
		expect(eje(undefined).top).toBe(1);
		expect(eje(NaN).top).toBe(1);
	});
	it('pasos habituales', () => {
		expect(eje(845).marcas.map((x) => x.t)).toEqual(['0', '500', '1k']);
		expect(eje(7).marcas.map((x) => x.t)).toEqual(['0', '2,5', '5', '7,5']);
		expect(eje(30309.2).marcas.map((x) => x.t)).toEqual(['0', '20k', '40k']);
	});
});
