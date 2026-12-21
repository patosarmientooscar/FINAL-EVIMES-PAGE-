/* El superdeportivo de la mesa 3D (modelo generado en Higgsfield, original y sin marca).
   Reposo: en su peana. Foco: al centro, sobre negro. Con el scroll (o arrastrando en vertical) la carrocería
   estalla en ~1000 piezas y deja ver lo de dentro (chasis, motor, caja de cambios, escapes, frenos, suspensión,
   asientos, volante), que se separa pieza a pieza con una línea que señala cada nombre. Scroll atrás = se monta.
   La rotura se calcula en el navegador al cargar (Voronoi sobre la superficie) y se anima en el shader:
   un solo dibujo para las 1000 piezas. El modelo solo se descarga al acercarse a la mesa.               */
import { createPeana } from './peana.js';
export function createCoche({ THREE, renderer, at, faceTo, center, url, GLTFLoader, piezas = 1000 }) {
  const scene = new THREE.Scene();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* photo studio for the paint: soft boxes above, a bright horizon strip, dark floor */
  {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, 512); bg.addColorStop(0, '#45484f'); bg.addColorStop(.48, '#17181b'); bg.addColorStop(1, '#050506');
    g.fillStyle = bg; g.fillRect(0, 0, 1024, 512);
    const box = (x, y, w, h, a) => { const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x, y, w, h); };
    box(100, 25, 460, 130, 1); box(620, 45, 320, 95, .9); box(0, 222, 1024, 34, .75); box(280, 300, 460, 40, .35);
    const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose();
  }
  scene.add(new THREE.HemisphereLight(0xffffff, 0x1c1c1c, .5));
  const key = new THREE.DirectionalLight(0xfff6ee, 2.2); key.position.set(2, 4, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0xdfe8ff, 1.4); rim.position.set(-3, 2, -3); scene.add(rim);

  const root = new THREE.Group(); root.position.copy(at); scene.add(root);
  root.rotation.y = Math.atan2(faceTo.x - at.x, faceTo.z - at.z);
  const peana = createPeana(THREE, root);
  const holder = new THREE.Group(); holder.rotation.y = root.rotation.y; scene.add(holder);
  const rig = new THREE.Group(); holder.add(rig);
  const car = new THREE.Group(); car.position.y = 0; rig.add(car);                 // car units: metres of a real car (4.5 m long)
  // soft contact shadow, fades as it comes apart
  const shTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 2.8), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, opacity: .8 }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .005; car.add(shadow);

  /* ---------- the inside (made in code, real proportions): revealed when the shell is gone ---------- */
  const M = {
    carbon: new THREE.MeshPhysicalMaterial({ color: 0x141518, roughness: .32, metalness: .4, clearcoat: .8, clearcoatRoughness: .15 }),
    alloy: new THREE.MeshStandardMaterial({ color: 0xc9ccd1, roughness: .22, metalness: 1 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x34373d, roughness: .3, metalness: 1 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x9a9da3, roughness: .28, metalness: 1 }),
    red: new THREE.MeshPhysicalMaterial({ color: 0xb3121b, roughness: .25, metalness: .5, clearcoat: .7 }),
    yellow: new THREE.MeshStandardMaterial({ color: 0xf0c014, roughness: .38, metalness: .25 }),
    leather: new THREE.MeshStandardMaterial({ color: 0x24201d, roughness: .62 }),
    stitch: new THREE.MeshStandardMaterial({ color: 0xd94b16, roughness: .6 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x111111, roughness: .9 }),
  };
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
  const inner = [];                                  // { obj, home, dir, delay, label, spin }
  function pieza(obj, dir, label, delay = 0, spin = [0, 0, 0]) { car.add(obj); inner.push({ obj, home: obj.position.clone(), q0: obj.quaternion.clone(), dir: new THREE.Vector3(...dir), delay, label, spin }); obj.visible = false; return obj; }
  const AX = { f: 1.28, r: -1.45 }, WZ = .92, WR = .37;
  {
    // carbon tub and floor
    const tub = new THREE.Group(); tub.position.set(-.05, .2, 0);
    tub.add(mesh(new THREE.BoxGeometry(3.6, .08, 1.7), M.carbon));
    for (const z of [-.82, .82]) tub.add(mesh(new THREE.BoxGeometry(2.2, .32, .1), M.carbon, .1, .16, z));
    tub.add(mesh(new THREE.BoxGeometry(.08, .55, 1.6), M.carbon, -.75, .3, 0));
    pieza(tub, [0, -.9, 0], 'Chasis de carbono', 0);
    // V8: block, two banks of 4, red cam covers, plenum, intake trumpets
    const eng = new THREE.Group(); eng.position.set(-1.25, .52, 0);
    eng.add(mesh(new THREE.BoxGeometry(.95, .32, .5), M.dark));
    for (const s of [-1, 1]) {
      const bank = new THREE.Group(); bank.position.set(0, .2, s * .2); bank.rotation.x = -s * .52;
      for (let k = 0; k < 4; k++) bank.add(mesh(new THREE.CylinderGeometry(.075, .075, .22, 24), M.steel, -.33 + k * .22, .05, 0));
      bank.add(mesh(new THREE.BoxGeometry(.98, .08, .22), M.red, 0, .2, 0)); eng.add(bank);
    }
    const plen = mesh(new THREE.CylinderGeometry(.1, .1, .86, 32), M.alloy, 0, .45, 0); plen.rotation.z = Math.PI / 2; eng.add(plen);
    for (let k = 0; k < 4; k++) eng.add(mesh(new THREE.CylinderGeometry(.035, .045, .14, 16), M.alloy, -.3 + k * .2, .56, 0));
    pieza(eng, [-.2, 1.9, 0], 'Motor V8', .1, [0, .5, 0]);
    const gear = new THREE.Group(); gear.position.set(-1.95, .42, 0);
    gear.add(mesh(new THREE.BoxGeometry(.5, .3, .42), M.dark)); gear.add(mesh(new THREE.CylinderGeometry(.16, .16, .44, 32).rotateX(Math.PI / 2), M.alloy, .05, -.02, 0));
    pieza(gear, [-1.5, 1.0, 0], 'Caja de cambios', .16);
    const exh = new THREE.Group(); exh.position.set(-2.15, .38, 0);
    for (const z of [-.36, -.22, .22, .36]) { const p = mesh(new THREE.CylinderGeometry(.05, .05, .55, 20, 1, true), M.steel, .1, 0, z); p.rotation.z = Math.PI / 2; exh.add(p); }
    pieza(exh, [-2.2, -.1, 0], 'Escapes', .14);
    // radiators in the side pods
    for (const z of [-.75, .75]) { const rad = mesh(new THREE.BoxGeometry(.5, .32, .06), M.dark, -.55, .45, z); rad.rotation.y = z > 0 ? -.4 : .4;
      pieza(rad, [0, .3, Math.sign(z) * 1.3], z > 0 ? 'Radiadores' : null, .18); }
    // fuel tank behind the seats
    pieza(mesh(new THREE.BoxGeometry(.25, .35, 1.1), M.alloy, -.62, .45, 0), [-.4, 1.3, 0], 'Depósito', .2);
    // seats and steering wheel
    for (const z of [-.33, .33]) {
      const seat = new THREE.Group(); seat.position.set(-.15, .3, z);
      seat.add(mesh(new THREE.BoxGeometry(.5, .1, .44), M.leather));
      const back = mesh(new THREE.BoxGeometry(.1, .62, .44), M.leather, -.28, .3, 0); back.rotation.z = .28; seat.add(back);
      const st = mesh(new THREE.BoxGeometry(.11, .5, .03), M.stitch, -.27, .31, 0); st.rotation.z = .28; seat.add(st);
      pieza(seat, [0, 1.2, z * 1.9], z > 0 ? 'Asientos' : null, .24);
    }
    const sw = new THREE.Group(); sw.position.set(.42, .66, .33); sw.rotation.y = Math.PI / 2; sw.rotation.x = .32;
    sw.add(mesh(new THREE.TorusGeometry(.17, .025, 12, 48), M.leather)); sw.add(mesh(new THREE.BoxGeometry(.06, .05, .32), M.carbon));
    sw.add(mesh(new THREE.CylinderGeometry(.02, .02, .45, 12), M.dark, 0, 0, -.22).rotateX(Math.PI / 2));
    pieza(sw, [.9, 1.4, .6], 'Volante', .26);
    // per wheel: carbon-ceramic disc + caliper, spring and damper
    for (const [x, z] of [[AX.f, WZ], [AX.f, -WZ], [AX.r, WZ], [AX.r, -WZ]]) {
      const s = Math.sign(z), front = x > 0;
      const br = new THREE.Group(); br.position.set(x, WR, z - s * .16);
      const disc = mesh(new THREE.CylinderGeometry(.21, .21, .035, 48), M.dark); disc.rotation.x = Math.PI / 2; br.add(disc);
      const hub = mesh(new THREE.CylinderGeometry(.08, .08, .05, 24), M.alloy); hub.rotation.x = Math.PI / 2; br.add(hub);
      br.add(mesh(new THREE.BoxGeometry(.12, .2, .09), M.yellow, (front ? -1 : 1) * .15, .08, s * .01));
      pieza(br, [x * .25, -.05, s * 1.0], front && s > 0 ? 'Frenos carbocerámicos' : null, .3, [0, 0, s * 1.2]);
      const spr = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 70 }, (_, k) => new THREE.Vector3(Math.cos(k * .7) * .055, k * .006, Math.sin(k * .7) * .055))), 140, .011, 6), M.yellow, x, WR + .05, z - s * .38);
      spr.add(mesh(new THREE.CylinderGeometry(.022, .022, .5, 12), M.steel, 0, .2, 0));
      pieza(spr, [x * .15, .7, s * .55], !front && s > 0 ? 'Suspensión' : null, .28);
    }
  }

  /* ---------- the shell: load, normalise, cut into ~1000 pieces, animate them in the shader ---------- */
  const U = { uP: { value: 0 }, uDist: { value: 2.6 }, uOrigin: { value: new THREE.Vector3(0, .6, 0) } };
  let shell = null, loading = false, loaded = false;
  function cargar() {
    if (loading) return; loading = true;
    new GLTFLoader().load(url, gltf => {
      let src = null; gltf.scene.traverse(o => { if (o.isMesh && !src) src = o; });
      if (!src) return;
      let g = src.geometry.clone(); g.applyMatrix4(src.matrixWorld);
      g.computeBoundingBox(); const bb = g.boundingBox, len = bb.max.x - bb.min.x, k = 4.5 / len;
      g.translate(-(bb.max.x + bb.min.x) / 2, -bb.min.y, -(bb.max.z + bb.min.z) / 2); g.scale(k, k, k);
      g = g.index ? g.toNonIndexed() : g;
      fracturar(g);
      const m0 = src.material;
      const mat = new THREE.MeshPhysicalMaterial({ map: m0.map, normalMap: m0.normalMap, roughnessMap: m0.roughnessMap || m0.metalnessMap, metalnessMap: m0.metalnessMap,
        metalness: 1, roughness: 1, clearcoat: .85, clearcoatRoughness: .07, envMapIntensity: 1.25, side: THREE.DoubleSide });
      if (mat.map) mat.map.anisotropy = 8;
      mat.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, U);
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', `#include <common>
            attribute vec3 aCenter; attribute vec4 aRnd; uniform float uP, uDist; uniform vec3 uOrigin;
            vec3 rotAx(vec3 v, vec3 a, float t){ float c = cos(t), s = sin(t); return v * c + cross(a, v) * s + a * dot(a, v) * (1.0 - c); }
            float eOf(){ float e = clamp((uP - aRnd.w * .45) / .55, 0.0, 1.0); return e * e * (3.0 - 2.0 * e); }`)
          .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
            { float e = eOf(); vec3 ax = normalize(aRnd.xyz + vec3(.001)); objectNormal = rotAx(objectNormal, ax, e * (2.5 + 5.0 * abs(aRnd.x))); }`)
          .replace('#include <begin_vertex>', `#include <begin_vertex>
            { float e = eOf(); vec3 ax = normalize(aRnd.xyz + vec3(.001));
              vec3 dir = normalize(normalize(aCenter - uOrigin) + aRnd.xyz * .55 + vec3(0.0, .35, 0.0));
              vec3 local = rotAx(transformed - aCenter, ax, e * (2.5 + 5.0 * abs(aRnd.x))) * (1.0 - .2 * e);
              transformed = aCenter + local + dir * e * uDist * (.55 + .9 * fract(aRnd.y * 13.7)); }`);
      };
      shell = new THREE.Mesh(g, mat); shell.frustumCulled = false; car.add(shell); loaded = true;
    });
  }
  // Voronoi on the surface: seeds picked by area, each triangle joins its nearest seed (grid search)
  function fracturar(g) {
    const pos = g.attributes.position, nt = pos.count / 3, cen = new Float32Array(nt * 3), area = new Float32Array(nt);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), ab = new THREE.Vector3(), ac = new THREE.Vector3();
    let tot = 0;
    for (let t = 0; t < nt; t++) { a.fromBufferAttribute(pos, t * 3); b.fromBufferAttribute(pos, t * 3 + 1); c.fromBufferAttribute(pos, t * 3 + 2);
      cen[t * 3] = (a.x + b.x + c.x) / 3; cen[t * 3 + 1] = (a.y + b.y + c.y) / 3; cen[t * 3 + 2] = (a.z + b.z + c.z) / 3;
      area[t] = ab.subVectors(b, a).cross(ac.subVectors(c, a)).length() / 2; tot += area[t]; }
    const N = piezas, seeds = new Float32Array(N * 3), cum = new Float32Array(nt);
    let acc = 0; for (let t = 0; t < nt; t++) { acc += area[t]; cum[t] = acc; }
    let rnd = 1234567; const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < N; i++) { const r = rand() * tot; let lo = 0, hi = nt - 1; while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid] < r) lo = mid + 1; else hi = mid; }
      seeds.set(cen.subarray(lo * 3, lo * 3 + 3), i * 3); }
    // numeric cell keys (they were strings: one per lookup, ~1 s on arrival at the zone); same cells, same order, same result
    const cell = Math.sqrt(tot / N) * 1.2, celda = (i, j, k) => ((i + 512) * 1024 + (j + 512)) * 1024 + (k + 512),
      key = (x, y, z) => celda(Math.floor(x / cell), Math.floor(y / cell), Math.floor(z / cell)), grid = new Map();
    for (let i = 0; i < N; i++) { const k = key(seeds[i * 3], seeds[i * 3 + 1], seeds[i * 3 + 2]); (grid.get(k) || grid.set(k, []).get(k)).push(i); }
    const own = new Int32Array(nt);
    for (let t = 0; t < nt; t++) {
      const x = cen[t * 3], y = cen[t * 3 + 1], z = cen[t * 3 + 2], cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell);
      let best = -1, bd = 1e9;
      for (let r = 1; best < 0 && r < 8; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) {
        const l = grid.get(celda(cx + i, cy + j, cz + k)); if (!l) continue;
        for (const s of l) { const dx = seeds[s * 3] - x, dy = seeds[s * 3 + 1] - y, dz = seeds[s * 3 + 2] - z, d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; best = s; } } }
      own[t] = best;
    }
    const fc = new Float32Array(N * 3), fa = new Float32Array(N);
    for (let t = 0; t < nt; t++) { const s = own[t]; fc[s * 3] += cen[t * 3] * area[t]; fc[s * 3 + 1] += cen[t * 3 + 1] * area[t]; fc[s * 3 + 2] += cen[t * 3 + 2] * area[t]; fa[s] += area[t]; }
    const rr = new Float32Array(N * 4);
    for (let s = 0; s < N; s++) { if (fa[s]) { fc[s * 3] /= fa[s]; fc[s * 3 + 1] /= fa[s]; fc[s * 3 + 2] /= fa[s]; }
      rr[s * 4] = rand() * 2 - 1; rr[s * 4 + 1] = rand() * 2 - 1; rr[s * 4 + 2] = rand() * 2 - 1;
      rr[s * 4 + 3] = .55 * rand() + .45 * Math.min(1, Math.max(0, (2.25 - Math.abs(fc[s * 3])) / 2.25)); }   // the ends go first, the middle last
    const aC = new Float32Array(pos.count * 3), aR = new Float32Array(pos.count * 4);
    for (let t = 0; t < nt; t++) for (let v = 0; v < 3; v++) { const i = t * 3 + v, s = own[t]; aC.set(fc.subarray(s * 3, s * 3 + 3), i * 3); aR.set(rr.subarray(s * 4, s * 4 + 4), i * 4); }
    g.setAttribute('aCenter', new THREE.BufferAttribute(aC, 3)); g.setAttribute('aRnd', new THREE.BufferAttribute(aR, 4));
  }

  /* ---------- card: scroll hint, progress, Desmontar/Montar, Nombres ---------- */
  const panel = document.createElement('section');
  panel.className = 'movs movs--uno'; panel.setAttribute('aria-label', 'Superdeportivo'); panel.hidden = true;
  panel.innerHTML = `<header><div><b>Superdeportivo</b><span>Haz scroll para desmontarlo en mil piezas. Arrástralo para girarlo.</span></div>
    <button class="movs__x" type="button" aria-label="Volver a dejarlo en la mesa">×</button></header>
    <div class="coche-barra" aria-hidden="true"><i></i></div>
    <button class="movs__auto movs__go" type="button" data-k="ex"><i aria-hidden="true"></i><span>Desmontar</span></button>
    <button class="movs__auto" type="button" data-k="lab" aria-pressed="true"><i aria-hidden="true"></i>Nombres</button>`;
  document.body.appendChild(panel);
  const barra = panel.querySelector('.coche-barra i'), exB = panel.querySelector('[data-k="ex"]'), labB = panel.querySelector('[data-k="lab"]');
  let showLab = true, p = 0, pT = 0;
  exB.onclick = () => { pT = pT > .5 ? 0 : 1; };
  labB.onclick = () => { showLab = !showLab; labB.setAttribute('aria-pressed', String(showLab)); };
  panel.querySelector('.movs__x').onclick = () => focus(false);
  for (const ev of ['wheel', 'keydown', 'pointerdown']) panel.addEventListener(ev, e => e.stopPropagation());
  addEventListener('wheel', e => { if (focused) pT = THREE.MathUtils.clamp(pT + e.deltaY * .0009, 0, 1); }, { passive: true });
  addEventListener('keydown', e => { if (!focused) return; if (e.key === 'Escape') { e.stopImmediatePropagation(); focus(false); }
    if (e.key === 'ArrowDown' || e.key === 'PageDown') pT = Math.min(1, pT + .1); if (e.key === 'ArrowUp' || e.key === 'PageUp') pT = Math.max(0, pT - .1); }, true);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'piezas-svg'); svg.setAttribute('aria-hidden', 'true'); document.body.appendChild(svg);
  const conNombre = inner.filter(q => q.label);
  conNombre.forEach(q => { q.el = document.createElement('span'); q.el.className = 'pieza-tag'; q.el.textContent = q.label; document.body.appendChild(q.el);
    q.line = document.createElementNS('http://www.w3.org/2000/svg', 'line'); q.dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); q.dot.setAttribute('r', '3'); svg.append(q.line, q.dot);
    q.local = new THREE.Box3().setFromObject(q.obj).getCenter(new THREE.Vector3()).sub(q.obj.position); });

  let focused = false, f = 0, fv = 0, T = 0, away = 0, awayT = 0, yaw = -.6, yawV = .1, tilt = 0;
  function focus(on) {
    if (on === focused) return; focused = on;
    if (on) { panel.hidden = false; requestAnimationFrame(() => panel.classList.add('is-on')); }
    else { pT = 0; panel.classList.remove('is-on'); setTimeout(() => { if (!focused) panel.hidden = true; }, 450); }
  }
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const hitBox = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.4, 2.4), new THREE.MeshBasicMaterial({ visible: false })); hitBox.position.y = .6; car.add(hitBox);
  function pick(e, cam) { if (focused && p > .05) return true; ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, cam); return ray.intersectObject(hitBox, false).length > 0; }

  const REST = { s: .068, y: .06 }, FOC = { s: .25, y: .12 }, P0 = new THREE.Vector3(), P1 = new THREE.Vector3(), v = new THREE.Vector3(), w = new THREE.Vector3(), qs = new THREE.Quaternion(), es = new THREE.Euler();
  const sm = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const ac = renderer.autoClear;
  function render(cam, dt) {
    T += dt;
    if (!loaded && cam.position.distanceTo(root.position) < 4.5) cargar();
    fv += ((focused ? 1 : 0) - f) * 60 * dt; fv *= Math.exp(-11 * dt); f += fv * dt;
    away += (awayT - away) * (1 - Math.exp(-dt * 6));
    p += (pT - p) * (1 - Math.exp(-dt * 3.2));
    barra.style.transform = `scaleX(${p})`; exB.querySelector('span').textContent = pT > .5 ? 'Montar' : 'Desmontar';
    const k = THREE.MathUtils.clamp(f, -.1, 1.1);
    P0.copy(at).y += REST.y; P1.copy(center).y += FOC.y;
    holder.position.lerpVectors(P0, P1, k); holder.position.y += reduce ? 0 : Math.sin(T * .8) * .006 * k;
    rig.scale.setScalar(THREE.MathUtils.lerp(REST.s, innerWidth < innerHeight ? FOC.s * .55 : FOC.s, k) * (1 - away));
    if (!reduce) { yaw += yawV * dt; yawV += ((focused ? (p > .3 ? .05 : .1) : .16) - yawV) * (1 - Math.exp(-dt * .6)); }
    rig.rotation.set(tilt + .1 * k, yaw, 0);
    // 0–.55: the shell shatters · .5–.9: the inside comes apart · labels at the end
    const shellP = sm(.06, .58, p), inP = sm(.48, .9, p);
    U.uP.value = shellP; shadow.material.opacity = .8 * (1 - shellP);
    for (const q of inner) {
      q.obj.visible = shellP > .05;
      const e = sm(q.delay * .5, .5 + q.delay * .5, inP);
      q.obj.position.copy(q.home).addScaledVector(q.dir, e);
      es.set(q.spin[0] * e, q.spin[1] * e, q.spin[2] * e); qs.setFromEuler(es); q.obj.quaternion.copy(q.q0).premultiply(qs);
    }
    peana.update(Math.max(k, away), T); holder.visible = away < .99;
    renderer.autoClear = false; renderer.render(scene, cam); renderer.autoClear = ac;
    // labels: a dot on the piece, a line out to its name, away from the centre of the car on screen
    const on = focused && showLab && inP > .85 && k > .9, a = sm(.85, 1, inP);
    svg.style.opacity = on ? a : 0;
    if (!on) { conNombre.forEach(q => q.el.style.opacity = 0); return; }
    car.getWorldPosition(w); w.y += .6 * rig.scale.y; w.project(cam); const cx = (w.x + 1) / 2 * innerWidth, cy = (1 - w.y) / 2 * innerHeight;
    for (const q of conNombre) {
      v.copy(q.local).applyQuaternion(q.obj.quaternion).add(q.obj.position); car.localToWorld(v); v.project(cam);
      const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight;
      let dx = x - cx, dy = y - cy; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const lx = x + dx * 56, ly = y + dy * 56;
      q.line.setAttribute('x1', x); q.line.setAttribute('y1', y); q.line.setAttribute('x2', lx); q.line.setAttribute('y2', ly);
      q.dot.setAttribute('cx', x); q.dot.setAttribute('cy', y);
      q.el.style.opacity = a; q.el.style.transform = `translate(${lx}px, ${ly}px) translate(${dx < 0 ? 'calc(-100% - 6px)' : '6px'}, -50%)`;
    }
  }
  const drag = (dx, dy) => { yaw += dx * .008; yawV = 0; pT = THREE.MathUtils.clamp(pT + dy * .003, 0, 1); };
  const setAway = on => { awayT = on ? 1 : 0; };
  return { scene, root, render, pick, focus, drag, setAway, cargar, get focused() { return focused; }, set progreso(x) { pT = p = x; } };
}
