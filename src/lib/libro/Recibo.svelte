<!-- Recibo de un movimiento, para imprimir. -->
<script>
	import * as N from './nucleo.js';
	import { sesion } from '../comun/sesion.svelte.js';
	import FirmaPuesta from './FirmaPuesta.svelte';
	import { METODO, cap, eur, fechaLarga } from './formato.js';
	import { libro, nombreC } from './libro.svelte.js';

	let { m } = $props();
	const L = $derived(libro.L), c = $derived(sesion.c), con = $derived(L.cat[m.c]), sal = $derived(m.cl === 'sal' || m.cl === 'entg');
	const filas = $derived([
		['Fecha', cap(fechaLarga(m.f)) + ' de ' + m.f.slice(0, 4)], [sal ? 'Recibe' : 'Entrega', m.t], ['Cuenta', m.cta === 'nac' ? 'Nacional' : 'Local'], ['Método', METODO[m.via]],
		['Tipo de movimiento', cap(N.tipoExcel(m, L.cat).toLowerCase())], ['Concepto', nombreC(m.c)], ['Descripción', m.d],
		['Destino en la nacional', m.cta === 'nac' && con && con.dest === 'local' ? N.nombreDestino(m.dn, L.cat) : '']
	].filter((x) => x[1]));
	const firma = (rol) => (N.firmado(m, rol) ? m.fir[rol] : null);
</script>

<section class="lb-recibo">
	<header>
		<div><b>IGLESIA PENTECOSTAL UNIDA EN EUROPA</b><span>Congregación de {c.nombre} · {c.cod}</span></div>
		<div class="num"><span>Recibo n.º</span><b>{m.n || '—'}</b><span>{L.anio}</span></div>
	</header>
	<p class="total"><span>{sal ? 'Salida −' : 'Entrada +'}</span><b>{eur(m.imp)}</b></p>
	<dl>
		{#each filas as x (x[0])}<div><dt>{x[0]}</dt><dd>{x[1]}</dd></div>{/each}
	</dl>
	<div class="firmas">
		<FirmaPuesta titulo="Recaudador local" f={firma('rec')} /><FirmaPuesta titulo="Pastor" f={firma('pas')} /><FirmaPuesta titulo={sal ? 'Recibí' : 'Entregué'} />
	</div>
</section>
