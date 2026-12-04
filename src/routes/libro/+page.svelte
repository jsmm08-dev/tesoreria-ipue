<!-- Inicio del libro: la caja, lo que toca hacer y el mes en curso. -->
<script>
	import Hoja from '#lib/comun/Hoja.svelte';
	import { IC } from '#lib/comun/iconos.js';
	import { ir } from '#lib/comun/ir.js';
	import { sesion } from '#lib/comun/sesion.svelte.js';
	import { toast } from '#lib/comun/ui.svelte.js';
	import Cab from '#lib/libro/Cab.svelte';
	import { porDeclarar } from '#lib/libro/enlace.js';
	import Fila from '#lib/libro/Fila.svelte';
	import { MES3, MESES, cap, eur, fechaCorta, hoyISO, plural } from '#lib/libro/formato.js';
	import { cambiarAnio, filtrosDe, fmax, libro, llevar, nombreC, rolMio, vaciar } from '#lib/libro/libro.svelte.js';
	import * as N from '#lib/libro/nucleo.js';

	const L = $derived(libro.L);
	const V = $derived.by(() => {
		const s = N.saldos(L.mov, L.cat), mes = +fmax().slice(5, 7), R = N.resumenMeses(L.mov, L.anio), vig = N.vigentes(L.mov), o = L.otro, pasado = L.anio !== +hoyISO().slice(0, 4);
		const rol = rolMio(), nac = Object.keys(N.DESTINOS).filter((k) => s.nacional[k] > 0), m6 = [5, 4, 3, 2, 1, 0].map((k) => mes - 1 - k).filter((i) => i >= 0);
		// El balance que toca: el mes terminado más antiguo que esté por asentar; si no hay ninguno, el último asentado.
		const cola = N.sinAsentar(L.mov, L.cier, L.anio, pasado ? 13 : mes), hasta = N.cerradoHasta(L.cier, L.anio), mb = cola[0] || (hasta ? +hasta.slice(5, 7) : 0);
		let pb = cola.length ? N.pendienteDe(L.cier, L.anio, mb) : null;
		if (pb && !N.mismoBalance(pb.bal, N.balanceMes(L.mov, L.cat, L.anio, mb, L.diez))) pb = null;   // las cifras cambiaron: esa firma ya no vale
		return {
			s, mes, R, r: R[mes - 1], o, pasado, rol, nac, m6, cola, mb, pb,
			vacio: !L.mov.length, ultimos: N.ordenar(vig).slice(0, 5), conApertura: vig.some((m) => m.cl === 'ape'), sigue: !pasado && !!o && o.n > 0, porFirmar: N.sinFirma(L.mov, rol).length,
			pend: Object.keys(s.porEntregar).sort((a, b) => s.porEntregar[b] - s.porEntregar[a]), mxN: Math.max(1, ...nac.map((k) => s.nacional[k])), mx: Math.max(1, ...m6.map((i) => R[i].ent)),
			ua: L.arq.length ? L.arq.slice().sort((a, b) => (a.en < b.en ? 1 : -1))[0] : null, cb: mb && !cola.length ? N.cierreDe(L.cier, L.anio, mb) : null, falta: pb ? (pb.fir.rec ? 'pas' : 'rec') : '',
			porDeclarar: porDeclarar(L.mov, L.diez, hasta).length
		};
	});
	const textoBalance = $derived(
		V.cb ? 'Asentado el ' + fechaCorta(V.cb.en.slice(0, 10)) + ', con las dos firmas'
		: V.pb ? 'Firmado por ' + V.pb.fir[V.falta === 'pas' ? 'rec' : 'pas'].por + '. Falta la firma del ' + N.ROLES[V.falta].toLowerCase()
		: V.cola.length ? 'Por asentar: hacen falta las dos firmas' + (V.cola.length > 1 ? '. Hay ' + V.cola.length + ' meses por asentar' : '')
		: 'Se asienta al terminar el mes, con las dos firmas'
	);

	function apuntes(mes, extra) {
		llevar.filtros = filtrosDe(mes, extra);
		ir('/libro/apuntes');
	}
	function apertura() {
		llevar.pre = V.vacio && V.sigue ? V.o.caja : 0;
		ir('/libro/saldo-anterior');
	}
	function balance() {
		llevar.mes = V.mb;   // se abre en el mes que anuncia el botón
		ir('/libro/balance');
	}

	// ── Vaciar el libro de prueba ──
	let vaciando = $state(false), ocupado = $state(false), errorVaciar = $state('');
	function vaciarTodo() {
		ocupado = true;
		vaciar().then(
			() => {
				vaciando = ocupado = false;
				toast('Libro vaciado');
			},
			(e) => {
				ocupado = false;
				errorVaciar = e.message;
			}
		);
	}
</script>

{#snippet ficha(id, icono, titulo, sub, ruta)}
	<button class="card lb-tile2" {id} onclick={() => ir(ruta)}>{@html icono}<span><b>{titulo}</b><small>{sub}</small></span></button>
{/snippet}

<Cab titulo="Libro diario" />
{#if V.pasado}<p class="lb-aviso">Estás en el libro de {L.anio}. <button class="lnk" id="lotro" onclick={() => cambiarAnio(V.o.anio)}>Volver al de {V.o.anio}</button></p>{/if}
{#if !L.demo}<p class="lb-aviso"><b>Versión de prueba.</b> Lo que apuntes se guarda solo en este dispositivo{L.persistente ? '.' : ' y se pierde al cerrar la página.'}</p>{/if}
{#if V.vacio}
	<section class="card">
		<h2>Empieza por el efectivo que hay en la caja</h2>
		<p class="nota">
			{#if V.sigue}El libro de {V.o.anio} cerró con <b>{eur(V.o.caja)}</b> en la caja. Compruébalo con el efectivo que hay y anótalo como saldo anterior de {L.anio}.{:else}Es el saldo con el que arranca el libro de {L.anio}. Después podrás apuntar cultos, gastos y entregas.{/if}
		</p>
		<button class="btn pri full" id="lape" onclick={apertura}>Anotar el saldo anterior</button>
	</section>
{/if}
<section class="card">
	<div class="lb-entre"><h2>Efectivo en caja</h2>{#if !V.vacio && !V.conApertura}<button class="lnk" id="lape" onclick={apertura}>Anotar el saldo anterior</button>{/if}</div>
	<div class="cifra" class:lb-neg={V.s.caja < 0}>{eur(V.s.caja)}</div>
	<div class="lb-dos">
		<div class:neg={V.s.fondoLocal < 0}><b>{eur(V.s.fondoLocal)}</b><span>Fondo local</span></div>
		<div><b>{eur(V.s.pendiente)}</b><span>Pendiente de entregar</span></div>
	</div>
	{#if V.pend.length}
		<p class="nota lb-pend">Por entregar: {V.pend.slice(0, 4).map((k) => nombreC(k) + ' ' + eur(V.s.porEntregar[k])).join(' · ')}{V.pend.length > 4 ? ' · y ' + (V.pend.length - 4) + ' más' : ''}</p>
	{/if}
	{#if V.s.fondoLocal < 0}<p class="lb-avisos">Lo pendiente de entregar supera al efectivo de la caja. Revisa los apuntes o el saldo anterior.</p>{/if}
</section>
<button class="cta" id="lculto" onclick={() => ir('/libro/culto')}>
	<span class="ico">{@html IC.mas}</span><span><b>Registrar un culto</b><span>Ofrendas en efectivo, TPV o Bizum</span></span><span class="fl" aria-hidden="true">›</span>
</button>
<div class="lb-acc3">
	<button class="card lb-tile" id="lentrada" onclick={() => ir('/libro/entrada')}>{@html IC.entrada}<span>Otra entrada</span></button>
	<button class="card lb-tile" id="lgasto" onclick={() => ir('/libro/gasto')}>{@html IC.gasto}<span>Gasto o compra</span></button>
	<button class="card lb-tile" id="lentrega" onclick={() => ir('/libro/entrega')}>{@html IC.entrega}<span>Entrega</span></button>
</div>
{#if V.porFirmar}
	<section class="card lb-entre lb-porfirmar">
		<div><h2>{plural(V.porFirmar, 'apunte sin tu firma', 'apuntes sin tu firma')}</h2><p class="nota">Firmas como {N.ROLES[V.rol].toLowerCase()}.</p></div>
		<button class="btn sm pri" id="lfirmar" onclick={() => apuntes(0, { firma: true })}>Revisar</button>
	</section>
{/if}
{#if V.porDeclarar}
	<section class="card lb-entre lb-pordeclarar">
		<div><h2>{plural(V.porDeclarar, 'ingreso por declarar', 'ingresos por declarar')}</h2><p class="nota">En Envíos: lo del cajero, el TPV y Bizum.</p></div>
		<button class="btn sm pri" id="lenvios" onclick={() => ir('/libro/envios')}>Declarar</button>
	</section>
{/if}
{#if !V.vacio}
	<button class="card lb-tile2 lb-ancha" class:lb-falta={V.cola.length} id="lbalance" onclick={balance}>
		{@html IC.balance}<span><b>{V.mb ? 'Balance de ' + MESES[V.mb - 1] : 'Balance del mes'}</b><small>{textoBalance}</small></span>
	</button>
{/if}
<div class="lb-acc4">
	{@render ficha('larqueo', IC.arqueo, 'Arqueo de caja', V.ua ? 'Último: ' + fechaCorta(V.ua.en.slice(0, 10)) : 'Contar billetes y monedas', '/libro/arqueo')}
	{@render ficha('ldiezmos', IC.diezmo, 'Diezmos', '10 % y 90 %', '/libro/diezmos')}
	{@render ficha('lpresu', IC.presu, 'Presupuesto', 'Previsto y real', '/libro/presupuesto')}
	{@render ficha('linformes', IC.informe, 'Informes', 'Gráficas y Excel', '/libro/informes')}
</div>
{#if !V.vacio}
	<section class="card mes">
		<div class="cab"><h2>{cap(MESES[V.mes - 1])} {L.anio}</h2><button class="lnk" id="lvermes" onclick={() => apuntes(V.mes)}>Ver detalle</button></div>
		<div class="lb-mes">
			<div><span>Entradas</span><b>{eur(V.r.ent)}</b></div>
			<div><span>Gastos y compras</span><b>{eur(V.r.sal)}</b></div>
			<div><span>Entregas</span><b>{eur(V.r.entg)}</b></div>
		</div>
		<div class="mini" role="img" aria-label="Entradas de los últimos meses">
			{#each V.m6 as i (i)}
				<div title="{cap(MESES[i])}: {eur(V.R[i].ent)}"><i class:on={i === V.mes - 1} style:height="{Math.max(4, Math.round((40 * V.R[i].ent) / V.mx))}px"></i><small>{MES3[i]}</small></div>
			{/each}
		</div>
	</section>
	{#if V.nac.length}
		<section class="card">
			<div class="shead"><h2>Aportado al fondo en la nacional en {L.anio}</h2></div>
			{#each V.nac as k (k)}
				<div class="hb"><span>{N.DESTINOS[k]}</span><b>{eur(V.s.nacional[k])}</b><div class="t"><i style:width="{Math.round((100 * V.s.nacional[k]) / V.mxN)}%"></i></div></div>
			{/each}
			<p class="nota" style="margin:8px 0 0">Suma lo que entra por TPV, Bizum o transferencia para fines locales y lo que se ingresa de la caja. Los pagos que hace la nacional se verán más adelante.</p>
		</section>
	{/if}
	<section class="card">
		<div class="shead"><h2>Últimos apuntes</h2></div>
		{#each V.ultimos as m (m.id)}<Fila {m} />{:else}<p class="vacio">No hay apuntes en vigor.</p>{/each}
	</section>
	<button class="btn full" id="llibro" onclick={() => apuntes(0)}>Ver el libro completo</button>
{/if}
{#if V.sigue}<button class="lnk lb-pie" id="lotro" onclick={() => cambiarAnio(V.o.anio)}>Ver el libro de {V.o.anio}</button>{/if}
{#if !L.demo && !V.vacio}<button class="lnk lb-pie lb-gris" id="lvaciar" onclick={() => ((errorVaciar = ''), (vaciando = true))}>Vaciar este libro de prueba</button>{/if}

{#if vaciando}
	<Hoja alCerrar={() => (vaciando = false)}>
		<h2 class="lb-h">Vaciar el libro de prueba</h2>
		<p class="nota">
			Se borra de este dispositivo todo lo apuntado en el libro de {L.anio} de {sesion.c.nombre}: {plural(L.mov.length, 'apunte', 'apuntes')}, {plural(L.diez.length, 'diezmo', 'diezmos')}, {plural(L.arq.length, 'arqueo', 'arqueos')}, los justificantes, las firmas y los balances. No se puede deshacer. Si quieres conservarlo, descárgalo antes en Excel desde «Informes».
		</p>
		<p class="err" id="verr" role="alert">{errorVaciar}</p>
		<div class="lb-acc">
			<button class="btn" id="vno" onclick={() => (vaciando = false)}>Cancelar</button>
			<button class="btn bad" id="vsi" disabled={ocupado} onclick={vaciarTodo}>Borrar todo ({L.mov.length + L.diez.length + L.arq.length})</button>
		</div>
	</Hoja>
{/if}
