/* ==========================================================================
   lab/barrido.js — el barrido de plano (desde backup-antes-holomesa).
   Al moverte entre zonas, una línea de escaneo cruza la pantalla y deja la sala
   dibujada como un plano: sus aristas en tinta azul fría sobre azul noche, con la
   cuadrícula del suelo. Al llegar, otra pasada en el mismo sentido devuelve la foto.
   · createBarrido({ THREE, renderer, scene, excluir, suelo }) → { render(cam, dt, on) }
   · Las aristas se sacan una vez (EdgesGeometry de cada malla de la sala, ya en
     coordenadas del mundo) y respetan la profundidad de la sala: solo se ven las de delante.
   · Movimiento reducido: sin pasada, un fundido corto.
   ========================================================================== */
const TINTA = [0.66, 0.79, 1.0];   // #a9c9ff
const FONDO = [0.035, 0.075, 0.16];   // #09132a, a deep plan blue
const VEL = 1.9;   // pantallas por segundo de la línea de escaneo
const BORDE = 0.05;   // el ancho del difuminado de la pasada (en pantallas)
const INICIO = -0.25, FIN = 1.3;   // la pasada empieza y acaba fuera de la pantalla (va en diagonal)

const VERT_LINEA = /* glsl */`
  varying float vProf;
  void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vProf = -mv.z; gl_Position = projectionMatrix * mv; }`;
const FRAG_COMUN = /* glsl */`
  uniform vec2 uRes; uniform float uA, uB, uK;
  // where the scan has passed: between uA and uB, along a slight diagonal
  float tapa() { vec2 p = gl_FragCoord.xy / uRes; float x = p.x * .86 + (1.0 - p.y) * .14;
    return smoothstep(uA - ${BORDE.toFixed(3)}, uA, x) * (1.0 - smoothstep(uB, uB + ${BORDE.toFixed(3)}, x)); }`;
const FRAG_LINEA = /* glsl */`
  ${FRAG_COMUN}
  uniform vec3 uColor; uniform float uAlfa; varying float vProf;
  void main() { float lejos = 1.0 - smoothstep(3.0, 20.0, vProf) * .6;
    gl_FragColor = vec4(uColor, uAlfa * lejos * tapa() * uK); }`;
const VERT_QUAD = /* glsl */`void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const FRAG_QUAD = /* glsl */`
  ${FRAG_COMUN}
  uniform vec3 uFondo, uColor;
  void main() { vec2 p = gl_FragCoord.xy / uRes; float x = p.x * .86 + (1.0 - p.y) * .14;
    // the scan line itself: a thin bright edge where the plan starts (and, on the way out, where it ends)
    float fila = exp(-abs(x - uB) * 90.0) * step(uB, 1.2) * step(-.2, uB) + exp(-abs(x - uA) * 90.0) * step(uA, 1.2) * step(-.2, uA);
    float a = tapa() * .95;
    vec3 c = mix(uFondo, uColor, fila * .9);
    gl_FragColor = vec4(c, max(a, fila * .75) * uK); }`;

export function createBarrido({ THREE, renderer, scene, excluir = () => false, suelo = null }) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const res = new THREE.Vector2();
  const U = { uRes: { value: res }, uA: { value: INICIO }, uB: { value: INICIO }, uK: { value: 0 } };

  // the room's edges, in world coordinates, as one line set. The pieces are noted now (sala.js merges them right after:
  // their data stays here); the edges are worked out in 8 ms slices while the page is idle (all at once froze the load ~0,6 s)
  scene.updateMatrixWorld(true);
  const pos = [], v = new THREE.Vector3(), piezas = [];
  scene.traverse(o => {
    if (!o.isMesh || excluir(o)) return;
    const g = o.geometry; if (!g || !g.attributes.position || g.attributes.position.count > 8000) return;
    piezas.push([g, o.matrixWorld.clone()]);
  });
  let listo = false;
  const luego = f => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 400 }) : setTimeout(f, 16));
  function aristas() {
    const t0 = performance.now();
    while (piezas.length && performance.now() - t0 < 8) { const [g, mw] = piezas.shift(); const e = new THREE.EdgesGeometry(g, 30), p = e.attributes.position;
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(mw); pos.push(v.x, v.y, v.z); }
      e.dispose(); }
    if (piezas.length) { luego(aristas); return; }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeBoundingSphere(); listo = true;
  }
  const lineaMat = (alfa) => new THREE.ShaderMaterial({ vertexShader: VERT_LINEA, fragmentShader: FRAG_LINEA, transparent: true, depthWrite: false,
    uniforms: { ...U, uColor: { value: new THREE.Vector3(...TINTA) }, uAlfa: { value: alfa } } });
  const plano = new THREE.Scene();
  const geo = new THREE.BufferGeometry();
  plano.add(new THREE.LineSegments(geo, lineaMat(.92))); luego(aristas);

  // the floor grid: a line every 50 cm (the plan's module), fainter than the furniture
  if (suelo) {
    const { x0, x1, z0, z1, y, paso = .5 } = suelo, gp = [];
    for (let x = Math.ceil(x0 / paso) * paso; x <= x1; x += paso) gp.push(x, y, z0, x, y, z1);
    for (let z = Math.ceil(z0 / paso) * paso; z <= z1; z += paso) gp.push(x0, y, z, x1, y, z);
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
    plano.add(new THREE.LineSegments(gg, lineaMat(.24)));
  }

  // the dark-blue ground the lines are drawn on (full screen, over the photo and the room)
  const fondoS = new THREE.Scene(), fondoC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  fondoS.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: VERT_QUAD, fragmentShader: FRAG_QUAD,
    transparent: true, depthTest: false, depthWrite: false,
    uniforms: { ...U, uFondo: { value: new THREE.Vector3(...FONDO) }, uColor: { value: new THREE.Vector3(...TINTA) } } })));

  // the scan: on → uB runs across (the plan covers the screen); off → uA runs after it (the photo comes back)
  let tA = INICIO, tB = INICIO, k = 0;
  function render(cam, dt, on) {
    if (reduce) { k += ((on ? 1 : 0) - k) * (1 - Math.exp(-dt * 6)); tA = INICIO; tB = FIN; }
    else {
      k = 1;
      if (on) { tB = Math.min(FIN, tB + dt * VEL); tA = Math.max(INICIO, tA - dt * VEL); }
      else if (tB > INICIO) { tA = Math.min(FIN, tA + dt * VEL); if (tA >= FIN) { tA = INICIO; tB = INICIO; } }
    }
    const visible = reduce ? k > .003 : tB > INICIO && tA < FIN;
    if (!visible || !listo) return;   // in the first second, before its edges are ready, there's no sweep
    renderer.getDrawingBufferSize(res);
    U.uA.value = tA; U.uB.value = tB; U.uK.value = k;
    const a = renderer.autoClear; renderer.autoClear = false;
    renderer.render(fondoS, fondoC); renderer.render(plano, cam);
    renderer.autoClear = a;
  }
  return { render };
}
