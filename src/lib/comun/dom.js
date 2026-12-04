/* Ayudas para el documento. Se usan con {@attach …}. */

/** Lleva el elemento al final de <body>: hojas, menús y ventanas flotantes quedan por encima de todo, pinte quien las pinte. */
export function enCuerpo(nodo) {
	document.body.appendChild(nodo);
	return () => nodo.remove();
}

/** Avisa cuando se pulsa fuera del elemento (y fuera de `salvo`, un selector: el botón que lo abre). */
export function alPulsarFuera(fn, salvo = '') {
	return (nodo) => {
		const oye = (ev) => {
			if (!nodo.contains(ev.target) && !(salvo && ev.target.closest?.(salvo))) fn(ev);
		};
		// Se engancha en el siguiente turno para no oír el mismo clic que lo abrió.
		const t = setTimeout(() => document.addEventListener('click', oye, true), 0);
		return () => {
			clearTimeout(t);
			document.removeEventListener('click', oye, true);
		};
	};
}

/** Para un formulario: Intro en un campo hace lo mismo que el botón de guardar. En las rejillas de importes (.lb-grid), Intro pasa
 *  al importe siguiente. `alCambiar` avisa de cada cambio en un campo. No se usa el envío del formulario: dentro de un marco aislado (una vista previa, por ejemplo) el navegador lo bloquea. */
export function alIntro(fn, alCambiar) {
	return (form) => {
		const tecla = (ev) => {
			if (ev.key !== 'Enter' || ev.target.tagName !== 'INPUT' || ev.target.type === 'file') return;
			ev.preventDefault();
			if (!ev.target.closest('.lb-grid')) return fn(ev);
			const campos = [...form.querySelectorAll('.lb-grid input')];
			(campos[campos.indexOf(ev.target) + 1] || form.querySelector('.btn.pri'))?.focus();
		};
		const noEnviar = (ev) => ev.preventDefault();
		form.addEventListener('keydown', tecla);
		form.addEventListener('submit', noEnviar);
		if (alCambiar) form.addEventListener('input', alCambiar);
		return () => {
			form.removeEventListener('keydown', tecla);
			form.removeEventListener('submit', noEnviar);
			if (alCambiar) form.removeEventListener('input', alCambiar);
		};
	};
}
/** Pone el cursor en el elemento al pintarlo. */
export const enfocar = (nodo) => nodo.focus();
