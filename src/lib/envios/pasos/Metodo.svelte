<!-- Paso 1: cómo llegó el dinero (cajero, TPV o Bizum) y sus datos. Si la declaración viene del libro diario (d.origen), el método y el tipo no se cambian. -->
<script>
	import { eur, num } from '../../comun/formato.js';
	import { IC } from '../../comun/iconos.js';
	import { sesion } from '../../comun/sesion.svelte.js';
	import { copiar, toast } from '../../comun/ui.svelte.js';
	import { TIPOS, TIPOS_CAJERO } from '../catalogo.js';
	import { conceptoEsperado } from '../reglas.js';

	let { d = $bindable(), alCancelar, alSeguir } = $props();
	const c = $derived(sesion.c), datafonos = $derived(c?.tpv || []);
	const datafono = $derived(d.tpv || datafonos[0] || 'otro');
	const concepto = $derived(d.t && c ? conceptoEsperado(d.t, c) : '');
	const METODOS = [['ef', 'Ingreso en cajero', 'Efectivo ingresado en el banco'], ['tpv', 'TPV (datáfono)', 'Totales del día de tu datáfono'], ['biz', 'Bizum', 'Bizum recibidos en la cuenta nacional']];

	// Volver a pulsar lo que ya está elegido no borra nada: el desglose solo se vacía si se cambia de método o de tipo.
	// Cambiar de método o de tipo vacía el desglose entero, también los «otros conceptos»: lo de un tipo puede no valer en otro.
	function vaciar() {
		d.lin = {};
		d.otros = [];
		d.otrosD = [];
		d.mixto = false;
	}
	function metodo(m) {
		if (d.m === m) return;
		d.m = m;
		d.t = m === 'ef' ? (TIPOS_CAJERO.includes(d.t) ? d.t : 'gen') : m;
		vaciar();
	}
	function tipo(t) {
		if (d.t === t) return;
		d.t = t;
		vaciar();
	}
	function seguir() {
		if (!d.fecha) return toast('Indica la fecha');
		if (d.m === 'tpv') {
			d.tpv = datafono;
			if (d.tpv === 'otro' && !/^TPV\d{9,10}$/i.test(String(d.tpvOtro || '').replace(/\s/g, ''))) return toast('Escribe el número del datáfono');
		}
		if (d.m === 'biz' && !d.biz.some((b) => b.n.trim() && num(b.imp))) return toast('Añade al menos un Bizum con nombre e importe');
		alSeguir();
	}
</script>

<h1>¿Cómo llegó el dinero?</h1>
{#if d.origen}
	<p class="regla" id="delibro">Viene del libro diario: el método y el desglose ya están puestos. Comprueba la fecha y sigue.</p>
{/if}
<div class="metodos">
	{#each METODOS.filter((m) => !d.origen || m[0] === d.m) as m (m[0])}
		<button class="opt" data-m={m[0]} aria-pressed={d.m === m[0]} onclick={() => d.origen || metodo(m[0])}>{@html IC[m[0]]}<div><b>{m[1]}</b><span>{m[2]}</span></div></button>
	{/each}
</div>
<div id="det">
	{#if d.m === 'ef'}
		<h2 style="margin-top:8px">Tipo de ingreso</h2>
		<div class="metodos" style="margin-top:8px">
			{#each TIPOS_CAJERO.filter((t) => !d.origen || t === d.t) as t (t)}
				<button class="opt" data-t={t} aria-pressed={d.t === t} onclick={() => d.origen || tipo(t)}><div><b>{TIPOS[t].n}</b><span>{TIPOS[t].d}</span></div></button>
			{/each}
		</div>
		<p class="sec">Escribe esto en el concepto del cajero</p>
		<div class="conc"><code>{concepto}</code><button class="btn" id="cp" onclick={() => copiar(concepto)}>Copiar</button></div>
		{#if TIPOS[d.t].solo}
			<p class="regla"><b>{TIPOS[d.t].n} va siempre solo.</b> No lo juntes con ofrendas ni con otros conceptos en el mismo ingreso.</p>
		{:else if d.t === 'gen'}
			<p class="regla">Puedes juntar ofrendas, gastos administrativos, seguros, ahorro, deudas y lo distrital. <b>Alquiler y diezmos van siempre en ingresos aparte.</b></p>
		{:else if d.t === 'sum'}
			<p class="regla">Suministros, tasas e impuestos y honorarios profesionales, en un ingreso aparte con este concepto.</p>
		{/if}
		<div class="grid2" style="margin-top:6px">
			<div><label class="lbl" for="fe">Fecha y hora del ingreso</label><input class="in" type="datetime-local" id="fe" bind:value={d.fecha} /></div>
			<div>
				<label class="lbl" for="ba">Banco</label>
				<select class="in" id="ba" bind:value={d.banco}><option>BBVA</option><option>Santander</option></select>
			</div>
		</div>
	{:else if d.m === 'tpv'}
		<div class="grid2">
			<div>
				<label class="lbl" for="tp">Datáfono</label>
				<select class="in" id="tp" value={datafono} onchange={(ev) => (d.tpv = ev.currentTarget.value)}>
					{#each datafonos as t, i (i)}<option>{t}</option>{/each}
					<option value="otro">Otro…</option>
				</select>
			</div>
			<div><label class="lbl" for="fe">Día de los cobros</label><input class="in" type="datetime-local" id="fe" bind:value={d.fecha} /></div>
		</div>
		{#if datafono === 'otro'}
			<div style="margin-top:10px"><label class="lbl" for="tpo">Número del datáfono</label><input class="in" id="tpo" placeholder="TPV y 9 o 10 cifras" bind:value={d.tpvOtro} /></div>
		{/if}
		<p class="nota">
			{datafonos.length > 1 ? 'Tu congregación tiene ' + datafonos.length + ' datáfonos: haz un envío por cada uno.' : datafonos.length ? 'Datáfono registrado para tu congregación.' : 'No hay datáfono registrado: elige «Otro…» y escribe su número.'}
			Puedes mezclar todos los conceptos, también los distritales, pero <b>las deudas personales nunca van por TPV</b>.
		</p>
	{:else if d.m === 'biz'}
		<div><label class="lbl" for="fe">Fecha de los Bizum</label><input class="in" type="datetime-local" id="fe" bind:value={d.fecha} /></div>
		<p class="sec">Personas que hicieron el Bizum</p>
		<div id="bz">
			{#each d.biz as b, i (i)}
				<div class="card" style="padding:12px;margin-bottom:8px;display:grid;gap:8px">
					<input class="in" placeholder="Nombre y apellidos" aria-label="Nombre y apellidos" data-b={i} data-k="n" bind:value={b.n} />
					<div class="grid2">
						<input class="in" placeholder="DNI o NIE" aria-label="DNI o NIE" data-b={i} data-k="dni" bind:value={b.dni} />
						<input class="in" inputmode="decimal" placeholder="Importe" aria-label="Importe" data-b={i} data-k="imp" bind:value={b.imp} />
					</div>
					{#if d.biz.length > 1}<button class="btn" data-q={i} style="min-height:40px" onclick={() => d.biz.splice(i, 1)}>Quitar</button>{/if}
				</div>
			{/each}
			<p class="rl tot"><span>Total Bizum</span><span>{eur(d.biz.reduce((s, b) => s + num(b.imp), 0))}</span></p>
		</div>
		<button class="btn" id="mas" onclick={() => d.biz.push({ n: '', dni: '', imp: '' })}>Añadir otro Bizum</button>
		<p class="nota">Puedes mezclar todos los conceptos, también los distritales, pero las deudas personales no van por Bizum.</p>
	{/if}
</div>
<div class="bar">
	<button class="btn" id="atr" onclick={alCancelar}>Cancelar</button>
	<button class="btn pri" id="sig" disabled={!d.m} onclick={seguir}>Siguiente</button>
</div>
