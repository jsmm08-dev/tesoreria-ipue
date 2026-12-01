/* Tema día / noche — Tesorería IPUE
 * Va en <head>, justo después de la hoja de estilos, y se encarga de que el cambio de tema funcione siempre:
 * 1. Navegadores sin light-dark() (Safari anterior a 17.5, Chrome anterior a 123, Firefox anterior a 120):
 *    reescribe la hoja con los colores del tema que toca y la vuelve a escribir al cambiar de tema.
 * 2. La barra del navegador en el móvil (theme-color) sigue el tema elegido, no solo el del sistema.
 * 3. Si se cambia el tema en otra pestaña, esta también cambia.
 * El tema elegido se guarda en localStorage con la clave de data-clave-tema del <html> («tes.tema» por defecto). */
(function () {
  var d = document.documentElement, CLAVE = d.getAttribute('data-clave-tema') || 'tes.tema';
  var mq = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : { matches: false };
  function oscuro() { var t = d.getAttribute('data-theme'); return t ? t === 'dark' : !!mq.matches; }

  var sinLD = !(window.CSS && CSS.supports && CSS.supports('color', 'light-dark(#000, #fff)'));
  var hojas = [];
  // Sustituye cada light-dark(a, b) por a o por b, respetando los paréntesis de rgba(), var(), etc.
  function resolver(css, osc) {
    var out = '', i = 0, k;
    while ((k = css.indexOf('light-dark(', i)) !== -1) {
      out += css.slice(i, k);
      var j = k + 11, prof = 0, coma = -1;
      for (; j < css.length; j++) {
        var c = css.charAt(j);
        if (c === '(') prof++;
        else if (c === ')') { if (!prof) break; prof--; }
        else if (c === ',' && !prof && coma < 0) coma = j;
      }
      if (coma < 0) { out += css.slice(k, j + 1); i = j + 1; continue; }
      out += resolver((osc ? css.slice(coma + 1, j) : css.slice(k + 11, coma)).trim(), osc);
      i = j + 1;
    }
    return out + css.slice(i);
  }
  if (sinLD) {
    var st = document.getElementsByTagName('style');
    for (var n = 0; n < st.length; n++) if (st[n].textContent.indexOf('light-dark(') !== -1) hojas.push({ el: st[n], orig: st[n].textContent });
  }

  var metas = [].slice.call(document.querySelectorAll('meta[name="theme-color"]')).map(function (m) { return { el: m, media: m.getAttribute('media'), color: m.getAttribute('content') }; });
  function colorMeta(osc) { for (var i = 0; i < metas.length; i++) if (metas[i].media && (metas[i].media.indexOf('dark') !== -1) === osc) return metas[i].color; return null; }

  var ultimo = null;
  function aplicar() {
    var osc = oscuro(), elegido = d.getAttribute('data-theme');
    if (sinLD && ultimo !== osc) for (var i = 0; i < hojas.length; i++) hojas[i].el.textContent = resolver(hojas[i].orig, osc);
    ultimo = osc;
    var c = colorMeta(osc);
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
