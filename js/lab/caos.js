/* ==========================================================================
   lab/caos.js — zona 03 «Del caos a tu herramienta» (desde backup-antes-caos; sustituye a la holomesa,
   software-puestos.js y holomesa.js, borrados). Lo usa js/lab/sala.js.

   En la parada de la zona 03, sin tocar el plano de la sala:
   · la pared del fondo es una ciudad de noche (un solo shader): skyline en dos capas con ventanas,
     cuadrícula de neón encima, suelo con rejilla en perspectiva, haces de luz verticales y estelas de datos
     que unen nodos en las azoteas. Cian, azul y algo de violeta (solo en la luz, nunca un degradado de fondo);
   · la mesa de la foto, tapada por una losa oscura con su rejilla (sin teclados ni monitores: no hay ordenadores);
   · delante, flotando, cómo trabaja hoy un negocio: seis papeles y pantallas sueltas (js/lab/caos-dibujo.js);
   · «Automatízalo» (o tocar uno de los papeles): cada pieza vuela a su módulo y se juntan en UNA herramienta;
     después entran solas reservas nuevas. Tocar un módulo dice qué hace. Textos: js/lab/caos-datos.js.
   Controles en HTML (.caos-ui, en .sala): el negocio (radiogroup), la frase (aria-live) y el botón.
   Movimiento reducido: sin vuelo (fundido), sin vaivén, la ciudad quieta, sin avisos que vuelan.

   createCaos({ THREE, renderer, P, stop, sala }) → { render(cam, dt, k), pick(e, cam), click(e, cam) }
   k (0 → 1) = cuánto está encendida la zona (sala.js: zona 03 con la cámara quieta). Con k = 0 no se dibuja nada.
   ========================================================================== */
import { NEGOCIOS, ORDEN, CARTAS, MODULO_DE } from './caos-datos.js';
import { dibujaPieza, dibujaPanel, dibujaAviso } from './caos-dibujo.js';

const QUIETO = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ARMAR_S = 1.5, DESARMAR_S = 1.0, CAMBIO_S = .22, AVISO_CADA_S = 4.2, AVISO_VUELO_S = 1.1, RESALTE_S = 1.4;
const MURO = { y0: 6.75, y1: 12.05, h0: .6, h1: 3.2, x: 7.965 };   // the back wall behind the zone 03 desk (plan metres)
const MESA = { x0: 7.02, x1: 7.78, y0: 7.35, y1: 11.45, h: .766 };

// where each loose piece floats: u, v = place on screen (−1 … 1, inside the free area), d = metres from the camera,
// rz = tilt, a = its height as a share of the screen. Wide (escritorio) and tall (móvil).
const CAOS_ANCHO = [
  { u: -.62, v: .38, d: 1.40, rz: .07, a: .30 }, { u: .18, v: .55, d: 1.60, rz: -.04, a: .25 }, { u: -.02, v: .02, d: 1.30, rz: .025, a: .30 },
  { u: .80, v: .18, d: 1.45, rz: -.13, a: .24 }, { u: -.66, v: -.42, d: 1.35, rz: .09, a: .27 }, { u: .55, v: -.48, d: 1.42, rz: -.05, a: .22 }];
const CAOS_ALTO = [
  { u: -.46, v: .66, d: 1.40, rz: .07, a: .19 }, { u: .44, v: .74, d: 1.60, rz: -.04, a: .15 }, { u: .0, v: .08, d: 1.30, rz: .025, a: .17 },
  { u: .6, v: -.3, d: 1.45, rz: -.13, a: .17 }, { u: -.5, v: -.6, d: 1.35, rz: .09, a: .19 }, { u: .36, v: -.78, d: 1.42, rz: -.05, a: .14 }];
const PANEL_D = 1.5;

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

// the halo of the tool: a thin bright edge and a soft light around it
const HALO_FS = `
precision highp float; uniform vec2 uS, uI; uniform float uA, uRad; varying vec2 vUv;
float caja(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
void main() { float d = caja((vUv - .5) * uS, uI * .5, uRad);
  float a = (d > 0. ? exp(-d * 34.) * .5 : 0.) + exp(-abs(d) * 700.) * .85;
  gl_FragColor = vec4(vec3(.36, .72, 1.), a * uA); }`;

export function createCaos({ THREE, renderer, P, stop, sala }) {
  const scene = new THREE.Scene();
  const clamp01 = x => Math.min(1, Math.max(0, x));
  const suave = t => t * t * (3 - 2 * t), entra = t => 1 - Math.pow(1 - t, 3), vaiven = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  /* ---------- the city ---------- */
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

  /* ---------- the stop's view: everything floats in it, fixed in the room (dragging the view gives parallax) ---------- */
  const F = new THREE.Vector3().subVectors(stop.look, stop.pos).normalize();
  const R = new THREE.Vector3().crossVectors(F, new THREE.Vector3(0, 1, 0)).normalize(), U = new THREE.Vector3().crossVectors(R, F);
  const qCara = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(R, U, F.clone().negate()));
  const EJE_Z = new THREE.Vector3(0, 0, 1);
  let vista = { aspect: 1, tan: 1, alto: false, u0: -1, u1: 1, v0: -1, v1: 1 };
  const enVista = (u, v, d, out = new THREE.Vector3()) => { const hh = d * vista.tan, hw = hh * vista.aspect;
    return out.copy(stop.pos).addScaledVector(F, d).addScaledVector(R, u * hw).addScaledVector(U, v * hh); };
  // a place in the free area (u, v in −1 … 1 of that area) → screen u, v
  const libre = (u, v) => [vista.u0 + (u + 1) / 2 * (vista.u1 - vista.u0), vista.v0 + (v + 1) / 2 * (vista.v1 - vista.v0)];

  /* ---------- the controls (HTML) ---------- */
  const ui = document.createElement('div'); ui.className = 'caos-ui'; ui.inert = true;
  ui.innerHTML = `<p class="caos-ui__q" id="caos-q">Elige un negocio</p>
    <div class="caos-ui__negs" role="radiogroup" aria-labelledby="caos-q">${ORDEN.map((k, i) =>
      `<button type="button" role="radio" data-neg="${k}" aria-checked="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${NEGOCIOS[k].nombre}</button>`).join('')}</div>
    <p class="caos-ui__txt" aria-live="polite"></p>
    <button type="button" class="caos-ui__go">Automatízalo</button>`;
  sala.insertBefore(ui, sala.querySelector('#load'));
  const radios = [...ui.querySelectorAll('[role="radio"]')], txt = ui.querySelector('.caos-ui__txt'), boton = ui.querySelector('.caos-ui__go');

  /* ---------- the loose pieces and the tool ---------- */
  const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const plano = (t, orden) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
    m.renderOrder = orden; m.frustumCulled = false; scene.add(m); return m; };
  const cartas = CARTAS.map((tipo, i) => ({ tipo, i, mod: MODULO_DE[i], mesh: null, asp: 1, desde: { p: new THREE.Vector3(), q: new THREE.Quaternion(), h: .3 },
    hasta: { p: new THREE.Vector3(), q: qCara.clone(), h: .1 }, fase: i * 1.7, encima: 0 }));
  const panel = { mesh: null, halo: null, w: 1, h: 1, c: new THREE.Vector3(), rects: [], vertical: null };
  const uHalo = { uS: { value: new THREE.Vector2(1, 1) }, uI: { value: new THREE.Vector2(1, 1) }, uA: { value: 0 }, uRad: { value: .02 } };
  panel.halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ vertexShader: CIUDAD_VS, fragmentShader: HALO_FS, uniforms: uHalo,
    transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }));
  panel.halo.renderOrder = 9; panel.halo.frustumCulled = false; scene.add(panel.halo);
  const aviso = { mesh: null, t: -1, de: new THREE.Vector3(), a: new THREE.Vector3(), espera: 0, cuenta: 0 };

  let negocio = ORDEN[0], estado = 'caos', t = 0;   // estado: caos · armando · panel · desarmando; t: 0 (caos) … 1 (panel)
  let mezcla = 1, siguiente = null, elegido = -1, resalte = 0, encima = -1;
  const vivo = { extra: [], nueva: 0 };

  function pintarCartas() {
    const neg = NEGOCIOS[negocio];
    cartas.forEach(c => { const lz = dibujaPieza(c.tipo, neg[c.tipo]); c.asp = lz.width / lz.height;
      if (!c.mesh) c.mesh = plano(tex(lz), 20 + c.i); else { c.mesh.material.map.image = lz; c.mesh.material.map.needsUpdate = true; } });
  }
  function pintarPanel() {
    const { canvas, rects } = dibujaPanel(NEGOCIOS[negocio], vista.alto, vivo, elegido); panel.rects = rects; panel.asp = canvas.width / canvas.height;
    if (!panel.mesh) panel.mesh = plano(tex(canvas), 10);
    else { if (panel.mesh.material.map.image.width !== canvas.width) { panel.mesh.material.map.dispose(); panel.mesh.material.map = tex(canvas); } else { panel.mesh.material.map.image = canvas; panel.mesh.material.map.needsUpdate = true; } }
  }
  function frase() {
    const neg = NEGOCIOS[negocio];
    txt.textContent = estado === 'caos' || estado === 'desarmando' ? neg.antes : elegido >= 0 ? `${neg.modulos[elegido].n}: ${neg.modulos[elegido].linea}` : neg.despues;
    boton.textContent = estado === 'caos' || estado === 'desarmando' ? 'Automatízalo' : 'Ver cómo era antes';
  }

  /* ---------- layout: from the free area of the screen (what the controls and the room's own bars leave) ---------- */
  function colocar() {
    const aspect = innerWidth / innerHeight, alto = aspect < 1;
    const fov = alto ? Math.min(96, 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(26)) / aspect))) : 58;   // = sala.js (zone 03 opens the view in portrait)
    const caja = ui.getBoundingClientRect(), sx = px => px / innerWidth * 2 - 1, sy = px => 1 - px / innerHeight * 2;
    vista = alto
      ? { aspect, tan: Math.tan(THREE.MathUtils.degToRad(fov / 2)), alto, u0: -.92, u1: .92, v0: sy(innerHeight - 118), v1: sy(caja.bottom + 14) }
      : { aspect, tan: Math.tan(THREE.MathUtils.degToRad(fov / 2)), alto, u0: sx(caja.right + 36), u1: sx(innerWidth - 24 - 118 - 32), v0: sy(innerHeight - 120), v1: sy(64 + 24) };   // the right edge leaves the plan (.mapa-mini, 118 px) and Farol free
    if (panel.vertical !== alto || !panel.mesh) { panel.vertical = alto; pintarPanel(); }
    // the tool: as big as the free area allows, at its centre
    const hh = PANEL_D * vista.tan, hw = hh * aspect, libreW = (vista.u1 - vista.u0) * hw, libreH = (vista.v1 - vista.v0) * hh;
    panel.h = Math.min(libreH * .94, libreW * .96 / panel.asp); panel.w = panel.h * panel.asp;
    enVista((vista.u0 + vista.u1) / 2, (vista.v0 + vista.v1) / 2, PANEL_D, panel.c);
    panel.mesh.position.copy(panel.c); panel.mesh.quaternion.copy(qCara);
    panel.halo.position.copy(panel.c).addScaledVector(F, .002); panel.halo.quaternion.copy(qCara);
    const m = .14; panel.halo.scale.set(panel.w + m, panel.h + m, 1); uHalo.uS.value.set(panel.w + m, panel.h + m); uHalo.uI.value.set(panel.w, panel.h); uHalo.uRad.value = 28 / 1600 * panel.w;
    // the loose pieces, and the module each one flies to
    const sitios = alto ? CAOS_ALTO : CAOS_ANCHO, cuantos = {};
    cartas.forEach(c => { const s = sitios[c.i], [u, v] = libre(s.u, s.v);
      enVista(u, v, s.d, c.desde.p); c.desde.q.copy(qCara).multiply(new THREE.Quaternion().setFromAxisAngle(EJE_Z, s.rz)); c.desde.h = s.a * 2 * s.d * vista.tan;
      const r = panel.rects[c.mod], j = (cuantos[c.mod] = (cuantos[c.mod] || 0) + 1) - 1;
      const ox = (r.x + r.w / 2 - .5) * panel.w + (j - .5 * (c.mod === 0 || c.mod === 1 ? 1 : 0)) * .05, oy = (.5 - (r.y + r.h / 2)) * panel.h;
      c.hasta.p.copy(panel.c).addScaledVector(R, ox).addScaledVector(U, oy).addScaledVector(F, -.01); c.hasta.h = r.h * panel.h * .62; });
  }

  /* ---------- what you can do ---------- */
  function automatizar() {
    if (estado === 'caos' || estado === 'desarmando') { estado = 'armando'; aviso.espera = 0; }
    else { estado = 'desarmando'; elegido = -1; vivo.extra = []; vivo.nueva = 0; resalte = 0; pintarPanel(); aviso.t = -1; }
    frase();
  }
  function elegir(k, foco) {
    if (k === negocio || siguiente) return;
    radios.forEach(b => { const on = b.dataset.neg === k; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; if (on && foco) b.focus(); });
    siguiente = k;
  }
  radios.forEach(b => b.addEventListener('click', () => elegir(b.dataset.neg)));
  ui.querySelector('[role="radiogroup"]').addEventListener('keydown', e => {
    const i = ORDEN.indexOf(negocio), paso = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!paso) return; e.preventDefault(); e.stopPropagation();   // the arrows pick a business here (they don't change zone)
    elegir(ORDEN[(i + paso + ORDEN.length) % ORDEN.length], true);
  });
  boton.addEventListener('click', automatizar);
  ui.addEventListener('keydown', e => { if (e.key.startsWith('Arrow')) e.stopPropagation(); });   // inside the controls the arrows never change zone (sala.js listens on window)

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function rayo(e, cam) { const r = renderer.domElement.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cam); }
  let k = 0;   // how lit the zone is (sala.js)
  function tocado(e, cam) {   // → { carta } or { modulo } or null
    if (k < .6 || siguiente) return null; rayo(e, cam);
    if (estado === 'caos') { const hits = ray.intersectObjects(cartas.map(c => c.mesh)); if (!hits.length) return null;
      hits.sort((a, b) => b.object.renderOrder - a.object.renderOrder); return { carta: cartas.find(c => c.mesh === hits[0].object) }; }
    if (estado === 'panel') { const h = ray.intersectObject(panel.mesh)[0]; if (!h) return null; const x = h.uv.x, y = 1 - h.uv.y;
      const i = panel.rects.findIndex(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h); return i >= 0 ? { modulo: i } : null; }
    return null;
  }
  function pick(e, cam) { const h = tocado(e, cam); encima = h && h.carta ? h.carta.i : -1; return !!h; }
  function click(e, cam) {
    const h = tocado(e, cam); if (!h) return false;
    if (h.carta) automatizar(); else { elegido = elegido === h.modulo ? -1 : h.modulo; pintarPanel(); frase(); }
    return true;
  }

  /* ---------- a new request comes in on its own (after «Automatízalo») ---------- */
  function lanzarAviso() {
    const neg = NEGOCIOS[negocio], m = neg.modulos[0], n = aviso.cuenta++ % m.mas.length;
    const canal = neg.conecta[n % neg.conecta.length];
    const lz = dibujaAviso(canal, `Nueva: ${m.mas[n]}`);
    if (!aviso.mesh) aviso.mesh = plano(tex(lz), 40); else { aviso.mesh.material.map.image = lz; aviso.mesh.material.map.needsUpdate = true; }
    aviso.fila = [negocio === 'restaurante' ? `${m.hora + Math.floor(n / 2)}:${n % 2 ? '45' : '15'}` : negocio === 'barberia' ? `${m.hora + n}:30` : negocio === 'tienda' ? String(m.hora + n) : 'hoy', m.mas[n], 'nueva'];
    const r = panel.rects[0];
    aviso.a.copy(panel.c).addScaledVector(R, (r.x + r.w / 2 - .5) * panel.w).addScaledVector(U, (.5 - (r.y + r.h * .55)) * panel.h);
    enVista(vista.alto ? .7 : 1.05, vista.alto ? vista.v1 - .05 : .55, PANEL_D - .2, aviso.de); aviso.t = 0;
  }
  function llegaAviso() {
    vivo.extra = [aviso.fila, ...vivo.extra].slice(0, 4); vivo.nueva = 1; resalte = RESALTE_S; pintarPanel();
  }

  /* ---------- every frame ---------- */
  const tmpP = new THREE.Vector3(), tmpM = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), cam2 = new THREE.Vector3();
  let reloj = 3, kR = 0, subiendo = true, encendida = false, kAntes = 0;
  function render(cam, dt, kZona) {
    // the zone comes on and goes off with the room (sala.js); the city rises from the desk, and fades out
    subiendo = kZona > kAntes; kAntes = kZona;
    k = subiendo ? kZona : Math.max(0, Math.min(kZona, k - dt * 3));   // leaving: gone in a third of a second (the cards have no depth test: they'd float over the sweep)
    if (subiendo) kR = QUIETO ? 1 : Math.min(1, kR + dt / 1.2); else if (k < .02) kR = 0;
    const on = k > .6; ui.classList.toggle('is-on', on); ui.inert = !on; document.body.classList.toggle('caos-on', on);
    if (k < .002) {   // left the zone: next time, the mess again
      if (estado !== 'caos') { estado = 'caos'; t = 0; elegido = -1; vivo.extra = []; vivo.nueva = 0; resalte = 0; aviso.t = -1; pintarPanel(); frase(); }
      encendida = false; encima = -1; return;
    }
    if (!encendida) { encendida = true; colocar(); }   // the screen may have changed while you were away
    if (!QUIETO) reloj += dt;
    uCiudad.uT.value = reloj; uCiudad.uR.value = QUIETO ? 1 : vaiven(kR); uCiudad.uK.value = QUIETO ? k : (kR > 0 ? Math.min(1, k * 1.6) : 0); uMesa.uK.value = uCiudad.uK.value;

    // another business: the pieces fade out, change, and come back
    if (siguiente) { mezcla = Math.max(0, mezcla - dt / CAMBIO_S);
      if (mezcla === 0) { negocio = siguiente; siguiente = null; elegido = -1; vivo.extra = []; vivo.nueva = 0; resalte = 0; aviso.t = -1; aviso.cuenta = 0; pintarCartas(); pintarPanel(); colocar(); frase(); } }
    else mezcla = Math.min(1, mezcla + dt / CAMBIO_S);

    if (estado === 'armando') { t = Math.min(1, t + dt / ARMAR_S); if (t === 1) estado = 'panel'; }
    else if (estado === 'desarmando') { t = Math.max(0, t - dt / DESARMAR_S); if (t === 0) estado = 'caos'; }

    // the tool fades in as the pieces land on it
    const pa = clamp01((t - .5) / .4);
    panel.mesh.material.opacity = suave(pa) * mezcla * k; panel.mesh.visible = panel.mesh.material.opacity > .002;
    panel.mesh.scale.set(panel.w * (.96 + .04 * suave(pa)), panel.h * (.96 + .04 * suave(pa)), 1);
    uHalo.uA.value = suave(pa) * mezcla * k * (.75 + (QUIETO ? 0 : .25 * Math.sin(reloj * 1.4)));

    cam2.copy(cam.position);
    cartas.forEach(c => {
      const ki = QUIETO ? t : vaiven(clamp01((t - c.i * .05) / .75));
      c.encima += ((encima === c.i && estado === 'caos' ? 1 : 0) - c.encima) * (1 - Math.exp(-dt * 10));
      const bob = QUIETO ? 0 : Math.sin(reloj * .9 + c.fase) * .012 * (1 - ki);
      if (QUIETO) { c.mesh.position.copy(c.desde.p); c.mesh.quaternion.copy(c.desde.q); }
      else {   // a curve that comes a little towards you, then settles on its module
        tmpM.copy(c.desde.p).lerp(c.hasta.p, .5).addScaledVector(F, -.22).addScaledVector(U, .04);
        const u = 1 - ki; tmpP.set(0, 0, 0).addScaledVector(c.desde.p, u * u).addScaledVector(tmpM, 2 * u * ki).addScaledVector(c.hasta.p, ki * ki);
        c.mesh.position.copy(tmpP).addScaledVector(U, bob); tmpQ.copy(c.desde.q).slerp(c.hasta.q, ki); c.mesh.quaternion.copy(tmpQ);
        c.mesh.rotateZ(QUIETO ? 0 : Math.sin(reloj * .6 + c.fase) * .012 * (1 - ki));
      }
      const h = (QUIETO ? c.desde.h : THREE.MathUtils.lerp(c.desde.h, c.hasta.h, ki)) * (1 + .04 * c.encima);
      c.mesh.scale.set(h * c.asp, h, 1);
      c.mesh.material.opacity = (QUIETO ? 1 - suave(clamp01(t / .9)) : 1 - suave(clamp01((ki - .7) / .28))) * mezcla * k;
      c.mesh.visible = c.mesh.material.opacity > .002;
      c.dist = c.mesh.position.distanceToSquared(cam2);
    });
    [...cartas].sort((a, b) => b.dist - a.dist).forEach((c, j) => { c.mesh.renderOrder = 20 + j; });   // nearer on top (no depth test: they float in front of the room)

    // after: every few seconds a new request flies in and the tool takes it
    if (estado === 'panel' && !siguiente) {
      if (aviso.t < 0) { aviso.espera += dt; if (aviso.espera >= AVISO_CADA_S) { aviso.espera = 0; if (QUIETO) { lanzarAviso(); aviso.t = -1; llegaAviso(); } else lanzarAviso(); } }
      else { aviso.t = Math.min(1, aviso.t + dt / AVISO_VUELO_S); const q = entra(aviso.t);
        tmpM.copy(aviso.de).lerp(aviso.a, .5).addScaledVector(U, .12);
        aviso.mesh.position.set(0, 0, 0).addScaledVector(aviso.de, (1 - q) * (1 - q)).addScaledVector(tmpM, 2 * (1 - q) * q).addScaledVector(aviso.a, q * q);
        aviso.mesh.quaternion.copy(qCara); const s = (vista.alto ? .2 : .26) * (1 - .45 * q); aviso.mesh.scale.set(s * 560 / 150, s, 1);
        if (aviso.t === 1) { aviso.t = -1; llegaAviso(); } }
      if (resalte > 0) { resalte -= dt; if (resalte <= 0) { vivo.nueva = 0; pintarPanel(); } }
    }
    if (aviso.mesh) { const a = aviso.t < 0 ? 0 : Math.min(1, aviso.t * 6) * (1 - clamp01((aviso.t - .82) / .18)); aviso.mesh.material.opacity = a * k; aviso.mesh.visible = a > .002; }

    const a = renderer.autoClear; renderer.autoClear = false; renderer.render(scene, cam); renderer.autoClear = a;
  }

  /* ---------- start ---------- */
  pintarCartas(); colocar(); frase();
  // the canvases use the web's fonts: once they are in, draw again (until then they'd be in the fallback)
  if (document.fonts && document.fonts.load) Promise.all(['700 30px "Schibsted Lateral"', 'italic 500 40px "Fraunces"'].map(f => document.fonts.load(f)))
    .then(() => { pintarCartas(); pintarPanel(); }).catch(err => console.warn('[caos] fuentes', err));
  addEventListener('resize', () => { if (encendida) colocar(); });
  if ('ResizeObserver' in window) new ResizeObserver(() => { if (encendida) colocar(); }).observe(ui);
  return { scene, render, pick, click, get estado() { return estado; }, automatizar, elegir: k2 => elegir(k2) };
}
