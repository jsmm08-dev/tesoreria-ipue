<!-- Balance del mes: se asienta con las dos firmas y cierra el libro hasta el último día de ese mes. -->
<script>
	import { alIntro } from '#lib/comun/dom.js';
	import { idTemp } from '#lib/comun/formato.js';
	import Hoja from '#lib/comun/Hoja.svelte';
	import { IC } from '#lib/comun/iconos.js';
	import { sesion } from '#lib/comun/sesion.svelte.js';
	import { toast } from '#lib/comun/ui.svelte.js';
	import Cab from '#lib/libro/Cab.svelte';
	import FirmaPad from '#lib/libro/FirmaPad.svelte';
	import FirmaPuesta from '#lib/libro/FirmaPuesta.svelte';
	import { MESES, ahora, cap, cuando, eur, fechaCorta, hoyISO, plural } from '#lib/libro/formato.js';
	import { imprimir } from '#lib/libro/impresion.svelte.js';
	import { ctxN, fmax, guardarApuntes, guardarCierres, guardarMeta, guardarTrazos, libro, llevar, quien, rolMio } from '#lib/libro/libro.svelte.js';
	import * as N from '#lib/libro/nucleo.js';

	const B = $derived(libro.L), hoy = hoyISO(), mio = rolMio(), cg = $derived(sesion.c);
	const finMes = (k) => N.finDeMes(libro.L.anio, k), terminado = (k) => finMes(k) < hoy;
	const conDatos = $derived([...new Set(N.vigentes(B.mov).filter((m) => m.cl !== 'ape').map((m) => +m.f.slice(5, 7)))].sort((a, b) => b - a));
	// De entrada, el mes que se pide; si no, el mes terminado más antiguo que esté por asentar; si no hay ninguno, el último con apuntes.
	function inicial() {
		const L = libro.L, cola = N.sinAsentar(L.mov, L.cier, L.anio, 13).filter(terminado);
		const meses = N.vigentes(L.mov).filter((m) => m.cl !== 'ape').map((m) => +m.f.slice(5, 7)).sort((a, b) => b - a);
		return +llevar.mes || cola[0] || meses[0] || +fmax().slice(5, 7);
	}
	let mes = $state(inicial());
	llevar.mes = 0;

	const nm = $derived(MESES[mes - 1]), fin = $derived(terminado(mes));
	const c = $derived(N.cierreDe(B.cier, B.anio, mes)), calc = $derived(N.balanceMes(B.mov, B.cat, B.anio, mes, B.diez)), b = $derived(c ? c.bal : calc);
	const pend = $derived(c ? null : N.pendienteDe(B.cier, B.anio, mes));
	const vale = $derived(!!pend && N.mismoBalance(pend.bal, calc));   // la firma que ya hay vale mientras las cifras no cambien
	const antes = $derived(c ? [] : N.sinAsentar(B.mov, B.cier, B.anio, mes)), hasta = $derived(N.cerradoHasta(B.cier, B.anio));
	const puesta = $derived({ rec: vale && pend.fir.rec ? pend.fir.rec : null, pas: vale && pend.fir.pas ? pend.fir.pas : null });
	const ua = $derived(B.arq.slice().sort((x, y) => (x.en < y.en ? 1 : -1))[0]);

	// ── Firmar ──
	const recordados = libro.L.meta.nombres || {};
	let nombres = $state({ rec: mio === 'rec' ? sesion.u.nombre || '' : recordados.rec || '', pas: mio === 'pas' ? sesion.u.nombre || '' : recordados.pas || '' });
	let pads = $state({}), error = $state(''), ocupado = $state(false);
	async function firmar() {
		const en = ahora(), firmas = {}, trazos = [];
		['rec', 'pas'].forEach((r) => {
			if (puesta[r] || !pads[r] || pads[r].vacia()) return;
			const id = idTemp(), por = nombres[r].trim();
			trazos.push({ id, lib: B.lib, rol: r, por: por.slice(0, 80), en, d: pads[r].trazo() });
			firmas[r] = { por, t: id };
		});
		let cierre;
		try {
			cierre = N.firmarBalance(pend, calc, firmas, { ...ctxN(), hoy, mov: B.mov, cierres: B.cier });
		} catch (e) {
			return (error = e.message);
		}
		const n2 = { ...(B.meta.nombres || {}) };
		Object.keys(firmas).forEach((r) => (n2[r] = cierre.fir[r].por));
		ocupado = true;
		try {
			await guardarTrazos(trazos);
			await guardarApuntes(N.firmarConBalance(B.mov, cierre));
			await guardarCierres([cierre]);
			await guardarMeta({ nombres: n2 });
			toast(cierre.est === 'ok' ? 'Balance de ' + nm + ' asentado' : 'Firma guardada. Falta la del ' + N.ROLES[cierre.fir.rec ? 'pas' : 'rec'].toLowerCase());
		} catch (e) {
			error = e.message;
		}
		ocupado = false;
	}

	// ── Reabrir ──
	let reabriendo = $state(false), motivo = $state(''), errorReabrir = $state(''), ocupadoR = $state(false);
	function reabrir() {
		let r;
		try {
			r = N.reabrir(c, motivo, quien(), ahora(), B.cier);
		} catch (e) {
			return (errorReabrir = e.message);
		}
		ocupadoR = true;
		guardarCierres([r]).then(() => ((reabriendo = false), toast(cap(nm) + ' reabierto')), (e) => (errorReabrir = e.message)).finally(() => (ocupadoR = false));
	}
</script>

{#snippet filasBalance()}
	<div><span>Caja al empezar el mes</span><b>{eur(b.ini)}</b></div>
	<div><span>Entradas en efectivo</span><b>{eur(b.entCaja, true)}</b></div>
	<div><span>Gastos y compras</span><b>{eur(-b.sal, true)}</b></div>
	<div><span>Entregas</span><b>{eur(-b.entg, true)}</b></div>
	<div class="fin"><span>Caja al terminar el mes</span><b>{eur(b.fin)}</b></div>
{/snippet}
{#snippet firmante(r)}
	{#if puesta[r]}
		<div class="lb-firmas2 lb-una"><FirmaPuesta f={puesta[r]} titulo={N.ROLES[r]} /></div>
	{:else}
		<div class="lb-firmante" data-rol={r}>
			<label class="lbl" for="bn{r}">{N.ROLES[r]}</label>
			<input class="in" id="bn{r}" maxlength="80" autocomplete="off" placeholder="Nombre de quien firma" bind:value={nombres[r]} readonly={r === mio && !!sesion.u.nombre} />
			<FirmaPad bind:this={pads[r]} alEmpezar={() => (error = '')} />
		</div>
	{/if}
{/snippet}
{#snippet docBalance()}
	<section class="lb-doc">
		<h1>Balance de {nm} de {B.anio}</h1>
		<p>{cg.nombre} · {cg.cod} · asentado el {cuando(c.en)}</p>
		<div class="lb-mes lb-bal">{@render filasBalance()}</div>
		<p>
			Fondo local: {eur(b.fondoLocal)} · pendiente de entregar: {eur(b.pendiente)}{b.entNac ? ' · entró directamente en la nacional: ' + eur(b.entNac) : ''}
			{#if b.diez.imp}<br />Diezmos: {eur(b.diez.imp)} · diezmo de diezmos: {eur(b.diez.dd)} · para el pastor: {eur(b.diez.pas)}{/if}
			<br />{plural(b.n, 'apunte', 'apuntes')}{b.sinTique ? ' · ' + plural(b.sinTique, 'gasto sin tique', 'gastos sin tique') : ''}
		</p>
		<div class="firmas"><FirmaPuesta f={c.fir.rec} titulo={N.ROLES.rec} /><FirmaPuesta f={c.fir.pas} titulo={N.ROLES.pas} /></div>
	</section>
{/snippet}

<div class="pg mitad">
	<div class="pg-top">
		<Cab titulo="Balance del mes" dentro />
		{#if conDatos.length}
			<div class="seg" role="group" aria-label="Mes">
				{#each conDatos as k (k)}<button data-bmes={k} aria-pressed={k === mes} onclick={() => ((mes = k), (error = ''))}>{cap(MESES[k - 1])}{N.cierreDe(B.cier, B.anio, k) ? ' ✓' : ''}</button>{/each}
			</div>
		{/if}
	</div>
	<div class="pg-main">
		<section class="card">
			<div class="shead lb-entre">
				<h2>{cap(nm)} de {B.anio}</h2>
				{#if c}<span class="pill p-ok">Asentado</span>{:else if !fin}<span class="pill p-re">Mes en curso</span>{:else if puesta.rec || puesta.pas}<span class="pill p-fp">Falta una firma</span>{:else}<span class="pill p-fp">Por asentar</span>{/if}
			</div>
			<div class="lb-mes lb-bal">{@render filasBalance()}</div>
			<p class="nota" style="margin:0">
				De esa caja, {eur(b.fondoLocal)} son fondo local y {eur(b.pendiente)} estaban pendientes de entregar.{b.entNac ? ' Además entraron ' + eur(b.entNac) + ' directamente en la nacional, por TPV, Bizum o transferencia.' : ''}
			</p>
		</section>
		{#if b.diez.imp}
			<section class="card">
				<div class="shead"><h2>Diezmos del mes</h2></div>
				<div class="lb-mes" style="margin:0">
					<div><span>Recibido</span><b>{eur(b.diez.imp)}</b></div>
					<div><span>Diezmo de diezmos (10 %)</span><b>{eur(b.diez.dd)}</b></div>
					<div><span>Para el pastor (90 %)</span><b>{eur(b.diez.pas)}</b></div>
				</div>
			</section>
		{/if}
	</div>
	<!-- Si está asentado, sus firmas; si no, lo que falta y dónde se firma. -->
	<div class="pg-side">
		{#if c}
			<section class="card">
				<div class="shead"><h2>Asentado el {cuando(c.en)}</h2></div>
				<div class="lb-firmas2"><FirmaPuesta f={c.fir.rec} titulo={N.ROLES.rec} /><FirmaPuesta f={c.fir.pas} titulo={N.ROLES.pas} /></div>
				<p class="nota" style="margin:12px 0 0">{plural(b.n, 'apunte', 'apuntes')}{b.sinTique ? ', ' + plural(b.sinTique, 'gasto sin tique', 'gastos sin tique') : ''}. El libro quedó cerrado hasta el {+finMes(mes).slice(8)} de {nm}.</p>
				<button class="btn full lb-ico" id="bimp" style="margin-top:12px" onclick={() => imprimir(docBalance)}>{@html IC.imprimir}Imprimir el balance</button>
			</section>
			{#if hasta === finMes(mes)}
				<button class="lnk lb-pie lb-gris" id="breab" onclick={() => ((motivo = errorReabrir = ''), (reabriendo = true))}>Reabrir {nm}</button>
			{:else}
				<p class="nota" style="text-align:center;margin:0">Para reabrir {nm} hay que reabrir antes los meses posteriores.</p>
			{/if}
		{:else}
			<section class="card">
				<div class="shead"><h2>Antes de asentarlo</h2></div>
				<div class="lb-mes" style="margin:0">
					<div><span>Apuntes del mes</span><b>{b.n}</b></div>
					<div><span>Sin la firma del recaudador local</span><b>{b.sinRec}</b></div>
					<div><span>Sin la firma del pastor</span><b>{b.sinPas}</b></div>
					<div><span>Gastos sin tique</span><b>{b.sinTique}</b></div>
					<div><span>Último arqueo</span><b>{ua ? fechaCorta(ua.en.slice(0, 10)) + ' · ' + (ua.dif === 0 ? 'cuadra' : (ua.dif > 0 ? 'sobran ' : 'faltan ') + eur(Math.abs(ua.dif))) : 'ninguno'}</b></div>
				</div>
			</section>
			{#if !b.n}
				<p class="vacio">No hay apuntes en {nm}.</p>
			{:else if !fin}
				<p class="nota" style="text-align:center;margin:0">{cap(nm)} aún no ha terminado. El balance se asienta cuando acabe el mes, con las dos firmas.</p>
			{:else if antes.length}
				<section class="card lb-form">
					<p class="lb-avisos" style="margin:0">Antes hay que asentar el balance de {MESES[antes[0] - 1]}: los meses se asientan en orden.</p>
					<button class="btn pri full" id="bantes" onclick={() => (mes = antes[0])}>Ir al balance de {MESES[antes[0] - 1]}</button>
				</section>
			{:else}
				<form class="card lb-form" id="bform" novalidate {@attach alIntro(firmar)}>
					<div>
						<h2>Asentar el balance de {nm}</h2>
						<p class="nota" style="margin:4px 0 0">Hacen falta las dos firmas, dibujadas con el dedo o con el lápiz. Pueden firmar los dos ahora o cada uno en su momento. Con la segunda, el balance queda asentado, el libro cerrado hasta el {+finMes(mes).slice(8)} de {nm} y sus apuntes firmados por los dos.</p>
					</div>
					{#if pend && !vale}
						<p class="lb-avisos" style="margin:0">Las cifras de {nm} han cambiado desde que se firmó el {cuando((pend.fir.rec || pend.fir.pas).en)}: hay que firmar de nuevo.</p>
					{/if}
					{#key mes}{@render firmante('rec')}{@render firmante('pas')}{/key}
					<p class="err" id="berr" role="alert">{error}</p>
					<button type="button" class="btn pri full" id="bg" disabled={ocupado} onclick={firmar}>Firmar el balance</button>
				</form>
			{/if}
		{/if}
	</div>
</div>

{#if reabriendo}
	<Hoja alCerrar={() => (reabriendo = false)}>
		<h2 class="lb-h">Reabrir {nm}</h2>
		<p class="nota">El balance deja de estar asentado y el libro vuelve a admitir cambios en {nm}. Después habrá que asentarlo otra vez, con las dos firmas.</p>
		<label class="lbl" for="rmo">Motivo</label>
		<input class="in" id="rmo" maxlength="200" autocomplete="off" bind:value={motivo} />
		<p class="err" id="rerr" role="alert">{errorReabrir}</p>
		<div class="lb-acc" style="margin-top:12px">
			<button class="btn" id="rno" onclick={() => (reabriendo = false)}>Cancelar</button><button class="btn bad" id="rsi" disabled={ocupadoR} onclick={reabrir}>Reabrir</button>
		</div>
	</Hoja>
{/if}
