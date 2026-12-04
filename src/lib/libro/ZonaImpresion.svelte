<!-- Lo que se imprime va aparte de la pantalla, en #lb-imp: al imprimir, la hoja de estilos esconde todo lo demás.
     El documento se pinta una vez y se guarda su copia fija: así lo impreso no cambia ni falla si la pantalla que lo pidió se cierra
     antes de que el navegador avise de que ha terminado (hay móviles que avisan tarde, o no avisan). -->
<script>
	import { tick } from 'svelte';
	import { enMarco } from '../comun/descargas.js';
	import { enCuerpo } from '../comun/dom.js';
	import { toast } from '../comun/ui.svelte.js';
	import { impresion } from './impresion.svelte.js';

	let molde = $state(), copia = $state('');
	let visto = 0, turno = 0;
	$effect(() => {
		const n = impresion.n;
		if (!impresion.que || n === visto) return;
		visto = n;
		tick().then(async () => {
			copia = molde ? molde.innerHTML : '';
			impresion.que = null;
			if (!copia) return;
			const mio = ++turno;
			let hecho = false;
			const fin = () => {
				hecho = true;
				removeEventListener('afterprint', fin);
				if (turno === mio) copia = '';
			};
			addEventListener('afterprint', fin);
			await tick();
			try {
				print();
			} catch {
				fin();
				toast('Este navegador no deja imprimir desde aquí.');
			}
			// Dentro de un marco (una vista previa) el navegador puede ignorar la orden sin avisar.
			if (enMarco()) setTimeout(() => !hecho && (fin(), toast('Desde una vista previa no se puede imprimir; en la web, sí.')), 900);
		});
	});
</script>

{#if impresion.que}
	<div hidden bind:this={molde}>{@render impresion.que()}</div>
{/if}
{#if copia}
	<!-- La copia es lo que acaba de pintar la propia aplicación (texto ya escapado), no texto de fuera. -->
	<div id="lb-imp" {@attach enCuerpo}>{@html copia}</div>
{/if}
