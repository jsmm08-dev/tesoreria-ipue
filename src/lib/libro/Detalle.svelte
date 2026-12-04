<!-- Ficha de un apunte: ver, justificantes, firmas, recibo, corregir y anular. -->
<script>
	import * as N from './nucleo.js';
	import { alIntro, enfocar } from '../comun/dom.js';
	import Hoja from '../comun/Hoja.svelte';
	import { IC } from '../comun/iconos.js';
	import { ir } from '../comun/ir.js';
	import { toast } from '../comun/ui.svelte.js';
	import Adjunto from './Adjunto.svelte';
	import { prepararArchivos } from './archivos.js';
	import Aviso from './Aviso.svelte';
	import BotonArchivo from './BotonArchivo.svelte';
	import Fecha from './Fecha.svelte';
	import { MESES, ahora, cap, eur, fechaCorta, fechaLarga, firmaTxt, importeMalo, plural, txt } from './formato.js';
	import { Guardado } from './guardar.svelte.js';
	import HojaFirmar from './HojaFirmar.svelte';
	import { imprimir } from './impresion.svelte.js';
	import { esAporte, guardarApuntes, libro, nombreC, ponerAdjunto, quien, quitarAdjunto, trazoDe } from './libro.svelte.js';
	import Opciones from './Opciones.svelte';
	import Recibo from './Recibo.svelte';
	import Trazo from './Trazo.svelte';

	let { id, alCerrar } = $props();
	const L = $derived(libro.L);
	const m = $derived(L.mov.filter((x) => x.id === id)[0]);
	let modo = $state('ver'), firmando = $state(false);   // modo: ver, editar o anular
	let e = $state(null), g = $state(new Guardado());      // lo que se está corrigiendo
	let motivo = $state(''), errorAnular = $state(''), anulando = $state(false);

	const c = $derived(L.cat[m?.c]), sal = $derived(m?.cl === 'sal' || m?.cl === 'entg'), anu = $derived(m?.est === 'anu'), adj = $derived(m?.adj || []);
	const cerrado = $derived(!!m && N.fechaCerrada(L.cier, m.f)), hasta = $derived(N.cerradoHasta(L.cier, L.anio));
	const enNac = $derived(m?.cta === 'nac' && m?.cl === 'ent');
	const seDeclara = $derived(!!m && !anu && ((m.cl === 'entg' && m.modo !== 'mano') || (m.cl === 'ent' && (m.via === 'tpv' || m.via === 'biz'))));
	const datos = $derived(!m ? [] : [
		['Fecha', cap(fechaLarga(m.f)) + ' de ' + m.f.slice(0, 4)], ['Vía', N.VIAS[m.via] + (m.cta === 'nac' ? ', entra en la nacional' : ', de la caja')],
		[m.cl === 'sal' ? 'Pagado a' : m.cl === 'entg' ? 'Entregado a' : 'Culto o nombre', m.t], ['Descripción', m.d],
		[N.DESTINOS[m.dn] ? 'Fondo en la nacional' : 'Se declara a la nacional como', m.cl === 'ent' && m.cta === 'nac' && c && c.dest === 'local' ? N.nombreDestino(m.dn, L.cat) + (N.DESTINOS[m.dn] ? '' : ' (cruce)') : ''],
		['Forma de entrega', m.cl === 'entg' ? (m.modo === 'mano' ? 'En mano' : 'Por el cajero') : ''],
		['Envíos', m.env ? (m.env.id ? 'Declarado con el n.º ' + m.env.id : 'Marcado como declarado') : seDeclara ? 'Sin declarar' : ''], ['Apuntado por', firmaTxt(m.por, m.en)]
	].filter((x) => x[1]));

	const CAMPO = { f: 'fecha', c: 'concepto', dn: 'destino en la nacional', t: 'nombre', d: 'descripción', imp: 'importe', via: 'vía', modo: 'forma de entrega' };
	const valor = (k, v) => (k === 'imp' ? eur(v) : k === 'c' ? nombreC(v) : k === 'dn' ? N.nombreDestino(v, L.cat) || '—' : k === 'via' ? N.VIAS[v] : k === 'f' ? fechaCorta(v) : k === 'modo' ? (v === 'mano' ? 'en mano' : 'por el cajero') : v || '—');
	const cambio = (x) => (x.anulado ? 'Anulado: ' + x.anulado : x.adjunto || x.envio || Object.keys(x.antes || {}).map((k) => 'Antes, ' + CAMPO[k] + ': ' + valor(k, x.antes[k])).join(' · '));

	// ── Justificantes ──
	function anadir(lista) {
		prepararArchivos(lista)
			.then(async (nuevos) => {
				let x = m;
				for (const a of nuevos) {
					x = N.conAdjunto(x, a);
					await ponerAdjunto({ id: a.id, mov: m.id, tipo: a.t, datos: a.datos });
				}
				await guardarApuntes([x]);
				toast(plural(nuevos.length, 'justificante añadido', 'justificantes añadidos'));
			})
			.catch((err) => toast(err.message));
	}
	function quitar(ida) {
		quitarAdjunto(ida).then(() => guardarApuntes([N.sinAdjunto(m, ida, quien(), ahora())])).then(() => toast('Justificante quitado'), (err) => toast(err.message));
	}

	// ── Corregir ──
	const filtro = $derived(m?.cl === 'sal' ? (x) => x.nat !== 'E' && x.dest === 'local' : m?.cl === 'entg' ? (x) => x.dest !== 'local' : (x) => x.nat !== 'S');
	function corregir() {
		e = { f: m.f, imp: txt(m.imp), c: m.c, dn: N.esDestino(m.dn, L.cat) ? m.dn : 'AL', modo: m.modo === 'mano' ? 'mano' : 'cajero', t: m.t, d: m.d };
		g = new Guardado();
		modo = 'editar';
	}
	async function guardar() {
		const cid = m.cl === 'ape' ? m.c : e.c, cc = L.cat[cid], cambios = { f: e.f, imp: N.centimos(e.imp), c: cid, d: e.d.trim().slice(0, 200) };
		if (m.cl !== 'ape') cambios.t = e.t.trim().slice(0, 80);
		if (m.cl === 'entg') cambios.modo = e.modo;
		if (enNac) cambios.dn = cc && cc.dest === 'local' ? e.dn : cid;
		const nuevo = N.corregir(m, cambios, quien(), ahora()), malos = importeMalo(e.imp) ? 1 : 0;
		if (nuevo === m && !malos) return (modo = 'ver');   // no ha cambiado nada
		if (await g.intentar(nuevo.imp > 0 ? [nuevo] : [], { malos })) {
			toast('Apunte corregido');
			alCerrar();
		}
	}

	// ── Anular ──
	async function anular() {
		let a;
		try {
			a = N.anular(m, motivo, quien(), ahora());
		} catch (err) {
			return (errorAnular = err.message);
		}
		anulando = true;
		try {
			await guardarApuntes([a]);
			toast('Apunte anulado');
			alCerrar();
		} catch (err) {
			anulando = false;
			errorAnular = err.message;
		}
	}
</script>

{#snippet lineaFirma(r)}
	{@const x = m.fir && m.fir[r]}
	{@const ok = N.firmado(m, r)}
	{@const tz = ok ? trazoDe(x.t) : null}
	<div class="lb-firma" class:ok>
		<b>{N.ROLES[r]}</b><span>{ok ? firmaTxt(x.por, x.en) : x ? 'Hay que volver a firmarlo: se corrigió después' : 'Sin firmar'}</span>{#if tz}<Trazo d={tz.d} />{/if}
	</div>
{/snippet}
{#snippet docRecibo()}<Recibo {m} />{/snippet}

{#if m}
	<Hoja lado {alCerrar}>
		<div id="hcont">
			{#if modo === 'editar'}
				<h2 class="lb-h">Corregir el apunte n.º {m.n || ''}</h2>
				<form class="lb-form" id="hf" novalidate style="margin-top:12px" {@attach alIntro(guardar, () => g.tocar())}>
					<div class="grid2">
						<div><label class="lbl" for="hfe">Fecha</label><Fecha id="hfe" bind:value={e.f} /></div>
						<div><label class="lbl" for="him">Importe</label><input class="in" id="him" inputmode="decimal" autocomplete="off" bind:value={e.imp} aria-invalid={g.revisado && importeMalo(e.imp) ? 'true' : undefined} /></div>
					</div>
					{#if m.cl !== 'ape'}
						<div><label class="lbl" for="hc">Concepto</label><select class="in lb-sel" id="hc" bind:value={e.c}><Opciones {filtro} /></select></div>
					{/if}
					{#if enNac}
						<div>
							<label class="lbl" for="hdn">Destino en la nacional, si el concepto es local</label>
							<select class="in lb-sel" id="hdn" bind:value={e.dn}>
								<optgroup label="Fondos de la congregación">{#each Object.keys(N.DESTINOS) as k (k)}<option value={k}>{N.DESTINOS[k]}</option>{/each}</optgroup>
								<Opciones filtro={esAporte} />
							</select>
						</div>
					{/if}
					{#if m.cl === 'entg'}
						<div>
							<label class="lbl" for="hmd">Cómo se entregó</label>
							<select class="in lb-sel" id="hmd" bind:value={e.modo}><option value="cajero">Por el cajero</option><option value="mano">En mano</option></select>
						</div>
					{/if}
					{#if m.cl !== 'ape'}
						<div><label class="lbl" for="ht">{m.cl === 'sal' ? 'A quién se pagó' : m.cl === 'entg' ? 'Entregado a' : 'Culto o nombre'}</label><input class="in" id="ht" maxlength="80" autocomplete="off" bind:value={e.t} /></div>
					{/if}
					<div><label class="lbl" for="hd">Descripción</label><input class="in" id="hd" maxlength="200" autocomplete="off" bind:value={e.d} /></div>
					<p class="nota" style="margin:0">
						Lo que había antes queda guardado en el historial del apunte. Si ya estaba firmado, habrá que firmarlo de nuevo.{#if m.env}{' '}Ya está declarado en Envíos: si cambias el importe o el concepto, avisa a Recaudación.{/if}
					</p>
					<Aviso {g} id="herr" />
					<div class="lb-acc">
						<button type="button" class="btn" id="hno" onclick={() => (modo = 'ver')}>Cancelar</button>
						<button type="button" class="btn pri" id="hsi" disabled={g.ocupado} onclick={guardar}>{g.confirmar ? 'Guardar de todos modos' : 'Guardar'}</button>
					</div>
				</form>
			{:else if modo === 'anular'}
				<h2 class="lb-h">Anular el apunte n.º {m.n || ''}</h2>
				<p class="nota">{nombreC(m.c)} · {eur(m.imp)} · {fechaCorta(m.f)}. Deja de contar en los saldos, pero no se borra.</p>
				<label class="lbl" for="hmo">Motivo</label>
				<textarea class="in" id="hmo" maxlength="200" bind:value={motivo} {@attach enfocar}></textarea>
				<p class="err" id="herr" role="alert">{errorAnular}</p>
				<div class="lb-acc" style="margin-top:12px">
					<button type="button" class="btn" id="hno" onclick={() => (modo = 'ver')}>Cancelar</button>
					<button class="btn bad" id="hsi" disabled={anulando} onclick={anular}>Anular el apunte</button>
				</div>
			{:else}
				<p class="sec" style="margin-top:0">{N.CLASES[m.cl]} · n.º {m.n || '—'}{anu ? ' · anulado' : ''}</p>
				<h2 class="lb-h">{nombreC(m.c)}</h2>
				<div class="cifra" class:lb-tach={anu} style="margin:6px 0 12px">{eur(sal ? -m.imp : m.imp, true)}</div>
				<dl class="lb-det">
					{#each datos as x (x[0])}<dt>{x[0]}</dt><dd>{x[1]}</dd>{/each}
				</dl>
				{#if seDeclara && !m.env}
					<button class="lnk" id="hdecl" style="margin-top:8px" onclick={() => (alCerrar(), ir('/libro/envios'))}>Declararlo en Envíos</button>
				{/if}
				{#if adj.length || (!anu && m.cl !== 'ape')}
					<p class="sec">Justificantes</p>
					{#if adj.length}
						<div class="lb-adjs">
							{#each adj as a (a.id)}<Adjunto {a} alQuitar={anu || cerrado ? null : () => quitar(a.id)} />{/each}
						</div>
					{/if}
					{#if !anu}<BotonArchivo id="hfile" texto={adj.length ? 'Añadir otro' : 'Hacer la foto o elegir el archivo'} alElegir={anadir} />{/if}
				{/if}
				{#if !anu}
					<p class="sec">Firmas</p>
					{@render lineaFirma('rec')}{@render lineaFirma('pas')}
					{#if !(N.firmado(m, 'rec') && N.firmado(m, 'pas'))}<button class="btn pri full" id="hfir" style="margin-top:10px" onclick={() => (firmando = true)}>Firmar</button>{/if}
				{/if}
				{#if (m.hist || []).length}
					<p class="sec">Cambios</p>
					{#each m.hist as x, i (i)}<p class="nota" style="margin:0 0 6px">{firmaTxt(x.por, x.en)}<br />{cambio(x)}</p>{/each}
				{/if}
				{#if !anu && m.cl !== 'ape'}
					<button class="btn full lb-ico" id="hrec" style="margin-top:14px" onclick={() => imprimir(docRecibo)}>{@html IC.imprimir}Imprimir el recibo</button>
				{/if}
				{#if anu}
					<!-- anulado: ni se corrige ni se anula -->
				{:else if cerrado}
					<p class="nota" style="margin:10px 0 0;text-align:center">El libro está cerrado hasta el {+hasta.slice(8)} de {MESES[+hasta.slice(5, 7) - 1]} (balance asentado). Para corregir o anular hay que reabrir el mes.</p>
				{:else}
					<div class="lb-acc" style="margin-top:10px">
						<button class="btn" id="hcor" onclick={corregir}>Corregir</button><button class="btn bad" id="hanu" onclick={() => ((motivo = ''), (errorAnular = ''), (modo = 'anular'))}>Anular</button>
					</div>
				{/if}
			{/if}
		</div>
	</Hoja>
	{#if firmando}<HojaFirmar lista={[m]} alCerrar={() => (firmando = false)} />{/if}
{/if}
