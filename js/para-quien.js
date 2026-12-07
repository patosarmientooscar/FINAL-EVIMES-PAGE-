/* ==========================================================================
   para-quien.js — #para-quien, "Con quién trabajamos y nuestro trabajo"
   (desde backup-pre-para-quien; prototipo aprobado Downloads/evimes-para-quien).
   Script clásico, después de js/recorrido.js.
   · LA FRASE ES EL INTERRUPTOR (desde antes-para-quien-v2, el único): los dos
     públicos son <button aria-pressed>; clic o flechas izquierda/derecha. Por
     defecto, agencias. El activo, en tinta con su subrayado naranja; el otro,
     en gris (css/para-quien.css). Sin nota "Toca aquí" ni pestañas.
   · Los dos públicos están en el HTML (el que no toca, con hidden, maquetado
     encima y fuera del flujo: css/para-quien.css): cambiar no mueve el scroll.
     Se iguala el alto de sus dos columnas, para que las ventanas empiecen a la
     misma altura; al cambiar, Lenis se entera del alto nuevo.
   · Animaciones, una cada vez y ligadas al scroll (ninguna en bucle):
       textos   el problema, lo que hacemos (W 10) y el cierre (W 6): las tres
                franjas de #lateral (EV.recorrido.Bloque, el mismo código), en
                orden de lectura, a medida que suben desde abajo de la pantalla.
                Mientras baja la persiana, al ritmo de lo que descubre.
       ventana  una línea de 1 px cruza y se abre en la ventana negra (clip-path
                en dos fases, suavizado); el dispositivo sube 30 px a su sitio.
       anillos  cuando la ventana termina de abrirse, cada arco se rellena de 0 a
                su valor real (1,1 s, ease-out) mientras su número cuenta; uno
                tras otro (120 ms). Solo la primera vez.
   · Al cambiar de público (desde antes-para-quien-v2): el contenido se desliza
     de lado (guiño a #lateral). El actual sale hacia un lado con un fundido
     (.4 s) y el nuevo entra desde el otro (.8 s, ease-out): hacia "negocios
     locales" (la palabra de la derecha) sale a la izquierda; al volver, al
     revés. .pq-auds mide lo del más alto de los dos: cambiar no mueve el
     scroll ni la altura. Movimiento reducido: cambio directo.
   · El relevo (desde backup-pre-para-quien-planes): cuando se suelta el panel
     de #lateral, su "¿PARA QUIÉN?" (EV.lateralRelevo) pasa a .pq-relevo, fijo a
     la pantalla en el mismo sitio, y al bajar se encoge (ligado al scroll, con
     suavizado) hasta el título discreto, que se queda arriba sobre una franja
     gris mientras dura la sección (la cabecera, clara: EV.cabeceraGris).
   · El cierre (.pq-fin, desde backup-pre-puente): el subrayado del CTA final se
     alarga hasta todo el ancho y el gris se cierra hacia esa línea; detrás,
     #trabajo en negro (la cabecera, oscura: EV.cabeceraOscura).
   · Posiciones cacheadas (sin lecturas de layout por fotograma); un callback
     en gsap.ticker que no calcula con la sección lejos ni quieta.
   · Movimiento reducido o versión fija: todo visible desde el principio.
   ========================================================================== */
(function () {
  var sec = document.querySelector('[data-pq]');
  if (!sec) return;
  var EV = (window.EV = window.EV || {});
  var R = EV.recorrido || null;
  var quieto = EV.mode !== 'cine' || !R;
  var cl = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var sale = function (t) { return 1 - Math.pow(1 - t, 3); };                                     // ease-out
  var io = R ? R.util.suaviza : function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };   // ease-in-out
  var escritor = R ? R.util.escritor : function (el, p) { return function (v) { el.style[p] = v; }; };
  var scrollY = function () { var l = EV.home && EV.home.lenis; return l ? l.scroll : window.scrollY; };
  var $$ = function (s, c) { return [].slice.call((c || sec).querySelectorAll(s)); };
  var arriba = function (el) { var y = 0, n = el; while (n) { y += n.offsetTop; n = n.offsetParent; } return y; };
  var C = 339.292;                                // el perímetro de los anillos (r 54)

  var botones = $$('.pq-aud'), frase = sec.querySelector('.pq-switch'), audsEl = sec.querySelector('.pq-auds');
  var aud = 'ag', cambio = null, siguiente = null;

  sec.classList.add('pq-viva');
  if (!quieto) sec.classList.add('pq-vivo');

  /* ---------- lo animable de cada público ---------- */
  var auds = {};
  $$('[data-aud]').forEach(function (p) {
    var win = p.querySelector('.pq-window');      // desde backup-pre-trabajo los casos viven en #trabajo: puede no haberla
    var A = auds[p.dataset.aud] = {
      panel: p, win: win, talk: p.querySelector('.pq-talk'), caso: p.querySelector('.pq-caso'), winTop: 0, winH: 0, fin: 0,
      bloques: [], anillos: [], o: 0, ot: 0, fase: -1, ve70: false, contado: false
    };
    if (quieto) return;
    A.bloques = $$('[data-type]', p).map(function (el) {
      var flecha = el.parentNode.querySelector('.pq-cta__arr svg');
      // el subrayado del CTA (::after, scaleX(var(--u))): se dibuja con la flecha; es el que se alarga en el cierre
      var cta = flecha && el.closest('.pq-cta'), u;
      var linea = cta && function (v) { if (v !== u) { u = v; cta.style.setProperty('--u', v); } };
      // start: dónde empieza (el arriba del bloque, en fracción de pantalla); todos terminan al 70 %
      return { el: el, start: parseFloat(el.dataset.start) || .98, top: 0, lleno: false, b: new R.Bloque({ el: el, W: parseFloat(el.dataset.type) || 8 }), flecha: flecha && escritor(flecha, 'opacity'), linea: linea };
    });
    A.clip = win && escritor(win, 'clipPath');
    A.anillos = $$('.pq-psi__g', p).map(function (li) {
      return { li: li, b: li.querySelector('b'), arco: li.querySelector('.pq-psi__arco'), v: 0 };
    });
  });
  // los anillos se disparan con la ventana visible al 70 % (IntersectionObserver), no por la posición del scroll
  if (!quieto && window.IntersectionObserver) {
    var vista = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        Object.keys(auds).forEach(function (k) { if (auds[k].win === e.target) auds[k].ve70 = e.intersectionRatio >= .69; });
      });
      sucio = true;
    }, { threshold: [0, .7] });
    Object.keys(auds).forEach(function (k) { if (auds[k].win) vista.observe(auds[k].win); });
  } else Object.keys(auds).forEach(function (k) { auds[k].ve70 = true; });
  // el orden de dentro de la ventana, de vuelta al principio (cerrada del todo, o al cambiar de caso)
  function reiniciar(A) {
    if (!A.win || A.fase < 0) return;
    A.fase = -1; A.t = 0;
    A.win.classList.remove('is-sube', 'is-info');
    if (A === (cuenta && cuenta.A)) cuenta = null;
    A.contado = false;
    A.anillos.forEach(function (d) { if (d.ponB) { d.ponB('0'); d.ponArco(C + 'px'); d.li.classList.add('is-contando'); } });
  }

  /* ---------- el interruptor: el contenido se desliza de lado ---------- */
  function aplicar(n) {
    aud = n;
    Object.keys(auds).forEach(function (k) { auds[k].panel.hidden = k !== n; });
    sec.dataset.active = n;
    if (EV.home && EV.home.lenis) EV.home.lenis.resize();
    sucio = true;
  }
  // el que sale, borrado del todo (sus letras a medio cruzar llevan visibility: visible) y su ventana, al principio
  function vaciar(A) {
    A.bloques.forEach(function (b) { b.b.escribir(0); b.lleno = false; if (b.flecha) b.flecha('0'); if (b.linea) b.linea('0'); });
    reiniciar(A);
  }
  function elegir(n, foco) {
    botones.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.for === n)); });
    if (foco) botones.filter(function (b) { return b.dataset.for === n; })[0].focus({ preventScroll: true });
    if (cambio) { siguiente = n; return; }                  // a media transición: cuando acabe
    if (n === aud) return;
    if (quieto || reduce) { if (listas) vaciar(auds[aud]); aplicar(n); return; }
    var dir = n === 'nl' ? 1 : -1, sal = auds[aud], ent = auds[n];
    cambio = { n: n };
    sal.panel.style.setProperty('--pq-dir', dir);
    sal.panel.classList.add('is-sale');
    setTimeout(function () {
      vaciar(sal);
      sal.panel.classList.remove('is-sale');
      ent.panel.style.setProperty('--pq-dir', dir);
      ent.panel.classList.add('is-entra');                 // fuera, al otro lado, sin transición
      ent.completar = true;                                // lo que ya tendría empezado entra escrito (no a medias)
      aplicar(n);
      void ent.panel.offsetWidth;                          // se coloca antes de entrar
      requestAnimationFrame(function () {
        ent.panel.classList.remove('is-entra');            // entra (.8 s)
        setTimeout(function () {
          cambio = null;
          var otro = siguiente; siguiente = null;
          if (otro && otro !== aud) elegir(otro);
          else botones.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.for === aud)); });
        }, 800);
      });
    }, 400);
  }
  botones.forEach(function (b) { b.addEventListener('click', function () { elegir(b.dataset.for); }); });
  frase.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    elegir((siguiente || (cambio && cambio.n) || aud) === 'ag' ? 'nl' : 'ag', true);
  });

  /* ---------- el relevo de "¿Para quién?" y el cierre del gris (desde backup-pre-puente) ----------
     El cierre (.pq-fin): un pin de una pantalla + 25vh (el subrayado) + 60vh (el cierre). Se engancha con el
     CTA final a media pantalla; desde ahí el contenido (.pq-auds, por encima del pin) se queda quieto
     (transform = lo que baja el scroll) y:
       1. el subrayado del CTA (que pasa a ser .pq-fin__l, en el mismo sitio y con el mismo grosor) se alarga
          hasta ocupar todo el ancho de la pantalla;
       2. el gris se cierra por arriba y por abajo hacia esa línea hasta 1 px (la línea de tinta se disuelve
          en él) y la línea gris se recoge hacia el centro y se desvanece. Espejo de la apertura de #lateral.
     Detrás ya está #trabajo (en negro sobre la red: sube por detrás, css/para-quien.css). Las ondas (z 5, por
     encima del pin) se recortan al negro que va quedando (clip-path del canvas). Suavizado 9.
     Movimiento reducido / versión fija: sin pin, corte limpio del gris al negro. */
  var relevo = (function () {
    var caja = sec.querySelector('.pq-relevo'), fin = sec.querySelector('.pq-fin');
    if (!caja || !fin) return { medir: function () {} };
    var grande = caja.querySelector('.pq-relevo__g'), chico = caja.querySelector('.pq-relevo__t'), banda = caja.querySelector('.pq-relevo__banda');
    var gris = fin.querySelector('.pq-fin__gris'), pin = fin.querySelector('.pq-fin__pin'), lin = fin.querySelector('.pq-fin__l');
    var ondas = document.getElementById('ondas');
    var pon = {
      g: escritor(grande, 'transform'), gO: escritor(grande, 'opacity'), cO: escritor(chico, 'opacity'),
      bO: escritor(banda, 'opacity'), cajaO: escritor(caja, 'opacity'),
      clip: escritor(gris, 'clipPath'), grisO: escritor(gris, 'opacity'),
      audsO: escritor(audsEl, 'opacity'), audsT: escritor(audsEl, 'transform'), audsC: escritor(audsEl, 'clipPath'),
      lT: escritor(lin, 'transform'), lO: escritor(lin, 'opacity'),
      ondas: ondas ? escritor(ondas, 'clipPath') : function () {}
    };
    var F = { top: 0, alto: 0, pin: 0, G: 1, C: 1, vw: 0, cx: 0, cy: 0, fs: 0, cta: {} }, L = null, ponLat = null;
    var k = 0, g = 0, c = 0, visible = null, ultima = null, fijo = false, cerrando = false;
    function medir() {
      L = EV.lateralRelevo ? EV.lateralRelevo() : null;
      F.top = arriba(fin); F.alto = fin.offsetHeight; F.pin = pin.offsetHeight; F.vw = document.documentElement.clientWidth;
      F.C = Math.min(window.innerHeight * .6, Math.max(1, F.alto - F.pin));   // el cierre: 60vh como máximo
      F.G = Math.max(1, F.alto - F.pin - F.C);                                // antes, el subrayado
      F.auds = { y: arriba(audsEl), h: audsEl.offsetHeight, x: audsEl.getBoundingClientRect().left, w: audsEl.offsetWidth };
      // el subrayado de cada CTA (.pq-cta::after: bottom −.06em, alto .05em), relativo al pin enganchado
      Object.keys(auds).forEach(function (n) {
        var el = auds[n].panel.querySelector('.pq-cta');
        if (!el) return;
        var fs = parseFloat(getComputedStyle(el).fontSize) || 60, t = Math.max(1, fs * .05);
        F.cta[n] = { x: el.getBoundingClientRect().left, w: el.offsetWidth, y: arriba(el) + el.offsetHeight + fs * .01 - F.top, t: t };
      });
      var r = chico.getBoundingClientRect();
      F.cx = r.left; F.cy = r.top;                       // el título discreto (position: fixed: ya está en coordenadas de pantalla)
      if (L) {
        var cs = getComputedStyle(L.el);
        F.fs = parseFloat(cs.fontSize) || 100;
        grande.style.fontSize = cs.fontSize;
        grande.style.width = Math.ceil(L.w + 1) + 'px';
        if (!ponLat) ponLat = escritor(L.el, 'opacity');
      }
      ultima = null;
    }
    function bandera(nombre, v) {
      if (!!EV[nombre] === v) return;
      EV[nombre] = v;
      if (EV.home && EV.home.refrescar) EV.home.refrescar();
    }
    function paso(dt) {
      if (!L) { medir(); if (!L) return; }
      L = EV.lateralRelevo() || L;                       // suelta, x e y, al día (#lateral cambia de alto al montar sus letras)
      var y = scrollY(), vh = M.vh;
      var suelta = L.suelta, d = y - suelta;
      // 1) el relevo: 0 = la grande donde la deja #lateral · 1 = el título discreto
      var meta = d <= 0 ? 0 : quieto ? 1 : cl(d / (vh * .7));
      // 2) el cierre: dp = lo que se ha bajado con el pin enganchado; gm = el subrayado (0 → todo el ancho);
      //    cm = el gris (0 = a pantalla completa · 1 = negro)
      var dp = y - F.top;
      var gm = quieto ? 0 : cl(dp / F.G), cm = quieto ? (dp >= 0 ? 1 : 0) : cl((dp - F.G) / F.C);
      if (y === ultima && k === meta && g === gm && c === cm) return;   // quieto y asentado: nada que escribir
      ultima = y;
      k = quieto ? meta : k + (meta - k) * (1 - Math.exp(-dt * 9));
      if (Math.abs(meta - k) < 1e-4) k = meta;
      var e = io(k);
      g = quieto ? gm : g + (gm - g) * (1 - Math.exp(-dt * 9));
      if (Math.abs(gm - g) < 1e-4) g = gm;
      c = quieto ? cm : c + (cm - c) * (1 - Math.exp(-dt * 9));
      if (Math.abs(cm - c) < 1e-4) c = cm;
      // el título se va al empezar a cerrarse el gris (con el contenido)
      var vete = quieto ? cl((y - (F.top - vh * .35)) / (vh * .3)) : cl(c / .1);   // antes de que el negro llegue a su franja

      var ve = (d > 0 || k > .002) && vete < 1;
      if (ve !== visible) { visible = ve; caja.classList.toggle('is-on', ve); }
      if (ponLat) ponLat(ve ? '0' : '');                 // la de #lateral, oculta mientras la lleva el relevo
      if (ve) {
        var s = 1 + (13 / F.fs - 1) * e;
        var gx = L.x + (F.cx - L.x) * e, gy = L.y + (F.cy - L.y) * e;
        pon.g('translate3d(' + gx.toFixed(2) + 'px,' + gy.toFixed(2) + 'px,0) scale(' + s.toFixed(5) + ')');
        var cruce = cl((e - .8) / .2);                    // al final, la grande cede al título (13 px, .16em)
        pon.gO((1 - cruce).toFixed(3));
        pon.cO(cruce.toFixed(3));
        pon.bO(cl((e - .55) / .35).toFixed(3));
        pon.cajaO((1 - vete).toFixed(3));
      }
      bandera('cabeceraGris', ve && e > .75 && vete < .5);
      if (quieto) return;

      var U = F.cta[aud], tramo = F.alto - F.pin;
      if (!U) return;
      // el contenido, quieto mientras dura el pin (el CTA no se mueve: su subrayado es la línea del pin)
      var enPin = dp > 0;
      pon.audsT(enPin ? 'translate3d(0,' + Math.min(dp, tramo).toFixed(2) + 'px,0)' : '');
      if (enPin !== fijo) { fijo = enPin; sec.classList.toggle('pq-fijo', fijo); }
      // 1) el subrayado: de debajo del CTA a todo el ancho (izquierda y derecha a la vez, solo transform)
      var eg = io(g), izq = U.x * (1 - eg), ancho = U.w * (1 - eg) + F.vw * eg;
      pon.lT('translate3d(' + izq.toFixed(2) + 'px,' + U.y.toFixed(2) + 'px,0) scale(' + (ancho / 100).toFixed(4) + ',' + U.t.toFixed(2) + ')');
      // 2) el gris se cierra hacia la línea (su centro) hasta 1 px; después la línea gris se recoge al centro y se va
      var a = io(cl(c / .55)), b = io(cl((c - .5) / .5)), Lc = U.y + U.t / 2;
      var arr = a * (Lc - .5), aba = a * (F.pin - Lc - .5), lados = b * 50;
      pon.clip(c <= 0 ? 'none' : 'inset(' + arr.toFixed(2) + 'px ' + lados.toFixed(2) + '% ' + aba.toFixed(2) + 'px ' + lados.toFixed(2) + '%)');
      pon.grisO(c <= 0 ? '' : (1 - b).toFixed(3));
      pon.lO(enPin ? (1 - cl((a - .55) / .4)).toFixed(3) : '0');   // la tinta se disuelve en la franja gris
      pon.audsO(c <= 0 ? '' : (1 - cl(c / .4)).toFixed(3));
      if ((c > .2) !== cerrando) { cerrando = c > .2; sec.classList.toggle('pq-cerrando', cerrando); }
      // las ondas (z 5) van por encima del pin: solo se ven en el negro que deja el gris
      var p0 = dp < 0 ? -dp : dp <= tramo ? 0 : tramo - dp;          // el arriba del pin en la pantalla
      var T = p0 + arr, B = p0 + F.pin - aba, I = F.vw * lados / 100, D = F.vw - I;
      // el contenido, recortado a la franja gris (como si estuviera impreso en ella)
      if (c <= 0) pon.audsC('');
      else {
        var aT = F.auds.y - y + Math.min(Math.max(dp, 0), tramo);
        pon.audsC('inset(' + Math.max(0, T - aT).toFixed(1) + 'px ' + Math.max(0, F.auds.x + F.auds.w - D).toFixed(1) + 'px ' + Math.max(0, aT + F.auds.h - B).toFixed(1) + 'px ' + Math.max(0, I - F.auds.x).toFixed(1) + 'px)');
      }
      if (b >= 1 || B <= 0 || T >= vh || D <= I) pon.ondas('');
      else pon.ondas('polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ' + I.toFixed(1) + 'px ' + T.toFixed(1) + 'px, ' + D.toFixed(1) + 'px ' + T.toFixed(1) + 'px, ' + D.toFixed(1) + 'px ' + B.toFixed(1) + 'px, ' + I.toFixed(1) + 'px ' + B.toFixed(1) + 'px, ' + I.toFixed(1) + 'px ' + T.toFixed(1) + 'px)');
      // la cabecera: oscura en cuanto el negro llega a su línea central, y mientras el cierre (ya negro) siga bajo ella
      bandera('cabeceraOscura', y >= F.top && y < F.top + F.alto && arr > 32);
    }
    if (window.gsap) gsap.ticker.add(function (t, dms) { if (!document.hidden) paso(Math.min(.1, (dms || 16.7) / 1000)); });
    else (function f() { requestAnimationFrame(f); paso(1 / 60); })();
    // a donde salta un ancla de lo que hay detrás (#trabajo): con el gris ya cerrado
    EV.finGris = function () { medir(); return F.top + F.alto - F.pin; };
    return { medir: medir };
  })();

  /* ---------- medidas (solo al cambiar el tamaño) ---------- */
  var M = { vh: 0, top: 0, alto: 0, cab: 108 };
  function igualar() {
    var els = $$('.pq-talk');
    els.forEach(function (e) { e.style.minHeight = ''; });
    var alto = Math.max.apply(null, els.map(function (e) { return e.offsetHeight; }));
    els.forEach(function (e) { e.style.minHeight = alto + 'px'; });
    // .pq-auds, del alto del público más alto: al cambiar, la sección no crece ni encoge
    audsEl.style.minHeight = '';
    audsEl.style.minHeight = Math.max.apply(null, Object.keys(auds).map(function (k) { return auds[k].panel.offsetHeight; })) + 'px';
  }
  // los sticky de lectura: centrados en lo que queda bajo la franja del título fijo (64 px de cabecera + 44)
  function fijar() {
    if (quieto) return;
    var banda = sec.querySelector('.pq-relevo__banda');
    M.cab = banda ? banda.offsetHeight : 108;
    var libre = function (h) { return Math.max(M.cab + 8, Math.round(M.cab + (M.vh - M.cab - h) / 2)); };
    Object.keys(auds).forEach(function (k) {
      var A = auds[k];
      if (A.talk) A.talk.style.top = libre(A.talk.offsetHeight) + 'px';
      if (A.caso) {
        A.caso.style.top = libre(A.caso.offsetHeight) + 'px';
        A.fin = libre(A.caso.offsetHeight);                  // donde se queda la ventana: ahí termina de abrirse
      }
      if (A.win) A.winH = A.win.offsetHeight;
    });
  }
  function posiciones() {
    M.top = arriba(sec); M.alto = sec.offsetHeight;
    relevo.medir();
    Object.keys(auds).forEach(function (k) {
      var A = auds[k];
      if (A.win) A.winTop = arriba(A.win);
      A.bloques.forEach(function (b) { b.top = arriba(b.el); });
    });
    sucio = true;
  }
  function medir() {
    igualar();
    M.vh = window.innerHeight;
    fijar();
    posiciones();
    if (listas) Object.keys(auds).forEach(function (k) { auds[k].bloques.forEach(function (b) { b.b.ordenar(); }); });
  }

  /* ---------- montar las letras (en reposo) ---------- */
  var listas = false;
  function montar() {
    if (listas || quieto) return;
    listas = true;
    Object.keys(auds).forEach(function (k) {
      var A = auds[k];
      A.bloques.forEach(function (b) { b.b.partir(); });
      // los anillos, desde 0 (js/trabajo-selecto.js ya puso los valores reales en data-v)
      A.anillos.forEach(function (d) {
        d.v = parseFloat(d.li.dataset.v) || parseFloat(d.b.textContent) || 0;
        d.li.classList.add('is-contando');
        d.ponB = (function (el) { var u; return function (v) { if (v !== u) { u = v; el.textContent = v; } }; })(d.b);
        d.ponArco = escritor(d.arco, 'strokeDashoffset');
        d.ponB('0'); d.ponArco(C + 'px');
      });
    });
    medir();
  }

  /* ---------- el bucle ---------- */
  var sucio = true, ultimaY = null, o = 0, oMeta = 0, cuenta = null;
  function vuelta(t, dms) {
    if (document.hidden || quieto || !listas) return;
    var dt = Math.min(.1, (dms || 16.7) / 1000);
    var y = scrollY();
    var A = auds[aud];
    var anima = cambio !== null || cuenta !== null || Math.abs(oMeta - o) > 1e-4 || (A.fase >= 0 && A.fase < 3);
    var cerca = M.top - y < M.vh * 1.2 && M.top + M.alto - y > -M.vh * .2;
    if (!cerca && !anima && !sucio) return;
    if (!sucio && !anima && y === ultimaY) return;
    ultimaY = y; sucio = false;

    var vh = M.vh;
    // los textos: empiezan con su arriba al 98 % de la pantalla (la respuesta, al 94 %) y terminan al 70 %. Una vez
    // completos se quedan completos; solo se deshacen si el bloque vuelve a bajar del punto en que empezó.
    A.bloques.forEach(function (b) {
      var arr = b.top - y, raw = cl((vh * b.start - arr) / (vh * (b.start - .7)));
      if (A.completar && raw > 0) b.lleno = true;
      if (b.lleno) { if (raw <= 0) b.lleno = false; } else if (raw >= 1) b.lleno = true;
      var P = b.lleno ? 1 : raw;
      b.b.escribir(P);
      if (b.flecha) { var f = cl((P - .82) / .18); b.flecha((f * f * (3 - 2 * f)).toFixed(3)); }
      if (b.linea) b.linea(io(cl((P - .6) / .4)).toFixed(3));
    });

    A.completar = false;
    if (!A.win) return;
    // la ventana: la línea aparece cuando su arriba entra por abajo y termina de abrirse al llegar a donde se queda
    // quieta (centrada): se abre entera a la vista. La línea cruza (la) y se abre (lb).
    // termina un 8 % de pantalla antes de engancharse: con el suavizado, ya está abierta del todo al quedarse quieta
    var wTop = A.winTop - y, abre = cl((vh - wTop) / Math.max(1, vh - A.fin - vh * .08));
    oMeta = abre;
    o += (oMeta - o) * (1 - Math.exp(-dt * 12));
    if (Math.abs(oMeta - o) <= 1e-4) o = oMeta;
    var la = io(cl(o / .3)), lb = io(cl((o - .24) / .76));
    var lado = (1 - la) * 50, tb = (1 - lb) * 50, px = (1 - lb) * .5;
    var abierta = la > .9995 && lb > .9995;
    A.clip(abierta ? 'none' : 'inset(calc(' + tb.toFixed(2) + '% - ' + px.toFixed(2) + 'px) ' + lado.toFixed(2) + '% calc(' + tb.toFixed(2) + '% - ' + px.toFixed(2) + 'px) ' + lado.toFixed(2) + '%)');

    // dentro, solo con la ventana abierta del todo: 1) el dispositivo sube (.6 s); 2) a los 200 ms, el nombre y el
    // texto; 3) a continuación (con la ventana visible al 70 %), los anillos, uno tras otro
    if (abierta && A.fase < 0) { A.fase = 0; A.t = 0; A.win.classList.add('is-sube'); }
    if (A.fase >= 0) {
      A.t += dt;
      if (A.fase === 0 && A.t >= .2) { A.fase = 1; A.win.classList.add('is-info'); }
      if (A.fase === 1 && A.t >= .8) A.fase = 2;
      if (A.fase === 2 && (!A.anillos.length || A.contado)) A.fase = 3;
      if (A.fase === 2 && A.ve70 && !A.contado) { A.contado = true; cuenta = { t: 0, A: A }; A.fase = 3; }
    }
    if (o < .02 && !cambio) reiniciar(A);     // cerrada del todo (al volver a subir): el orden, otra vez

    // los anillos: de 0 a su valor (1,1 s, ease-out), uno tras otro (120 ms)
    if (cuenta) {
      cuenta.t += dt;
      var fin = true;
      cuenta.A.anillos.forEach(function (d, i) {
        var k = sale(cl((cuenta.t - i * .12) / 1.1));
        if (k < 1) fin = false;
        d.ponB(String(Math.round(d.v * k)));
        d.ponArco((C * (1 - d.v * k / 100)).toFixed(2) + 'px');
      });
      if (fin) { cuenta.A.anillos.forEach(function (d) { d.li.classList.remove('is-contando'); }); cuenta = null; }
    }
  }

  medir();
  addEventListener('resize', medir);
  if (window.ResizeObserver) new ResizeObserver(posiciones).observe(document.body);
  if (document.fonts) document.fonts.ready.then(medir);
  if (!quieto) {
    if (window.gsap) gsap.ticker.add(vuelta); else (function f() { requestAnimationFrame(f); vuelta(); })();
    // las letras se montan en el primer momento libre tras la carga (o ya, si se llega con un ancla)
    var cuando = window.requestIdleCallback || function (fn) { return setTimeout(fn, 300); };
    if (location.hash) montar();
    else addEventListener('load', function () { cuando(montar, { timeout: 2500 }); }, { once: true });
    addEventListener('scroll', function () { montar(); }, { once: true, passive: true });
  }

  EV.paraQuien = { elegir: elegir, medir: medir, montar: montar };
})();
