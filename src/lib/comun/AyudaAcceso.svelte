<!-- «¿No puedes entrar?»: aviso a Recaudación. Llega a su panel (sección Accesos) con un diagnóstico automático; aquí no se muestra nada de él. -->
<script>
	import { llamar } from './api.js';
	import { alIntro, enfocar } from './dom.js';
	import Hoja from './Hoja.svelte';
	import { IC } from './iconos.js';
	import { PROBLEMAS } from '../envios/catalogo.js';

	let { usuario = '', error = '', alCerrar } = $props();
	// svelte-ignore state_referenced_locally (se abre con lo que había escrito al pedir ayuda)
	let d = $state({ nombre: '', congregacion: '', rol: 'Pastor', usuario, problema: /Demasiados/.test(error) ? 'bloqueado' : /incorrectos/.test(error) ? 'incorrecto' : '', mensaje: '', telefono: '', correo: '', web: '' });
	let fallo = $state(''), enviando = $state(false), hecho = $state.raw(null);

	const via = $derived(d.telefono.trim() && d.correo.trim() ? 'por WhatsApp o por correo' : d.telefono.trim() ? 'por WhatsApp o por teléfono' : 'por correo');
	function enviar() {
		const x = { ...d, nombre: d.nombre.trim(), congregacion: d.congregacion.trim(), usuario: d.usuario.trim(), problema: d.problema || 'otro', mensaje: d.mensaje.trim(), telefono: d.telefono.trim(), correo: d.correo.trim() };
		fallo = x.nombre.length < 3 ? 'Escribe tu nombre y apellidos.' : x.congregacion.length < 2 ? 'Escribe tu congregación.' : !d.problema ? 'Elige qué te pasa.'
			: !x.telefono && !x.correo ? 'Déjanos un teléfono o un correo para poder responderte.' : d.problema === 'otro' && x.mensaje.length < 5 ? 'Cuéntanos brevemente qué te pasa.' : '';
		if (fallo) return;
		enviando = true;
		llamar('solicitarAcceso', x).then(
			(r) => (hecho = r),
			(e) => {
				enviando = false;
				fallo = e.message;
			}
		);
	}
</script>

<Hoja {alCerrar} tituloId="aytit">
	{#if hecho}
		<div class="hecho">
			<span class="okg" aria-hidden="true">{@html IC.hecho}</span>
			<h2 style="font-size:22px">Aviso enviado</h2>
			{#if hecho.id}<p class="nota" style="margin:0">Nº {hecho.id}</p>{/if}
			<p style="margin:8px 0 0">Recaudación General lo verá en su panel y te responderá {via}.</p>
			{#if d.problema === 'bloqueado'}<p class="nota" style="margin:6px 0 0">Si era por los intentos, espera 15 minutos y vuelve a probar con calma.</p>{/if}
			<button type="button" class="btn pri full" style="margin-top:18px" data-x onclick={alCerrar} {@attach enfocar}>Entendido</button>
		</div>
	{:else}
		<div class="shead">
			<div><h2 id="aytit" style="font-size:21px">¿No puedes entrar?</h2><p class="nota" style="margin:2px 0 0">Recaudación General lo verá en su panel y te ayudará.</p></div>
			<button type="button" class="btn sm" data-x onclick={alCerrar}>Cerrar</button>
		</div>
		<form id="fa" novalidate style="display:grid;gap:14px;margin-top:12px" {@attach alIntro(enviar)}>
			<div><label class="lbl" for="an">Nombre y apellidos</label><input class="in" id="an" autocomplete="name" maxlength="80" bind:value={d.nombre} {@attach enfocar} /></div>
			<div><label class="lbl" for="ac">Congregación</label><input class="in" id="ac" maxlength="80" placeholder="Nombre o código, p. ej. Alcorcón o I137" bind:value={d.congregacion} /></div>
			<div>
				<span class="lbl">Soy</span>
				<div class="seg" role="group" aria-label="Soy">
					{#each ['Pastor', 'Recaudador local'] as rol (rol)}<button type="button" data-rol={rol} aria-pressed={d.rol === rol} onclick={() => (d.rol = rol)}>{rol}</button>{/each}
				</div>
			</div>
			<div>
				<label class="lbl" for="au">Usuario que intentas usar <span style="color:var(--subtle)">(si lo sabes)</span></label>
				<input class="in" id="au" autocapitalize="none" spellcheck="false" placeholder="nombre.apellido" bind:value={d.usuario} />
			</div>
			<div>
				<span class="lbl">¿Qué te pasa?</span>
				<div class="fchips" id="ap">
					{#each PROBLEMAS as p (p[0])}<button type="button" class="fchip" data-p={p[0]} aria-pressed={d.problema === p[0]} onclick={() => (d.problema = p[0])}>{p[1]}</button>{/each}
				</div>
			</div>
			<div>
				<label class="lbl" for="am">Cuéntanos algo más <span style="color:var(--subtle)">(opcional)</span></label>
				<textarea class="in" id="am" maxlength="1000" placeholder="Por ejemplo: desde cuándo te pasa o qué mensaje te sale" bind:value={d.mensaje}></textarea>
			</div>
			<div>
				<span class="lbl">¿Cómo te respondemos? <span style="color:var(--subtle)">(al menos uno)</span></span>
				<div class="grid2">
					<input class="in" id="at" type="tel" autocomplete="tel" inputmode="tel" placeholder="Teléfono (WhatsApp)" aria-label="Teléfono" bind:value={d.telefono} />
					<input class="in" id="ae" type="email" autocomplete="email" placeholder="Correo" aria-label="Correo" bind:value={d.correo} />
				</div>
			</div>
			<!-- Trampa para programas automáticos: una persona no ve este campo. -->
			<div class="trampa" aria-hidden="true"><label>Web <input id="aw" tabindex="-1" autocomplete="off" bind:value={d.web} /></label></div>
			<p class="err" id="aerr" role="alert">{fallo}</p>
			<button type="button" class="btn pri full" id="aenv" disabled={enviando} onclick={enviar}>{enviando ? 'Enviando…' : 'Enviar aviso'}</button>
			<p class="proto" style="margin:0">Solo lo ve Recaudación General. No escribas aquí tu contraseña.</p>
		</form>
	{/if}
</Hoja>
