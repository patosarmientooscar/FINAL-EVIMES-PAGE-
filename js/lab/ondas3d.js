/* Ondas en la mesa 3D: las dos piezas de la onda del logo (misma geometría, materiales y movimientos que
   js/ondas.js de la web) flotando sobre una peana en la mesa redonda de la zona 02.
   - Tocarlas = foco: suben y crecen en el centro de la mesa y aparece a la derecha la lista de movimientos.
   - Esc, la × o irse de la zona = vuelven a la peana.
   Como Farol, vive en su propia escena y se dibuja después de la sala y de la foto 360°.            */
const MOVS = [['orbita', 'Órbita'], ['espejo', 'Espejo'], ['tijera', 'Tijera'], ['persecucion', 'Persecución'], ['intercambio', 'Intercambio'],
  ['apilar', 'Apilar'], ['helice', 'Hélice'], ['encaje', 'Encaje'], ['giroscopio', 'Giroscopio']];

import { createPeana } from './peana.js';
export function createOndas({ THREE, renderer, at, faceTo, center }) {
  const scene = new THREE.Scene();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* the same neutral studio as the web, for the chrome reflections */
  {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, '#4a4d54'); bg.addColorStop(.45, '#1d1f23'); bg.addColorStop(.55, '#141518'); bg.addColorStop(1, '#08080a');
    g.fillStyle = bg; g.fillRect(0, 0, 1024, 512);
    const box = (x, y, w, h, a) => { const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x, y, w, h); };
    g.fillStyle = 'rgba(235,238,242,.6)'; g.fillRect(0, 0, 1024, 150);
    [[100, .9], [380, .7], [620, .95], [880, .6]].forEach(([x, a]) => { const gr = g.createLinearGradient(x, 0, x + 70, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x, 120, 70, 260); });
    box(90, 40, 600, 160, 1); box(0, 190, 1024, 26, .6); box(560, 300, 380, 70, .7); box(0, 250, 1024, 60, .4); box(300, 420, 500, 40, .4);
    const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose();
  }
  scene.add(new THREE.HemisphereLight(0xfff4ea, 0x1a1512, .5));
  const key = new THREE.DirectionalLight(0xffffff, 1.2); key.position.set(1, 3, 2); scene.add(key);

  /* ---------- geometry: the logo wave cut in two blades (identical to js/ondas.js) ---------- */
  const P = [[0, .506], [.107, .536], [.203, .545], [.574, .485], [.67, .467], [.813, .455], [.909, .467], [1, .495]];
  const curve = new THREE.CatmullRomCurve3(P.map(([x, y]) => new THREE.Vector3(x, -(y - .5), 0)), false, 'centripetal');
  const L = 3.4, AMP = 2.7;
  const wavePt = t => { const p = curve.getPointAt(Math.min(1, Math.max(0, t))); return new THREE.Vector2((p.x - .5) * L, p.y * L * AMP * .5); };
  function profile(tOuter, tInner) {
    const N = 140, W = .125, top = [], bot = [], dt = Math.sign(tInner - tOuter) * .0015;
    for (let i = 0; i <= N; i++) {
      const u = i / N, t = tOuter + (tInner - tOuter) * u;
      const p = wavePt(t), p2 = wavePt(t + dt), tg = p2.clone().sub(p).normalize(), n = new THREE.Vector2(-tg.y, tg.x);
      const w = W * Math.pow(Math.sin(Math.PI * .5 * Math.min(1, u * 1.3)), .9) * (1 - .12 * Math.max(0, u - .85) / .15) + .006;
      top.push(p.clone().addScaledVector(n, w)); bot.push(p.clone().addScaledVector(n, -w));
    }
    const c = top[N].clone().add(bot[N]).multiplyScalar(.5), r = top[N].distanceTo(bot[N]) / 2;
    const a0 = Math.atan2(top[N].y - c.y, top[N].x - c.x), fw = wavePt(tInner).sub(wavePt(tInner - dt)).normalize();
    const mid = a0 - Math.PI / 2, sg = (Math.cos(mid) * fw.x + Math.sin(mid) * fw.y) > 0 ? -1 : 1;
    const cap = []; for (let k = 1; k < 18; k++) { const a = a0 + sg * Math.PI * k / 18; cap.push(new THREE.Vector2(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r)); }
    const pts = [...top, ...cap, ...bot.slice().reverse()];
    let area = 0; for (let i = 0; i < pts.length; i++) { const q = pts[i], w = pts[(i + 1) % pts.length]; area += q.x * w.y - w.x * q.y; }
    return area < 0 ? pts.reverse() : pts;
  }
  const SEAM = new THREE.Color('#9a9ea6');
  const EXTRUDE = { depth: .07, bevelEnabled: true, bevelThickness: .055, bevelSize: .045, bevelSegments: 12, curveSegments: 24 };
  function blade(pts, outerCol, innerAtPlusX) {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), EXTRUDE).translate(0, 0, -.035);
    g.computeBoundingBox();
    const c = new THREE.Vector3(); g.boundingBox.getCenter(c); g.translate(-c.x, -c.y, 0); g.computeVertexNormals();
    const pos = g.attributes.position, col = new Float32Array(pos.count * 3), bb = g.boundingBox, w = bb.max.x - bb.min.x, oc = new THREE.Color(outerCol), tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      let u = (pos.getX(i) + c.x - bb.min.x) / w; if (!innerAtPlusX) u = 1 - u;
      const k = Math.pow(Math.max(0, (u - .35) / .65), 1.6);
      tmp.copy(oc).lerp(SEAM, k); col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return { g, c };
  }
  const { g: gA, c: cA } = blade(profile(0, .497), '#eef0f3', true), { g: gB, c: cB } = blade(profile(1, .503), '#41454b', false);
  const brushed = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 64);
    for (let i = 0; i < 900; i++) { const y = Math.random() * 64, a = .05 + Math.random() * .12; g.fillStyle = Math.random() < .5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; g.fillRect(0, y, 512, Math.random() < .2 ? 1 : .5); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.5, 6); return t;
  })();
  const chrome = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, metalness: 1, roughness: .09, clearcoat: .9, clearcoatRoughness: .05, envMapIntensity: 2 });
  const graph = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, metalness: 1, roughness: .3, roughnessMap: brushed, bumpMap: brushed, bumpScale: .4, clearcoat: .7, clearcoatRoughness: .12, envMapIntensity: 1.6 });
  const A = new THREE.Mesh(gA, chrome), B = new THREE.Mesh(gB, graph);
  const ringMat = new THREE.MeshPhysicalMaterial({ color: 0xdfe3e8, metalness: 1, roughness: .2, envMapIntensity: 1.6, transparent: true, opacity: 0, depthWrite: false });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1, .005, 8, 240), ringMat), ring2 = ring1.clone();

  /* ---------- the base (peana.js) on the table, and the holder that carries the pieces to the centre in focus ---------- */
  const root = new THREE.Group(); root.position.copy(at); scene.add(root);
  root.rotation.y = Math.atan2(faceTo.x - at.x, faceTo.z - at.z);         // the pieces face the zone's camera
  const peana = createPeana(THREE, root);
  const holder = new THREE.Group(); holder.rotation.y = root.rotation.y; scene.add(holder);
  const rig = new THREE.Group(); rig.add(A, B, ring1, ring2); holder.add(rig);


  /* ---------- motion library (identical to js/ondas.js) ---------- */
  const V = (x, y, z) => new THREE.Vector3(x, y, z), E = (x, y, z) => new THREE.Euler(x, y, z);
  const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const tri = x => 1 - Math.abs((x % 2) - 1);
  const n1 = V(0, 1, .42).normalize(), n2 = V(1, .1, .35).normalize(), R0 = 1.05;
  function ringPose(n, th) {
    const e1 = V(0, 0, 1).cross(n).normalize(), e2 = n.clone().cross(e1).normalize();
    const p = e1.clone().multiplyScalar(Math.cos(th) * R0).addScaledVector(e2, Math.sin(th) * R0);
    const tg = e1.clone().multiplyScalar(-Math.sin(th)).addScaledVector(e2, Math.cos(th)).normalize();
    const z = tg.clone().cross(n).normalize(), y = z.clone().cross(tg).normalize();
    return [p, new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(tg, y, z))];
  }
  const M = {
    orbita: t => { const a = t * .8, R = 1.15; return [V(Math.cos(a) * R, Math.sin(a) * R * .22, Math.sin(a) * R), E(.15, -a * .5, .08), V(-Math.cos(a) * R, -Math.sin(a) * R * .22, -Math.sin(a) * R), E(.15, -a * .5 + Math.PI, -.08)]; },
    espejo: t => { const o = ease(tri(t * .42)), sp = .25 + o * 1.0, r = o * .9; return [V(cA.x - sp, cA.y + o * .15, 0), E(0, -r, o * .18), V(cB.x + sp, cB.y + o * .15, 0), E(0, r, -o * .18)]; },
    tijera: t => { const o = .15 + .5 * (.5 - .5 * Math.cos(t * 1.3)); return [V(0, 0, .12), E(.1, -.2, o), V(0, 0, -.12), E(.1, -.2, -o + Math.PI)]; },
    persecucion: t => { const p = s => { const k = 1.35 / (1 + Math.sin(s) ** 2); return V(Math.cos(s) * k * 1.2, Math.sin(s) * Math.cos(s) * k * .55, Math.sin(s) * .5); };
      const s = t * .75, dA = p(s + .02).sub(p(s)), dB = p(s - 1.1 + .02).sub(p(s - 1.1));
      return [p(s), E(.1, 0, Math.atan2(dA.y, dA.x)), p(s - 1.1), E(.1, 0, Math.atan2(dB.y, dB.x))]; },
    intercambio: t => { const k = ease(tri(t * .33)), a = k * Math.PI, x = Math.cos(a) * 1.2, z = Math.sin(a) * .9; return [V(-x, Math.sin(a) * .18, z), E(.1, -.2 + k * .4, 0), V(x, -Math.sin(a) * .18, -z), E(.1, -.2 + k * .4, 0)]; },
    apilar: t => { const s = Math.sin(t * 1.0) * .5; return [V(s, .2, 0), E(.25, -.3, 0), V(-s, -.2, 0), E(.25, -.3, Math.PI)]; },
    helice: t => { const a = t * 1.15; return [V(0, Math.cos(a) * .32, Math.sin(a) * .32), E(a, -.25, 0), V(0, -Math.cos(a) * .32, -Math.sin(a) * .32), E(a + Math.PI, -.25, Math.PI)]; },
    encaje: t => { const c = (t * .4) % 1; let o; if (c < .35) o = 1 - ease(c / .35); else if (c < .75) o = 0; else o = ease((c - .75) / .25);
      const sp = .04 + o; return [V(cA.x - sp, cA.y + o * .3, o * .4), E(.1, -.25 + o * .6, o * .3), V(cB.x + sp, cB.y - o * .3, -o * .4), E(.1, -.25 - o * .6, -o * .3)]; },
    giroscopio: t => { const [pa, qa] = ringPose(n1, t * 3.0), [pb, qb] = ringPose(n2, t * 3.4 + 2.1); return [pa, qa, pb, qb, .68, 1]; },
  };
  function targetPose(name, t) {
    const r = (M[name] || M.helice)(t), q = x => x.isQuaternion ? x : new THREE.Quaternion().setFromEuler(x);
    return { pA: r[0], qA: q(r[1]), pB: r[2], qB: q(r[3]), s: r[4] ?? 1, rings: r[5] ?? 0 };
  }
  // springs: the pieces chase their pose with weight (same constants as the web)
  const body = () => ({ p: V(0, 0, 0), v: V(0, 0, 0), q: new THREE.Quaternion(), w: V(0, 0, 0) });
  const bA = body(), bB = body();
  const K = 46, C = 2 * .62 * Math.sqrt(K), KR = 38, CR = 2 * .66 * Math.sqrt(KR);
  const tq = new THREE.Quaternion(), ax = V(0, 0, 0), dq = new THREE.Quaternion();
  function springTo(b, p, q, dt) {
    b.v.addScaledVector(p.clone().sub(b.p), K * dt).multiplyScalar(Math.exp(-C * dt)); b.p.addScaledVector(b.v, dt);
    tq.copy(q).multiply(b.q.clone().invert()); if (tq.w < 0) { tq.x *= -1; tq.y *= -1; tq.z *= -1; tq.w *= -1; }
    const ang = 2 * Math.acos(Math.min(1, tq.w)), s = Math.sqrt(1 - tq.w * tq.w);
    if (s > 1e-5) ax.set(tq.x / s, tq.y / s, tq.z / s).multiplyScalar(ang); else ax.set(0, 0, 0);
    b.w.addScaledVector(ax, KR * dt).multiplyScalar(Math.exp(-CR * dt));
    const wl = b.w.length(); if (wl > 1e-6) { dq.setFromAxisAngle(b.w.clone().divideScalar(wl), wl * dt); b.q.premultiply(dq); }
  }
  { const tp = targetPose('helice', 0); bA.p.copy(tp.pA); bA.q.copy(tp.qA); bB.p.copy(tp.pB); bB.q.copy(tp.qB); }

  /* ---------- the panel: the movements, on the right ---------- */
  const panel = document.createElement('section');
  panel.className = 'movs'; panel.setAttribute('aria-label', 'Movimientos de las ondas'); panel.hidden = true;
  panel.innerHTML = `<header><div><b>Ondas</b><span>Las dos piezas de la onda del logo de Evimes. Elige cómo se mueven.</span></div>
    <button class="movs__x" type="button" aria-label="Volver a dejarlas en la mesa">×</button></header><ol></ol>
    <button class="movs__auto" type="button" aria-pressed="false"><i aria-hidden="true"></i>Automático</button>`;
  document.body.appendChild(panel);
  const ol = panel.querySelector('ol'), autoB = panel.querySelector('.movs__auto');
  let mov = 'helice', auto = false, hold = 0;
  const btns = MOVS.map(([k, n], i) => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button';
    b.innerHTML = `<span>${String(i + 1).padStart(2, '0')}</span>${n}`; b.onclick = () => { auto = false; ponAuto(); set(k); }; li.appendChild(b); ol.appendChild(li); return b; });
  function set(k) { mov = k; hold = 0; btns.forEach((b, i) => b.setAttribute('aria-pressed', String(MOVS[i][0] === k))); }
  function ponAuto() { autoB.setAttribute('aria-pressed', String(auto)); }
  autoB.onclick = () => { auto = !auto; hold = 0; ponAuto(); };
  panel.querySelector('.movs__x').onclick = () => focus(false);
  for (const ev of ['wheel', 'keydown', 'pointerdown']) panel.addEventListener(ev, e => e.stopPropagation());
  set('helice');

  let focused = false, f = 0, fv = 0, T = 0;
  const mouse = new THREE.Vector2(), look = new THREE.Vector2(), ZERO = new THREE.Vector2();
  addEventListener('pointermove', e => mouse.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight * 2 - 1)), { passive: true });
  addEventListener('keydown', e => { if (focused && e.key === 'Escape') { e.stopImmediatePropagation(); focus(false); } }, true);
  function focus(on) {
    if (on === focused) return; focused = on;
    if (on) { panel.hidden = false; requestAnimationFrame(() => panel.classList.add('is-on')); document.body.classList.add('movs-on'); if (mov === 'helice') set('orbita'); }
    else { panel.classList.remove('is-on'); document.body.classList.remove('movs-on'); setTimeout(() => { if (!focused) panel.hidden = true; }, 450); set('helice'); auto = false; ponAuto(); }
  }

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hitBox = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .5, 16), new THREE.MeshBasicMaterial({ visible: false }));
  hitBox.position.y = .0; hitBox.scale.setScalar(1); holder.add(hitBox);
  function pick(e, cam) { ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, cam); return ray.intersectObjects([hitBox, A, B], false).length > 0; }

  // rest on the base · focus: bigger, in the middle of the table, floating with nothing under them
  const REST = { s: .11, y: .27 }, FOC = { s: .34, y: .52 }, P0 = new THREE.Vector3(), P1 = new THREE.Vector3();
  let away = 0, awayT = 0; const user = new THREE.Vector2();
  const ac = renderer.autoClear;
  function render(cam, dt) {
    T += dt;
    if (focused && auto) { hold += dt; if (hold > 6.5) { const i = MOVS.findIndex(m => m[0] === mov); set(MOVS[(i + 1) % MOVS.length][0]); } }
    fv += ((focused ? 1 : 0) - f) * 60 * dt; fv *= Math.exp(-11 * dt); f += fv * dt;      // focus spring, a touch of overshoot
    away += (awayT - away) * (1 - Math.exp(-dt * 6));
    const k = THREE.MathUtils.clamp(f, -.1, 1.1);
    const bob = reduce ? 0 : Math.sin(T * 1.4) * (.008 + .014 * k);
    P0.copy(at).y += REST.y; P1.copy(center).y += FOC.y;
    holder.position.lerpVectors(P0, P1, k); holder.position.y += bob;
    rig.scale.setScalar(THREE.MathUtils.lerp(REST.s, innerWidth < innerHeight ? FOC.s * .6 : FOC.s, k) * (1 - away));   // phone: smaller, so the wide moves fit
    look.lerp(focused ? mouse : ZERO, 1 - Math.exp(-dt * 3));
    if (!focused) user.multiplyScalar(Math.exp(-dt * 2));
    rig.rotation.set(-look.y * .12 + user.y, look.x * .25 + user.x, 0);
    const tp = targetPose(reduce ? 'helice' : mov, reduce ? 0 : T);
    springTo(bA, tp.pA, tp.qA, Math.min(dt, .05)); springTo(bB, tp.pB, tp.qB, Math.min(dt, .05));
    A.position.copy(bA.p); A.quaternion.copy(bA.q); B.position.copy(bB.p); B.quaternion.copy(bB.q);
    A.scale.setScalar(A.scale.x + (tp.s - A.scale.x) * (1 - Math.exp(-dt * 5))); B.scale.copy(A.scale);
    ringMat.opacity += (tp.rings * .5 - ringMat.opacity) * (1 - Math.exp(-dt * 4)); ring1.visible = ring2.visible = ringMat.opacity > .01;
    ring1.scale.setScalar(R0); ring2.scale.setScalar(R0); ring1.quaternion.setFromUnitVectors(V(0, 0, 1), n1); ring2.quaternion.setFromUnitVectors(V(0, 0, 1), n2);
    key.intensity = 1.2 + 2.2 * Math.max(0, k); scene.environmentIntensity = 1 + 1.2 * Math.max(0, k);                 // in focus, on the dark: more light on the chrome
    peana.update(Math.max(k, away), T);
    holder.visible = away < .99;
    renderer.autoClear = false; renderer.render(scene, cam); renderer.autoClear = ac;
  }
  const drag = (dx, dy) => { user.x += dx * .006; user.y = THREE.MathUtils.clamp(user.y + dy * .004, -.6, .6); };
  const setAway = on => { awayT = on ? 1 : 0; };
  return { scene, root, render, pick, focus, drag, setAway, get focused() { return focused; } };
}
