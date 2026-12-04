<!-- Miniatura de un justificante: la foto, o una marca si es un PDF. a: { t (tipo) }. -->
<script>
	import { IC } from '../comun/iconos.js';

	let { a, url = '' } = $props();
</script>

{#if /^image\//.test(a.t) && url}<img src={url} alt="" />{:else}<i>{#if /pdf/.test(a.t)}PDF{:else}{@html IC.clip}{/if}</i>{/if}
