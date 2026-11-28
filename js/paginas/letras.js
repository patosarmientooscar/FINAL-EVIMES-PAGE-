/* ==========================================================================
   paginas/letras.js — títulos que se escriben letra a letra al llegar a la
   pantalla, con las tres franjas de #lateral (EV.recorrido.Bloque, js/recorrido.js:
   el mismo código, no una copia). Al ritmo del tiempo, no del scroll. Lo usan
   planes.html y contacto.html (páginas grises verticales, desde antes-planes-contacto).
   · [data-letras]: el bloque. data-letras-w = letras a la vez (6) ·
     data-letras-retraso = segundos de espera al entrar (0).
   · [data-entra]: el contenedor recibe .is-dentro cuando entra su título (la
     línea fina de cada plan cruza con eso, en CSS).
   · Una sola vez por título. Las letras se reordenan si cambia el ancho.
   · Un solo bucle (gsap.ticker; sin GSAP, requestAnimationFrame) y solo
     mientras se escribe algo.
   · Movimiento reducido o versión fija (EV.mode !== 'cine'): todo visible y quieto.
   ========================================================================== */
(function () {
  var EV = (window.EV = window.EV || {});
  var raiz = document.documentElement;
  var els = [].slice.call(document.querySelectorAll('[data-letras]'));
  if (!els.length) return;
  var R = EV.recorrido;
  if (EV.mode !== 'cine' || !R || !R.Bloque || !('IntersectionObserver' in window)) {
    els.forEach(function (el) { el.classList.add('is-montada'); });
    [].forEach.call(document.querySelectorAll('[data-entra]'), function (n) { n.classList.add('is-dentro'); });
    return;
  }
  raiz.classList.add('letras-vivas');

  var activos = [], corriendo = false;
  function paso() {
    var ahora = performance.now();
    for (var i = activos.length - 1; i >= 0; i--) {
      var a = activos[i], p = Math.min(1, Math.max(0, (ahora - a.t0) / a.dura));
      a.b.escribir(p);
      a.el.__p = p;
      if (p >= 1) activos.splice(i, 1);
    }
    if (!activos.length) parar();
  }
  function arrancar() {
    if (corriendo) return;
    corriendo = true;
    if (window.gsap) gsap.ticker.add(paso);
    else (function f() { if (!corriendo) return; paso(); requestAnimationFrame(f); })();
  }
  function parar() { corriendo = false; if (window.gsap) gsap.ticker.remove(paso); }

  function empezar(el) {
    var b = el.__b;
    if (!b || el.__ya) return;
    el.__ya = true;
    var caja = el.closest('[data-entra]');
    if (caja) caja.classList.add('is-dentro');
    var N = b.orden.length, retraso = parseFloat(el.getAttribute('data-letras-retraso')) || 0;
    activos.push({ el: el, b: b, t0: performance.now() + retraso * 1000, dura: Math.min(1400, 450 + N * 28) });
    arrancar();
  }

  function ordenar() {
    els.forEach(function (el) {
      var b = el.__b;
      if (!b) return;
      b.ordenar();
      b.escribir(el.__p || 0);
    });
  }

  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); empezar(e.target); } });
  }, { rootMargin: '0px 0px -12% 0px' });

  els.forEach(function (el) {
    var b = new R.Bloque({ el: el, W: parseFloat(el.getAttribute('data-letras-w')) || 6 });
    b.partir();
    b.escribir(0);
    el.__b = b;
    el.__p = 0;
    el.classList.add('is-montada');
  });
  ordenar();
  els.forEach(function (el) { io.observe(el); });

  var ancho = innerWidth, t = 0;
  addEventListener('resize', function () { if (innerWidth === ancho) return; ancho = innerWidth; clearTimeout(t); t = setTimeout(ordenar, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ordenar);
})();
