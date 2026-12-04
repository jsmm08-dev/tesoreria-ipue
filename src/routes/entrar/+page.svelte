<!-- Entrada: usuario y contraseña de pastor o de recaudador local. -->
<script>
	import logoBlanco from '#lib/assets/logo-blanco.png';
	import { llamar } from '#lib/comun/api.js';
	import AyudaAcceso from '#lib/comun/AyudaAcceso.svelte';
	import { alIntro } from '#lib/comun/dom.js';
	import { IC } from '#lib/comun/iconos.js';
	import { sesion } from '#lib/comun/sesion.svelte.js';
	import { cambiarTema, tema } from '#lib/comun/ui.svelte.js';

	let usuario = $state(''), clave = $state(''), verClave = $state(false), error = $state(sesion.mensaje), entrando = $state(false), ayuda = $state(false);

	function entrar() {
		if (entrando) return;
		entrando = true;
		llamar('login', { usuario: usuario.trim().toLowerCase(), clave }).then(
			(r) => sesion.entrar(r),   // la guardia lleva después a la pantalla que toque
			(e) => {
				entrando = false;
				error = e.message;
			}
		);
	}
</script>

<div class="acceso">
	<section class="bpane" aria-hidden="true">
		<div class="dots"></div>
		<div class="mapa"></div>
		<img class="blogo" src={logoBlanco} alt="" />
		<h2>Formulario Digital<span>Envíos al fondo nacional</span></h2>
		<p class="bpie"><b>Tesorería IPUE</b>Sede Administrativa Nacional</p>
	</section>
	<section class="fstage">
		<form class="lcard" id="f" novalidate {@attach alIntro(entrar)}>
			<h1 class="greet">Hola,<br />Dios te bendiga.</h1>
			<p class="nota" style="margin:-6px 0 0">Entra con tu usuario y la contraseña de pastor o de recaudador de tu congregación.</p>
			<div>
				<label class="lbl" for="u">Usuario</label>
				<div class="campo"><span class="ico">{@html IC.usuario}</span><input class="in" id="u" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="nombre.apellido" bind:value={usuario} /></div>
			</div>
			<div>
				<label class="lbl" for="p">Contraseña</label>
				<div class="campo pw">
					<span class="ico">{@html IC.candado}</span><input class="in" id="p" type={verClave ? 'text' : 'password'} autocomplete="current-password" bind:value={clave} />
					<button type="button" class="ojo" id="ojo" aria-label={verClave ? 'Ocultar la contraseña' : 'Mostrar la contraseña'} onclick={() => (verClave = !verClave)}>{@html verClave ? IC.ojoNo : IC.ojo}</button>
				</div>
			</div>
			<p class="err" id="err" role="alert">{error}</p>
			<button type="button" class="btn pri full" id="ent" disabled={entrando} onclick={entrar}>{entrando ? 'Entrando…' : 'Continuar'}</button>
			<button type="button" class="ayuda" id="ayuda" onclick={() => (ayuda = true)}><span class="aq" aria-hidden="true">?</span><span>¿No puedes entrar? <b>Avisa a Recaudación</b></span></button>
		</form>
		<div class="lpie">
			<button type="button" class="tswitch" id="tsw" onclick={cambiarTema}><i></i><span id="tswt">{tema.actual === 'dark' ? 'Modo noche' : 'Modo día'}</span></button>
			<span class="proto">recaudacion.ipue.app</span>
		</div>
	</section>
</div>
{#if ayuda}<AyudaAcceso {usuario} {error} alCerrar={() => (ayuda = false)} />{/if}
