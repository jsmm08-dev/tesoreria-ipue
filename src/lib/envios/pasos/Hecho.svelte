<!-- Resguardo de la declaración. -->
<script>
	import { eur, fechaTxt } from '../../comun/formato.js';

	/** r: lo que devuelve el servicio al declarar. `children`: lo que la pantalla añada debajo del resguardo. */
	let { r, alVolver, children } = $props();
</script>

<h1>Envío recibido</h1>
<p style="margin:-6px 0 0">
	Te hemos enviado este resguardo a tu correo corporativo.{#if r.fuera}{' '}Se ha registrado que se envió <b>fuera de plazo</b>.{/if}{#if r.incidencia}{' '}Recaudación revisará la incidencia y te escribirá por aquí.{/if}
</p>
<div class="recibo">
	<div class="row" style="justify-content:space-between"><h3>Resguardo de declaración</h3><span class="pill {r.incidencia ? 'p-in' : r.fuera ? 'p-fp' : 'p-re'}">{r.estado}</span></div>
	<p style="margin:6px 0 10px">
		<b>{r.congregacion}</b> · {r.cod} · Distrito {r.distrito}<br /><span class="nota">Nº {r.id} · {r.metodo}{r.metodo === 'Cajero' ? ' · ' + r.tipo : ''} · {fechaTxt(r.fecha)}</span>
	</p>
	{#each r.lineas as l, i (i)}<div class="rl"><span>{l[0]}</span><span>{eur(l[1])}</span></div>{/each}
	<div class="rl tot"><span>Total declarado</span><span>{eur(r.total)}</span></div>
	<p class="nota" style="margin:12px 0 0">Este resguardo acredita la declaración del desglose. La confirmación del ingreso llegará cuando Recaudación lo concilie con el banco.</p>
</div>
{@render children?.()}
<button class="btn pri full" id="vol" onclick={alVolver}>Volver al inicio</button>
