/* ==========================================================================
   paginas/gris.js — lo común de las páginas grises (planes.html y contacto.html).
   · La cabecera: clara (is-clara, logo en tinta) sobre el gris y oscura cuando
     el pie (negro) llega a la línea del logo. El menú móvil y is-scroll los
     pone js/ui/menu.js.
   · Contacto: "Plan elegido: …" encima del formulario SOLO si se llega con
     ?plan=fundamento|inmersion|impacto (js/contacto/form.js ya ha marcado el
     campo oculto). La × lo quita: vacía el campo, limpia la URL y oculta la línea.
   · Contacto: con ?empresa=…&sector=… (el botón «Quiero la mía» de «Tu web» en el
     Laboratorio) rellena el nombre de la empresa y deja el sector en el mensaje, si
     están vacíos. Solo lo que el visitante escribió allí; no se envía nada solo.
   ========================================================================== */
(function () {
  var EV = (window.EV = window.EV || {});
  var cab = document.querySelector('.cabecera'), pie = document.querySelector('.pie');

  /* ---------- la cabecera sobre el gris o sobre el pie ---------- */
  if (cab && pie) {
    var clara = null, linea = 32;
    var mira = function () {
      var c = pie.getBoundingClientRect().top > linea;
      if (c !== clara) { clara = c; cab.classList.toggle('is-clara', c); }
    };
    var medir = function () { var r = cab.getBoundingClientRect(); linea = r.top + r.height / 2; mira(); };
    addEventListener('scroll', mira, { passive: true });
    addEventListener('resize', medir);
    medir();
  }

  /* ---------- lo que el visitante escribió en «Tu web» (contacto.html) ---------- */
  var fq = new URLSearchParams(location.search), fe = document.getElementById('f-empresa'), fm = document.getElementById('f-mensaje');
  if (fe && !fe.value && fq.get('empresa')) fe.value = fq.get('empresa').slice(0, 60);
  if (fm && !fm.value && fq.get('sector')) fm.value = 'Sector: ' + fq.get('sector').slice(0, 30) + '. Vengo del boceto de «Tu web» del Laboratorio.';

  /* ---------- el plan elegido (contacto.html) ---------- */
  var linea2 = document.querySelector('[data-plan-elegido]'), form = document.querySelector('[data-form]');
  if (!linea2 || !form || !form.elements.plan) return;
  var NOMBRES = { fundamento: 'Fundamento', inmersion: 'Inmersión', impacto: 'Impacto' };
  var q = location.search.match(/[?&]plan=([a-z-]+)/), id = q && q[1];
  if (!id || !NOMBRES[id] || form.elements.plan.value !== id) return;
  linea2.querySelector('[data-plan-nombre]').textContent = NOMBRES[id];
  linea2.hidden = false;
  linea2.querySelector('button').addEventListener('click', function () {
    form.elements.plan.value = '';
    linea2.hidden = true;
    if (history.replaceState) {
      var s = location.search.replace(/([?&])plan=[a-z-]+&?/, '$1').replace(/[?&]$/, '');
      history.replaceState(history.state, '', location.pathname + s + location.hash);
    }
    var primero = form.elements.nombre;
    if (primero) primero.focus();
  });
  EV.planElegido = function () { return form.elements.plan.value; };
})();
