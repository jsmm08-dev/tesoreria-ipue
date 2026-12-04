<!-- Ficha de un envío: desglose, justificante, estado y, si la hay, su incidencia. -->
<script>
	import Hoja from '../comun/Hoja.svelte';
	import Chat from './Chat.svelte';
	import { MESES, eur, fechaTxt, fISO, r2 } from '../comun/formato.js';
	import { copiar } from '../comun/ui.svelte.js';
	import { sesion } from '../comun/sesion.svelte.js';
	import { C, MET } from './catalogo.js';
	import { estadoDe, mk } from './reglas.js';
	import { avisoDe } from './envios.svelte.js';
	import { abrirChat, ventanas } from './ventanas.svelte.js';

	let { e } = $props();
	const st = $derived(estadoDe(e)), m = $derived(mk(e)), f = $derived(fISO(e.fecha));
	const dif = $derived(e.justificante ? r2(e.justificante - e.total) : 0);
	const titulo = $derived(m === 'ef' ? 'Cajero · ' + e.tipo : MET[m]);
	const inc = $derived(e.incidencia);
	const cerrar = () => (ventanas.envio = null);
	const nombre = (l) => l[1] || C[l[0]] || l[0];

	function resumen() {
		const c = sesion.c;
		copiar(c.nombre + ' (' + c.cod + ') · envío ' + e.id + '\n' + titulo + ' · ' + fechaTxt(e.fecha) + '\n' + (e.lineas || []).map((l) => nombre(l) + ': ' + eur(l[2])).join('\n') + '\nTotal: ' + eur(e.total) + ' · ' + st.t);
	}
</script>

<Hoja lado alCerrar={cerrar} etiqueta={'Envío ' + e.id}>
	<div class="shead">
		<div><p class="nota" style="margin:0">{e.id}</p><h2 style="font-size:21px">{titulo}</h2></div>
		<button class="btn sm" data-x onclick={cerrar}>Cerrar</button>
	</div>
	<p style="margin:4px 0 12px">
		<span class="pill {st.c}">{st.t}</span>{#if e.fuera}{' '}<span class="pill p-fp">Fuera de plazo</span>{/if}{#if e.mixto}{' '}<span class="pill p-in">Ingreso mixto</span>{/if}
	</p>
	<div class="recibo">
		<h3>Ingreso del {f.getDate()} de {MESES[f.getMonth()]} de {f.getFullYear()}{e.fecha.length > 11 ? ' · ' + e.fecha.slice(11, 16) : ''}</h3>
		{#if e.lineas && e.lineas.length}
			{#each e.lineas as l, i (i)}<div class="rl"><span>{nombre(l)}</span><span>{eur(l[2])}</span></div>{/each}
		{:else}
			<p class="nota">El detalle del desglose estará disponible cuando se actualice el servicio.</p>
		{/if}
		<div class="rl tot"><span>Total declarado</span><span>{eur(e.total)}</span></div>
		{#if e.justificante}
			<div class="rl"><span class="nota">Importe del justificante</span><span class="nota">{eur(e.justificante)}{dif ? ' (' + (dif > 0 ? '+' : '−') + eur(Math.abs(dif)) + ')' : ' ✓'}</span></div>
		{/if}
	</div>
	<div style="display:grid;gap:4px;margin-top:18px" class="nota">
		{#if e.datafono}<span>Datáfono: {e.datafono}</span>{/if}
		{#if e.banco}<span>Banco: {e.banco}</span>{/if}
		{#if e.recibido}<span>Declarado: {fechaTxt(e.recibido)} {e.recibido.slice(11, 16)}{e.usuario ? ' · ' + e.usuario : ''}</span>{/if}
	</div>
	{#if inc}
		{#if inc.hilo && inc.hilo.length}
			<div style="margin-top:14px">
				<Chat a={{ id: inc.id, envio: e.id, estado: inc.estado, titulo: 'Incidencia · ' + inc.tipo, hilo: inc.hilo }} />
				{#if !/resuelta/i.test(inc.estado)}
					{#if avisoDe(inc.id)}
						<button class="btn pri sm" style="margin-top:10px" data-abrirchat={inc.id} onclick={() => (cerrar(), abrirChat(inc.id))}>Responder a Recaudación</button>
					{:else}
						<p class="nota" style="margin:8px 0 0">Para responder, vaya a Inicio.</p>
					{/if}
				{/if}
			</div>
		{:else}
			<div class="aviso inc" style="margin-top:14px;box-shadow:none">
				<p class="et">Incidencia · {inc.estado}</p>
				<p style="margin:0">{inc.tipo}{#if inc.respuesta}<br /><span class="nota">Respuesta: {inc.respuesta}</span>{/if}</p>
			</div>
		{/if}
	{/if}
	<button class="btn full" style="margin-top:16px" data-cp onclick={resumen}>Copiar resumen</button>
</Hoja>
