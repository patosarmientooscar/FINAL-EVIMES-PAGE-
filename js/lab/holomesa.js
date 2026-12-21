/* ==========================================================================
   lab/holomesa.js — zona 03 como holomesa (desde backup-antes-holomesa).
   La mesa del despacho se convierte en una mesa de luz con el plano del sistema
   (cuadrícula, cada puesto como un nodo sobre el carril por donde viaja la reserva)
   y cada monitor, en un panel de cristal esmerilado de verdad: desenfoca lo que hay
   detrás (la pared de la foto, no el monitor), con canto brillante, marcas de corte
   y un haz de luz que lo une a la mesa. Lo usa js/lab/software-puestos.js:
     const holo = createHolomesa({ THREE, renderer, P, scene })
     holo.pantalla(tex)                → el material de la pantalla (cristal donde la app es oscura)
     holo.panel(g, s, w, h, cx, cy, cz) → el cristal, el canto, las marcas y el haz de un puesto
     holo.mesa(nodos)                  → la mesa de luz (nodos: [{ y, n, k }] en metros de la planta)
     holo.antes(cam, k, puestos, dt)   → cada fotograma, antes de dibujar: copia el fondo y ajusta
   k (0 → 1) = cuánto está encendida la holomesa (sala.js: zona 03, con la cámara quieta).
   ========================================================================== */
const VIDRIO = 0x9ec0ff;                     // the glass's tint, the plan's cool ink
const TINTA = 'rgba(170, 201, 255, ';         // the light table's lines
const NARANJA = '#ff7a22';
const DESENFOQUE = 22;                       // px of frost (at device pixel ratio 1)
const MESA = { x0: 7.02, x1: 7.78, y0: 7.35, y1: 11.45, h: .763 };   // the desk top in the photo (plan metres)

const VERT = /* glsl */`
  varying vec2 vUv; varying vec3 vN; varying vec3 vV;
  void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
// the frost: what's behind (copied from the frame), blurred with a rotated spiral of taps; the grain is the glass's own
const ESMERILADO = /* glsl */`
  uniform sampler2D tFondo; uniform vec2 uRes, uOff; uniform float uBlur, uHolo; uniform vec3 uTinte;
  float h12(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  vec3 esmerilado() { vec2 uv = gl_FragCoord.xy / uRes + uOff; float a0 = h12(gl_FragCoord.xy) * 6.2831; vec3 c = vec3(0.0);
    for (int i = 0; i < 16; i++) { float fi = float(i); float r = sqrt((fi + .5) / 16.0) * uBlur; float a = a0 + fi * 2.39996;
      c += texture2D(tFondo, clamp(uv + vec2(cos(a), sin(a)) * r / uRes, vec2(.002), vec2(.998))).rgb; }
    return c / 16.0 * .58 + uTinte * .09; }`;
const FRAG_LOSA = /* glsl */`
  ${ESMERILADO}
  uniform float uLuz; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
  void main() { vec3 c = esmerilado();
    float fr = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.4);
    c += fr * .32 * vec3(.82, .9, 1.0);                                       // the edge catches the light
    c += smoothstep(.45, 1.0, vUv.y * .65 + (1.0 - vUv.x) * .35) * .05;       // a soft sheen, top left
    float raya = vUv.x * .8 + vUv.y; c += (exp(-pow((raya - 1.05) * 9.0, 2.0)) * .07 + exp(-pow((raya - 1.22) * 22.0, 2.0)) * .05) * vec3(.9, .95, 1.0);   // two light streaks across
    c += uLuz * vec3(1.0, .55, .25) * .06;                                     // hover: a warm breath
    gl_FragColor = vec4(c, uHolo); }`;
const FRAG_PANTALLA = /* glsl */`
  ${ESMERILADO}
  uniform sampler2D map; uniform vec3 color; uniform float uVidrio; varying vec2 vUv;
  void main() { vec3 t = pow(texture2D(map, vUv).rgb * color, vec3(1.0 / 2.2));
    float l = max(t.r, max(t.g, t.b)), vidrio = (1.0 - smoothstep(.07, .2, l)) * uVidrio * uHolo;   // where the app is dark, glass
    gl_FragColor = vec4(mix(t, esmerilado(), vidrio), 1.0); }`;
const FRAG_HAZ = /* glsl */`
  uniform float uHolo, uLuz; uniform vec3 uColor; varying vec2 vUv;
  void main() { float a = pow(1.0 - vUv.y, 1.6) * (1.0 - pow(abs(vUv.x - .5) * 2.0, 3.0));
    float rayas = .75 + .25 * sin(vUv.x * 120.0);
    gl_FragColor = vec4(uColor * a * rayas * (.34 + uLuz * .22) * uHolo, 1.0); }`;

export function createHolomesa({ THREE, renderer, P, scene }) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const res = new THREE.Vector2(1, 1), tam = new THREE.Vector2(), cero = new THREE.Vector2();
  const U = { tFondo: { value: null }, uRes: { value: res }, uBlur: { value: DESENFOQUE }, uHolo: { value: 0 }, uTinte: { value: new THREE.Color(VIDRIO) } };
  const vivos = [];   // per post: { off, luz, lineas, marcas, haz }

  function pantalla(tex) {
    const off = new THREE.Vector2();
    const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG_PANTALLA, transparent: true,   // transparent: drawn after its glass (renderOrder)
      uniforms: { ...U, uOff: { value: off }, map: { value: tex }, color: { value: new THREE.Color(.85, .85, .85) }, uVidrio: { value: .88 } } });
    m.color = m.uniforms.color.value;   // software-puestos.js brightens it on hover (mat.color.setScalar)
    m.userData.off = off;
    return m;
  }

  function panel(g, s, w, h, cx, cy, cz) {
    const lap = !!s.lap, sw = w * 1.04 + (lap ? .016 : .024), sh = h * 1.06 + (lap ? .016 : .024), grosor = lap ? .006 : .02;
    const off = s.mat.userData.off, luz = { value: 0 };
    // the slab: thick frosted glass, the screen floating 1–2 cm in front of it (parallax as the view moves).
    // The monitors' slab ignores depth: the room's 3D monitor (invisible under the photo) would cut a ring out of it.
    // The laptop's keeps it: the photo's chair is in front of the laptop.
    const geo = new THREE.BoxGeometry(sw, sh, grosor), hueco = lap ? .0012 : .012;
    const losa = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG_LOSA, transparent: true, depthWrite: false, depthTest: lap,
      uniforms: { ...U, uOff: { value: off }, uLuz: luz } }));
    losa.position.set(cx, cy, cz - grosor / 2 - hueco); losa.renderOrder = 1; s.mesh.renderOrder = 2; g.add(losa);
    // its lit edge
    const canto = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0xd6e4ff, transparent: true, opacity: 0, toneMapped: false, depthWrite: false, depthTest: lap }));
    canto.position.copy(losa.position); canto.renderOrder = 1; g.add(canto);
    // crop marks just outside the corners, like a drawing's registration marks
    const m = [], d = lap ? .008 : .014, b = lap ? .018 : .032, X = sw / 2 + d, Y = sh / 2 + d;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.push(sx * X, sy * Y, 0, sx * (X - b), sy * Y, 0, sx * X, sy * Y, 0, sx * X, sy * (Y - b), 0);
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(m, 3));
    const marcas = new THREE.LineSegments(mg, new THREE.LineBasicMaterial({ color: 0xa9c9ff, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }));
    marcas.position.set(cx, cy, cz); g.add(marcas);
    // the beam: light rising from the table to the glass (not under the laptop: it sits on the table)
    let haz = null;
    if (!lap) { const alto = cy - sh / 2 - .015;
      haz = new THREE.Mesh(new THREE.PlaneGeometry(sw * .86, alto), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG_HAZ,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uHolo: U.uHolo, uLuz: luz, uColor: { value: new THREE.Color(.62, .76, 1) } } }));
      haz.position.set(cx, .012 + alto / 2, cz - .03); g.add(haz); }
    vivos.push({ s, off, luz, canto, marcas, sh });
  }

  // the light table: the system's plan drawn on the desk (static texture; the moving booking is the module's own point)
  function mesa(nodos) {
    const ppm = 600, W = Math.round((MESA.x1 - MESA.x0) * ppm), H = Math.round((MESA.y1 - MESA.y0) * ppm);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const X = x => (x - MESA.x0) * ppm, Y = y => (MESA.y1 - y) * ppm;
    g.fillStyle = 'rgba(7, 12, 24, .9)'; g.fillRect(0, 0, W, H);
    // the grid: 5 cm, and every 25 cm a stronger line
    for (let k = 0, x = MESA.x0; x <= MESA.x1 + 1e-6; x += .05, k++) { g.fillStyle = TINTA + (k % 5 ? .07 : .16) + ')'; g.fillRect(X(x), 0, 1.5, H); }
    for (let k = 0, y = MESA.y0; y <= MESA.y1 + 1e-6; y += .05, k++) { g.fillStyle = TINTA + (k % 5 ? .07 : .16) + ')'; g.fillRect(0, Y(y), W, 1.5); }
    // frame and crop marks
    g.strokeStyle = TINTA + '.5)'; g.lineWidth = 2; g.strokeRect(X(MESA.x0 + .025), Y(MESA.y1 - .025), (MESA.x1 - MESA.x0 - .05) * ppm, (MESA.y1 - MESA.y0 - .05) * ppm);
    // the rail the booking travels on (the module draws its point at x 7.5)
    g.fillStyle = TINTA + '.35)'; g.fillRect(X(7.485), Y(11.0), 2, (11.0 - 7.8) * ppm); g.fillRect(X(7.515), Y(11.0), 2, (11.0 - 7.8) * ppm);
    // each post: a node on the rail, its box under the glass and its name, written to be read from the chair
    g.font = `800 ${Math.round(.068 * ppm)}px 'Schibsted Lateral', 'Schibsted Grotesk', system-ui, sans-serif`;
    const ultimo = Math.min(...nodos.map(n => n.y));   // the right-most post: its name would run off the view, so it ends at its node instead
    nodos.forEach(n => {
      g.strokeStyle = TINTA + '.75)'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(X(7.4), Y(n.y + .15), .26 * ppm, .3 * ppm, 10); g.stroke();
      g.fillStyle = NARANJA; g.beginPath(); g.arc(X(7.5), Y(n.y), 9, 0, Math.PI * 2); g.fill();
      g.strokeStyle = TINTA + '.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(7.36), Y(n.y)); g.lineTo(X(7.4), Y(n.y)); g.stroke();
      // lying on the desk: the text runs to the viewer's right (plan y down) and its top points away (plan x up)
      const fin = n.y === ultimo, largo = n.n ? g.measureText(n.n + ' ').width + 6 + g.measureText(n.k).width : g.measureText(n.k).width;
      g.save(); g.translate(X(7.3), Y(fin ? n.y - .14 : n.y + .14)); g.rotate(Math.PI / 2); if (fin) g.translate(-largo, 0);
      if (n.n) { g.fillStyle = NARANJA; g.fillText(n.n, 0, 0); g.translate(g.measureText(n.n + ' ').width + 6, 0); }
      g.fillStyle = 'rgba(241, 239, 234, .92)'; g.fillText(n.k, 0, 0); g.restore();
    });
    // the dimension between the outer posts, along the front edge
    const ys = nodos.map(n => n.y), a = Math.max(...ys), b = Math.min(...ys);
    g.strokeStyle = TINTA + '.45)'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(7.1), Y(a)); g.lineTo(X(7.1), Y(b));
    for (const y of [a, b]) { g.moveTo(X(7.07), Y(y)); g.lineTo(X(7.13), Y(y)); } g.stroke();
    // feathered edges: the photo's desk and this one never match to the millimetre
    g.globalCompositeOperation = 'destination-in';
    const fx = g.createLinearGradient(0, 0, W, 0); fx.addColorStop(0, 'rgba(0,0,0,0)'); fx.addColorStop(.1, '#000'); fx.addColorStop(.9, '#000'); fx.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = fx; g.fillRect(0, 0, W, H);
    const fy = g.createLinearGradient(0, 0, 0, H); fy.addColorStop(0, 'rgba(0,0,0,0)'); fy.addColorStop(.025, '#000'); fy.addColorStop(.975, '#000'); fy.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = fy; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const grupo = new THREE.Group(); scene.add(grupo);
    const plano = new THREE.Mesh(new THREE.PlaneGeometry(MESA.x1 - MESA.x0, MESA.y1 - MESA.y0),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    plano.rotation.x = -Math.PI / 2; plano.position.copy(P((MESA.x0 + MESA.x1) / 2, (MESA.y0 + MESA.y1) / 2, MESA.h)); grupo.add(plano);
    // the scanner: a thin line of light crossing the table, slowly (none with reduced motion)
    const scan = new THREE.Mesh(new THREE.PlaneGeometry(MESA.x1 - MESA.x0 - .06, .018), new THREE.MeshBasicMaterial({ color: 0x9ec0ff, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    scan.rotation.x = -Math.PI / 2; grupo.add(scan);
    mesaObj = { plano, scan, t: 0 };
  }
  let mesaObj = null;

  const v = new THREE.Vector3(), w2 = new THREE.Vector3();
  function antes(cam, k, puestos, dt, abierto = -1) {
    U.uHolo.value = k;
    // up close the glass is quieter: less frost behind the app, so the text reads
    puestos.forEach((s, i) => { const u = s.mat.uniforms.uVidrio; u.value += ((i === abierto ? .5 : .88) - u.value) * Math.min(1, dt * 5); });
    if (mesaObj) { mesaObj.plano.material.opacity = k * .96; mesaObj.t = (mesaObj.t + dt / 7) % 1;
      const y = MESA.y1 - .05 - mesaObj.t * (MESA.y1 - MESA.y0 - .1);
      mesaObj.scan.position.copy(P((MESA.x0 + MESA.x1) / 2, y, MESA.h + .001)); mesaObj.scan.material.opacity = reduce ? 0 : k * .5; }
    vivos.forEach(p => { const on = Math.max(p.s.h || 0, (p.s.flash || 0) * .8);
      p.luz.value = on; p.canto.material.opacity = k * (.4 + on * .45); p.marcas.material.opacity = k * (.55 + on * .35);
      // the frost samples what's ABOVE the panel by its own height: the wall behind, not the photo's monitor
      p.s.mesh.localToWorld(v.set(0, p.sh / 2, 0)).project(cam); p.s.mesh.localToWorld(w2.set(0, -p.sh / 2, 0)).project(cam);
      p.off.set(0, Math.max(0, (v.y - w2.y) / 2) * 1.04); });
    if (k < .003) return;
    // the frame so far (photo + room) is what the glass blurs
    renderer.getDrawingBufferSize(tam);
    if (!U.tFondo.value || U.tFondo.value.image.width !== tam.x || U.tFondo.value.image.height !== tam.y) {
      if (U.tFondo.value) U.tFondo.value.dispose();
      const t = new THREE.FramebufferTexture(tam.x, tam.y); t.minFilter = t.magFilter = THREE.LinearFilter; U.tFondo.value = t; res.copy(tam);
      U.uBlur.value = DESENFOQUE * renderer.getPixelRatio();
    }
    renderer.copyFramebufferToTexture(cero, U.tFondo.value);
  }
  return { pantalla, panel, mesa, antes };
}
