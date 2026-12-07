/* ==========================================================================
   cuerpo.js — #trabajo, #hacemos, #proceso y #preguntas (desde
   backup-pre-trabajo). Script clásico, después de js/recorrido.js. Estilos: css/cuerpo.css
   · Titulares [data-escribe]: las franjas de letras de #lateral
     (EV.recorrido.Bloque), ligadas al scroll.
   · La pila de #trabajo: sticky en CSS; aquí, la card tapada encoge y se apaga.
   · LOU's: el nombre en franjas que se abren con el ratón (en táctil, con el
     scroll). Coche: la luz sigue al ratón (en táctil, al scroll).
   · #hacemos: la fila activa (ratón, o la que pasa por el centro) y su muestra.
   · #proceso está en js/proceso.js.
   · Posiciones cacheadas y un solo callback en gsap.ticker, que no escribe nada
     con la página quieta. Movimiento reducido o versión fija: todo a la vista.
   ========================================================================== */
(function () {
  var tr = document.getElementById('trabajo'), ha = document.getElementById('hacemos'), pr = document.getElementById('proceso');
  if (!tr || !ha || !pr) return;
  var EV = (window.EV = window.EV || {}), R = EV.recorrido || null;
  var quieto = EV.mode !== 'cine' || !R || !window.gsap;
  var $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };
  var cl = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var scrollY = function () { var l = EV.home && EV.home.lenis; return l ? l.scroll : window.scrollY; };
  var arriba = function (el) { var y = 0, n = el; while (n) { y += n.offsetTop; n = n.offsetParent; } return y; };
  var ancho = window.matchMedia('(min-width: 861px)');

  /* ---------- piezas repetidas que pone el JS (decorativas) ---------- */
  var i;
  $$('.ha-ver--codigo pre, .ha-ver--soft, .ha-ver--marcas').forEach(function (c) { [].forEach.call(c.children, function (h, k) { h.style.setProperty('--i', k); }); });

  /* ---------- #hacemos: una fila activa ---------- */
  var filas = $$('.ha-fila', ha), activa = 0, raton = false;
  function video(f, on) {
    var v = f.querySelector('video');
    if (!v || quieto) return;
    if (on) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
  }
  function activar(k) {
    if (k === activa) return;
    filas.forEach(function (f, j) {
      f.classList.toggle('is-previa', j === activa);
      f.classList.toggle('is-activa', j === k);
      f.classList.toggle('is-corre', j === k);
      video(f, j === k && cerca);
    });
    activa = k;
    moverPastilla();
  }
  filas.forEach(function (f, k) {
    f.querySelector('.ha-txt').addEventListener('pointerenter', function (e) {
      if (e.pointerType === 'touch' || !ancho.matches) return;
      raton = true; activar(k);
    });
  });
  ha.querySelector('.ha-lista').addEventListener('pointerleave', function () { raton = false; });

  var pastilla = ha.querySelector('.ha-pastilla');
  function moverPastilla() {
    var f = filas[activa];
    pastilla.style.transform = 'translate3d(0,' + f.offsetTop + 'px,0)';
    pastilla.style.height = f.offsetHeight + 'px';
  }
  moverPastilla();
  addEventListener('resize', moverPastilla);
  if (document.fonts) document.fonts.ready.then(moverPastilla);

  if (quieto) return;

  document.documentElement.classList.add('cu-viva');

  /* ---------- lo que arranca al verse ---------- */
  var cerca = false;
  new IntersectionObserver(function (es) {
    cerca = es[0].isIntersecting;
    if (ancho.matches) { filas[activa].classList.toggle('is-corre', cerca); video(filas[activa], cerca); }
  }, { rootMargin: '-20% 0px' }).observe(ha.querySelector('.ha-lista'));
  var obsFila = new IntersectionObserver(function (es) {
    if (ancho.matches) return;
    es.forEach(function (e) { var f = e.target.parentNode; if (e.isIntersecting) f.classList.add('is-corre'); video(f, e.isIntersecting); });
  }, { threshold: .4 });
  filas.forEach(function (f) { obsFila.observe(f.querySelector('.ha-ver')); });

  /* ---------- los anillos de Disco: de 0 a su valor, una vez ---------- */
  var anillos = $$('.pq-psi__g', tr).map(function (li) { return { b: li.querySelector('b'), a: li.querySelector('.pq-psi__arco'), v: +li.dataset.v }; });
  var PER = 339.292;
  new IntersectionObserver(function (es, o) {
    if (!es[0].isIntersecting) return;
    o.disconnect();
    anillos.forEach(function (d, k) {
      var s = { v: 0 };
      gsap.to(s, { v: d.v, duration: 1.2, delay: k * .12, ease: 'power3.out', onUpdate: function () { d.b.textContent = Math.round(s.v); d.a.style.strokeDashoffset = (PER * (1 - s.v / 100)).toFixed(2) + 'px'; } });
    });
  }, { threshold: .9 }).observe(tr.querySelector('.pq-psi'));

  /* ---------- LOU's en franjas ---------- */
  var cajaL = tr.querySelector('[data-franjas]'), base = cajaL.querySelector('.tr-franjas'), NF = 13, franjas = [];
  var REPOSO = { 2: 18, 3: -12, 7: -20, 8: 10, 11: 22 };      // quieto, el nombre ya se ve cortado (px)
  for (i = 0; i < NF; i++) {
    var f = document.createElement('div');
    f.className = 'tr-franja';
    f.style.clipPath = 'inset(' + (i * 100 / NF).toFixed(3) + '% -50% ' + (100 - (i + 1) * 100 / NF - .06).toFixed(3) + '% -50%)';
    f.appendChild(base.cloneNode(true));
    cajaL.appendChild(f);
    franjas.push({ el: f, x: 0, v: 0, u: null });
  }
  base.remove();
  var mL = { on: false, y: .5, x: 0 };
  cajaL.parentNode.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    var r = cajaL.getBoundingClientRect();
    mL.on = true; mL.y = (e.clientY - r.top) / r.height; mL.x = ((e.clientX - r.left) / r.width - .5) * 2;
  }, { passive: true });
  cajaL.parentNode.addEventListener('pointerleave', function () { mL.on = false; });

  /* ---------- la luz del coche ---------- */
  var cajaC = tr.querySelector('[data-luz]'), luz = document.getElementById('cocheLuz'), L = { x: 330, t: 330, u: null, on: false };
  cajaC.parentNode.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    var r = cajaC.getBoundingClientRect();
    L.on = true; L.t = (e.clientX - r.left) / r.width * 1000;
  }, { passive: true });
  cajaC.parentNode.addEventListener('pointerleave', function () { L.on = false; });

  /* ---------- titulares ---------- */
  var tits = $$('[data-escribe]').map(function (el) { return { el: el, b: null, top: 0 }; });

  /* ---------- medidas ---------- */
  var cards = $$('.tr-card', tr), pila = tr.querySelector('.tr-pila');
  var M = {}, ultima = null, montado = false;
  function medir() {
    M.vh = window.innerHeight;
    M.alto = cards[0].offsetHeight;
    M.paso = M.alto + (parseFloat(getComputedStyle(pila).rowGap) || 0);
    M.pila = arriba(pila);
    M.tope = parseFloat(getComputedStyle(cards[0]).top) || 0;
    M.filas = filas.map(function (f) { return arriba(f) + f.offsetHeight / 2; });
    tits.forEach(function (t) { t.top = arriba(t.el); if (t.b) t.b.ordenar(); });
    ultima = null;
  }
  function montar() {
    if (montado) return;
    montado = true;
    tits.forEach(function (t) { t.b = new R.Bloque({ el: t.el, W: 6 }); t.b.partir(); });
    medir();
  }

  function paso(t, dms) {
    if (document.hidden) return;
    var y = scrollY(), vh = M.vh, dt = Math.min(.05, (dms || 16.7) / 1000), k;
    var pos = (y + M.tope - M.pila) / M.paso;          // qué card está arriba del todo (0, 1, 2, 3)

    // LOU's y el coche, solo con su card a la vista
    if (pos > 1 && pos < 3.2) {
      var d = pos - 2;
      franjas.forEach(function (s, j) {
        var c = (j + .5) / NF, cercaR = mL.on ? Math.exp(-Math.pow((c - mL.y) / .13, 2)) : 0;
        var meta = cercaR * (mL.x >= 0 ? 1 : -1) * (40 + 70 * Math.abs(mL.x)) + ((REPOSO[j] || 0) + Math.sin(j * 1.9) * Math.min(1, Math.abs(d)) * 130) * (ancho.matches ? 1 : .4);
        s.v += ((meta - s.x) * 130 - s.v * 15) * dt; s.x += s.v * dt;
        var v = Math.abs(s.x) < .05 && Math.abs(s.v) < .05 ? '0' : s.x.toFixed(1);
        if (v !== s.u) { s.u = v; s.el.style.transform = 'translate3d(' + v + 'px,0,0)'; }
      });
    }
    if (pos > 2 && pos < 5) {
      if (!L.on) L.t = 120 + cl((pos - 2.2) / 1.3) * 620;
      L.x += (L.t - L.x) * (1 - Math.exp(-dt * 6));
      var lx = L.x.toFixed(0);
      if (lx !== L.u) { L.u = lx; luz.setAttribute('cx', lx); }
    }

    if (y === ultima) return;
    ultima = y;
    cards.forEach(function (c, j) {
      if (j === cards.length - 1) return;
      k = cl(pos - j);
      var v = k.toFixed(3);
      if (c._k === v) return;
      c._k = v;
      c.style.transform = k ? 'scale(' + (1 - k * .06).toFixed(4) + ')' : '';
      c.style.setProperty('--tapa', (k * .6).toFixed(3));
    });
    tits.forEach(function (T) {
      if (!T.b) return;
      T.b.escribir(cl((vh * .92 - (T.top - y)) / (vh * .46)));
    });
    if (!raton && ancho.matches) {
      var mejor = 0, dist = 1e9;
      M.filas.forEach(function (c, j) { var e = Math.abs(c - y - vh * .5); if (e < dist) { dist = e; mejor = j; } });
      activar(mejor);
    }
  }

  medir();
  addEventListener('resize', medir);
  if (window.ResizeObserver) new ResizeObserver(medir).observe(document.body);
  if (document.fonts) document.fonts.ready.then(medir);
  gsap.ticker.add(paso);
  var cuando = window.requestIdleCallback || function (fn) { return setTimeout(fn, 300); };
  if (location.hash) montar();
  else addEventListener('load', function () { cuando(montar, { timeout: 2500 }); }, { once: true });
  addEventListener('scroll', montar, { once: true, passive: true });
})();
