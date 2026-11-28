/* El destello en la mesa 3D: la estrella de cromo con el EH grabado (misma forma, extrusión, cromo y grabado que
   js/bento/star.js de la web) flotando sobre su peana. Tocarla = foco: va al centro de la mesa, crece y flota sin
   nada detrás; se gira arrastrando. Misma interfaz que ondas3d.js.                                              */
import { createPeana } from './peana.js';
export function createDestello({ THREE, renderer, at, faceTo, center, ehUrl }) {
  const scene = new THREE.Scene();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* the web's studio (blue and cyan strips) for the chrome */
  {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, 512); bg.addColorStop(0, '#1c2748'); bg.addColorStop(.5, '#0a0f1d'); bg.addColorStop(1, '#04060c'); g.fillStyle = bg; g.fillRect(0, 0, 1024, 512);
    const box = (x, y, w, h, col, a) => { const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(.5, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(x, y, w, h); };
    g.fillStyle = 'rgba(235,240,248,.55)'; g.fillRect(0, 0, 1024, 150); box(90, 40, 600, 160, '255,255,255', 1); box(0, 120, 1024, 120, '255,255,255', .5);
    box(0, 195, 1024, 24, '255,255,255', .6); box(560, 300, 380, 70, '235,242,255', .75); box(720, 120, 220, 60, '230,240,255', .65);
    box(0, 250, 1024, 40, '0,229,255', .38); box(380, 330, 420, 30, '60,100,255', .6); box(60, 380, 260, 24, '0,229,255', .4); box(820, 60, 200, 40, '70,110,255', .5);
    const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose();
  }
  scene.add(new THREE.HemisphereLight(0xeef3ff, 0x101420, .4));

  /* ---------- the star (identical to js/bento/star.js) ---------- */
  const R = 1.7, CT = .19 * R, E = .022;
  const tips = [[0, R], [R, 0], [0, -R], [-R, 0]], sh = new THREE.Shape();
  const q2 = (P0, P1, P2, t) => [(1 - t) * (1 - t) * P0[0] + 2 * (1 - t) * t * P1[0] + t * t * P2[0], (1 - t) * (1 - t) * P0[1] + 2 * (1 - t) * t * P1[1] + t * t * P2[1]];
  const sub = (P0, P1, P2, t0, t1) => [(1 - t0) * (1 - t1) * P0[0] + ((1 - t0) * t1 + t0 * (1 - t1)) * P1[0] + t0 * t1 * P2[0], (1 - t0) * (1 - t1) * P0[1] + ((1 - t0) * t1 + t0 * (1 - t1)) * P1[1] + t0 * t1 * P2[1]];
  const edges = tips.map((A, i) => { const B = tips[(i + 1) % 4]; return { A, B, C: [Math.sign(A[0] + B[0]) * CT, Math.sign(A[1] + B[1]) * CT] }; });
  const s0 = q2(edges[0].A, edges[0].C, edges[0].B, E); sh.moveTo(s0[0], s0[1]);
  edges.forEach((e, i) => { const pb = q2(e.A, e.C, e.B, 1 - E), c = sub(e.A, e.C, e.B, E, 1 - E); sh.quadraticCurveTo(c[0], c[1], pb[0], pb[1]);
    const n = edges[(i + 1) % 4], pa = q2(n.A, n.C, n.B, E); sh.quadraticCurveTo(e.B[0], e.B[1], pa[0], pa[1]); });
  const DEPTH = .30;
  const geo = new THREE.ExtrudeGeometry(sh, { depth: DEPTH, curveSegments: 64, bevelEnabled: true, bevelThickness: .1, bevelSize: .06, bevelSegments: 18 }).translate(0, 0, -DEPTH / 2);
  { const S = R + .08, pos = geo.attributes.position, uv = geo.attributes.uv, g0 = geo.groups[0];      // planar UVs on the faces, for the engraving
    for (let k = g0.start; k < g0.start + g0.count; k++) { let u = (pos.getX(k) + S) / (2 * S); const v = (pos.getY(k) + S) / (2 * S); if (pos.getZ(k) < 0) u = 1 - u; uv.setXY(k, u, v); } uv.needsUpdate = true; }
  const chromeMat = () => new THREE.MeshPhysicalMaterial({ color: 0xe4e9f0, metalness: 1, roughness: .12, clearcoat: .9, clearcoatRoughness: .08, envMapIntensity: 2.3 });
  const face = chromeMat(), side = chromeMat();
  const star = new THREE.Mesh(geo, [face, side]);
  // the engraved EH, from the real logo vector (bump + roughness + tint), like the web
  fetch(ehUrl).then(r => r.text()).then(txt => {
    const d = new DOMParser().parseFromString(txt, 'image/svg+xml').querySelector('path').getAttribute('d'), img = new Image();
    img.onload = () => {
      const N = 1024, size = .30;
      const mk = (bg, fg, blur) => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, N, N);
        const w = N * size, hh = w * 780 / 1566; g.filter = `blur(${blur}px)`; const t = document.createElement('canvas'); t.width = t.height = N; const tg = t.getContext('2d');
        tg.drawImage(img, (N - w) / 2, (N - hh) / 2, w, hh); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = fg; tg.fillRect(0, 0, N, N); g.drawImage(t, 0, 0); return c; };
      const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
      face.bumpMap = tex(mk('#fff', '#000', 2.2)); face.bumpScale = 5; face.roughnessMap = tex(mk('rgb(30,30,30)', 'rgb(120,120,120)', 1.2)); face.roughness = 1;
      face.map = tex(mk('#fff', '#b9c2cf', 1), true); face.needsUpdate = true;
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1566 780"><path fill="#000" fill-rule="evenodd" d="${d}"/></svg>`);
  }).catch(() => {});

  const root = new THREE.Group(); root.position.copy(at); scene.add(root);
  root.rotation.y = Math.atan2(faceTo.x - at.x, faceTo.z - at.z);
  const peana = createPeana(THREE, root);
  const holder = new THREE.Group(); holder.rotation.y = root.rotation.y; scene.add(holder);
  const rig = new THREE.Group(); rig.add(star); holder.add(rig);
  // a cool rim light from behind, only in focus: the chrome needs something to catch on the dark
  const rim = new THREE.PointLight(0x7fb0ff, 0, 3, 2); rim.position.set(0, .4, -.8); holder.add(rim);

  /* ---------- the panel ---------- */
  const panel = document.createElement('section');
  panel.className = 'movs movs--uno'; panel.setAttribute('aria-label', 'Destello'); panel.hidden = true;
  panel.innerHTML = `<header><div><b>Destello</b><span>La estrella de cromo con el EH de Evimes grabado. Arrástrala para girarla.</span></div>
    <button class="movs__x" type="button" aria-label="Volver a dejarla en la mesa">×</button></header>
    <button class="movs__auto" type="button" aria-pressed="true"><i aria-hidden="true"></i>Gira sola</button>`;
  document.body.appendChild(panel);
  const autoB = panel.querySelector('.movs__auto'); let spinOn = true;
  autoB.onclick = () => { spinOn = !spinOn; autoB.setAttribute('aria-pressed', String(spinOn)); };
  panel.querySelector('.movs__x').onclick = () => focus(false);
  for (const ev of ['wheel', 'keydown', 'pointerdown']) panel.addEventListener(ev, e => e.stopPropagation());

  let focused = false, f = 0, fv = 0, T = 0, away = 0, awayT = 0;
  addEventListener('keydown', e => { if (focused && e.key === 'Escape') { e.stopImmediatePropagation(); focus(false); } }, true);
  function focus(on) {
    if (on === focused) return; focused = on;
    if (on) { panel.hidden = false; requestAnimationFrame(() => panel.classList.add('is-on')); }
    else { panel.classList.remove('is-on'); setTimeout(() => { if (!focused) panel.hidden = true; }, 450); }
  }
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const hitBox = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 8), new THREE.MeshBasicMaterial({ visible: false })); holder.add(hitBox);
  function pick(e, cam) { ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, cam); return ray.intersectObjects([hitBox, star], false).length > 0; }

  // the same tumble as the web card: a slowly wandering angular velocity, plus your drag
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(.25, -.35, .12)), dq = new THREE.Quaternion(), ax = new THREE.Vector3(), spin = new THREE.Vector3(), w = new THREE.Vector3();
  const mouse = new THREE.Vector2(), look = new THREE.Vector2(), ZERO = new THREE.Vector2();
  addEventListener('pointermove', e => mouse.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight * 2 - 1)), { passive: true });
  const REST = { s: .13, y: .32 }, FOC = { s: .28, y: .5 }, P0 = new THREE.Vector3(), P1 = new THREE.Vector3();
  const ac = renderer.autoClear;
  function render(cam, dt) {
    T += dt;
    fv += ((focused ? 1 : 0) - f) * 60 * dt; fv *= Math.exp(-11 * dt); f += fv * dt;
    away += (awayT - away) * (1 - Math.exp(-dt * 6));
    const k = THREE.MathUtils.clamp(f, -.1, 1.1);
    P0.copy(at).y += REST.y; P1.copy(center).y += FOC.y;
    holder.position.lerpVectors(P0, P1, k);
    holder.position.y += reduce ? 0 : Math.sin(T * .37) * (.01 + .03 * k) + Math.cos(T * .71) * .006;   // floating
    rig.scale.setScalar(THREE.MathUtils.lerp(REST.s, innerWidth < innerHeight ? FOC.s * .7 : FOC.s, k) * (1 - away) * (1 + .035 * Math.sin(T * 1.3)));
    if (!reduce) {
      const auto = spinOn || !focused ? 1 : 0;
      w.set(.32 * Math.sin(T * .41) + .18 * Math.sin(T * 1.13), .62 + .32 * Math.sin(T * .27), .22 * Math.cos(T * .33)).multiplyScalar(auto).add(spin);
      const ang = w.length() * dt; if (ang > 1e-6) { ax.copy(w).normalize(); dq.setFromAxisAngle(ax, ang); q.premultiply(dq); }
      spin.multiplyScalar(Math.exp(-dt * 1.4));
    }
    star.quaternion.copy(q);
    look.lerp(focused ? mouse : ZERO, 1 - Math.exp(-dt * 3)); rig.rotation.set(-look.y * .35, look.x * .45, 0);
    rim.intensity = 4 * Math.max(0, k);
    peana.update(Math.max(k, away), T); holder.visible = away < .99;
    renderer.autoClear = false; renderer.render(scene, cam); renderer.autoClear = ac;
  }
  const drag = (dx, dy) => { spin.y += dx * .012; spin.x += dy * .012; };
  const setAway = on => { awayT = on ? 1 : 0; };
  return { scene, root, render, pick, focus, drag, setAway, get focused() { return focused; } };
}
