<!-- Botón para hacer la foto de un justificante o elegir el archivo. alElegir recibe la lista de archivos. -->
<script>
	import { IC } from '../comun/iconos.js';

	let { id, texto, alElegir } = $props();
	function elegir(ev) {
		const lista = [...ev.currentTarget.files];
		ev.currentTarget.value = '';   // para poder elegir otra vez el mismo archivo
		if (lista.length) alElegir(lista);
	}
</script>

<label class="btn sm lb-file">{@html IC.clip}<span>{texto}</span><input type="file" {id} accept="image/*,application/pdf" multiple onchange={elegir} /></label>
