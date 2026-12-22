/* ==========================================================================
   lab/plataforma.js — zona 03 «Desarrollo y software» como una plataforma en vivo (desde backup-antes-plataforma;
   sustituye a «Del caos a tu herramienta»: caos.js, caos-datos.js y caos-dibujo.js, borrados). Lo usa js/lab/sala.js.

   · La pared del fondo sigue siendo la ciudad de noche de un solo shader (la pidió Oscar) y la mesa, una losa oscura.
   · Delante, flotando a distintas distancias, SEIS programas distintos funcionando a la vez (js/lab/plataforma-paneles.js):
     ventas en directo, rutas de reparto, pedidos automáticos, agente de voz, agenda y control por cámara. Negro, y cada
     uno con su color. Sin listas ni botones: tocar uno lo trae al centro, en grande, con su nombre y una frase debajo.
     Esc, la × o tocar fuera lo devuelven; ← → pasan al de al lado.
   · Los paneles son DOM en 3D (CSS3DRenderer de three, con la cámara de la sala): texto nítido y nada que subir a la GPU.
     Fijos en la sala: arrastrar la vista da paralaje. Cada lienzo se pinta a 20 fps (el del foco, cada fotograma y a ×2).
   Movimiento reducido: la ciudad quieta, los paneles en un fotograma fijo, el foco sin vuelo.

   createPlataforma({ THREE, renderer, P, stop, sala }) → { scene, render(cam, dt, k), pick(), click(), cerrar() }
   k (0 → 1) = cuánto está encendida la zona (sala.js: zona 03 con la cámara quieta). Con k = 0 no se dibuja nada.
   ========================================================================== */
import { CSS3DRenderer, CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js';
import { PANELES, PW, PH } from './plataforma-paneles.js';

const QUIETO = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MURO = { y0: 6.75, y1: 12.05, h0: .6, h1: 3.2, x: 7.965 };   // the back wall behind the zone 03 desk (plan metres)
const MESA = { x0: 7.02, x1: 7.78, y0: 7.35, y1: 11.45, h: .766 };
// where each panel floats: u, v = its centre on screen (−1 … 1), d = metres from the camera,
// a = half its height as a share of the screen's, ry = turned towards the middle. Wide screens and tall ones.
const SITIOS_ANCHO = { ventas: { u: -.02, v: .25, d: 2.1, a: .31, ry: 0 }, reparto: { u: -.66, v: .43, d: 2.5, a: .22, ry: .36 },
  flujo: { u: .66, v: .45, d: 2.5, a: .22, ry: -.36 }, agente: { u: -.63, v: -.12, d: 2.3, a: .2, ry: .3 },
  reservas: { u: .63, v: -.08, d: 2.3, a: .21, ry: -.3 }, vision: { u: .1, v: -.37, d: 2.6, a: .15, ry: -.06 } };
const SITIOS_ALTO = { ventas: { u: 0, v: .5, d: 2.1, a: .135, ry: 0 }, reparto: { u: -.49, v: .19, d: 2.3, a: .095, ry: .22 },
  flujo: { u: .49, v: .19, d: 2.3, a: .095, ry: -.22 }, agente: { u: -.49, v: -.09, d: 2.3, a: .095, ry: .22 },
  reservas: { u: .49, v: -.09, d: 2.3, a: .095, ry: -.22 }, vision: { u: 0, v: -.36, d: 2.3, a: .095, ry: 0 } };
const PINTA_CADA = 1 / 20;
/* ---------- the city on the back wall: one quad, one shader ---------- */
const CIUDAD_VS = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const CIUDAD_FS = `
precision highp float;
uniform float uT, uK, uR; uniform vec3 uB[30]; uniform vec4 uA[8]; uniform vec2 uN[7]; uniform vec3 uL[5];
varying vec2 vUv;
const float W = ${(MURO.y1 - MURO.y0).toFixed(3)}, HH = ${(MURO.h1 - MURO.h0).toFixed(3)}, HZ = .9, NB = .5;
float hs(float n) { return fract(sin(n * 91.345) * 47453.5453); }
float hs2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float lin(float d, float w) { return 1. - smoothstep(0., w, abs(d)); }
vec3 tono(float k) { return k < .5 ? vec3(.1, .85, 1.) : k < 1.5 ? vec3(.28, .48, 1.) : vec3(.58, .34, 1.); }
void main() {
  vec2 p = vec2(vUv.x * W, vUv.y * HH), fw = fwidth(p);
  // sky: deep navy, a violet haze and a thin cyan line where the city meets it
  float sy = clamp((p.y - HZ) / (HH - HZ), 0., 1.);
  vec3 col = mix(vec3(.035, .05, .125), vec3(.006, .01, .03), pow(sy, .6));
  col += vec3(.2, .09, .36) * exp(-abs(p.y - HZ - .14) * 5.) * .5 + vec3(0., .25, .36) * exp(-abs(p.y - HZ) * 14.) * .3;
  // far skyline, standing on the horizon
  float fi = floor(p.x / .07), fh = .06 + .34 * pow(hs(fi + 3.), 1.6);
  if (p.y > HZ - .02 && p.y < HZ + fh) {
    col = vec3(.03, .045, .1);
    vec2 c = floor(vec2(p.x / .018, (p.y - HZ) / .022));
    float on = step(.86, hs2(c + fi * 7.)) * step(.25, fract(p.x / .018)) * step(.3, fract((p.y - HZ) / .022));
    col += on * mix(vec3(.25, .6, 1.), vec3(.6, .4, 1.), hs2(c)) * .35;
  }
  // the plaza: a grid in perspective that slowly comes towards you
  float dz = max(HZ - p.y, .001), gx = (p.x - W * .5) / dz * .7, gz = .35 / dz * 1.2 - uT * .25, wgx = fwidth(gx), wgz = fwidth(gz);   // derivatives outside the branch
  if (p.y < HZ) {
    col = mix(vec3(.012, .018, .045), vec3(.02, .04, .09), smoothstep(0., .9, dz));
    float g = lin(abs(fract(gx) - .5) - .5, wgx * 1.5) + lin(abs(fract(gz) - .5) - .5, wgz * 1.5);
    col += vec3(0., .55, .8) * g * .16 * smoothstep(0., .25, dz);
  }
  // near buildings (from js: x, width, height), windows and a cyan rim on the edge and the roof
  int i = int(clamp(floor(p.x / (W / 30.)), 0., 29.)); vec3 b = uB[i]; float bx = p.x - b.x, top = NB + b.z;
  if (bx > 0. && bx < b.y && p.y < top) {
    col = vec3(.018, .026, .06) + vec3(0., .02, .05) * (p.y / top);
    vec2 q = vec2(bx, top - p.y), c = floor(q / vec2(.03, .038)), f = fract(q / vec2(.03, .038));
    float inW = step(.28, f.x) * step(f.x, .78) * step(.3, f.y) * step(f.y, .72) * step(.02, q.y) * step(.012, bx) * step(bx, b.y - .012);
    float r = hs2(c + float(i) * 13.1), on = inW * step(.72, r);
    vec3 wc = r > .95 ? vec3(1., .72, .45) : mix(vec3(.35, .75, 1.), vec3(.75, .85, 1.), hs2(c.yx));
    col += on * wc * (.45 + .4 * hs2(c + 3.)) * .7;
    col += vec3(0., .7, 1.) * (lin(bx, fw.x * 1.5) * .45 + lin(p.y - top, fw.y * 1.5) * .8);
  }
  // light beams out of some roofs
  for (int k = 0; k < 5; k++) {
    vec3 L = uL[k]; float dx = p.x - L.x, up = p.y - L.y;
    if (up > 0.) {
      float fall = pow(1. - clamp(up / (HH - L.y), 0., 1.), 1.6), flick = .78 + .22 * sin(uT * (1.3 + float(k) * .37) + float(k) * 2.1);
      col += tono(L.z) * (exp(-dx * dx / .00012) * .85 + exp(-dx * dx / .006) * .16) * fall * flick;
    }
  }
  // data streams: arcs from roof to roof, each with a pulse that runs along it
  for (int k = 0; k < 8; k++) {
    vec4 A = uA[k]; float t = (p.x - A.x) / (A.z - A.x);
    if (t < 0. || t > 1.) continue;
    float hg = .16 + .1 * hs(float(k)), yc = mix(A.y, A.w, t) + hg * 4. * t * (1. - t);
    float sl = ((A.w - A.y) + hg * 4. * (1. - 2. * t)) / (A.z - A.x), d = abs(p.y - yc) / sqrt(1. + sl * sl);
    float s = fract(uT * (.16 + .05 * hs(float(k) + 1.)) + hs(float(k) + 4.)), bt = s - t;
    float cola = bt >= 0. && bt < .22 ? pow(1. - bt / .22, 2.) : 0., cabeza = exp(-bt * bt / .0004);
    col += tono(mod(float(k), 3.)) * (lin(d, fw.y * 1.2 + .002) * .32 + exp(-d / .012) * .07 + (cola * .9 + cabeza * 2.) * exp(-d * d / .00004));
  }
  // the nodes the streams connect: a bright point and a ring that opens
  for (int k = 0; k < 7; k++) {
    float r = length(p - uN[k]), ph = fract(uT * .45 + float(k) * .23);
    col += vec3(.55, .95, 1.) * (exp(-r * r / .00006) * 1.4 + exp(-r / .03) * .12) + vec3(.1, .8, 1.) * exp(-abs(r - ph * .12) * 140.) * (1. - ph) * .5;
  }
  // the holographic grid over all of it, with a slow scan across
  vec2 g = abs(fract(p / .25 + .5) - .5) * .25, G = abs(fract(p + .5) - .5);
  float scan = exp(-pow((vUv.x - fract(uT * .05)) * 9., 2.));
  col += vec3(.1, .6, 1.) * (max(lin(g.x, fw.x * 1.2), lin(g.y, fw.y * 1.2)) * .05 + max(lin(G.x, fw.x * 1.5), lin(G.y, fw.y * 1.5)) * .1) * (1. + scan * 1.5);
  // it comes up from the desk with a bright edge, and fades into the photo at the sides
  float e = uR * 1.12, vis = 1. - smoothstep(e - .05, e, vUv.y);
  col += vec3(.4, .9, 1.) * exp(-abs(vUv.y - e) * 90.) * step(uR, .999) * step(.001, uR);
  float borde = smoothstep(0., .02, vUv.x) * smoothstep(1., .98, vUv.x) * smoothstep(1., .985, vUv.y);
  gl_FragColor = vec4(col, uK * borde * vis);
}`;

// the desk under the floating things: dark glass with a 10 cm grid and a light running along its front edge
const MESA_FS = `
precision highp float; uniform float uT, uK; uniform vec2 uS; varying vec2 vUv;
void main() {
  vec2 p = vUv * uS, fw = fwidth(p), g = abs(fract(p / .1 + .5) - .5) * .1;
  float l = max(1. - smoothstep(0., fw.x * 1.3, g.x), 1. - smoothstep(0., fw.y * 1.3, g.y));
  float fr = exp(-p.x / .006), pulso = exp(-pow((fract(vUv.y * .5 - uT * .12) - .5) * 14., 2.));
  vec3 col = vec3(.02, .03, .065) + vec3(.1, .6, 1.) * l * .12 + vec3(.3, .85, 1.) * fr * (.5 + pulso);
  gl_FragColor = vec4(col, uK * .96);
}`;

export function createPlataforma({ THREE, renderer, P, stop, sala }) {
  const scene = new THREE.Scene();
  const vaiven = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  /* ---------- the city and the desk (as they were in caos.js) ---------- */
  const W = MURO.y1 - MURO.y0, NC = 30, cw = W / NC;
  let semilla = 23; const rnd = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  // the left of the wall sits behind the controls on a wide screen: lower buildings there
  const edificios = Array.from({ length: NC }, (_, i) => { const bw = cw * (.62 + .32 * rnd()), x = i * cw + (cw - bw) * rnd(), r = rnd();
    return new THREE.Vector3(x, bw, (.16 + .62 * r * r + (i > 9 && i < 26 ? .2 * rnd() : 0)) * (i < 7 ? .6 : 1)); });
  const tramos = [[8, 11], [11, 14], [14, 17], [17, 20], [20, 23], [23, 26], [26, 29]];
  const nodos = tramos.map(([a, b]) => { let m = a; for (let i = a; i < b; i++) if (edificios[i].z > edificios[m].z) m = i;
    const e = edificios[m]; return new THREE.Vector2(e.x + e.y / 2, .5 + e.z); });
  const arcos = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [1, 4], [2, 5]].map(([a, b]) => new THREE.Vector4(nodos[a].x, nodos[a].y, nodos[b].x, nodos[b].y));
  const haces = [[1, 0], [3, 1], [5, 2], [6, 0], [2, 1]].map(([n, t]) => new THREE.Vector3(nodos[n].x, nodos[n].y, t));
  const uCiudad = { uT: { value: 0 }, uK: { value: 0 }, uR: { value: 0 }, uB: { value: edificios }, uA: { value: arcos }, uN: { value: nodos }, uL: { value: haces } };
  const ciudad = new THREE.Mesh(new THREE.PlaneGeometry(W, MURO.h1 - MURO.h0),
    new THREE.ShaderMaterial({ vertexShader: CIUDAD_VS, fragmentShader: CIUDAD_FS, uniforms: uCiudad, transparent: true, depthWrite: false }));
  ciudad.position.copy(P(MURO.x, (MURO.y0 + MURO.y1) / 2, (MURO.h0 + MURO.h1) / 2)); ciudad.rotation.y = -Math.PI / 2;   // faces the camera; u = 0 on screen-left
  ciudad.renderOrder = 0; scene.add(ciudad);
  const uMesa = { uT: uCiudad.uT, uK: { value: 0 }, uS: { value: new THREE.Vector2(MESA.x1 - MESA.x0, MESA.y1 - MESA.y0) } };
  const mesa = new THREE.Mesh(new THREE.PlaneGeometry(MESA.x1 - MESA.x0, MESA.y1 - MESA.y0),
    new THREE.ShaderMaterial({ vertexShader: CIUDAD_VS, fragmentShader: MESA_FS, uniforms: uMesa, transparent: true, depthWrite: false }));
  mesa.rotation.x = -Math.PI / 2; mesa.position.copy(P((MESA.x0 + MESA.x1) / 2, (MESA.y0 + MESA.y1) / 2, MESA.h)); mesa.renderOrder = 1; scene.add(mesa);

  /* ---------- the stop's view: the panels float in it, fixed in the room ---------- */
  const F = new THREE.Vector3().subVectors(stop.look, stop.pos).normalize();
  const R = new THREE.Vector3().crossVectors(F, new THREE.Vector3(0, 1, 0)).normalize(), U = new THREE.Vector3().crossVectors(R, F);
  let vista = { aspect: 1, tan: 1, alto: false };
  function medir() {   // the camera at the stop (= sala.js: zone 03 opens the view in portrait)
    const aspect = innerWidth / innerHeight, alto = aspect < 1;
    const fov = alto ? Math.min(96, 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(26)) / aspect))) : 58;
    vista = { aspect, tan: Math.tan(THREE.MathUtils.degToRad(fov / 2)), alto };
  }

  /* ---------- the panels: DOM in 3D ---------- */
  const css = new CSS3DRenderer(); css.domElement.className = 'pf-capa';
  renderer.domElement.after(css.domElement);
  const cssScene = new THREE.Scene();
  const pie = document.createElement('div'); pie.className = 'pf-pie'; pie.setAttribute('aria-live', 'polite');
  pie.innerHTML = `<p class="pf-pie__n"></p><p class="pf-pie__f"></p><p class="pf-pie__d">Datos de ejemplo</p>
    <button type="button" class="pf-pie__x" aria-label="Volver a los seis programas">×</button>`;
  sala.insertBefore(pie, sala.querySelector('#load'));
  const pieN = pie.querySelector('.pf-pie__n'), pieF = pie.querySelector('.pf-pie__f');
  let foco = -1, k = 0, reloj = 6, primera = true;
  const paneles = PANELES.map((def, i) => {
    const el = document.createElement('div'); el.className = 'pf-panel'; el.style.setProperty('--c', def.color);
    el.setAttribute('role', 'button'); el.setAttribute('aria-pressed', 'false'); el.tabIndex = -1; el.setAttribute('aria-label', def.nombre + ': verlo en grande');
    el.innerHTML = `<div class="pf-panel__cab" aria-hidden="true"><i></i><b>${def.nombre}</b><span>demo</span></div>`;
    const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH; cv.setAttribute('aria-hidden', 'true'); el.appendChild(cv);
    const obj = new CSS3DObject(el); cssScene.add(obj);
    const p = { def, i, el, cv, g: cv.getContext('2d'), obj, pinta: def.crear(def.color), q: 1, prox: i * PINTA_CADA / 6, hov: 0, hovT: 0, op: 0, s: null };
    el.addEventListener('pointerenter', () => { p.hovT = 1; }); el.addEventListener('pointerleave', () => { p.hovT = 0; });
    el.addEventListener('click', e => { e.stopPropagation(); if (foco === i) cerrar(); else abrir(i); });
    el.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); if (foco === i) cerrar(); else abrir(i); });
    return p;
  });
  function resolucion(p, q) { if (p.q === q) return; p.q = q; p.cv.width = PW * q; p.cv.height = PH * q; p.prox = 0; }
  function abrir(i) {
    foco = i; const d = PANELES[i]; pieN.textContent = d.nombre; pieF.textContent = d.frase; pie.style.setProperty('--c', d.color);
    pie.classList.add('is-on'); document.body.classList.add('pf-foco');
    paneles.forEach(p => { p.el.setAttribute('aria-pressed', String(p.i === i)); resolucion(p, p.i === i ? Math.min(2, devicePixelRatio || 1) : 1); });
  }
  function cerrar() {
    if (foco < 0) return false; const antes = foco; foco = -1; pie.classList.remove('is-on'); document.body.classList.remove('pf-foco');
    paneles.forEach(p => { p.el.setAttribute('aria-pressed', 'false'); resolucion(p, 1); }); if (k > .6) paneles[antes].el.focus({ preventScroll: true });
    return true;
  }
  pie.querySelector('.pf-pie__x').addEventListener('click', e => { e.stopPropagation(); cerrar(); });
  // in focus: Esc closes, the arrows go to the next program (before sala.js, which would change zone)
  addEventListener('keydown', e => {
    if (foco < 0 || k < .6) return;
    if (e.key === 'Escape' || e.key === 'Backspace') { if (e.target.closest && e.target.closest('input, textarea')) return; e.preventDefault(); e.stopImmediatePropagation(); cerrar(); return; }
    const paso = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (paso) { e.preventDefault(); e.stopImmediatePropagation(); abrir((foco + paso + PANELES.length) % PANELES.length); paneles[foco].el.focus({ preventScroll: true }); }
  }, true);

  /* ---------- every frame ---------- */
  const tmp = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), EJE_Y = new THREE.Vector3(0, 1, 0);
  const suaviza = (a, b, r) => a + (b - a) * r;
  let kR = 0, kAntes = 0, ancho = 0, altoPx = 0;
  function render(cam, dt, kZona) {
    // only a real drop is leaving: once the zone has settled (kZona stops changing) the panels stay, with no time limit
    const bajando = kZona < kAntes - 1e-5; kAntes = kZona;
    k = bajando ? Math.max(0, k - dt * 3) : Math.max(k, kZona);   // leaving: gone in a third of a second (they float over the sweep)
    if (!bajando && kZona > .01) kR = QUIETO ? 1 : Math.min(1, kR + dt / 1.2); else if (k < .02) kR = 0;
    const on = k > .6; css.domElement.classList.toggle('is-on', on); document.body.classList.toggle('pf-on', on);
    paneles.forEach(p => { p.el.tabIndex = on ? 0 : -1; });
    if (k < .002) { if (foco >= 0) cerrar(); css.domElement.style.display = 'none'; primera = true; return; }
    css.domElement.style.display = '';
    if (primera) { primera = false; medir(); }
    if (!QUIETO) reloj += dt;
    uCiudad.uT.value = reloj; uCiudad.uR.value = QUIETO ? 1 : vaiven(kR); uCiudad.uK.value = QUIETO ? k : (kR > 0 ? Math.min(1, k * 1.6) : 0); uMesa.uK.value = uCiudad.uK.value;
    const a0 = renderer.autoClear; renderer.autoClear = false; renderer.render(scene, cam); renderer.autoClear = a0;

    const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight;
    if (w !== ancho || h !== altoPx) { ancho = w; altoPx = h; css.setSize(w, h); medir(); }
    const sitios = vista.alto ? SITIOS_ALTO : SITIOS_ANCHO, r = QUIETO ? 1 : 1 - Math.exp(-dt * 7);
    const aFoco = Math.min(.44, .92 * vista.aspect / (PW / PH)), entra = QUIETO ? 1 : vaiven(Math.min(1, kR * 1.25));
    paneles.forEach(p => {
      const casa = sitios[p.def.id], mio = foco === p.i;
      const t = mio ? { u: 0, v: vista.alto ? .14 : .12, d: 1.5, a: aFoco, ry: 0 } : { ...casa, d: casa.d + (foco >= 0 ? .5 : 0) };
      if (!p.s) p.s = { ...t }; for (const c of ['u', 'v', 'd', 'a', 'ry']) p.s[c] = suaviza(p.s[c], t[c], r);
      p.hov = suaviza(p.hov, foco < 0 ? p.hovT : 0, QUIETO ? 1 : 1 - Math.exp(-dt * 10));
      p.op = suaviza(p.op, foco < 0 || mio ? 1 : .1, r);
      const d = p.s.d - .08 * p.hov + (1 - entra) * .6, hh = p.s.a * d * vista.tan;   // arriving: they come in from behind
      tmp.copy(stop.pos).addScaledVector(F, d).addScaledVector(R, p.s.u * d * vista.tan * vista.aspect).addScaledVector(U, p.s.v * d * vista.tan);
      p.obj.position.copy(tmp); p.obj.lookAt(stop.pos); p.obj.quaternion.multiply(tmpQ.setFromAxisAngle(EJE_Y, p.s.ry));
      p.obj.scale.setScalar(2 * hh / PH * (1 + .03 * p.hov));
      p.el.style.opacity = (k * p.op * entra).toFixed(3);
      p.el.classList.toggle('is-hov', p.hov > .5);
      // its program: 20 times a second (the one in focus, every frame); reduced motion: one still frame
      p.prox -= dt; if (p.prox <= 0 && (!QUIETO || !p.hecho)) { p.prox = mio ? 0 : PINTA_CADA; p.g.setTransform(p.q, 0, 0, p.q, 0, 0); p.pinta(p.g, reloj + p.i * 1.7); p.hecho = true; }
    });
    css.render(cssScene, cam);
  }
  function pick() { return false; }   // the panels are DOM: they take their own pointer
  function click() { return cerrar(); }   // a click on the room while one is open: back to the six
  addEventListener('resize', medir);
  // the canvases use the web's fonts: once they are in, the still frame (reduced motion) is drawn again
  if (document.fonts && document.fonts.load) document.fonts.load('800 30px "Schibsted Lateral"').then(() => paneles.forEach(p => { p.hecho = false; p.prox = 0; })).catch(err => console.warn('[plataforma] fuentes', err));
  return { scene, render, pick, click, cerrar, abrir, get foco() { return foco; } };
}
