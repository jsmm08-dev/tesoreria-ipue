<!-- El libro: todos los apuntes, con búsqueda y filtros. Desde aquí se firman varios a la vez, se imprimen recibos y se descarga.
     Con sitio, los apuntes van en una tabla y los filtros en una sola barra. -->
<script>
	import { bajarCSV } from '#lib/comun/descargas.js';
	import { IC } from '#lib/comun/iconos.js';
	import { pantalla } from '#lib/comun/pantalla.svelte.js';
	import { toast } from '#lib/comun/ui.svelte.js';
	import Cab from '#lib/libro/Cab.svelte';
	import CabFilas from '#lib/libro/CabFilas.svelte';
	import Fila from '#lib/libro/Fila.svelte';
	import { MESES, cap, eur, fechaLarga, plural } from '#lib/libro/formato.js';
	import HojaFirmar from '#lib/libro/HojaFirmar.svelte';
	import { imprimir } from '#lib/libro/impresion.svelte.js';
	import { bajarExcel, filtrosDe, libro, llevar, nombreC, rolMio } from '#lib/libro/libro.svelte.js';
	import * as N from '#lib/libro/nucleo.js';
	import Recibo from '#lib/libro/Recibo.svelte';

	const L = $derived(libro.L), rol = rolMio();
	let f = $state(llevar.filtros || filtrosDe());
	llevar.filtros = null;
	let firmando = $state(false), paraImprimir = $state.raw([]);

	const meses = $derived([...new Set(L.mov.map((m) => +m.f.slice(5, 7)))].sort((a, b) => b - a));
	const R = $derived(N.filtrar(L.mov, f, L.cat).filter((m) => (!f.firma || (m.est !== 'anu' && !N.firmado(m, rol))) && (!f.tique || (m.cl === 'sal' && m.est !== 'anu' && !(m.adj || []).length))));
	const t = $derived(N.totales(R));
	// Los apuntes a la vista, con una línea que separa cada día.
	const filas = $derived.by(() => {
		const out = [];
		let dia = '';
		R.slice(0, f.lim).forEach((m) => {
			if (m.f !== dia) {
				dia = m.f;
				out.push({ k: 'd' + m.f, dia: cap(fechaLarga(m.f)) });
			}
			out.push({ k: m.id, m });
		});
		return out;
	});

	let tq;
	function buscar(ev) {
		const v = ev.currentTarget.value;
		clearTimeout(tq);
		tq = setTimeout(() => pon('q', v), 180);
	}
	function pon(clave, valor) {
		f[clave] = valor;
		f.lim = 80;
	}
	function recibos() {
		const v = R.filter((m) => m.est !== 'anu' && m.cl !== 'ape');
		if (v.length > 60) return toast('Son ' + v.length + ' recibos: filtra por mes para imprimirlos por partes.');
		paraImprimir = v.slice().reverse();
		imprimir(docRecibos);
	}
	/** Descarga los apuntes en un archivo que abre Excel (punto y coma, coma decimal). Del más antiguo al más reciente, como el libro en papel. */
	function csv() {
		const num = (c) => (c / 100).toFixed(2).replace('.', ',');
		const filas = [['N.º', 'Fecha', 'Clase', 'Tipo de movimiento', 'Cuenta', 'Vía', 'Concepto', 'Nombre o culto', 'Descripción', 'Destino en la nacional', 'Entrada', 'Salida', 'Estado', 'Envío']];
		R.slice().reverse().forEach((m) => {
			const sal = m.cl === 'sal' || m.cl === 'entg', c = L.cat[m.c];
			filas.push([m.n || '', m.f.slice(8, 10) + '/' + m.f.slice(5, 7) + '/' + m.f.slice(0, 4), N.CLASES[m.cl], N.tipoExcel(m, L.cat), N.CUENTAS[m.cta], N.VIAS[m.via], nombreC(m.c), m.t, m.d,
				m.cl === 'ent' && m.cta === 'nac' && c && c.dest === 'local' ? N.nombreDestino(m.dn, L.cat) : '', sal ? '' : num(m.imp), sal ? num(m.imp) : '', m.est === 'anu' ? 'Anulado' : '', m.env ? m.env.id || 'Declarado' : '']);
		});
		bajarCSV('Libro diario ' + L.lib + '.csv', filas);
	}
</script>

{#snippet chip(grupo, valor, texto)}
	<button class="fchip" {...{ ['data-' + grupo]: valor }} aria-pressed={String(f[grupo]) === String(valor)} onclick={() => pon(grupo, valor)}>{texto}</button>
{/snippet}
{#snippet interruptor(id, clave, texto)}
	<button class="fchip" {id} aria-pressed={!!f[clave]} onclick={() => (f[clave] = !f[clave])}>{texto}</button>
{/snippet}
{#snippet docRecibos()}{#each paraImprimir as m (m.id)}<Recibo {m} />{/each}{/snippet}

<Cab titulo="El libro" dentro />
<div class="filtros">
	<div class="buscar">{@html IC.lupa}<input class="in" id="lq" type="search" placeholder="Buscar concepto, nombre o importe" aria-label="Buscar" value={f.q} oninput={buscar} /></div>
	<div class="seg" role="group" aria-label="Mes">
		<button data-mes="0" aria-pressed={!f.mes} onclick={() => pon('mes', 0)}>Todo el año</button>
		{#each meses as k (k)}<button data-mes={k} aria-pressed={+f.mes === k} onclick={() => pon('mes', k)}>{cap(MESES[k - 1])}</button>{/each}
	</div>
</div>
<div class="fchips">
	{@render chip('cta', '', 'Todas las cuentas')}{@render chip('cta', 'caja', 'Caja')}{@render chip('cta', 'nac', 'En la nacional')}<span class="sep"></span>
	{@render chip('cl', '', 'Todo')}{@render chip('cl', 'ent', 'Entradas')}{@render chip('cl', 'sal', 'Gastos')}{@render chip('cl', 'entg', 'Entregas')}<span class="sep"></span>
	{@render interruptor('lsf', 'firma', 'Sin mi firma')}{@render interruptor('lst', 'tique', 'Gastos sin tique')}{@render interruptor('lanu', 'anulados', 'Anulados')}
</div>
<div id="lres" class="lb-res">
	<div class="kp">
		<div><b>{eur(t.ent, true)}</b><span>Entradas</span></div>
		<div><b>{eur(-t.sal, true)}</b><span>Gastos y entregas</span></div>
		{#if pantalla.media}
			<div><b>{eur(t.ent - t.sal, true)}</b><span>Resultado</span></div>
			<div><b>{t.n}</b><span>{t.n === 1 ? 'apunte' : 'apuntes'} con estos filtros</span></div>
		{/if}
	</div>
	{#if f.firma && R.length}
		<button class="btn pri full" id="lfirmar" onclick={() => (firmando = true)}>Firmar {R.length === 1 ? 'este apunte' : 'estos ' + R.length + ' apuntes'}</button>
	{/if}
	<section class="card lista t-apuntes">
		{#if R.length}
			<p class="nota" style="margin:0">{plural(t.n, 'apunte', 'apuntes')}</p>
			<CabFilas />
			{#each filas as x (x.k)}
				{#if x.m}<Fila m={x.m} />{:else}<p class="sec dia">{x.dia}</p>{/if}
			{/each}
		{:else}
			<p class="vacio">{f.firma ? 'No hay apuntes sin tu firma.' : 'No hay apuntes con esos filtros.'}</p>
		{/if}
	</section>
	{#if R.length > f.lim}<button class="btn full" id="lmas" onclick={() => (f.lim += 80)}>Ver más</button>{/if}
	{#if R.length}
		<div class="lb-enlaces">
			<button class="lnk" id="lxls" onclick={bajarExcel}>Descargar el libro en Excel</button>
			<button class="lnk" id="lcsv" onclick={csv}>Descargar estos apuntes (CSV)</button>
			<button class="lnk" id="lrec" onclick={recibos}>Imprimir sus recibos</button>
		</div>
	{/if}
</div>
{#if firmando}<HojaFirmar lista={R} alCerrar={() => (firmando = false)} />{/if}
