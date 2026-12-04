import { defineConfig } from 'vitest/config';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';

// Dos compilaciones:
//  · la normal (`npm run build`), que es la que se publica en recaudacion.ipue.app, y
//  · la vista previa (`npm run vista-previa`): toda la web en un solo archivo, en modo de prueba y sin red.
export default defineConfig(({ mode }) => {
	const previa = mode === 'previa';
	return {
		plugins: [
			sveltekit({
				compilerOptions: {
					// Todo el proyecto en modo runas (las librerías deciden por sí mismas).
					runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true)
				},
				adapter: adapter({ pages: previa ? 'previa' : 'build', assets: previa ? 'previa' : 'build' }),
				// Rutas por almohadilla (recaudacion.ipue.app/#/libro): GitHub Pages solo sirve archivos, y así cualquier
				// dirección se puede recargar o abrir desde un archivo suelto. En el código se usa siempre resolve().
				router: { type: 'hash' },
				output: { bundleStrategy: previa ? 'inline' : 'split' },
				// Lista de permitidos: la página solo carga código de este dominio y solo envía datos al servicio de Google.
				csp: previa
					? undefined
					: {
							mode: 'hash',
							directives: {
								'default-src': ['self'],
								'script-src': ['self'],
								'style-src': ['self', 'unsafe-inline'],
								'img-src': ['self', 'data:', 'blob:'],
								'font-src': ['self'],
								'connect-src': ['self', 'https://script.google.com', 'https://script.googleusercontent.com'],
								'worker-src': ['self'],
								'frame-src': ['none'],
								'object-src': ['none'],
								'base-uri': ['self'],
								'form-action': ['none']
							}
						}
			})
		],
		build: previa ? { assetsInlineLimit: Infinity } : {},
		test: { include: ['src/**/*.test.js'], environment: 'node' }
	};
});
