/* ==========================================================================
   proceso.js — #proceso, "Cuatro semanas" (desde antes-foco). Script clásico,
   después de js/recorrido.js. Estilos: css/cuerpo.css
   28 días = 28 piezas en un canvas 2D. El scroll las lleva de un estado a otro:
     0 calendario (7 × 4) → 1 voz → 2 boceto (solo contorno) → 3 web (rellena,
     pieza a pieza) → 4 una sola pastilla con la dirección de la web.
   Cada pieza: [x, y, ancho, alto, radio] en una caja de 100 × 88, color y relleno.
   Solo pinta con el lienzo en pantalla. Movimiento reducido o versión fija: los
   cuatro textos seguidos, sin lienzo (css).
   ========================================================================== */
(function () {
  var sec = document.getElementById('proceso'), EV = window.EV || {};
  if (!sec || EV.mode !== 'cine' || !window.gsap) return;
  sec.classList.add('pr-viva');
  var pista = sec.querySelector('.pr-pista'), caja = sec.querySelector('.pr-lienzo'), cv = caja.querySelector('canvas'), g = cv.getContext('2d');
  var url = caja.querySelector('.pr-url'), dia = sec.querySelector('.pr-dia b');
  var pasos = [].slice.call(sec.querySelectorAll('.pr-pasos li')), bots = [].slice.call(sec.querySelectorAll('.pr-semanas button'));
  var cl = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var io = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var scrollY = function () { var l = EV.home && EV.home.lenis; return l ? l.scroll : window.scrollY; };
  var N = 28, AN = 100, AL = 88, T = [18, 19, 23], OR = [255, 122, 34], GR = [214, 211, 203], CL = [240, 238, 233];

  // la web: cada pieza con su color definitivo
  var WEB = [
    [4, 4, 9, 4, 2, T], [64, 4, 9, 4, 2, GR], [75.5, 4, 9, 4, 2, GR], [87, 4, 9, 4, 2, GR],
    [4, 16, 17, 7, 2.2, T], [23, 16, 22, 7, 2.2, T], [4, 25.5, 26, 7, 2.2, T], [32, 25.5, 13, 7, 2.2, T], [4, 35, 13, 7, 2.2, T], [19, 35, 19, 7, 2.2, T],
    [4, 46, 37, 2.4, 1.2, GR], [4, 50.5, 33, 2.4, 1.2, GR], [4, 55, 0, 2.4, 1.2, GR], [4, 56, 18, 7, 3.5, OR],
    [52, 14, 44, 49, 5, OR], [68, 25, 24, 24, 12, [255, 190, 140]], [56, 53, 17, 6, 3, [255, 255, 255]],
    [4, 68, 29.3, 17, 4, CL], [35.3, 68, 29.4, 17, 4, CL], [66.7, 68, 29.3, 17, 4, CL],
    [7.5, 72, 5, 5, 2.5, OR], [38.8, 72, 5, 5, 2.5, T], [70.2, 72, 5, 5, 2.5, OR],
    [15, 73.3, 14, 2.4, 1.2, GR], [46.3, 73.3, 14, 2.4, 1.2, GR], [77.7, 73.3, 14, 2.4, 1.2, GR],
    [7.5, 79.5, 18, 2, 1, GR], [38.8, 79.5, 18, 2, 1, GR]
  ];
  WEB[12] = [70.2, 79.5, 18, 2, 1, GR];
  // la 12 es una línea de la tercera card de abajo: se pinta la última, encima de ella
  var orden = WEB.map(function (_, i) { return i; }).filter(function (i) { return i !== 12; }).concat(12);

  function estado(e, i, t) {
    var w;
    if (e === 0) { var c = i % 7, f = (i / 7) | 0; return { r: [11 + c * 11.6, 18 + f * 14, 8.4, 8.4, 4.2], c: T, f: 1 }; }
    if (e === 1) {
      var env = Math.sin(Math.PI * (i + .5) / N), a = .5 + .5 * Math.sin(t * 2.6 + i * .95) * Math.cos(t * 1.1 + i * .37);
      w = 4 + 46 * env * (.18 + .82 * a);
      return { r: [4 + i * 3.32, 44 - w / 2, 2, w, 1], c: T, f: 1 };
    }
    w = WEB[i];
    if (e === 2) return { r: w, c: T, f: 0 };
    if (e === 3) return { r: w, c: w[5], f: 1 };
    return { r: [6, 32, 88, 24, 12], c: OR, f: 1 };
  }

  var M = { top: 0, largo: 1, w: 0, h: 0, e: 1, ox: 0, oy: 0 };
  function medir() {
    var y = 0, n = pista; while (n) { y += n.offsetTop; n = n.offsetParent; }
    M.top = y; M.largo = Math.max(1, pista.offsetHeight - window.innerHeight);
    var w = caja.clientWidth, h = caja.clientHeight, d = Math.min(window.devicePixelRatio || 1, 2);
    if (w !== M.w || h !== M.h || d !== M.d) { M.w = w; M.h = h; M.d = d; cv.width = w * d; cv.height = h * d; }
    M.e = Math.min(w * .84 / AN, h * .84 / AL);
    M.ox = (w - AN * M.e) / 2; M.oy = (h - AL * M.e) / 2;
    url.style.fontSize = (M.e * 9.6).toFixed(1) + 'px';
  }

  function mezcla(a, b, k) { return a + (b - a) * k; }
  function redondo(x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function pintar(p, t) {
    // p: 0–1 de toda la pista; entre cambio y cambio, un descanso
    // calendario → voz (.02–.13) · voz → boceto (.25–.4) · boceto → web (.5–.68) · web → dirección (.78–.92)
    var tr = [[.02, .13], [.25, .4], [.5, .68], [.78, .92]];
    g.setTransform(M.d, 0, 0, M.d, 0, 0);
    g.clearRect(0, 0, M.w, M.h);
    for (var j = 0; j < N; j++) {
      var i = orden[j], e = 0, k = 0, q;
      for (q = 0; q < 4; q++) if (p > tr[q][0]) { e = q; k = cl((p - tr[q][0]) / (tr[q][1] - tr[q][0])); }
      // cada pieza sale un poco después que la anterior
      k = io(cl(k * 1.6 - (e === 3 ? (N - i) : i) / N * .6));
      var A = estado(e, i, t), B = estado(e + 1, i, t), r = [0, 1, 2, 3, 4].map(function (n) { return mezcla(A.r[n], B.r[n], k); });
      // al cambiar de sitio, un arco suave; al rellenarse, un pequeño salto
      var arco = Math.sin(Math.PI * k) * (e === 2 ? -1.6 : (i % 2 ? 5 : -5));
      var f = mezcla(A.f, B.f, e === 1 ? cl(k * 2.2) : k), c = [0, 1, 2].map(function (n) { return Math.round(mezcla(A.c[n], B.c[n], e === 2 ? cl(k * 1.4) : e === 3 ? cl(k * 6) : k)); });
      redondo(M.ox + r[0] * M.e, M.oy + (r[1] + arco) * M.e, r[2] * M.e, r[3] * M.e, r[4] * M.e);
      if (f > .01) { g.fillStyle = 'rgba(' + c + ',' + f.toFixed(3) + ')'; g.fill(); }
      if (f < .99) { g.strokeStyle = 'rgba(' + T + ',' + ((1 - f) * .75).toFixed(3) + ')'; g.lineWidth = 1.5; g.stroke(); }
    }
    var u = cl((p - .88) / .06);
    url.style.opacity = u.toFixed(3);
    url.style.transform = 'translate(-50%,-50%) scale(' + (.94 + .06 * u).toFixed(3) + ')';
  }

  var LIM = [0, .25, .5, .78], ve = false, activo = 0, dAnt = 1, pS = null;
  new IntersectionObserver(function (es) { ve = es[0].isIntersecting; if (ve) medir(); }, { rootMargin: '10% 0px' }).observe(caja);
  function paso(t, dms) {
    if (!ve || document.hidden) return;
    var p = cl((scrollY() - M.top) / M.largo);
    pS = pS === null ? p : pS + (p - pS) * (1 - Math.exp(-Math.min(.05, (dms || 16) / 1000) * 10));
    pintar(pS, t);
    var a = 0; LIM.forEach(function (l, k) { if (pS >= l + (k ? .05 : 0)) a = k; });
    if (a !== activo) { pasos.forEach(function (li, k) { li.classList.toggle('is-activo', k === a); li.classList.toggle('is-pasado', k < a); }); activo = a; }
    bots.forEach(function (b, k) {
      var ini = LIM[k], fin = k < 3 ? LIM[k + 1] : .95, v = cl((pS - ini) / (fin - ini)).toFixed(3);
      if (b._v !== v) { b._v = v; b.style.setProperty('--v', v); b.setAttribute('aria-current', k === a ? 'step' : 'false'); }
    });
    // el día: 7 por semana, con los mismos límites
    var fA = a < 3 ? LIM[a + 1] + .05 : .95, iA = LIM[a] + (a ? .05 : 0), d = a * 7 + 1 + Math.min(6, Math.floor(cl((pS - iA) / (fA - iA)) * 7));
    if (d !== dAnt) { dAnt = d; dia.textContent = d; }
  }
  bots.forEach(function (b, k) {
    b.addEventListener('click', function () {
      medir();
      var y = M.top + M.largo * [.17, .44, .72, .96][k], l = EV.home && EV.home.lenis;
      if (l) l.scrollTo(y, { duration: 1.4 }); else window.scrollTo(0, y);
    });
  });
  medir();
  addEventListener('resize', medir);
  if (window.ResizeObserver) new ResizeObserver(medir).observe(document.body);
  gsap.ticker.add(paso);
})();
