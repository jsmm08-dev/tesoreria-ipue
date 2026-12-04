<!-- Donde el libro diario está disponible, al entrar se elige entre Envíos y Libro. -->
<script>
	import { IC } from '#lib/comun/iconos.js';
	import { ir } from '#lib/comun/ir.js';
	import Saludo from '#lib/comun/Saludo.svelte';
	import { sesion } from '#lib/comun/sesion.svelte.js';

	function entrar(modo) {
		sesion.ponerModo(modo);
		ir(modo === 'libro' ? '/libro' : '/envios');
	}
</script>

<Saludo />
<h2>¿Qué vas a hacer?</h2>
<div class="metodos par">
	<button class="opt lb-opt" data-ir="envios" onclick={() => entrar('envios')}>
		{@html IC.envios}
		<div><b>Envíos al fondo nacional</b><span>Declarar un ingreso de cajero, TPV o Bizum</span></div>
	</button>
	<button class="opt lb-opt" data-ir="libro" onclick={() => entrar('libro')}>
		{@html IC.libro}
		<div><b>Libro diario</b><span>Ofrendas, gastos, diezmos y caja de la congregación</span></div>
	</button>
</div>
