/* Formulario Digital Envíos · catálogo. Igual que en el servicio (CONCEPTOS en Código.gs). */

/** Casillas del formulario: código → nombre. */
export const C = {
	OM: 'Ofrenda Misionera', OS: 'Ofrenda Obra Social', SU: 'Suministros', TI: 'Tasas e Impuestos', HO: 'Honorarios Profesionales', VC: 'Voto Convención', EV: 'Espigas de Vida', GC: 'Gavillas para Cristo',
	SM: 'Socios Misioneros', HT: 'Hucha Traslados', FE: 'Ferede', RC: 'Seg. Responsabilidad Civil', SV: 'Seguro de Vida', DP: 'Deudas Personales',
	DC: 'Deuda Congregación', AC: 'Ahorro Congregación', VS: 'Voto Pastoral Pro-Sede', AP: 'Ahorro Apoyo Pastoral', AS: 'Aporte Solidario',
	CO: 'Seguro Compliance', DI: 'Diezmos', AL: 'Voto Pro Alquiler', PDM: 'P.D.M.', VP: 'Voto Pastoral', CF: 'Confraternidad'
};
/** TPV y Bizum: todo lo de las ofrendas generales, alquiler, diezmos y lo distrital. Las deudas personales nunca (norma de Tesorería). */
const TPVB = ['OM', 'OS', 'EV', 'GC', 'SM', 'AL', 'SU', 'TI', 'HO', 'FE', 'RC', 'SV', 'CO', 'AC', 'AP', 'AS', 'DC', 'DI', 'VC', 'VS', 'HT'];
const DIS = ['PDM', 'VP', 'CF'];
/** Tipos de ingreso. Los cuatro primeros son de cajero; `solo`: va siempre en un ingreso aparte. */
export const TIPOS = {
	gen: { n: 'Ofrendas generales', d: 'Ofrendas, gastos, seguros, ahorro, deudas y lo distrital', nac: ['OM', 'OS', 'EV', 'GC', 'SM', 'SU', 'TI', 'HO', 'FE', 'RC', 'SV', 'CO', 'AC', 'AP', 'DP', 'DC', 'VC', 'VS', 'HT'], dis: DIS, otros: true },
	sum: { n: 'Suministros y tasas', d: 'Suministros, tasas e impuestos y honorarios', nac: ['SU', 'TI', 'HO'] },
	alq: { n: 'Alquiler', d: 'Siempre va solo', nac: ['AL'], solo: true },
	die: { n: 'Diezmos', d: 'Siempre van solos', nac: ['DI'], solo: true },
	tpv: { n: 'TPV', nac: TPVB, dis: DIS, otros: true },
	biz: { n: 'Bizum', nac: TPVB, dis: DIS, otros: true }
};
export const TIPOS_CAJERO = ['gen', 'sum', 'alq', 'die'];
/** Grupos del desglose de lo nacional, en este orden y cada uno con su color (clase g-…). «Otros conceptos» va en «Otros aportes». */
export const GRUPOS = [
	{ id: 'ofr', n: 'Ofrendas', ks: ['OM', 'OS', 'EV', 'GC', 'SM'] },
	{ id: 'adm', n: 'Gastos administrativos', ks: ['AL', 'SU', 'TI', 'HO', 'FE'] },
	{ id: 'seg', n: 'Seguros', ks: ['RC', 'SV', 'CO'] },
	{ id: 'aho', n: 'Ahorro', ks: ['AC', 'AP', 'AS'] },
	{ id: 'deu', n: 'Deudas', ks: ['DP', 'DC'] },
	{ id: 'die', n: 'Diezmos', ks: ['DI'] },
	{ id: 'otr', n: 'Otros aportes', ks: ['VC', 'VS', 'HT'], otros: true }
];
/** Grupo de un concepto de lo nacional; lo que no tiene, a «Otros aportes». */
export const grupoDe = (k) => (GRUPOS.find((g) => g.ks.includes(k)) || GRUPOS[GRUPOS.length - 1]).id;
export const PASOS = ['Cómo llegó', 'Desglose', 'Justificante', 'Revisar'];
export const MET = { ef: 'Cajero', tpv: 'TPV', biz: 'Bizum' };
export const MI = { ef: '€', tpv: 'TPV', biz: 'Bz' };
export const ESTADOS = [['', 'Todos'], ['rev', 'En revisión'], ['ok', 'Conciliados'], ['inc', 'Incidencias'], ['fp', 'Fuera de plazo']];
export const PROBLEMAS = [
	['clave', 'No recuerdo la contraseña'], ['incorrecto', 'Me dice que el usuario o la contraseña no son correctos'],
	['bloqueado', 'Me dice «Demasiados intentos»'], ['usuario', 'No sé cuál es mi usuario'], ['otro', 'Otra cosa']
];
