<!-- Presupuesto y balance: lo previsto para cada mes frente a lo real del libro. Es la hoja «Control Presupuesto-Balance» del Excel. -->
<script>
	import { tick } from 'svelte';
	import { alIntro } from '#lib/comun/dom.js';
	import { toast } from '#lib/comun/ui.svelte.js';
	import Cab from '#lib/libro/Cab.svelte';
	import { eur, hoyISO, importeMalo, txt } from '#lib/libro/formato.js';
	import { guardarMeta, libro, nombreC } from '#lib/libro/libro.svelte.js';
	import * as N from '#lib/libro/nucleo.js';
	import Opciones from '#lib/libro/Opciones.svelte';

	const TIPO = { DONATIVOS: 'Donativos y ofrendas', VOTO: 'Votos', 'PRO-TEMPLO': 'Pro-templo', PRESTAMO: 'Préstamos', AHORRO: 'Ahorro' };
	const B = $derived(libro.L);
	const ej = $derived(N.ejecucion(B.mov, B.cat, B.anio)), meses = $derived(N.mesesVividos(B.anio, hoyISO()));
	let error = $state(''), revisado = $state(false), ocupado = $state(false);

	/** Lo que hay guardado, en texto, y las salidas que tienen presupuesto o gasto. */
	function inicial() {
		const L = libro.L, pr = L.meta.presu || { ent: {}, sal: {} }, e = N.ejecucion(L.mov, L.cat, L.anio), x = { ent: {}, sal: {}, filas: Object.keys(L.cat).filter((id) => pr.sal[id] || e.sal[id]) };
		N.TIPOS_ENT.forEach((t) => (x.ent[t] = txt(pr.ent[t] || 0)));
		x.filas.forEach((id) => (x.sal[id] = txt(pr.sal[id] || 0)));
		return x;
	}
	let d = $state(inicial());

	const resto = (c) => c.nat !== 'E' && !d.filas.includes(c.id);
	const pct = (a, b) => (b > 0 ? Math.round((100 * a) / b) : 0);
	const tot = $derived({ e: N.TIPOS_ENT.reduce((s, t) => s + N.centimos(d.ent[t]), 0), s: d.filas.reduce((s, id) => s + N.centimos(d.sal[id]), 0) });

	function anadir(id) {
		d.filas.push(id);
		tick().then(() => document.querySelector('[data-ps="' + id + '"]')?.focus());
	}
	function guardar() {
		revisado = true;
		if (N.TIPOS_ENT.some((t) => importeMalo(d.ent[t])) || d.filas.some((id) => importeMalo(d.sal[id]))) return (error = 'Hay un importe que no se entiende. Escríbelo como 125,50.');
		const presu = { ent: {}, sal: {} };
		N.TIPOS_ENT.forEach((t) => N.centimos(d.ent[t]) > 0 && (presu.ent[t] = N.centimos(d.ent[t])));
		d.filas.forEach((id) => N.centimos(d.sal[id]) > 0 && (presu.sal[id] = N.centimos(d.sal[id])));
		ocupado = true;
		guardarMeta({ presu }).then(
			() => {
				toast('Presupuesto guardado');
				d = inicial();
				revisado = ocupado = false;
			},
			(e) => {
				ocupado = false;
				error = e.message;
			}
		);
	}
</script>

<!-- Una fila: lo previsto al mes, lo real del año frente a lo previsto para el año y la propuesta para el siguiente. -->
{#snippet fila(clave, dato, nombre, real, salida)}
	{@const anual = N.centimos(d[clave][dato]) * 12}
	{@const p = pct(real, anual)}
	<div class="lb-pre">
		<div>
			<b>{nombre}</b>
			<small>{salida ? 'Ejecutado ' : 'Ingresado '}{eur(real)}{anual ? ' de ' + eur(anual) + ' (' + p + ' %)' : ''} · propuesta {B.anio + 1}: {eur(N.propuesta(real, meses))} al mes</small>
			<div class="t" class:pasa={salida && anual && real > anual}><i style:width="{Math.min(100, anual ? p : real ? 100 : 0)}%"></i></div>
		</div>
		<input class="in" inputmode="decimal" placeholder="0,00" autocomplete="off" {...{ [salida ? 'data-ps' : 'data-pe']: dato }} aria-label="Presupuesto mensual de {nombre}" bind:value={d[clave][dato]}
			aria-invalid={revisado && importeMalo(d[clave][dato]) ? 'true' : undefined} />
	</div>
{/snippet}

<div class="pg tarde">
	<form id="pform" novalidate style="display:contents" {@attach alIntro(guardar, () => (error = ''))}>
		<div class="pg-top">
			<Cab titulo="Presupuesto y balance" dentro />
			<p class="nota" style="margin:0">Escribe lo previsto para cada mes. Lo real sale del libro; la propuesta para {B.anio + 1} es la media mensual real más un 5 %.</p>
		</div>
		<div class="pg-main">
			<section class="card">
				<div class="shead lb-entre"><h2>Entradas</h2><span class="lb-rot">Al mes</span></div>
				{#each N.TIPOS_ENT as t (t)}{@render fila('ent', t, TIPO[t], ej.ent[t] || 0, false)}{/each}
			</section>
			<section class="card">
				<div class="shead lb-entre"><h2>Salidas</h2><span class="lb-rot">Al mes</span></div>
				{#each d.filas as id (id)}{@render fila('sal', id, nombreC(id), ej.sal[id] || 0, true)}{:else}<p class="vacio">Añade los conceptos que quieras presupuestar.</p>{/each}
				<div class="row" style="margin-top:12px">
					<select class="in lb-sel" id="pmas" aria-label="Añadir un concepto" onchange={(ev) => { const v = ev.currentTarget.value; ev.currentTarget.value = ''; if (v) anadir(v); }}>
						<option value="">+ Añadir un concepto</option>
						<Opciones filtro={resto} />
					</select>
				</div>
			</section>
		</div>
		<div class="pg-side pega">
			<section class="card">
				<div class="shead"><h2>Balance</h2></div>
				<table class="lb-tabla">
					<thead><tr><th></th><th>Al mes</th><th>Al año</th><th>Real</th></tr></thead>
					<tbody>
						<tr><td>Entradas</td><td id="rem">{eur(tot.e)}</td><td id="rea">{eur(tot.e * 12)}</td><td>{eur(ej.totEnt)}</td></tr>
						<tr><td>Salidas</td><td id="rsm">{eur(tot.s)}</td><td id="rsa">{eur(tot.s * 12)}</td><td>{eur(ej.totSal)}</td></tr>
					</tbody>
					<tfoot>
						<tr><td>Resultado</td><td id="rrm">{eur(tot.e - tot.s)}</td><td id="rra">{eur((tot.e - tot.s) * 12)}</td><td>{eur(ej.totEnt - ej.totSal)}</td></tr>
					</tfoot>
				</table>
			</section>
			<p class="err" id="perr" role="alert">{error}</p>
			<button type="button" class="btn pri full" id="pg" disabled={ocupado} onclick={guardar}>Guardar el presupuesto</button>
		</div>
	</form>
</div>
