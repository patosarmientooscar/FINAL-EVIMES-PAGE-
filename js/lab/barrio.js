/* ==========================================================================
   lab/barrio.js — el mundo del edificio de la zona 02 (desde backup-antes-edificio; sustituye al campo de golf de
   edificio-torre.js, que dejaba el edificio «en medio de la nada»). Lo monta js/lab/edificio3d.js.

   · Calles en cuadrícula (asfalto, aceras con bordillo, línea discontinua, pasos de cebra), todo en un shader del suelo.
   · Manzanas de edificios vecinos alrededor (los dos de al lado, pegados): cajas con fachada en el shader (ventanas por
     planta, cristal que refleja, escaparates en la planta baja, ventanas que se encienden de noche). Una sola malla.
   · Palmeras 3D en las aceras y farolas (instanciadas), setos alrededor del solar.
   · Al fondo, la foto de la ciudad (horizonte-dia|noche) en un anillo; el cielo va del atardecer a la noche.
   · crece(r): todo aparece desde el solar hacia fuera, r metros: el suelo pasa del plano (azul, con cuadrícula) a la calle
     con una línea naranja en el borde, los edificios suben del suelo y las palmeras crecen.
   crearBarrio(THREE, scene) → { luz(noche) → enc, crece(r), R, sol, cieloEnv }
   ========================================================================== */
const PX = 96, PZ = 84, X0 = 48, Z0 = 22, RW = 14, SW = 4;   // m: blocks, the roads' centre lines, road and pavement widths
export const BARRIO_R = 470;                                  // m: how far out it reaches (crece goes to here)

const CIELO_VS = `varying vec3 vD; void main() { vD = normalize(position); gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.)).xyww; }`;
const CIELO_FS = `
precision highp float; uniform vec3 uSol, uNiebla; uniform float uNoche; varying vec3 vD;
float h(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
void main() {
  float y = max(vD.y, 0.), s = max(dot(vD, normalize(uSol)), 0.);
  vec3 arribaD = vec3(.3, .4, .6), horD = vec3(1., .62, .38), arribaN = vec3(.012, .018, .045), horN = vec3(.06, .07, .13);
  vec3 c = mix(mix(horD, arribaD, pow(y, .45)), mix(horN, arribaN, pow(y, .5)), uNoche);
  c += vec3(1., .55, .25) * (pow(s, 12.) * .6 + pow(s, 400.) * 3.) * (1. - uNoche);
  vec3 q = floor(vD * 260.); c += step(.997, h(q)) * uNoche * smoothstep(.05, .3, vD.y) * .8;
  c = vD.y < 0. ? uNiebla : mix(uNiebla, c, smoothstep(0., .07, vD.y));
  gl_FragColor = vec4(c, 1.);
}`;
const HOR_VS = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const HOR_FS = `
uniform sampler2D uDia, uNoche; uniform float uMix, uK; uniform vec3 uNiebla; varying vec2 vUv;
void main() {
  vec2 q = vec2(abs(fract(vUv.x * .5) * 2. - 1.), .36 + vUv.y * .64);
  vec3 c = mix(texture2D(uDia, q).rgb, texture2D(uNoche, q).rgb, uMix);
  c = mix(uNiebla, c, smoothstep(0., .14, vUv.y) * .85);
  gl_FragColor = vec4(c, smoothstep(1., .72, vUv.y) * uK);
  #include <colorspace_fragment>
}`;
const RUIDO = `
float evH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float evN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(evH(i), evH(i + vec2(1, 0)), f.x), mix(evH(i + vec2(0, 1)), evH(i + vec2(1, 1)), f.x), f.y); }`;

/* ---------- the ground: the streets, drawn in the shader; outside r, the plan ---------- */
const SUELO_FS = `
  {
    vec2 p = vWp.xz; float dist = length(p);
    float dz = abs(mod(p.y - ${Z0}. + ${PZ / 2}., ${PZ}.) - ${PZ / 2}.), dx = abs(mod(p.x - ${X0}. + ${PX / 2}., ${PX}.) - ${PX / 2}.);
    float rh = ${RW / 2}., n = evN(p * .9) * .5 + evN(p * 4.) * .3 + evN(p * .08) * .4;
    bool rx = dz < rh, rz = dx < rh;
    vec3 c; float ro = .92;
    if (rx || rz) {
      c = vec3(.055, .057, .062) * (.8 + n * .45); ro = .8;
      if (rx && !rz) {   // along x: dashes in the middle, the edge lines, a zebra by each crossing
        c = mix(c, vec3(.62, .6, .55), step(dz, .1) * step(fract(p.x / 6.), .5) * step(rh + ${SW}., dx));
        c = mix(c, vec3(.55, .53, .5), step(abs(dz - rh + .45), .07));
        c = mix(c, vec3(.66, .64, .6), step(dx, rh + ${SW}. - .6) * step(rh + .6, dx) * step(fract(p.y / 1.1), .5) * step(dz, rh - .9));
      }
      if (rz && !rx) {
        c = mix(c, vec3(.62, .6, .55), step(dx, .1) * step(fract(p.y / 6.), .5) * step(rh + ${SW}., dz));
        c = mix(c, vec3(.55, .53, .5), step(abs(dx - rh + .45), .07));
        c = mix(c, vec3(.66, .64, .6), step(dz, rh + ${SW}. - .6) * step(rh + .6, dz) * step(fract(p.x / 1.1), .5) * step(dx, rh - .9));
      }
    } else if (dz < rh + ${SW}. || dx < rh + ${SW}.) {   // the pavement: slabs and a lighter kerb
      vec2 t = fract(p / 1.2); float j = step(.04, t.x) * step(.04, t.y);
      c = vec3(.42, .4, .37) * (.85 + n * .25) * mix(.82, 1., j);
      c = mix(c, vec3(.6, .58, .54), step(min(dz, dx), rh + .28));
    } else {
      c = vec3(.33, .31, .28) * (.85 + n * .3);                                       // inside the blocks: paving
      if (p.x > -37. && p.x < 37. && p.y > 33. && p.y < 95.) {                        // the square across the street: lawn, gravel paths
        float camino = min(min(abs(p.x), abs(p.y - 64.)), min(abs(abs(p.x) - 33.), abs(abs(p.y - 64.) - 27.)));
        c = mix(vec3(.13, .21, .08) * (.65 + n * .7), vec3(.52, .47, .39) * (.85 + n * .2), step(camino, 1.6));
      }
      bool solar = abs(p.x) < 10.5 && p.y > -16. && p.y < 11.;                         // our plot: lawn, and the way in to the parking
      if (solar) c = (p.x > -3.2 && p.x < 7.5 && p.y > 7.) ? vec3(.36, .35, .33) : vec3(.12, .2, .07) * (.7 + n * .6);
    }
    // the plan beyond r, and an orange line where the street is being laid
    vec2 g = abs(fract(p / 6. + .5) - .5) * 6., G = abs(fract(p / 30. + .5) - .5) * 30.; float fw = .03 + length(vWp - cameraPosition) * .0016;   // no derivatives (WebGL1)
    float lin = 1. - smoothstep(0., fw * 1.5, min(g.x, g.y));
    float lin2 = 1. - smoothstep(0., fw * 2., min(G.x, G.y));
    evPlano = smoothstep(uR - 3., uR, dist);   // 1 beyond r: still the plan
    evE = (vec3(.02, .04, .1) + vec3(.1, .3, .7) * (lin * .25 + lin2 * .45)) * evPlano + vec3(1., .42, .12) * exp(-abs(dist - uR) * .6) * step(.5, uR) * step(uR, ${BARRIO_R - 5}.) * 1.6;
    diffuseColor.rgb = c * (1. - evPlano); evRo = ro;
  }`;

/* ---------- the neighbours: one mesh; windows, shop fronts and lit rooms come from the shader ---------- */
const VEC_VS_PRE = `attribute vec3 aCol; attribute vec4 aDat; uniform float uR; varying vec3 vCol; varying vec4 vDat; varying vec3 vWp; varying vec3 vNl; varying float vLy;`;
const VEC_VS = `#include <begin_vertex>
  float evG = clamp((uR - length(aDat.xy)) / 60., 0., 1.); evG = evG * evG * (3. - 2. * evG);
  vLy = position.y; transformed.y -= (1. - evG) * (aDat.z + .5);
  vCol = aCol; vDat = aDat; vNl = normal; vWp = (modelMatrix * vec4(position, 1.)).xyz;`;
const VEC_FS = `
  {
    vec3 nn = normalize(vNl); float techo = step(.5, nn.y);
    float hb = evH(vec2(vDat.w * 91., 3.)), bay = 2.9 + hb * .8;                // each building its own bay and window
    float u = abs(nn.x) > .5 ? vWp.z : vWp.x, y = vLy, fl = floor(y / 3.1), fy = fract(y / 3.1), fu = fract(u / bay + vDat.w * 7.), cu = floor(u / bay + vDat.w * 7.);
    float baja = step(fl, 0.), arriba = step(y, vDat.z - 1.2);
    float wx = mix(.27, .36, evH(vec2(vDat.w * 17., 1.))) * (1. - baja) + .07 * baja, wy0 = mix(.3, .1, baja), wy1 = mix(.86, .8, baja);
    float inX = step(wx, fu) * step(fu, 1. - wx), inY = step(wy0, fy) * step(fy, wy1);
    float win = inX * inY * arriba;
    float m = .045;                                                               // the frame, inside the hole
    float hueco = step(wx + m * .6, fu) * step(fu, 1. - wx - m * .6) * step(wy0 + m * .5, fy) * step(fy, wy1 - m * .5);
    float marco = win * (1. - hueco);
    float alfeizar = step(wx - .04, fu) * step(fu, 1. + .04 - wx) * step(wy0 - .035, fy) * step(fy, wy0) * (1. - baja) * arriba;
    float n = evN(vec2(u, y) * 1.7) * .5 + evN(vec2(u, y) * .2) * .5;
    vec3 c = vCol * (.88 + n * .16);
    c *= mix(1., .86, smoothstep(.6, 1., evN(vec2(u * .7, y * .08))) * .8);      // stains running down
    c *= mix(1., .8, step(fy, .05) * (1. - baja));                             // the slab edge of each floor
    c = mix(c, c * 1.12 + .04, step(vDat.z - .6, y));                           // a lighter cornice
    c *= mix(.72, 1., smoothstep(0., 2.2, y));                                  // darker at the foot
    c = mix(c, c * .82, baja * (1. - win));                                     // the ground floor, a darker base
    c = mix(c, vec3(.86, .84, .8), alfeizar);
    // the glass: sunk into the wall (shadowed under the lintel and down one side); a blind half down in some
    float h2 = evH(vec2(cu, fl) + vDat.w * 13.), baja2 = fract(h2 * 7.13);
    float persiana = step(.55, h2) * step(1. - baja2 * .75, (fy - wy0) / (wy1 - wy0)) * (1. - baja);
    float sombraV = smoothstep(wy1 - .16, wy1 - m, fy) * .7 + smoothstep(wx + .14, wx + m, fu) * .35;
    evVidrio = hueco * inY * arriba * (1. - techo) * (1. - persiana);
    evLuz = step(.6, h2) + baja * .7;
    vec3 vidrio = vec3(.07, .085, .1) * (1. - sombraV * .6);
    c = mix(c, vidrio, evVidrio);
    c = mix(c, mix(vec3(.62, .56, .46), vec3(.36, .37, .35), step(.8, h2)) * (.8 + fract(fy * 31.) * .25) * (1. - sombraV * .4), persiana * hueco * win * (1. - techo));
    c = mix(c, mix(vec3(.9, .89, .86), vec3(.16, .16, .17), step(.55, hb)), marco * (1. - techo));
    c = mix(c, vec3(.37, .33, .29) * (.8 + n * .4), techo);
    diffuseColor.rgb = c;
  }`;

export function crearBarrio(THREE, scene) {
  let semilla = 41; const rnd = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  scene.fog = new THREE.Fog(0xf3a364, 260, 1500);
  const uR = { value: BARRIO_R }, uEnc = { value: 0 };

  /* ---------- sky ---------- */
  const uCielo = { uSol: { value: new THREE.Vector3(1, .14, -.4) }, uNoche: { value: 0 }, uNiebla: { value: scene.fog.color } };
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(2400, 32, 16), new THREE.ShaderMaterial({ vertexShader: CIELO_VS, fragmentShader: CIELO_FS, uniforms: uCielo, side: THREE.BackSide, depthWrite: false, fog: false }));
  cielo.frustumCulled = false; cielo.renderOrder = -1; scene.add(cielo);

  /* ---------- the ground ---------- */
  const sueloM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9 });
  sueloM.onBeforeCompile = sh => {
    sh.uniforms.uR = uR;
    sh.vertexShader = 'varying vec3 vWp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWp = (modelMatrix * vec4(position, 1.)).xyz;');
    sh.fragmentShader = 'uniform float uR; varying vec3 vWp; float evPlano; vec3 evE; float evRo;\n' + RUIDO + "\n" + sh.fragmentShader
      .replace('#include <map_fragment>', SUELO_FS)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = evRo;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += evE;');
  };
  sueloM.customProgramCacheKey = () => 'barrio-suelo';
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(3200, 3200), sueloM); suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; scene.add(suelo);

  /* ---------- the neighbouring buildings, block by block, round each block's edge ---------- */
  const COL = ['#e6dccb', '#efe9df', '#c3876a', '#b9b4ab', '#d6bf96', '#a7725a', '#ddd3c3', '#c8c2b8', '#a3abae', '#e9e1d2'].map(h => new THREE.Color(h));
  const casas = [];
  const libre = (x0, x1, z0, z1) => !(x1 > -11.5 && x0 < 11.5 && z1 > -17 && z0 < 12) && !(x1 > -38 && x0 < 38 && z1 > 32 && z0 < 96);   // our plot and the square stay clear
  const casa = (x0, x1, z0, z1, cerca) => { if (!libre(x0, x1, z0, z1)) return;
    const d = Math.hypot((x0 + x1) / 2, (z0 + z1) / 2); if (d > BARRIO_R) return;
    // near the plot (where the camera goes round) they stay low: 3–5 floors, ≤ 17 m; further out, taller, and a tower now and then
    let n = cerca ? (z1 > 0 ? 3 + Math.floor(rnd() * 2) : 2 + Math.floor(rnd() * 3)) : d < 85 ? 3 + Math.floor(rnd() * 3) : 3 + Math.floor(rnd() * 6); if (d > 130 && rnd() < .08) n = 10 + Math.floor(rnd() * 8);
    casas.push({ x0, x1, z0, z1, h: n * 3.1 + 1.2, c: COL[Math.floor(rnd() * COL.length)], s: rnd() }); };
  for (let bx = -5; bx <= 5; bx++) for (let bz = -6; bz <= 6; bz++) {
    const xa = X0 + (bx - 1) * PX + RW / 2 + SW, xb = X0 + bx * PX - RW / 2 - SW, za = Z0 + (bz - 1) * PZ + RW / 2 + SW, zb = Z0 + bz * PZ - RW / 2 - SW;
    const cerca = bx === 0 && bz === 0;
    for (const lado of [0, 1]) {   // front and back edges, the whole width (ours: either side of the plot, right up to it)
      for (const [a, b] of cerca && lado ? [[xa, -12], [12, xb]] : [[xa, xb]]) {
        let x = a; while (x < b - 6) { const w = Math.min(b - x, 11 + rnd() * 13), dp = 12 + rnd() * 5;
          if (lado) casa(x, x + w, zb - dp, zb, cerca); else casa(x, x + w, za, za + dp, cerca); x += w + (rnd() < .3 ? 1.5 + rnd() * 3 : 0); } } }
    for (const lado of [0, 1]) {   // the sides, between them
      let z = za + 17; while (z < zb - 23) { const w = Math.min(zb - 17 - z, 10 + rnd() * 12), dp = 12 + rnd() * 4;
        if (lado) casa(xb - dp, xb, z, z + w, cerca); else casa(xa, xa + dp, z, z + w, cerca); z += w + (rnd() < .3 ? 2 : 0); } }
  }
  const NV = casas.length * 20, pos = new Float32Array(NV * 3), nor = new Float32Array(NV * 3), col = new Float32Array(NV * 3), dat = new Float32Array(NV * 4), idx = [];
  let v = 0;
  const quad = (a, b, c, d, n, k) => { for (const p of [a, b, c, d]) { pos.set(p, v * 3); nor.set(n, v * 3); col.set([k.c.r, k.c.g, k.c.b], v * 3);
    dat.set([(k.x0 + k.x1) / 2, (k.z0 + k.z1) / 2, k.h, k.s], v * 4); v++; } idx.push(v - 4, v - 3, v - 2, v - 4, v - 2, v - 1); };
  for (const k of casas) { const { x0, x1, z0, z1, h } = k;
    quad([x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x0, h, z1], [0, 0, 1], k); quad([x1, 0, z0], [x0, 0, z0], [x0, h, z0], [x1, h, z0], [0, 0, -1], k);
    quad([x1, 0, z1], [x1, 0, z0], [x1, h, z0], [x1, h, z1], [1, 0, 0], k); quad([x0, 0, z0], [x0, 0, z1], [x0, h, z1], [x0, h, z0], [-1, 0, 0], k);
    quad([x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0], [0, 1, 0], k); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('aCol', new THREE.BufferAttribute(col, 3)); geo.setAttribute('aDat', new THREE.BufferAttribute(dat, 4)); geo.setIndex(idx);
  geo.computeBoundingSphere();
  const vecM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .88 });
  vecM.onBeforeCompile = sh => {
    sh.uniforms.uR = uR; sh.uniforms.uEnc = uEnc;
    sh.vertexShader = VEC_VS_PRE + '\n' + sh.vertexShader.replace('#include <begin_vertex>', VEC_VS);
    sh.fragmentShader = 'uniform float uEnc; varying vec3 vCol; varying vec4 vDat; varying vec3 vWp; varying vec3 vNl; varying float vLy; float evVidrio, evLuz;\n' + RUIDO + "\n" + sh.fragmentShader
      .replace('#include <map_fragment>', VEC_FS)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .1, evVidrio);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = mix(metalnessFactor, .85, evVidrio);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1., .68, .38) * evVidrio * min(evLuz, 1.) * (.04 + uEnc * 1.1);');
  };
  vecM.customProgramCacheKey = () => 'barrio-vecinos';
  const vecinos = new THREE.Mesh(geo, vecM); vecinos.castShadow = vecinos.receiveShadow = true; scene.add(vecinos);
  vecinos.customDepthMaterial = sombraQueCrece(THREE, uR, 'attribute vec4 aDat; uniform float uR;', `#include <begin_vertex>
    float evG = clamp((uR - length(aDat.xy)) / 60., 0., 1.); evG = evG * evG * (3. - 2. * evG); transformed.y -= (1. - evG) * (aDat.z + .5);`);

  /* ---------- palm trees and street lamps (instanced); they grow from the middle outwards too ---------- */
  const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const hojaTex = lienzo(512, 128, (g, w, h) => {   // a frond: the rib along it and the leaflets, long in the middle
    g.lineCap = 'round';
    for (let i = 0; i < 70; i++) { const t = i / 70, x = 8 + t * (w - 16), L = Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.15 + .04)), .7) * 56, a = .95 + t * .25;
      for (const s of [-1, 1]) { g.strokeStyle = `hsl(${92 + Math.random() * 18}, ${38 + Math.random() * 14}%, ${20 + Math.random() * 12}%)`; g.lineWidth = 4.5 - t * 2;
        g.beginPath(); g.moveTo(x, h / 2); g.quadraticCurveTo(x + L * .35 * Math.cos(a), h / 2 + s * L * .6, x + L * Math.cos(a), h / 2 + s * L * Math.sin(a)); g.stroke(); } }
    g.strokeStyle = '#5b5a2c'; g.lineWidth = 4; g.beginPath(); g.moveTo(4, h / 2); g.lineTo(w - 4, h / 2); g.stroke();
  });
  const cortezaTex = lienzo(64, 256, (g, w, h) => { g.fillStyle = '#6a5a48'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 9) { g.fillStyle = `rgba(30,22,14,${.35 + Math.random() * .25})`; g.fillRect(0, y, w, 3); g.fillStyle = 'rgba(160,140,110,.25)'; g.fillRect(0, y + 4, w, 2); } });
  cortezaTex.wrapS = cortezaTex.wrapT = THREE.RepeatWrapping; cortezaTex.repeat.set(1, 5);
  const crece = (m, retraso, ancho = 30) => { m.onBeforeCompile = sh => { sh.uniforms.uR = uR;
    sh.vertexShader = 'uniform float uR;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float evG = clamp((uR - length(vec2(instanceMatrix[3][0], instanceMatrix[3][2])) - ${retraso.toFixed(1)}) / ${ancho.toFixed(1)}, 0., 1.);
      transformed *= max(evG * evG * (3. - 2. * evG), .0001);`); }; m.customProgramCacheKey = () => 'barrio-crece-' + retraso + '-' + ancho; return m; };
  const troncoM = crece(new THREE.MeshStandardMaterial({ map: cortezaTex, roughness: .95 }), 0);
  const hojaM = crece(new THREE.MeshStandardMaterial({ map: hojaTex, alphaTest: .45, side: THREE.DoubleSide, roughness: .8 }), 18, 25);
  const troncoG = new THREE.CylinderGeometry(.17, .27, 1, 8, 6, true).translate(0, .5, 0);
  const hojaG = new THREE.PlaneGeometry(4.6, 1.15, 10, 2).translate(2.3, 0, 0).rotateX(-Math.PI / 2);
  { const p = hojaG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, .32 * x - .085 * x * x - Math.abs(z) * .35); } hojaG.computeVertexNormals(); }
  const palmas = [];
  for (let x = -150; x <= 150; x += 13) for (const z of [Z0 - RW / 2 - 1.6, Z0 + RW / 2 + 1.6]) {   // the main street, both sides
    const dx = Math.abs(((x - X0 + PX / 2) % PX + PX) % PX - PX / 2); if (dx > RW / 2 + SW + 1) palmas.push([x + (rnd() - .5) * 2, z]); }
  for (let z = -70; z <= 110; z += 13) for (const x of [X0 - RW / 2 - 1.6, X0 + RW / 2 + 1.6, -X0 - RW / 2 - 1.6, -X0 + RW / 2 + 1.6]) {   // the cross streets
    const dz = Math.abs(((z - Z0 + PZ / 2) % PZ + PZ) % PZ - PZ / 2); if (dz > RW / 2 + SW + 1) palmas.push([x, z + (rnd() - .5) * 2]); }
  palmas.push([-9.4, 9.8], [9.6, 9.6], [-9.6, -12], [9.4, -12.5]);
  for (const x of [-30, -18, -6, 6, 18, 30]) for (const z of [40, 52, 76, 88]) palmas.push([x + (rnd() - .5) * 3, z + (rnd() - .5) * 3]);   // the square
  const NH = 13, troncos = new THREE.InstancedMesh(troncoG, troncoM, palmas.length), hojas = new THREE.InstancedMesh(hojaG, hojaM, palmas.length * NH);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), top = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
  palmas.forEach(([x, z], i) => {
    const h = 7.5 + rnd() * 4.5, la = (rnd() - .5) * .14, lb = (rnd() - .5) * .14;
    e.set(la, 0, lb); q.setFromEuler(e); troncos.setMatrixAt(i, m4.compose(p3.set(x, 0, z), q, s3.set(1, h, 1)));
    top.set(0, h, 0).applyQuaternion(q).add(p3);
    for (let k = 0; k < NH; k++) { const yaw = k / NH * Math.PI * 2 + rnd() * .4, cab = (rnd() - .5) * .7 + (k % 3 === 0 ? .35 : 0), sc = .8 + rnd() * .35;
      q.setFromAxisAngle(Y, yaw).multiply(q2.setFromAxisAngle(Z, cab)); hojas.setMatrixAt(i * NH + k, m4.compose(top, q, s3.set(sc, sc, sc))); }
  });
  troncos.castShadow = true; troncos.receiveShadow = true; hojas.receiveShadow = true;
  troncos.customDepthMaterial = sombraQueCrece(THREE, uR, 'uniform float uR;', `#include <begin_vertex>
    float evG = clamp((uR - length(vec2(instanceMatrix[3][0], instanceMatrix[3][2]))) / 30., 0., 1.); transformed *= max(evG * evG * (3. - 2. * evG), .0001);`);
  troncos.frustumCulled = hojas.frustumCulled = false; scene.add(troncos, hojas);
  // lamps: a post and an arm; the head glows at night
  const farolas = [];
  for (let x = -140; x <= 140; x += 26) for (const [z, r] of [[Z0 - RW / 2 - .6, 0], [Z0 + RW / 2 + .6, Math.PI]]) farolas.push([x + 6.5, z, r]);
  const posteM = crece(new THREE.MeshStandardMaterial({ color: 0x2c2e31, roughness: .5, metalness: .6 }), 6);
  const cabezaM = crece(new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xffd9a8, emissiveIntensity: .2 }), 6);
  const posteG = new THREE.CylinderGeometry(.07, .1, 7.2, 8).translate(0, 3.6, 0);
  const brazo = new THREE.BoxGeometry(.08, .08, 1.6).translate(0, 7.1, .75);
  const posteGeo = mergeSimple(THREE, [posteG, brazo]);
  const cabezaG = new THREE.BoxGeometry(.32, .1, .7).translate(0, 7.02, 1.5);
  const postes = new THREE.InstancedMesh(posteGeo, posteM, farolas.length), cabezas = new THREE.InstancedMesh(cabezaG, cabezaM, farolas.length);
  farolas.forEach(([x, z, r], i) => { m4.compose(p3.set(x, 0, z), q.setFromAxisAngle(Y, r), s3.set(1, 1, 1)); postes.setMatrixAt(i, m4); cabezas.setMatrixAt(i, m4); });
  postes.castShadow = true; postes.frustumCulled = cabezas.frustumCulled = false; scene.add(postes, cabezas);
  // hedges round the plot
  const setoM = new THREE.MeshStandardMaterial({ color: 0x9cbf7a, roughness: .95, map: lienzo(128, 128, (g, w, h) => { g.fillStyle = '#5b7a3c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = `hsl(${85 + Math.random() * 30}, 40%, ${18 + Math.random() * 26}%)`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 0, 7); g.fill(); } }) });
  setoM.map.wrapS = setoM.map.wrapT = THREE.RepeatWrapping; setoM.map.repeat.set(8, 1);
  const setos = new THREE.Group();
  for (const [x0, x1, z0, z1] of [[-10.6, -9.8, -16, 10.5], [9.8, 10.6, -16, 10.5], [-10.6, 10.6, -16.8, -16]]) {
    const o = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 1.2, z1 - z0), setoM); o.position.set((x0 + x1) / 2, .6, (z0 + z1) / 2); o.castShadow = o.receiveShadow = true; setos.add(o); }
  scene.add(setos);

  /* ---------- the city far away (a photo on a ring) ---------- */
  const carga = url => { const t = new THREE.TextureLoader().load(url); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const pequeno = Math.min(screen.width, screen.height) < 700, fin = pequeno ? '-m.webp' : '.webp', R = 'assets/lab/torre/';
  const uHor = { uDia: { value: carga(R + 'horizonte-dia' + fin) }, uNoche: { value: carga(R + 'horizonte-noche' + fin) }, uMix: { value: 0 }, uK: { value: 1 }, uNiebla: { value: scene.fog.color } };
  const RH = 1500, alto = Math.PI * RH / 2 * (1312 / 3061) * .64;
  const hg = new THREE.CylinderGeometry(RH, RH, alto, 128, 1, true); const uv = hg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 4);
  const anillo = new THREE.Mesh(hg, new THREE.ShaderMaterial({ vertexShader: HOR_VS, fragmentShader: HOR_FS, uniforms: uHor, side: THREE.BackSide, transparent: true, depthWrite: false, fog: false }));
  anillo.position.y = alto * (.5 - (.49 - .36) / .64) + 20; anillo.frustumCulled = false; scene.add(anillo);

  /* ---------- light: the sun (with shadows near the building), the sky, the moon ---------- */
  const sol = new THREE.DirectionalLight(0xffb27a, 2.4); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -.0005; sol.shadow.normalBias = .25;
  Object.assign(sol.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 10, far: 900 }); scene.add(sol, sol.target);
  const cieloL = new THREE.HemisphereLight(0xb9c8e6, 0x4a3c2a, .65); scene.add(cieloL);
  const luna = new THREE.DirectionalLight(0x8ea4ff, 0); luna.position.set(-200, 300, 150); scene.add(luna);
  const cA = new THREE.Color(), cB = new THREE.Color(), dorado = new THREE.Color(0xffb27a), horD = new THREE.Color(0xf3a364), horN = new THREE.Color(0x0b0e1a);
  function luz(noche) {
    const el = THREE.MathUtils.lerp(.2, -.12, noche), az = -.6;
    sol.position.set(Math.cos(az) * Math.cos(el) * 400, Math.sin(el) * 400 + 30, Math.sin(az) * Math.cos(el) * 400); sol.target.position.set(0, 0, 0);
    uCielo.uSol.value.copy(sol.position).normalize(); uCielo.uNoche.value = noche;
    sol.intensity = 2.7 * Math.max(0, 1 - noche * 1.5);
    sol.color.copy(dorado);
    cieloL.intensity = THREE.MathUtils.lerp(.75, .32, noche); cieloL.color.copy(cA.set(0xb9c8e6).lerp(cB.set(0x2a3866), noche));
    luna.intensity = .4 * noche;
    scene.fog.color.copy(horD).lerp(horN, noche);
    const enc = THREE.MathUtils.smoothstep(noche, .2, .7);
    uHor.uMix.value = THREE.MathUtils.smoothstep(noche, .2, .8); uEnc.value = enc; cabezaM.emissiveIntensity = .15 + enc * 3;
    return enc;
  }
  function creceA(r) { uR.value = r; uHor.uK.value = THREE.MathUtils.smoothstep(r, BARRIO_R * .35, BARRIO_R); }
  const cieloEnv = () => { const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), cielo.material)); return s; };
  return { luz, crece: creceA, sol, cieloEnv };
}
// the shadow of something that grows: the same vertex change in its depth material
function sombraQueCrece(THREE, uR, pre, vs) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = sh => { sh.uniforms.uR = uR; sh.vertexShader = pre + '\n' + sh.vertexShader.replace('#include <begin_vertex>', vs); };
  m.customProgramCacheKey = () => 'sombra-' + pre.length + vs.length; return m;
}
// two geometries into one (same attributes), without pulling in BufferGeometryUtils for it
function mergeSimple(THREE, gs) {
  const nis = gs.map(g => g.index ? g.toNonIndexed() : g), out = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'uv']) { const arrs = nis.map(g => g.attributes[k].array), n = arrs.reduce((s, a) => s + a.length, 0), a = new Float32Array(n); let o = 0; for (const x of arrs) { a.set(x, o); o += x.length; }
    out.setAttribute(k, new THREE.BufferAttribute(a, nis[0].attributes[k].itemSize)); }
  return out;
}
