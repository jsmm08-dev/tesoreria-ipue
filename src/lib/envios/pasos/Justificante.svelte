<!-- Paso 3: la foto del justificante. Se sube y se lee en el servidor (lectura A, con Claude) si el servicio lo tiene activo. La lectura en el
     propio móvil (lectura B) es la de reserva: solo se hace si el servidor no la tiene o no saca el importe, porque es lenta y se equivoca más.
     Una fecha leída que no cuadra con la del ingreso (a más de 31 días, o futura) no se pone: se deja la del ingreso. -->
<script>
	import { CONF, cred, llamar } from '../../comun/api.js';
	import { eur, fechaTxt } from '../../comun/formato.js';
	import { sesion } from '../../comun/sesion.svelte.js';
	import { toast } from '../../comun/ui.svelte.js';
	import { base64, leerEnMovil, reducir } from '../lector.js';
	import { conceptoEsperado, fechaVerosimil } from '../reglas.js';

	let { d = $bindable(), alVolver, alSeguir } = $props();
	const puedeSeguir = $derived(d.archivos.some((a) => a.id) && !!d.leido && !d.leyendo);
	const fechaLejos = $derived(!!d.leido && !!d.leido.fecha && !fechaVerosimil(d.leido.fecha, d.fecha));

	function elegir(ev) {
		const f = ev.currentTarget.files[0];
		ev.currentTarget.value = '';   // para poder elegir otra vez el mismo archivo
		if (!f) return;
		if (d.archivos.length >= CONF.maxJustificantes) return toast('Máximo ' + CONF.maxJustificantes + ' archivos');
		d.archivos.push({ nombre: f.name || 'justificante', estado: 'Preparando…', vista: /^image\//.test(f.type) ? URL.createObjectURL(f) : '', id: '', blob: null });
		const a = d.archivos[d.archivos.length - 1];   // el que está dentro del estado: así sus cambios se ven en pantalla
		reducir(f)
			.then((b) => {
				if (b.size > CONF.maxMB * 1048576) throw new Error('Pesa más de ' + CONF.maxMB + ' MB.');
				a.blob = b;
				a.estado = 'Subiendo…';
				return base64(b).then((datos) => llamar('subirJustificante', { ...cred(), envio: d.envio, nombre: a.nombre, tipo: b.type || 'application/octet-stream', datos }));
			})
			.then((r) => {
				a.id = r.id;
				a.estado = 'Subido';
				if (d.archivos.filter((x) => x.id).length === 1) leer(a);   // se lee el primero que se sube
			})
			.catch((err) => (a.estado = 'Error: ' + err.message));
	}
	function leer(a) {
		d.leido = { imp: '', fecha: d.fecha, conc: '' };
		d.leyendo = true;
		d.lecA = d.lecB = null;
		const blob = a.blob;
		const enMovil = () => (CONF.lecturaB && blob && /^image\//.test(blob.type) ? leerEnMovil(blob) : Promise.resolve(null));
		const enServidor = CONF.lecturaA
			? llamar('leerJustificante', { ...cred(), envio: d.envio, archivo: a.id, metodo: d.m }).then((x) => (x && x.disponible ? x : null), () => null)
			: Promise.resolve(null);
		enServidor
			.then((A) => (A && A.importe != null ? [A, null] : enMovil().then((B) => [A, B])))
			.then(([A, B]) => {
				d.lecA = A;
				d.lecB = B;
				d.leyendo = false;
				const fuente = A && A.importe != null ? A : B && B.importe ? B : A || B || {};
				const fecha = fuente.fecha && fechaVerosimil(fuente.fecha, d.fecha) ? fuente.fecha + 'T' + (fuente.hora || d.fecha.slice(11, 16) || '12:00') : d.fecha;
				d.leido = {
					imp: fuente.importe ? String(fuente.importe).replace('.', ',') : '',
					fecha,
					conc: (A && A.concepto) || (B && B.concepto) || ''
				};
			});
	}
	function quitar(i) {
		d.archivos.splice(i, 1);
		if (!d.archivos.length) {
			d.leido = null;
			d.lecA = d.lecB = null;
		}
	}
</script>

{#snippet lectura(titulo, o)}
	{#if o}
		<div><b>{titulo}:</b> {o.importe != null ? eur(o.importe) : 'sin importe'}{o.fecha ? ' · ' + fechaTxt(o.fecha) + (o.hora ? ' ' + o.hora : '') : ''}{o.concepto ? ' · ' + o.concepto : ''}</div>
	{/if}
{/snippet}

<h1>Foto del justificante</h1>
<p class="nota" style="margin:-8px 0 0">{d.m === 'ef' ? 'El recibo que te dio el cajero.' : d.m === 'tpv' ? 'El ticket de cierre o de totales del datáfono.' : 'La captura de cada Bizum recibido.'}</p>
<label class="foto" for="fi"><b>{d.archivos.length ? 'Añadir otra foto' : 'Hacer foto o elegir archivo'}</b><br /><span class="nota">Imagen o PDF · hasta {CONF.maxJustificantes} archivos</span></label>
<input id="fi" type="file" accept="image/*,application/pdf" capture="environment" hidden onchange={elegir} />
<section class="card" id="lista" hidden={!d.archivos.length}>
	{#each d.archivos as a, i (i)}
		<div class="arch">
			{#if a.vista}<img src={a.vista} alt="" />{/if}
			<span>{a.nombre}<br /><span class="nota">{a.estado}</span></span>
			<button class="x" data-q={i} aria-label="Quitar" onclick={() => quitar(i)}>✕</button>
		</div>
	{/each}
</section>
<div id="lect">
	{#if d.leyendo}
		<p class="card">Leyendo el justificante… puede tardar unos segundos.</p>
	{:else if d.leido}
		<section class="card" style="display:grid;gap:12px">
			<h2>Comprueba lo que se ha leído</h2>
			{#if d.lecA || d.lecB}
				<div class="lect">{@render lectura('Lectura del servidor', d.lecA)}{@render lectura('Lectura del móvil', d.lecB)}</div>
			{:else}
				<p class="nota" style="margin:0">No se pudo leer automáticamente: escribe los datos del justificante.</p>
			{/if}
			<div class="grid2">
				<div><label class="lbl" for="li">Importe del justificante</label><input class="in" id="li" inputmode="decimal" bind:value={d.leido.imp} placeholder="0,00" /></div>
				<div>
					<label class="lbl" for="lf">Fecha y hora</label><input class="in" id="lf" type="datetime-local" bind:value={d.leido.fecha} />
					{#if fechaLejos}<p class="nota" id="flejos" style="color:var(--warn);margin:6px 0 0">Esta fecha está muy lejos de la del ingreso ({fechaTxt(d.fecha)}). Compruébala.</p>{/if}
				</div>
			</div>
			{#if d.m === 'ef'}
				<div><label class="lbl" for="lc">Concepto impreso en el recibo</label><input class="in" id="lc" bind:value={d.leido.conc} placeholder={conceptoEsperado(d.t, sesion.c)} /></div>
			{/if}
		</section>
	{/if}
</div>
<div class="bar"><button class="btn" id="atr" onclick={alVolver}>Atrás</button><button class="btn pri" id="sig" disabled={!puedeSeguir} onclick={alSeguir}>Revisar</button></div>
