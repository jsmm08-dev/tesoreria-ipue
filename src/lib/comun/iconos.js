/* Iconos, como SVG en texto. Son constantes del código: se pintan con {@html}. */
const L20 = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
const L18 = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
const L24 = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';

export const IC = {
	// Cabecera y menú de la cuenta
	campana: '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>',
	cambio: L20 + '<path d="M7 4 3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7"/></svg>',
	sol: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
	luna: L20 + '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
	casa: L20 + '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>',
	salir: L20 + '<path d="M15 12H4M8 8l-4 4 4 4M13 4h6a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-6"/></svg>',
	// Barra lateral (pantallas anchas)
	plegar: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
	inicio: L18 + '<rect x="3" y="3" width="7.5" height="9" rx="1.6"/><rect x="13.5" y="3" width="7.5" height="5.5" rx="1.6"/><rect x="13.5" y="12" width="7.5" height="9" rx="1.6"/><rect x="3" y="15.5" width="7.5" height="5.5" rx="1.6"/></svg>',
	culto: L18 + '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>',
	lista: L18 + '<path d="M8.5 6H21M8.5 12H21M8.5 18H21M3.6 6h.01M3.6 12h.01M3.6 18h.01"/></svg>',
	enviar: L18 + '<path d="M21.5 2.5 10.5 13.5M21.5 2.5l-7 19-4-8-8-4z"/></svg>',
	recibos: L18 + '<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
	chat: L18 + '<path d="M21 11.8a8.2 8.2 0 0 1-12.1 7.2L4 20.5l1.4-4.6A8.2 8.2 0 1 1 21 11.8z"/></svg>',
	nuevo: L18 + '<path d="M12 5v14M5 12h14"/></svg>',
	// Entrada
	usuario: L18 + '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
	candado: L18 + '<rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',
	ojo: L20 + '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
	ojoNo: L20 + '<path d="M3 3l18 18M10.6 5.1A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>',
	hecho: '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
	// Comunes
	mas: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
	lupa: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
	filtros: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>',
	clip: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5 12.5 20a5 5 0 0 1-7-7L14 4.5a3.5 3.5 0 0 1 5 5L10.5 18a2 2 0 0 1-3-3L15 7.5"/></svg>',
	imprimir: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 8V3h10v5M7 17H4v-7h16v7h-3"/><path d="M7 14h10v7H7z"/></svg>',
	// Elegir entre Envíos y Libro
	envios: '<svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><rect x="4" y="9" width="32" height="22" rx="5" fill="#0e57b5"/><path d="M4 15h32" stroke="#4ea4ee" stroke-width="4"/><path d="M14 24l5 4 8-9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
	libro: '<svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><rect x="7" y="4" width="26" height="32" rx="4" fill="#0a3a82"/><rect x="11" y="4" width="22" height="32" rx="3" fill="#1f7ad6"/><path d="M16 13h12M16 19h12M16 25h7" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>',
	// Métodos de un envío
	ef: '<svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><rect x="4" y="8" width="32" height="24" rx="4" fill="#00338D"/><rect x="9" y="13" width="22" height="8" rx="2" fill="#009FDA"/><rect x="12" y="25" width="16" height="3" rx="1.5" fill="#fff"/></svg>',
	tpv: '<svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><rect x="10" y="3" width="20" height="34" rx="4" fill="#00338D"/><rect x="13" y="7" width="14" height="9" rx="1.5" fill="#009FDA"/><g fill="#fff"><rect x="14" y="20" width="3" height="3" rx=".8"/><rect x="18.5" y="20" width="3" height="3" rx=".8"/><rect x="23" y="20" width="3" height="3" rx=".8"/><rect x="14" y="25" width="3" height="3" rx=".8"/><rect x="18.5" y="25" width="3" height="3" rx=".8"/><rect x="23" y="25" width="3" height="3" rx=".8"/><rect x="14" y="30" width="3" height="3" rx=".8"/><rect x="18.5" y="30" width="3" height="3" rx=".8"/><rect x="23" y="30" width="3" height="3" rx=".8"/></g></svg>',
	biz: '<svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><rect x="4" y="4" width="32" height="32" rx="9" fill="#009FDA"/><path d="M14 27l12-14M15 13h6M19 27h6" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/></svg>',
	// Libro diario
	entrada: L24 + '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/></svg>',
	gasto: L24 + '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9.5 8.5h5M9.5 12.5h5"/></svg>',
	entrega: L24 + '<path d="M3 12h11M10 7.5 14.5 12 10 16.5M20 5v14"/></svg>',
	arqueo: L24 + '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/></svg>',
	diezmo: L24 + '<circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/><path d="M19 5 5 19"/></svg>',
	presu: L24 + '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
	informe: L24 + '<path d="M3 3v18h18"/><path d="m7 15 4-5 3 3 5-7"/></svg>',
	balance: L24 + '<path d="M12 3v18M5 7h14M5 7l-3 7a3.5 3.5 0 0 0 6 0zM19 7l-3 7a3.5 3.5 0 0 0 6 0zM8 21h8"/></svg>'
};
