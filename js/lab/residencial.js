/* ==========================================================================
   lab/residencial.js — el edificio de la zona 02 (desde backup-antes-edificio; sustituye a la torre de torre.glb).
   Lo pidió Oscar con una foto de referencia: un edificio residencial de planta baja + 6, con el mismo lenguaje (no una copia):
   un pórtico de mármol marrón que sube por la fachada y remata arriba, terrazas en cajas blancas sobre un muro azul,
   una celosía blanca, alas con marcos de piedra, losas grises con tiras de luz, madera en el costado, barandillas de
   cristal con macetas y aparcamiento abierto en la planta baja.

   Hecho en código, en metros, pieza a pieza: así no tiene fallos de malla y se puede CONSTRUIR (construir(c), 0 → 1):
   la planta baja sube, cada planta aparece en orden (la losa, los muros que crecen, las terrazas que salen de la fachada,
   las macetas) y al final el remate. Y abrir una planta (abrir(i, m)): lo de encima, con los muros de esa planta, sube m metros.
   Texturas: assets/lab/edificio/{marmol,madera,piedra}.webp (generadas con Higgsfield, sin texto); la celosía, en un lienzo.

   crearResidencial(THREE) → { grupo, construir(c), abrir(i, m), luces(enc, sel), hits, altura }
   ========================================================================== */
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const W = 15, D = 15, PB = 3.6, FH = 3.2, N = 6, LOSA = .3, H = FH - LOSA;
const TECHO = PB + N * FH;
export const RES = { W, D, N, alto: TECHO + 3.1,
  pisos: Array.from({ length: N }, (_, i) => [PB + i * FH, PB + (i + 1) * FH - LOSA]) };   // [suelo, techo] de cada planta
const TEX = 'assets/lab/edificio/', FOTOS = ['marmol', 'piedra'];   // the textures with a photo (the wood, for now, only the drawn one)

/* ---------- materiales ---------- */
function materiales(THREE) {
  // each texture is drawn first on a canvas (it shows at once, and stays if the photo cannot load), then the photo replaces it
  const carga = n => { const t = new THREE.CanvasTexture(lienzoMaterial(n)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    if (FOTOS.includes(n)) new THREE.ImageLoader().load(TEX + n + '.webp', img => { t.dispose(); t.image = img; t.needsUpdate = true; }, undefined, () => {}); return t; };
  const std = o => new THREE.MeshStandardMaterial(o);
  // the lattice: a white panel with hexagonal holes, drawn once
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.globalCompositeOperation = 'destination-out';
  const hexa = (x, y, r) => { g.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k + Math.PI / 6; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fill(); };
  for (let fy = 0; fy < 6; fy++) for (let fx = -1; fx < 6; fx++) hexa(fx * 52 + (fy % 2) * 26 + 26, fy * 45 + 22, 21);
  const celosia = new THREE.CanvasTexture(cv); celosia.wrapS = celosia.wrapT = THREE.RepeatWrapping; celosia.colorSpace = THREE.SRGBColorSpace;
  const uEnc = { value: 0 };
  const vidrio = std({ color: 0x1a222b, metalness: .9, roughness: .07, envMapIntensity: 1.25 });
  vidrio.onBeforeCompile = sh => {   // at night the rooms behind the glass light up (aLuz: each window its own)
    sh.uniforms.uEnc = uEnc;
    sh.vertexShader = 'attribute float aLuz; varying float vLuz;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLuz = aLuz;');
    sh.fragmentShader = 'uniform float uEnc; varying float vLuz;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1., .66, .36) * step(.32, vLuz) * (.55 + vLuz * .7) * (.18 + uEnc * .95);');
  };
  vidrio.customProgramCacheKey = () => 'res-vidrio';
  return {
    uEnc,
    marmol: std({ map: carga('marmol'), roughness: .22, metalness: .05, envMapIntensity: .9 }),
    madera: std({ map: carga('madera'), roughness: .7 }),
    piedra: std({ map: carga('piedra'), roughness: .75 }),
    blanco: std({ color: 0xeeede9, roughness: .55 }),
    azul: std({ color: 0x55759f, roughness: .85 }),
    crema: std({ color: 0xe7dcc6, roughness: .9 }),
    gris: std({ color: 0x3a3c40, roughness: .55, metalness: .1 }),
    pav: std({ color: 0xb8b2a6, roughness: .9 }),
    suelo: std({ color: 0x6f6e6b, roughness: .35, metalness: .05 }),
    marco: std({ color: 0x2b2d31, roughness: .4, metalness: .6 }),
    acero: std({ color: 0xc9cdd2, roughness: .25, metalness: .95 }),
    barandal: std({ color: 0xcfe2ea, roughness: .05, metalness: .2, transparent: true, opacity: .22, depthWrite: false }),
    celosia: std({ map: celosia, color: 0xf4f3ef, roughness: .6, alphaTest: .5, side: THREE.DoubleSide }),
    maceta: std({ color: 0x8a857d, roughness: .85 }),
    hoja: std({ color: 0x4a7a35, roughness: .8, flatShading: true }),
    led: new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xfff1dc, emissiveIntensity: .4 }),
    calido: new THREE.MeshStandardMaterial({ color: 0x2a2018, emissive: 0xffc890, emissiveIntensity: .6 }),
    vidrio,
  };
}
// the stand-in drawn on a canvas: brown marble with light veins, warm wood grain, grey stone (all tile)
function lienzoMaterial(n) {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), im = g.createImageData(S, S), d = im.data;
  const h = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
  const ruido = (x, y, f) => { x *= f; y *= f; const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), w = yf * yf * (3 - 2 * yf), m = f;
    const q = (i, j) => h(((xi + i) % m + m) % m, ((yi + j) % m + m) % m);
    return (q(0, 0) * (1 - u) + q(1, 0) * u) * (1 - w) + (q(0, 1) * (1 - u) + q(1, 1) * u) * w; };
  const fbm = (x, y) => ruido(x, y, 4) * .5 + ruido(x, y, 8) * .25 + ruido(x, y, 16) * .15 + ruido(x, y, 32) * .1;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, o = (y * S + x) * 4; let r, gg, b;
    if (n === 'marmol') { const t = fbm(u, v), vena = Math.pow(1 - Math.abs(Math.sin((u + v * .6 + t * 1.6) * Math.PI * 4)), 9), k = .8 + t * .4;
      r = 104 * k + vena * 120; gg = 70 * k + vena * 96; b = 48 * k + vena * 72; }
    else if (n === 'madera') { const t = ruido(u, v * .1, 8) * .5 + ruido(u, v, 32) * .2, veta = .5 + .5 * Math.sin((u * 22 + t * 5) * Math.PI), k = .78 + veta * .2 + t * .15;
      r = 160 * k; gg = 104 * k; b = 62 * k; }
    else { const t = fbm(u, v) * .6 + h(x, y) * .25, k = .78 + t * .3; r = 152 * k; gg = 149 * k; b = 141 * k; }
    d[o] = r; d[o + 1] = gg; d[o + 2] = b; d[o + 3] = 255;
  }
  g.putImageData(im, 0, 0); return c;
}
// metres → uv, from where each face points: the textures run on across boxes and floors (no stretching)
const TILE = { marmol: 2.6, madera: 1.4, piedra: 2.2, celosia: 1.2 };
function uvMundo(g, t, y0) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), y = p.getY(i) + y0;
    if (ay >= ax && ay >= az) uv.setXY(i, p.getX(i) / t, p.getZ(i) / t);
    else if (ax >= az) uv.setXY(i, p.getZ(i) / t, y / t); else uv.setXY(i, p.getX(i) / t, y / t);
  }
  return g;
}

export function crearResidencial(THREE) {
  const M = materiales(THREE);
  let semilla = 7; const rnd = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  // a bag of geometries per material, merged into one mesh each
  const bolsa = () => ({});
  function pon(b, m, geo) { const g = geo.index ? geo.toNonIndexed() : geo; (b[m] = b[m] || []).push(g); return g; }
  const caja = (b, m, x0, x1, y0, y1, z0, z1) => pon(b, m, new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
  // a face: geometry made looking at +z is turned to the side it belongs to, c0 metres out from the centre
  const ROT = { 'z+': 0, 'z-': Math.PI, 'x+': Math.PI / 2, 'x-': -Math.PI / 2 };
  const cara = (geo, f, c0) => { geo.rotateY(ROT[f]); const s = f[1] === '+' ? 1 : -1; if (f[0] === 'z') geo.translate(0, 0, s * c0); else geo.translate(s * c0, 0, 0); return geo; };
  function ventana(b, f, c0, a, y0, w, h) {   // glass, a little in front of the wall, in a thin dark frame
    const g = pon(b, 'vidrio', cara(new THREE.PlaneGeometry(w, h).translate(a, y0 + h / 2, .03), f, c0)), luz = rnd();
    g.setAttribute('aLuz', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count).fill(luz), 1));
    const t = .07, fr = (x0, x1, yy0, yy1) => pon(b, 'marco', cara(new THREE.BoxGeometry(x1 - x0, yy1 - yy0, .12).translate((x0 + x1) / 2, (yy0 + yy1) / 2, .04), f, c0));
    fr(a - w / 2 - t, a + w / 2 + t, y0 - t, y0); fr(a - w / 2 - t, a + w / 2 + t, y0 + h, y0 + h + t);
    fr(a - w / 2 - t, a - w / 2, y0, y0 + h); fr(a + w / 2, a + w / 2 + t, y0, y0 + h); fr(a - .02, a + .02, y0, y0 + h);
  }
  function maceta(b, x, z, s = 1) {
    pon(b, 'maceta', new THREE.CylinderGeometry(.22 * s, .16 * s, .5 * s, 12).translate(x, .25 * s, z));
    for (let k = 0; k < 5; k++) { const a = k * 1.3 + rnd(), r = .14 * s;
      pon(b, 'hoja', new THREE.IcosahedronGeometry((.2 + rnd() * .12) * s, 0).scale(1, 1.25, 1).translate(x + Math.cos(a) * r, (.62 + rnd() * .35) * s, z + Math.sin(a) * r)); }
  }
  function jardinera(b, x0, x1, z) {
    caja(b, 'maceta', x0, x1, 0, .34, z - .2, z + .2);
    for (let x = x0 + .25; x < x1 - .1; x += .32) pon(b, 'hoja', new THREE.IcosahedronGeometry(.2 + rnd() * .1, 0).scale(1.2, .9 + rnd() * .5, 1).translate(x, .48, z));
  }
  const malla = (b, y0 = 0) => { const g = new THREE.Group();
    for (const [m, gs] of Object.entries(b)) { const geo = mergeGeometries(gs); if (TILE[m]) uvMundo(geo, TILE[m], y0);
      const o = new THREE.Mesh(geo, M[m]); o.castShadow = m !== 'barandal' && m !== 'vidrio' && m !== 'led'; o.receiveShadow = m !== 'barandal'; g.add(o); }
    return g; };

  /* ---------- the ground floor: open parking under the front, the lobby lit at the back ---------- */
  function plantaBaja() {
    const b = bolsa();
    caja(b, 'pav', -W / 2 - .6, W / 2 + .6, 0, .15, -D / 2 - .6, D / 2 + 1.2);
    caja(b, 'suelo', -3.2, W / 2 - .3, .15, .17, -2, D / 2);
    caja(b, 'crema', -W / 2, -3.2, .15, PB, D / 2 - .25, D / 2);                   // left wing, closed
    ventana(b, 'z+', D / 2, -5.35, .7, 2.4, 2.2);
    caja(b, 'crema', -W / 2, -W / 2 + .25, .15, PB, -D / 2, D / 2);                // sides and back
    caja(b, 'crema', W / 2 - .25, W / 2, .15, PB, -D / 2, D / 2);
    caja(b, 'crema', -W / 2, W / 2, .15, PB, -D / 2, -D / 2 + .25);
    caja(b, 'madera', -W / 2 - .07, -W / 2, .15, PB, 3, D / 2);                    // the wood on the corner
    ventana(b, 'x-', W / 2 + .07, 5.2, .9, 1.2, 1.9);
    ventana(b, 'x-', W / 2, -3, .9, 1.6, 1.9); ventana(b, 'x+', W / 2, 3, .9, 1.6, 1.9);
    caja(b, 'madera', -3.2, -2.4, .15, PB, 6.6, 7.6);                              // the parking's columns: wood · and the marble
    caja(b, 'madera', .1, .8, .15, PB, 6.6, 7.6);
    caja(b, 'marmol', 2.8, 4.4, 0, PB, 6.5, 8.3);
    caja(b, 'marmol', 4.4, W / 2, .15, PB, D / 2 - .3, D / 2);                     // the right wing's ground floor: marble
    caja(b, 'crema', -3.2, W / 2, .15, PB, -2.25, -2);                             // the back of the parking, the lobby
    caja(b, 'calido', -2.6, 0, .15, PB - .3, -1.99, -1.96);
    caja(b, 'gris', -2.1, -1, .15, 2.5, -1.95, -1.9);
    caja(b, 'calido', -2.4, 6.9, PB - .02, PB, -1.9, 6.4);                         // the ceiling light
    jardinera(b, -W / 2 + .3, -3.4, D / 2 + .7);
    return malla(b, 0);
  }

  /* ---------- a floor: base (its slab) · cuerpo (walls, frames, windows) · bal (the terraces) · plantas (pots) ---------- */
  function planta(i) {
    const y0 = PB + i * FH, base = bolsa(), cu = bolsa(), ba = bolsa(), pl = bolsa();
    caja(base, 'gris', -W / 2, W / 2, -LOSA, 0, -D / 2, D / 2);
    // walls
    caja(cu, 'crema', -W / 2, W / 2, 0, H, -D / 2, -D / 2 + .25);
    caja(cu, 'crema', -W / 2, -W / 2 + .25, 0, H, -D / 2, D / 2);
    caja(cu, 'crema', W / 2 - .25, W / 2, 0, H, -D / 2, D / 2);
    caja(cu, 'crema', -W / 2, -3.2, 0, H, D / 2 - .25, D / 2);
    caja(cu, 'crema', 4.4, W / 2, 0, H, D / 2 - .25, D / 2);
    caja(cu, 'azul', -2.6, 2.8, 0, H, 6.5, 6.7);
    caja(cu, 'madera', -W / 2 - .07, -W / 2, -LOSA, H, 3, D / 2);
    // the marble portal: two pillars, the right one wide, with its lines of light
    caja(cu, 'marmol', -3.2, -2.6, -LOSA, H, 6.5, 8.3);
    caja(cu, 'marmol', 2.8, 4.4, -LOSA, H, 6.5, 8.3);
    caja(cu, 'led', 3.92, 3.97, .5 + (i % 2) * .9, 1.6 + (i % 2) * .9, 8.3, 8.32);
    // stone frames round the wings' terraces
    for (const [a, c] of [[-W / 2, -W / 2 + .35], [-3.55, -3.2], [4.4, 4.75], [W / 2 - .35, W / 2]]) caja(cu, 'piedra', a, c, -LOSA, H, D / 2, 8.95);
    // windows: the front, the sides, the back
    ventana(cu, 'z+', 6.7, .5, .1, 2.4, 2.4);
    ventana(cu, 'z+', D / 2, -5.35, .1, 2.6, 2.4); ventana(cu, 'z+', D / 2, 5.95, .1, 1.9, 2.4);
    ventana(cu, 'x-', W / 2 + .07, 5.2, .5, 1.2, 1.9); ventana(cu, 'x-', W / 2, -4, .4, 1.7, 2); ventana(cu, 'x-', W / 2, .6, .4, 1.7, 2);
    ventana(cu, 'x+', W / 2, 4.5, .4, 1.7, 2); ventana(cu, 'x+', W / 2, .5, .4, 1.7, 2); ventana(cu, 'x+', W / 2, -4, .4, 1.7, 2);
    for (const a of [-5, -1.6, 1.6, 5]) ventana(cu, 'z-', D / 2, a, .4, 1.8, 2);
    // the white box of the middle terrace (it slides out of the blue wall), its glass rail and the lattice
    caja(ba, 'blanco', -2.45, 2.6, -LOSA - .05, 0, 6.7, 8.7);
    caja(ba, 'blanco', 2.3, 2.6, 0, H, 6.7, 8.7);
    caja(ba, 'barandal', -2.4, 2.28, 0, 1.05, 8.6, 8.63); caja(ba, 'acero', -2.4, 2.28, 1.05, 1.09, 8.59, 8.64);
    if (i % 2) caja(ba, 'celosia', -2.45, -1.25, 0, H, 6.95, 6.97);
    for (const x of [-1, 1.2]) caja(ba, 'led', x - .08, x + .08, H - .01, H, 7.9, 8.06);
    // the wings' terraces: a grey slab with wood under it and a line of light along its edge, a glass rail
    for (const [a, c] of [[-W / 2 + .35, -3.55], [4.75, W / 2 - .35]]) {
      caja(ba, 'gris', a, c, -LOSA, 0, D / 2, 8.95); caja(ba, 'madera', a, c, -LOSA - .02, -LOSA, D / 2, 8.9);
      caja(ba, 'led', a + .1, c - .1, -LOSA - .04, -LOSA - .02, 8.8, 8.86);
      caja(ba, 'barandal', a, c, 0, 1.05, 8.88, 8.91); caja(ba, 'acero', a, c, 1.05, 1.09, 8.87, 8.92);
    }
    maceta(pl, -1.85, 8.15); maceta(pl, 1.85, 8.1, .9); if (i % 2 === 0) maceta(pl, -.6, 8.25, .8);
    jardinera(pl, -6.9, -4.2, 8.6); if (i % 2) jardinera(pl, 5.1, 6.8, 8.6);
    const g = new THREE.Group(); g.position.y = y0;
    const gb = malla(base, y0), gc = malla(cu, y0), gba = malla(ba, y0), gp = malla(pl, y0);
    gc.add(gba, gp); g.add(gb, gc);   // the terraces go with the walls when a floor opens
    return { g, base: gb, cuerpo: gc, bal: gba, plantas: gp, y0 };
  }

  /* ---------- the top: the roof, the parapet, the wings' dark caps and the marble frame over it all ---------- */
  function remate() {
    const b = bolsa();
    caja(b, 'gris', -W / 2, W / 2, -LOSA, 0, -D / 2, D / 2);
    caja(b, 'blanco', -2.45, 2.6, -LOSA - .1, .05, 6.7, 8.7);
    for (const [x0, x1, z0, z1] of [[-W / 2, W / 2, -D / 2, -D / 2 + .2], [-W / 2, -W / 2 + .2, -D / 2, D / 2], [W / 2 - .2, W / 2, -D / 2, D / 2]]) caja(b, 'crema', x0, x1, 0, .9, z0, z1);
    for (const [a, c] of [[-W / 2 - .2, -3.2], [4.4, W / 2 + .2]]) {
      caja(b, 'crema', a + .2, c - .2, 0, .55, D / 2 - .2, D / 2);
      caja(b, 'gris', a, c, .55, .85, -D / 2 - .2, 9.35);
      caja(b, 'led', a + .2, c - .2, .52, .55, 9.1, 9.2);
    }
    caja(b, 'marmol', -3.2, -2.6, -LOSA, 3.1, 6.5, 8.3); caja(b, 'marmol', 2.8, 4.4, -LOSA, 3.1, 6.5, 8.3);
    caja(b, 'marmol', -3.2, -2.6, 0, 3.1, 4.6, 5.2); caja(b, 'marmol', 2.8, 4.4, 0, 3.1, 4.6, 5.2);
    caja(b, 'marmol', -3.2, 4.4, 2.45, 3.1, 4.6, 8.3);
    for (const x of [-1.6, .6, 2.2]) caja(b, 'led', x - .1, x + .1, 2.43, 2.45, 7.2, 7.4);
    caja(b, 'crema', -2.5, 1.5, 0, 2.6, -5, -1.5); caja(b, 'gris', -1.8, -.8, 0, 2.1, -1.52, -1.48);
    const g = malla(b, TECHO); g.position.y = TECHO; return g;
  }

  const grupo = new THREE.Group();
  const pb = plantaBaja(); grupo.add(pb);
  const plantas = Array.from({ length: N }, (_, i) => planta(i)); plantas.forEach(p => grupo.add(p.g));
  const techo = remate(); grupo.add(techo);
  // the floor you point at: an orange line round it, at its floor and its ceiling
  const naranja = new THREE.MeshBasicMaterial({ color: 0xff7a22, toneMapped: false });
  const selector = new THREE.Group();
  for (const y of [.02, H - .02]) for (const [w, d, x, z] of [[W + 2.6, .07, 0, -D / 2 - 1.3], [W + 2.6, .07, 0, D / 2 + 2.4], [.07, D + 3.7, -W / 2 - 1.3, .55], [.07, D + 3.7, W / 2 + 1.3, .55]]) {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, .07, d), naranja); o.position.set(x, y, z); selector.add(o); }
  selector.visible = false; grupo.add(selector);
  // what a tap finds: one box per floor
  const hitM = new THREE.MeshBasicMaterial({ visible: false });
  const hits = plantas.map((p, i) => { const h = new THREE.Mesh(new THREE.BoxGeometry(W + 2.4, FH, D + 3.4), hitM); h.position.set(0, FH / 2 - LOSA, .8); h.userData.i = i; p.g.add(h); return h; });

  /* ---------- building it: c from 0 to 1, one stage after another ---------- */
  const S = N + 2, sale = t => 1 - Math.pow(1 - t, 3), rebote = t => { const k = 1.7; return 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2); };
  const cl = t => THREE.MathUtils.clamp(t, 0, 1);
  const tramo = (c, j) => cl((c - j / S * .74) / .34);
  let cAntes = -1;
  function construir(c) {
    if (c === cAntes) return; cAntes = c;
    const e0 = tramo(c, 0); pb.visible = e0 > 0; pb.scale.set(1, Math.max(.001, sale(e0)), 1);
    plantas.forEach((p, i) => {
      const e = tramo(c, i + 1); p.g.visible = e > 0;
      const s = .55 + .45 * sale(cl(e * 2)); p.base.scale.set(s, 1, s);
      p.cuerpo.scale.y = Math.max(.001, sale(cl(e * 1.5 - .2)));
      const eb = cl(e * 1.6 - .55); p.bal.visible = eb > 0; p.bal.position.z = -2.2 * (1 - sale(eb));
      const ep = cl(e * 2.2 - 1.2); p.plantas.visible = ep > 0; p.plantas.scale.setScalar(Math.max(.001, rebote(ep)));
    });
    const et = tramo(c, S - 1); techo.visible = et > 0; techo.scale.set(1, Math.max(.001, sale(et)), 1);
  }
  /* ---------- opening a floor: what is above it (and its own walls) goes up m metres ---------- */
  function abrir(i, m) {
    plantas.forEach((p, j) => { p.g.position.y = p.y0 + (i >= 0 && j > i ? m : 0); p.cuerpo.position.y = i === j ? m : 0; });
    techo.position.y = TECHO + (i >= 0 ? m : 0);
  }
  function luces(enc, sel) {
    M.uEnc.value = enc;
    M.led.emissiveIntensity = .35 + enc * 2.2; M.calido.emissiveIntensity = .5 + enc * 1.4;
    selector.visible = sel >= 0; if (sel >= 0) selector.position.y = RES.pisos[sel][0];
  }
  luces(1, -1); construir(1);
  return { grupo, construir, abrir, luces, hits, altura: RES.alto };
}
