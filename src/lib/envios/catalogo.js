/* Formulario Digital Envíos · catálogo. Igual que en el servicio (CONCEPTOS en Código.gs). */

/** Casillas del formulario: código → nombre. */
export const C = {
	OM: 'Ofrenda Misionera', OS: 'Ofrenda Obra Social', SU: 'Suministros', VC: 'Voto Convención', EV: 'Espigas de Vida', GC: 'Gavillas para Cristo',
	SM: 'Socios Misioneros', HT: 'Hucha Traslados', FE: 'Ferede', RC: 'Seg. Responsabilidad Civil', SV: 'Seguro de Vida', DP: 'Deudas Personales',
	DC: 'Deuda Congregación', AC: 'Ahorro Congregación', VS: 'Voto Pastoral Pro-Sede', AP: 'Ahorro Apoyo Pastoral', AS: 'Aporte Solidario',
	CO: 'Seguro Compliance', DI: 'Diezmos', AL: 'Voto Pro Alquiler', PDM: 'P.D.M.', VP: 'Voto Pastoral', CF: 'Confraternidad'
};
const TPVB = ['OM', 'EV', 'VC', 'GC', 'SM', 'OS', 'HT', 'CO', 'AS', 'DI', 'AL', 'SU', 'RC', 'DC', 'AC', 'SV'];
/** Tipos de ingreso. Los cuatro primeros son de cajero; `solo`: va siempre en un ingreso aparte. */
export const TIPOS = {
	gen: { n: 'Ofrendas generales', d: 'Ofrendas, suministros y deudas', nac: ['OM', 'OS', 'SU', 'VC', 'EV', 'GC', 'SM', 'HT', 'FE', 'RC', 'SV', 'DP', 'DC', 'AC', 'VS', 'AP', 'CO'], dis: ['PDM', 'VP', 'CF'], otros: true },
	sum: { n: 'Suministros solos', d: 'Solo suministros', nac: ['SU'] },
	alq: { n: 'Alquiler', d: 'Siempre va solo', nac: ['AL'], solo: true },
	die: { n: 'Diezmos', d: 'Siempre van solos', nac: ['DI'], solo: true },
	tpv: { n: 'TPV', nac: TPVB, otros: true },
	biz: { n: 'Bizum', nac: TPVB, otros: true }
};
export const TIPOS_CAJERO = ['gen', 'sum', 'alq', 'die'];
export const PASOS = ['Cómo llegó', 'Desglose', 'Justificante', 'Revisar'];
export const MET = { ef: 'Cajero', tpv: 'TPV', biz: 'Bizum' };
export const MI = { ef: '€', tpv: 'TPV', biz: 'Bz' };
export const ESTADOS = [['', 'Todos'], ['rev', 'En revisión'], ['ok', 'Conciliados'], ['inc', 'Incidencias'], ['fp', 'Fuera de plazo']];
export const PROBLEMAS = [
	['clave', 'No recuerdo la contraseña'], ['incorrecto', 'Me dice que el usuario o la contraseña no son correctos'],
	['bloqueado', 'Me dice «Demasiados intentos»'], ['usuario', 'No sé cuál es mi usuario'], ['otro', 'Otra cosa']
];
