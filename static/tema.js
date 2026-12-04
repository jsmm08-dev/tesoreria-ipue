/* Tema día / noche — Tesorería IPUE
 * Va en <head> y se carga antes de pintar:
 * 1. Recupera el tema elegido (localStorage «tes.tema») para que la página no parpadee al abrirse.
 * 2. La barra del navegador en el móvil (theme-color) sigue el tema elegido, no solo el del sistema.
 * 3. Si se cambia el tema en otra pestaña, esta también cambia.
 * Los colores light-dark() de la hoja de estilos los resuelve la compilación para los navegadores que no los entienden. */
(function () {
  var d = document.documentElement, CLAVE = 'tes.tema';
  try { var t = localStorage.getItem(CLAVE); if (t === 'light' || t === 'dark') d.setAttribute('data-theme', t); } catch (e) { }
  var mq = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : { matches: false };
  function oscuro() { var t = d.getAttribute('data-theme'); return t ? t === 'dark' : !!mq.matches; }
  var metas = [].slice.call(document.querySelectorAll('meta[name="theme-color"]')).map(function (m) { return { el: m, media: m.getAttribute('media'), color: m.getAttribute('content') }; });
  function colorMeta(osc) { for (var i = 0; i < metas.length; i++) if (metas[i].media && (metas[i].media.indexOf('dark') !== -1) === osc) return metas[i].color; return null; }
  function aplicar() {
    var elegido = d.getAttribute('data-theme'), c = colorMeta(oscuro());
    metas.forEach(function (m) {
      if (elegido && c) { m.el.removeAttribute('media'); m.el.setAttribute('content', c); }
      else { if (m.media) m.el.setAttribute('media', m.media); m.el.setAttribute('content', m.color); }
    });
  }
  aplicar();
  if (window.MutationObserver) new MutationObserver(aplicar).observe(d, { attributes: true, attributeFilter: ['data-theme'] });
  if (mq.addEventListener) mq.addEventListener('change', aplicar); else if (mq.addListener) mq.addListener(aplicar);
  window.addEventListener('storage', function (e) {
    if (e.key !== CLAVE) return;
    if (e.newValue === 'light' || e.newValue === 'dark') d.setAttribute('data-theme', e.newValue); else d.removeAttribute('data-theme');
  });
})();
