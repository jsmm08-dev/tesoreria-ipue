<!-- Recuadro para firmar con el dedo o con el lápiz. Solo vale en pantallas táctiles: el ratón no firma.
     El trazo se guarda como líneas en una caja de 300 × 120: pesa poco y se imprime nítido a cualquier tamaño. -->
<script>
	/** alEmpezar: avisa cuando se empieza a dibujar. */
	let { alEmpezar } = $props();
	const tactil = (navigator.maxTouchPoints || 0) > 0;
	let lienzo = $state(), nota = $state(tactil ? '' : 'Para firmar hace falta una pantalla táctil: un móvil, una tableta o un ordenador táctil.');
	let lineas = [], actual = null;

	function punto(e) {
		const r = lienzo.getBoundingClientRect();
		return [Math.round(((e.clientX - r.left) * 3000) / r.width) / 10, Math.round(((e.clientY - r.top) * 1200) / r.height) / 10];
	}
	function pinta() {
		const cx = lienzo.getContext('2d');
		cx.clearRect(0, 0, 600, 240);
		cx.lineWidth = 4.6;
		cx.lineCap = cx.lineJoin = 'round';
		cx.strokeStyle = getComputedStyle(lienzo).color;
		lineas.forEach((l) => {
			cx.beginPath();
			cx.moveTo(l[0][0] * 2, l[0][1] * 2);
			l.forEach((p) => cx.lineTo(p[0] * 2, p[1] * 2));
			cx.stroke();
		});
	}
	function baja(e) {
		e.preventDefault();
		if (e.pointerType !== 'touch' && e.pointerType !== 'pen') {
			if (tactil) nota = 'Con el ratón no se firma: usa el dedo o el lápiz.';
			return;
		}
		nota = '';
		try {
			lienzo.setPointerCapture(e.pointerId);
		} catch {
			// hay navegadores que no dejan capturar el puntero: se firma igual
		}
		actual = [punto(e)];
		lineas.push(actual);
		pinta();
		alEmpezar?.();
	}
	function mueve(e) {
		if (!actual) return;
		const p = punto(e), u = actual[actual.length - 1];
		if (Math.abs(p[0] - u[0]) + Math.abs(p[1] - u[1]) >= 1.5) {
			actual.push(p);
			pinta();
		}
	}
	const suelta = () => (actual = null);
	function borrar() {
		lineas = [];
		pinta();
	}
	/** En pantalla táctil, el toque es solo para firmar: así el navegador no lo toma por un desplazamiento, ni un trazo rápido por un
	 *  «lanzamiento» que le haría ignorar el toque siguiente (el del botón de firmar). */
	function soloFirmar(nodo) {
		const no = (e) => e.preventDefault();
		nodo.addEventListener('touchstart', no, { passive: false });
		nodo.addEventListener('touchmove', no, { passive: false });
		return () => {
			nodo.removeEventListener('touchstart', no);
			nodo.removeEventListener('touchmove', no);
		};
	}

	/** ¿Está sin firmar? Un toque suelto no es una firma. */
	export function vacia() {
		let t = 0;
		lineas.forEach((l) => {
			for (let i = 1; i < l.length; i++) t += Math.abs(l[i][0] - l[i - 1][0]) + Math.abs(l[i][1] - l[i - 1][1]);
		});
		return t < 30;
	}
	/** El dibujo, como texto: «M x yL x y…». */
	export function trazo() {
		return lineas.filter((l) => l.length > 1).map((l) => 'M' + l.map((p) => p[0] + ' ' + p[1]).join('L')).join('');
	}
</script>

<div class="lb-padcaja">
	<div class="lb-lienzo">
		<canvas class="lb-pad" class:lb-sintacto={!tactil} width="600" height="240" aria-label="Recuadro para firmar" bind:this={lienzo}
			onpointerdown={baja} onpointermove={mueve} onpointerup={suelta} onpointercancel={suelta} {@attach soloFirmar}></canvas>
		{#if tactil}<button type="button" class="lnk lb-borra" onclick={borrar}>Borrar</button>{/if}
	</div>
	<p class="lb-padnota" role="status">{nota}</p>
</div>
