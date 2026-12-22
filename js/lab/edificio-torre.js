/* ==========================================================================
   lab/edificio-torre.js — las piezas del edificio de la zona 02 (las monta js/lab/edificio3d.js), en metros reales:
   · crearTorre: una torre de bronce y cristal de 22 plantas; cada planta es un grupo propio (se levantan para abrir una).
   · crearMundo: su parcela: el suelo es una foto aérea (un campo de golf con un lago; su plaza vacía, en el centro, es el solar)
     y el horizonte, una foto de la ciudad a lo lejos, de día y de noche, en un anillo; el cielo va del atardecer a la noche.
   · CUARTOS: las habitaciones de la casa en 3D (js/lab/torre-glb.js), con dónde se para la cámara en cada una.
   La torre de crearTorre es el boceto que se ve en la mesa mientras se descarga la de verdad (torre.glb).
   ========================================================================== */
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const TORRE = { W: 24, D: 18, FH: 3.4, N: 22, LOSA: .45 };

/* ---------- la torre ---------- */
export function crearTorre(THREE) {
  const { W, D, FH, N, LOSA } = TORRE, H = FH - LOSA;
  const bronce = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, metalness: .85, roughness: .32 });
  const losa = new THREE.MeshStandardMaterial({ color: 0xd8d2c8, roughness: .8 });
  const vidrio = new THREE.MeshStandardMaterial({ color: 0x24323c, metalness: .95, roughness: .06, transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide });
  const lados = (w, d, h, y, inset = 0) => mergeGeometries([[0, -d / 2 + inset, 0], [0, d / 2 - inset, Math.PI], [-w / 2 + inset, 0, Math.PI / 2], [w / 2 - inset, 0, -Math.PI / 2]].map(([x, z, ry], i) => {
    const g = new THREE.PlaneGeometry((i < 2 ? w : d) - inset * 2, h); g.rotateY(ry); g.translate(x, y, z); return g; }));
  const gLosa = new THREE.BoxGeometry(W + 1.2, LOSA, D + 1.2).translate(0, LOSA / 2, 0);
  const gVidrio = lados(W, D, H, LOSA + H / 2), gDentro = lados(W, D, H, LOSA + H / 2, .7);
  const aletas = [];
  for (let x = -W / 2; x <= W / 2 + .01; x += 2) for (const z of [-D / 2 - .45, D / 2 + .45]) aletas.push(new THREE.BoxGeometry(.22, H, .9).translate(x, LOSA + H / 2, z));
  for (let z = -D / 2 + 2; z <= D / 2 - 1.99; z += 2) for (const x of [-W / 2 - .45, W / 2 + .45]) aletas.push(new THREE.BoxGeometry(.9, H, .22).translate(x, LOSA + H / 2, z));
  const gAletas = mergeGeometries(aletas);
  const grupo = new THREE.Group(), plantas = [];
  let s = 13; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < N; i++) {
    const g = new THREE.Group(); g.position.y = i * FH; grupo.add(g);
    const m = (geo, mat, sombra = true) => { const o = new THREE.Mesh(geo, mat); o.castShadow = sombra; o.receiveShadow = true; g.add(o); return o; };
    m(gLosa, losa); m(gAletas, bronce);
    const dentro = new THREE.MeshBasicMaterial({ color: 0x15191e, side: THREE.DoubleSide, toneMapped: false });
    const caja = m(gDentro, dentro, false), cristal = m(gVidrio, vidrio, false); cristal.renderOrder = 2;
    plantas.push({ g, dentro, caja, cristal, luz: rnd() < .72 ? .45 + rnd() * .55 : .06, y0: i * FH });
  }
  // the crown: four bronze corners and a lit ring
  const corona = new THREE.Group(); corona.position.y = N * FH; grupo.add(corona);
  const losaTop = new THREE.Mesh(gLosa, losa); losaTop.castShadow = true; corona.add(losaTop);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const c = new THREE.Mesh(new THREE.BoxGeometry(1.2, 10, 1.2), bronce); c.position.set(x * (W / 2 - .6), 5.4, z * (D / 2 - .6)); c.castShadow = true; corona.add(c); }
  const anillo = new THREE.MeshBasicMaterial({ color: 0x2a1c10, toneMapped: false });
  for (const [w, d, x, z] of [[W, 1, 0, -D / 2 + .5], [W, 1, 0, D / 2 - .5], [1, D, -W / 2 + .5, 0], [1, D, W / 2 - .5, 0]]) { const a = new THREE.Mesh(new THREE.BoxGeometry(w, .9, d), anillo); a.position.set(x, 10, z); corona.add(a); }
  return { grupo, plantas, corona, anillo, mats: { bronce, losa, vidrio }, altura: N * FH + 10.5 };
}

/* ---------- el mundo de alrededor ---------- */
const CIELO_VS = `varying vec3 vD; void main() { vD = normalize(position); gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.)).xyww; }   // on the far plane: never clipped, whatever the camera's far`;
const CIELO_FS = `
precision highp float; uniform vec3 uSol, uNiebla; uniform float uNoche; varying vec3 vD;
float h(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
void main() {
  float y = max(vD.y, 0.), s = max(dot(vD, normalize(uSol)), 0.);
  vec3 arribaD = vec3(.33, .43, .62), horD = vec3(1., .62, .36), arribaN = vec3(.012, .018, .045), horN = vec3(.06, .07, .13);
  vec3 c = mix(mix(horD, arribaD, pow(y, .45)), mix(horN, arribaN, pow(y, .5)), uNoche);
  c += vec3(1., .55, .25) * (pow(s, 12.) * .6 + pow(s, 400.) * 3.) * (1. - uNoche);
  vec3 q = floor(vD * 260.); c += step(.997, h(q)) * uNoche * smoothstep(.05, .3, vD.y) * .8;
  c = vD.y < 0. ? uNiebla : mix(uNiebla, c, smoothstep(0., .07, vD.y));   // the horizon melts into the fog: no line where the ground ends
  gl_FragColor = vec4(c, 1.);
}`;
// the ground and the horizon are photographs (assets/lab/torre/suelo.webp: a top-down aerial view of a golf course with a lake,
// its empty plaza in the middle = the tower's site; horizonte-dia|noche.webp: the view to the city, on a ring far away)
export const SUELO_M = 520;               // m: the aerial photo's side (its trees ~7 m across, its plaza 70 × 104 m)
const TEJAS = 7, ESQUINA = .4;            // the ground is 7 × 7 photos wide: the real one in the middle; around it, its corner without the plaza, mirrored
const SUELO_FS = `
  {
    vec2 t = vMapUv, c = t;
    if (floor(t.x) != 0. || floor(t.y) != 0.) c = abs(fract(t / ${ESQUINA.toFixed(2)} * .5) * 2. - 1.) * ${ESQUINA.toFixed(2)};   // outside the middle: the corner, mirrored (no seams)
#if __VERSION__ >= 300
    diffuseColor *= textureGrad(map, c, dFdx(t), dFdy(t));   // the mip from the real footprint: no lines where the tiles meet
#else
    diffuseColor *= texture2D(map, c);
#endif
    vec2 e = abs(t - .5);
    diffuseColor.rgb = mix(diffuseColor.rgb, uMedio, smoothstep(${(TEJAS / 2 - 1.3).toFixed(1)}, ${(TEJAS / 2).toFixed(1)}, max(e.x, e.y)));   // the far edge: its mean colour (and the fog)
  }`;
const HOR_VS = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const HOR_FS = `
uniform sampler2D uDia, uNoche; uniform float uMix; uniform vec3 uNiebla; varying vec2 vUv;
void main() {
  vec2 q = vec2(abs(fract(vUv.x * .5) * 2. - 1.), .36 + vUv.y * .64);   // the top 64 % of the photo, then mirrored: four copies round the ring, no seam
  vec3 c = mix(texture2D(uDia, q).rgb, texture2D(uNoche, q).rgb, uMix);
  c = mix(uNiebla, c, smoothstep(0., .14, vUv.y));             // the bottom melts into the fog where the ground ends
  gl_FragColor = vec4(c, smoothstep(1., .72, vUv.y));          // the top melts into the sky
  #include <colorspace_fragment>
}`;
export function crearMundo(THREE, scene) {
  scene.fog = new THREE.Fog(0xf3a364, 650, 2300);
  const uCielo = { uSol: { value: new THREE.Vector3(1, .14, -.4) }, uNoche: { value: 0 }, uNiebla: { value: scene.fog.color } };
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(2400, 32, 16), new THREE.ShaderMaterial({ vertexShader: CIELO_VS, fragmentShader: CIELO_FS, uniforms: uCielo, side: THREE.BackSide, depthWrite: false, fog: false })); cielo.frustumCulled = false; cielo.renderOrder = -1;
  scene.add(cielo);
  const carga = (url, fin) => new THREE.TextureLoader().load(url, t => { fin && fin(t); t.needsUpdate = true; });
  const srgb = t => { t.colorSpace = THREE.SRGBColorSpace; return t; };
  const pequeno = Math.min(screen.width, screen.height) < 700, R = 'assets/lab/torre/';
  // the ground: the photo in the middle (SUELO_FS tiles the rest); vMapUv runs from −3 to 4 across the plane
  const mapa = srgb(carga(R + 'suelo.webp')); mapa.anisotropy = 8;
  mapa.wrapS = mapa.wrapT = THREE.ClampToEdgeWrapping; mapa.repeat.set(TEJAS, TEJAS); mapa.offset.set(-(TEJAS - 1) / 2, -(TEJAS - 1) / 2);
  const sueloM = new THREE.MeshStandardMaterial({ map: mapa, roughness: .95 });
  const medio = new THREE.Color().setRGB(99 / 255, 98 / 255, 61 / 255, THREE.SRGBColorSpace);
  sueloM.onBeforeCompile = sh => { sh.uniforms.uMedio = { value: medio };
    sh.fragmentShader = 'uniform vec3 uMedio;\n' + sh.fragmentShader.replace('#include <map_fragment>', SUELO_FS); };
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(SUELO_M * TEJAS, SUELO_M * TEJAS), sueloM);
  suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; scene.add(suelo);
  // the horizon: a ring 1,9 km away, a quarter of it per copy of the photo (its proportions kept); the photo's horizon line at eye level
  const fin = pequeno ? '-m.webp' : '.webp';
  const uHor = { uDia: { value: srgb(carga(R + 'horizonte-dia' + fin)) }, uNoche: { value: srgb(carga(R + 'horizonte-noche' + fin)) }, uMix: { value: 0 }, uNiebla: { value: scene.fog.color } };
  const RH = 1900, alto = Math.PI * RH / 2 * (1312 / 3061) * .64;
  const geo = new THREE.CylinderGeometry(RH, RH, alto, 128, 1, true); const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 4);
  const anillo = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: HOR_VS, fragmentShader: HOR_FS, uniforms: uHor, side: THREE.BackSide, transparent: true, depthWrite: false, fog: false }));
  anillo.position.y = alto * (.5 - (.49 - .36) / .64) + 30; anillo.frustumCulled = false; scene.add(anillo);
  // the lights: the sun (it casts the tower's shadow), the sky, and the moon
  const sol = new THREE.DirectionalLight(0xffb27a, 2.4); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -.0006; sol.shadow.normalBias = .4;
  Object.assign(sol.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150, near: 10, far: 700 }); scene.add(sol, sol.target);
  const cieloL = new THREE.HemisphereLight(0xb9c8e6, 0x3a3020, .6); scene.add(cieloL);
  const luna = new THREE.DirectionalLight(0x8ea4ff, 0); luna.position.set(-200, 300, 150); scene.add(luna);
  const cA = new THREE.Color(), cB = new THREE.Color(), dorado = new THREE.Color(0xffb27a), azul = new THREE.Color(0x0d1222), horD = new THREE.Color(0xf3a364), horN = new THREE.Color(0x0b0e1a);
  function luz(noche) {   // 0 = golden hour · 1 = night
    const el = THREE.MathUtils.lerp(.15, -.12, noche), az = -.55;
    sol.position.set(Math.cos(az) * Math.cos(el) * 400, Math.sin(el) * 400 + 20, Math.sin(az) * Math.cos(el) * 400); sol.target.position.set(0, 0, 0);
    uCielo.uSol.value.copy(sol.position).normalize(); uCielo.uNoche.value = noche;
    sol.intensity = 2.6 * Math.max(0, 1 - noche * 1.5); sol.color.copy(dorado);
    cieloL.intensity = THREE.MathUtils.lerp(.7, .3, noche); cieloL.color.copy(cA.set(0xb9c8e6).lerp(cB.set(0x2a3866), noche));
    luna.intensity = .35 * noche;
    scene.fog.color.copy(horD).lerp(horN, noche);
    const enc = THREE.MathUtils.smoothstep(noche, .25, .75);
    uHor.uMix.value = THREE.MathUtils.smoothstep(noche, .2, .8);
    return enc;
  }
  function mover() {}   // nothing moves out there: the ground and the horizon are photographs
  void azul;
  // for the reflections: the same sky on a small sphere (PMREMGenerator.fromScene sees 100 m at most)
  const cieloEnv = () => { const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), cielo.material)); return s; };
  return { luz, mover, sol, cieloEnv };
}

// the rooms of the 3D house (js/lab/torre-glb.js → piso.glb), measured on its top view: c = centre, p = where the camera stops
// (eye height), l = where it looks; inside, js/lab/cuarto360.js shows the room's 360° photo (assets/lab/torre/<key>-dia|noche.webp)
export const CUARTOS = {
  salon: { n: 'Salón', c: [-3.4, 3.5], p: [-2.2, 1.6, 2.3], l: [-6, 1.3, 6] },
  cocina: { n: 'Cocina', c: [-3.5, -1.9], p: [-1.6, 1.6, -.6], l: [-5, 1.2, -3] },
  estudio: { n: 'Estudio', c: [3.8, -4.1], p: [2.6, 1.6, -2.9], l: [5.5, 1.1, -5.5] },
  bano: { n: 'Baño', c: [3.9, .3], p: [3, 1.6, .3], l: [6, 1.2, .3] },
  dormitorio: { n: 'Dormitorio', c: [3.9, 3.5], p: [2.8, 1.6, 2.5], l: [5, 1, 4.6] },
};
