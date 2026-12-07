/* ==========================================================================
   ui/panel.js — el menú grande (desde antes-menu), en todas las páginas.
   Abrir, cerrar y Escape ya los llevan js/home.js, js/fondo/fondo.js o
   js/ui/menu.js (la clase is-abierta de .cabecera). Aquí, lo de alrededor:
   · el velo que apaga la página (pulsarlo cierra) y las dos hojas que abren paso al panel;
   · el 3D de la página, parado mientras está abierto (gsap.ticker): toda la gráfica, para el menú;
   · el resto de la página, inerte y sin scroll mientras está abierto;
   · las ondas del fondo del panel, que siguen un poco al ratón.
   Estilos: css/base.css (Cabecera)
   ========================================================================== */
(function () {
  var cab = document.querySelector('.cabecera'), btn = cab && cab.querySelector('.cabecera__abrir'), nav = cab && cab.querySelector('.cabecera__nav');
  if (!btn || !nav) return;
  var velo = document.createElement('div'), abierto = false, inertes = [];
  velo.className = 'menu-velo';
  velo.setAttribute('aria-hidden', 'true');
  cab.parentNode.insertBefore(velo, cab);
  var cerrar = function () { if (abierto) btn.click(); };
  velo.addEventListener('click', cerrar);
  [0, 1].forEach(function () { var h = document.createElement('div'); h.className = 'menu-hoja'; cab.insertBefore(h, nav); });

  function poner(on) {
    if (on === abierto) return;
    abierto = on;
    velo.classList.toggle('is-on', on);
    btn.setAttribute('aria-label', on ? 'Cerrar el menú' : 'Abrir el menú');
    var l = window.EV && window.EV.home && window.EV.home.lenis;
    if (l) l[on ? 'stop' : 'start']();
    if (window.gsap) gsap.ticker[on ? 'sleep' : 'wake']();
    if (on) {
      inertes = [].filter.call(document.body.children, function (n) { return n !== cab && n !== velo && !n.inert && !/^(SCRIPT|STYLE)$/.test(n.nodeName); });
      inertes.forEach(function (n) { n.inert = true; });
    } else { inertes.forEach(function (n) { n.inert = false; }); inertes = []; }
  }
  new MutationObserver(function () { poner(cab.classList.contains('is-abierta')); }).observe(cab, { attributes: true, attributeFilter: ['class'] });
  btn.setAttribute('aria-label', 'Abrir el menú');

  // sin scroll por debajo (antes que nadie: la sala del laboratorio también escucha la rueda)
  ['wheel', 'touchmove'].forEach(function (t) {
    window.addEventListener(t, function (e) {
      if (!abierto) return;
      if (nav.contains(e.target) && nav.scrollHeight > nav.clientHeight + 1) { e.stopImmediatePropagation(); return; }   // pantallas muy bajas: el panel sí se desplaza
      if (e.cancelable) e.preventDefault();
      e.stopImmediatePropagation();
    }, { passive: false, capture: true });
  });
  nav.addEventListener('click', function (e) { if (e.target.closest('a[aria-current="page"]')) { e.preventDefault(); cerrar(); } });
  nav.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    nav.style.setProperty('--px', (e.clientX / window.innerWidth - .5).toFixed(3));
    nav.style.setProperty('--py', (e.clientY / window.innerHeight - .5).toFixed(3));
  }, { passive: true });
  // al volver atrás, la página puede llegar con el menú abierto
  window.addEventListener('pageshow', function (e) { if (e.persisted) cerrar(); });
})();
