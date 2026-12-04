<!-- Diezmos: van aparte del libro, como en el Excel. No cuentan en la caja y no llevan nombres. El 10 % es el diezmo de diezmos y el 90 %, del pastor. -->
<script>
	import { alIntro } from '#lib/comun/dom.js';
	import { idTemp } from '#lib/comun/formato.js';
	import Hoja from '#lib/comun/Hoja.svelte';
	import { toast } from '#lib/comun/ui.svelte.js';
	import Cab from '#lib/libro/Cab.svelte';
	import Fecha from '#lib/libro/Fecha.svelte';
	import { MES3, MESES, MI, ahora, cap, cuando, eur, fechaLarga, hoyISO, importeMalo } from '#lib/libro/formato.js';
	import { ctxN, fmax, guardarDiezmos, libro, quien } from '#lib/libro/libro.svelte.js';
	import * as N from '#lib/libro/nucleo.js';

	const B = $derived(libro.L);
	let d = $state({ f: fmax(), via: 'ef', imp: '' });
	let error = $state(''), revisado = $state(false), ocupado = $state(false), todos = $state(false);

	const R = $derived(N.resumenDiezmos(B.diez, B.anio));
	const mx = $derived(Math.max(1, ...R.meses.map((m) => m.imp)));
	const conDatos = $derived(R.meses.map((m, i) => i).filter((i) => R.meses[i].n));
	const lista = $derived(N.vigentes(B.diez).slice().sort((a, b) => (a.f < b.f ? 1 : a.f > b.f ? -1 : a.en < b.en ? 1 : -1)));
	const partes = $derived(N.nuevoDiezmo({ imp: N.centimos(d.imp) }, {}));

	function guardar() {
		revisado = true;
		const x = N.nuevoDiezmo({ id: idTemp(), f: d.f, via: d.via, imp: N.centimos(d.imp) }, ctxN());
		if (importeMalo(d.imp)) return (error = 'El importe no se entiende. Escríbelo como 125,50.');
		const E = N.validarDiezmo(x, { anio: B.anio, hoy: hoyISO(), cierres: B.cier });
		if (E.length) return (error = E.join(' '));
		ocupado = true;
		guardarDiezmos([x]).then(
			() => {
				toast('Diezmo guardado');
				d = { f: fmax(), via: 'ef', imp: '' };
				revisado = ocupado = false;
			},
			(e) => {
				ocupado = false;
				error = e.message;
			}
		);
	}

	// ── Ficha de un diezmo: ver y anular ──
	let viendo = $state(''), motivo = $state(''), errorAnular = $state(''), anulando = $state(false);
	const visto = $derived(B.diez.filter((y) => y.id === viendo)[0]);
	function abrir(id) {
		motivo = errorAnular = '';
		viendo = id;
	}
	function anular() {
		let a;
		try {
			a = N.anular(visto, motivo, quien(), ahora());
		} catch (e) {
			return (errorAnular = e.message);
		}
		anulando = true;
		guardarDiezmos([a]).then(() => ((viendo = ''), toast('Diezmo anulado')), (e) => (errorAnular = e.message)).finally(() => (anulando = false));
	}
</script>

<div class="pg">
	<div class="pg-top"><Cab titulo="Diezmos" dentro /></div>
	<!-- Apuntar un diezmo: en el móvil va lo primero; con sitio, a la derecha, y el año a la izquierda. -->
	<div class="pg-side">
		<form class="card lb-form" id="dform" novalidate {@attach alIntro(guardar, () => (error = ''))}>
			<p class="nota" style="margin:0">Van aparte del libro, como en el Excel: no cuentan en la caja y no llevan nombres.</p>
			<div class="grid2">
				<div><label class="lbl" for="df">Fecha</label><Fecha id="df" bind:value={d.f} /></div>
				<div>
					<label class="lbl" for="di">Importe</label>
					<input class="in" id="di" inputmode="decimal" placeholder="0,00" autocomplete="off" bind:value={d.imp} aria-invalid={revisado && importeMalo(d.imp) ? 'true' : undefined} />
				</div>
			</div>
			<div>
				<span class="lbl">Cómo entra</span>
				<div class="fchips" role="group" aria-label="Vía">
					{#each ['ef', 'tpv', 'biz', 'tr'] as v (v)}<button type="button" class="fchip" data-via={v} aria-pressed={d.via === v} onclick={() => (d.via = v)}>{N.VIAS[v]}</button>{/each}
				</div>
			</div>
			<div class="lb-dos" style="margin:0">
				<div><b id="ddd">{eur(partes.dd)}</b><span>Diezmo de diezmos (10 %)</span></div>
				<div><b id="dpa">{eur(partes.pas)}</b><span>Para el pastor (90 %)</span></div>
			</div>
			<p class="err" id="derr" role="alert">{error}</p>
			<button type="button" class="btn pri full" id="dg" disabled={ocupado} onclick={guardar}>Guardar el diezmo</button>
		</form>
	</div>
	<div class="pg-main">
		<section class="card">
			<div class="shead"><h2>Diezmos de {B.anio}</h2></div>
			<div class="lb-mes lb-anio">
				<div><span>Recibido</span><b>{eur(R.total.imp)}</b></div>
				<div><span>Diezmo de diezmos (10 %)</span><b>{eur(R.total.dd)}</b></div>
				<div><span>Para el pastor (90 %)</span><b>{eur(R.total.pas)}</b></div>
			</div>
			{#if conDatos.length}
				<div class="mini" role="img" aria-label="Diezmos por meses" style="margin-top:14px">
					{#each R.meses as m, i (i)}
						<div title="{cap(MESES[i])}: {eur(m.imp)}"><i class="on" style:height="{m.imp ? Math.max(4, Math.round((40 * m.imp) / mx)) : 2}px"></i><small>{MES3[i]}</small></div>
					{/each}
				</div>
				<table class="lb-tabla" style="margin-top:12px">
					<thead><tr><th>Mes</th><th>Recibido</th><th>10 %</th><th>90 %</th></tr></thead>
					<tbody>
						{#each conDatos as i (i)}<tr><td>{cap(MESES[i])}</td><td>{eur(R.meses[i].imp)}</td><td>{eur(R.meses[i].dd)}</td><td>{eur(R.meses[i].pas)}</td></tr>{/each}
					</tbody>
				</table>
			{:else}
				<p class="vacio">Todavía no hay diezmos apuntados.</p>
			{/if}
		</section>
		{#if lista.length}
			<section class="card lista t-diezmos">
				<div class="shead"><h2>Apuntados</h2></div>
				<div class="thead" aria-hidden="true"><span></span><span>Fecha</span><span class="n">10 %</span><span class="n">90 %</span><span class="n">Recibido</span></div>
				{#each todos ? lista : lista.slice(0, 12) as x (x.id)}
					<button class="envio lb-fila ft" data-dz={x.id} onclick={() => abrir(x.id)}>
						<span class="mi {x.via}" aria-hidden="true">{MI[x.via]}</span>
						<span class="tx"><b>{cap(fechaLarga(x.f))}</b><small>10 %: {eur(x.dd)} · 90 %: {eur(x.pas)}</small></span>
						<span class="col n">{eur(x.dd)}</span>
						<span class="col n">{eur(x.pas)}</span>
						<span class="im"><b>{eur(x.imp)}</b></span>
					</button>
				{/each}
				{#if !todos && lista.length > 12}<button class="lnk" id="dmas" onclick={() => (todos = true)}>Ver los {lista.length}</button>{/if}
			</section>
		{/if}
	</div>
</div>
{#if visto}
	<Hoja lado alCerrar={() => (viendo = '')}>
		<p class="sec" style="margin-top:0">Diezmo</p>
		<h2 class="lb-h">{cap(fechaLarga(visto.f))} de {visto.f.slice(0, 4)}</h2>
		<div class="cifra" style="margin:6px 0 12px">{eur(visto.imp)}</div>
		<dl class="lb-det">
			<dt>Vía</dt><dd>{N.VIAS[visto.via]}{visto.cta === 'nac' ? ', entra en la nacional' : ''}</dd>
			<dt>Diezmo de diezmos</dt><dd>{eur(visto.dd)}</dd>
			<dt>Para el pastor</dt><dd>{eur(visto.pas)}</dd>
			{#if visto.env}<dt>Envíos</dt><dd>{visto.env.id ? 'Declarado con el n.º ' + visto.env.id : 'Marcado como declarado'}</dd>{/if}
			<dt>Apuntado por</dt><dd>{visto.por || '—'} · {cuando(visto.en)}</dd>
		</dl>
		{#if visto.est === 'anu'}
			<p class="nota" style="margin:14px 0 0;text-align:center">Este diezmo está anulado.</p>
		{:else if N.fechaCerrada(B.cier, visto.f)}
			<p class="nota" style="margin:14px 0 0;text-align:center">El libro está cerrado en esa fecha (balance asentado): para anularlo hay que reabrir el mes.</p>
		{:else}
			<label class="lbl" for="zmo" style="margin-top:14px">Para anularlo, escribe el motivo</label>
			<input class="in" id="zmo" maxlength="200" autocomplete="off" bind:value={motivo} />
			<p class="err" id="zerr" role="alert">{errorAnular}</p>
			<button class="btn bad full" id="zan" style="margin-top:10px" disabled={anulando} onclick={anular}>Anular este diezmo</button>
		{/if}
	</Hoja>
{/if}
