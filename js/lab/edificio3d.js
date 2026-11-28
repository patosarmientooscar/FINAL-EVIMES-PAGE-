/* El edificio de la mesa 3D: una maqueta de un edificio de viviendas sobre su peana.
   Reposo: en la mesa, girando despacio. Foco: al centro, se gira arrastrando, un piso iluminado en naranja.
   Entrar: la cámara se mete por la ventana del piso y aparece dentro (salón, cocina, dormitorio); se mira
   arrastrando. Misma interfaz que ondas3d.js (+ click para entrar).                                       */
import { createPeana } from './peana.js';
export function createEdificio({ THREE, renderer, at, faceTo, center, RoomEnvironment }) {
  const scene = new THREE.Scene();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(renderer), .04).texture;
  scene.add(new THREE.HemisphereLight(0xf2f4ff, 0x2a2420, .55));
  const sun = new THREE.DirectionalLight(0xfff0e0, 1.6); sun.position.set(2, 4, 3); scene.add(sun);

  /* ---------- the building (units: 1 = one metre of the model, before scaling) ---------- */
  const W = 4, D = 3, FH = .9, N = 7, TARGET = { floor: 4, side: -1 };            // the flat you can enter: 5th floor, left
  const concrete = new THREE.MeshStandardMaterial({ color: 0xefebe4, roughness: .72 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: .9 });
  const frame = new THREE.MeshStandardMaterial({ color: 0x222428, roughness: .4, metalness: .6 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x9fb4c8, metalness: .2, roughness: .06, transmission: 0, transparent: true, opacity: .32, envMapIntensity: 1.4, depthWrite: false });
  const rail = new THREE.MeshPhysicalMaterial({ color: 0xcfe0ee, roughness: .05, transparent: true, opacity: .22, depthWrite: false });
  const wood = new THREE.MeshStandardMaterial({ color: 0xa87b52, roughness: .6 });
  const box = (g, w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
  const bld = new THREE.Group();
  box(bld, W - .3, N * FH + .2, D - .7, dark, 0, (N * FH) / 2, 0);                    // the dark core you see behind the glass
  const lights = [];                                                                 // the warm rooms behind each window
  let targetLight = null;
  for (let i = 0; i <= N; i++) {
    const y = i * FH;
    box(bld, W + .2, .1, D + .9, concrete, 0, y, 0);                                 // slab + balconies front and back
    if (i === N) break;
    for (const s of [1, -1]) {                                                       // front (+z) and back (-z) facades
      const zf = s * (D / 2 - .2);
      box(bld, W - .2, FH - .1, .03, glass, 0, y + FH / 2, zf);
      for (const x of [-W / 2 + .12, -W / 4, W / 4, W / 2 - .12]) box(bld, .035, FH - .1, .05, frame, x, y + FH / 2, zf);
      box(bld, .1, FH, .7, concrete, 0, y + FH / 2, s * (D / 2 + .05));             // fin between the two flats
      if (i > 0) box(bld, W + .2, .32, .02, rail, 0, y + .21, s * (D / 2 + .43));   // glass balcony rail
      for (const side of [-1, 1]) {
        const isT = s === 1 && i === TARGET.floor && side === TARGET.side;
        const on = i === 0 ? 1 : isT ? 1 : Math.random() < .55 ? .35 + Math.random() * .5 : .04;
        const m = new THREE.MeshBasicMaterial({ color: isT ? 0xff8a3a : new THREE.Color().setHSL(.09, .55, .62), toneMapped: false, transparent: true, opacity: on });
        const p = new THREE.Mesh(new THREE.PlaneGeometry(W / 2 - .3, FH - .25), m);
        p.position.set(side * W / 4, y + FH / 2 + .02, s * (D / 2 - .33)); if (s < 0) p.rotation.y = Math.PI; bld.add(p);
        lights.push({ m, base: on, ph: Math.random() * 6 }); if (isT) targetLight = { m, mesh: p };
      }
    }
    for (const sx of [-1, 1]) {                                                       // side walls with slot windows
      box(bld, .14, FH - .1, D - .3, concrete, sx * (W / 2 - .02), y + FH / 2, 0);
      const sl = new THREE.Mesh(new THREE.PlaneGeometry(.5, FH - .35), new THREE.MeshBasicMaterial({ color: 0xffd2a0, toneMapped: false, transparent: true, opacity: Math.random() < .5 ? .7 : .08 }));
      sl.position.set(sx * (W / 2 + .052), y + FH / 2, -.4); sl.rotation.y = sx * Math.PI / 2; bld.add(sl);
    }
  }
  box(bld, 1.4, .5, 1.2, concrete, .6, N * FH + .3, -.3);                             // roof: machine room, wooden pergola
  for (let k = 0; k < 7; k++) box(bld, .05, .05, 1.4, wood, -1.6 + k * .18, N * FH + .55, .4);
  box(bld, .05, .45, .05, wood, -1.6, N * FH + .3, -.25); box(bld, .05, .45, .05, wood, -.52, N * FH + .3, -.25);
  box(bld, .05, .45, .05, wood, -1.6, N * FH + .3, 1.05); box(bld, .05, .45, .05, wood, -.52, N * FH + .3, 1.05);
  const TGT = new THREE.Vector3(TARGET.side * W / 4, TARGET.floor * FH + FH / 2, D / 2);   // the lit window, in model units

  const root = new THREE.Group(); root.position.copy(at); scene.add(root);
  root.rotation.y = Math.atan2(faceTo.x - at.x, faceTo.z - at.z);
  const peana = createPeana(THREE, root);
  const holder = new THREE.Group(); holder.rotation.y = root.rotation.y; scene.add(holder);
  const rig = new THREE.Group(); holder.add(rig); rig.add(bld);

  /* ---------- the flat inside (real metres) ---------- */
  const inS = new THREE.Scene(), icam = new THREE.PerspectiveCamera(62, 1, .05, 60);
  inS.environment = scene.environment; inS.background = new THREE.Color(0x0b0c10);
  {
    const M = (c, r = .7, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...x });
    const wall = M(0xf1eee8, .9), floorM = M(0xc49a6c, .55), oak = M(0xb88a5c, .5), stone = M(0xe9e6e0, .3), black = M(0x1b1c1f, .45, { metalness: .4 });
    const fabric = M(0xd8d1c5, 1), fabricOr = M(0xe06a22, .95), rugM = M(0xcfc6b8, 1), green = M(0x3f6b45, .8), pot = M(0xf4f2ee, .4);
    const b = (w, h, d, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.y = ry; inS.add(o); return o; };
    const cyl = (rt, rb, h, m, x, y, z) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 32), m); o.position.set(x, y, z); inS.add(o); return o; };
    // shell: 7 × 5 m, 2.8 m high; the window wall at z = -2.5 looks at the city
    b(7, .05, 5, floorM, 0, -.025, 0); b(7, .05, 5, wall, 0, 2.825, 0);
    b(.1, 2.8, 5, wall, -3.55, 1.4, 0); b(.1, 2.8, 5, wall, 3.55, 1.4, 0); b(7, 2.8, .1, wall, 0, 1.4, 2.55);
    b(7, .25, .12, wall, 0, 2.7, -2.5); b(7, .08, .12, black, 0, .04, -2.5);
    for (let k = 0; k <= 6; k++) b(.06, 2.6, .08, black, -3.5 + k * 7 / 6, 1.35, -2.5);
    const cc = document.createElement('canvas'); cc.width = 2048; cc.height = 768; const g = cc.getContext('2d');
    const sky = g.createLinearGradient(0, 0, 0, 768); sky.addColorStop(0, '#0b1230'); sky.addColorStop(.62, '#2a2850'); sky.addColorStop(.8, '#8a4a3a'); sky.addColorStop(1, '#1a1418');
    g.fillStyle = sky; g.fillRect(0, 0, 2048, 768);
    for (let x = 0; x < 2048;) { const w = 60 + Math.random() * 140, h = 180 + Math.random() * 380; g.fillStyle = `rgb(${14 + Math.random() * 10},${15 + Math.random() * 10},${24 + Math.random() * 12})`; g.fillRect(x, 768 - h, w, h);
      for (let yy = 768 - h + 10; yy < 760; yy += 14) for (let xx = x + 6; xx < x + w - 6; xx += 11) if (Math.random() < .3) { g.fillStyle = `rgba(255,${190 + Math.random() * 50},${120 + Math.random() * 60},${.5 + Math.random() * .5})`; g.fillRect(xx, yy, 5, 7); }
      x += w + 4; }
    const city = new THREE.CanvasTexture(cc); city.colorSpace = THREE.SRGBColorSpace;
    const view = new THREE.Mesh(new THREE.PlaneGeometry(26, 9.8), new THREE.MeshBasicMaterial({ map: city, toneMapped: false })); view.position.set(0, 1.6, -9); inS.add(view);
    // living (centre): rug, sofa facing the window, coffee table, floor lamp, plant, art
    b(3, .01, 2.2, rugM, -.2, .006, -.3);
    b(2.3, .42, .95, fabric, -.2, .21, .5); b(2.3, .45, .22, fabric, -.2, .62, .9); b(.22, .62, .95, fabric, -1.25, .31, .5); b(.22, .62, .95, fabric, .85, .31, .5);
    b(.5, .1, .5, fabricOr, -.75, .48, .55); b(.55, .38, .12, fabricOr, .25, .62, .75, .2);
    b(1.1, .05, .6, oak, -.2, .38, -.55); for (const [x, z] of [[-.68, -.8], [.28, -.8], [-.68, -.3], [.28, -.3]]) b(.04, .36, .04, black, x, .18, z);
    b(.18, .02, .26, stone, 0, .42, -.5); cyl(.05, .07, .14, pot, -.45, .47, -.6);
    cyl(.15, .12, .32, pot, -1.45, .16, -2.0); const leaves = new THREE.Mesh(new THREE.IcosahedronGeometry(.42, 1), green); leaves.position.set(-1.45, .95, -2.0); leaves.scale.set(1, 1.3, 1); inS.add(leaves);
    cyl(.012, .012, 1.45, black, -1.6, .73, .9); cyl(.2, .26, .26, M(0xf6efe2, .9, { emissive: 0xffc98a, emissiveIntensity: .6 }), -1.6, 1.52, .9);
    b(1.3, .9, .03, M(0xe9dfd0, .9), -.2, 1.6, 2.49); b(.9, .55, .02, M(0xe8742c, .8), -.35, 1.68, 2.47);
    // kitchen (right): counter along the wall with upper cabinets, island along z with stools, two pendants
    b(.62, .9, 4.2, M(0xf4f2ee, .45), 3.2, .45, 0); b(.64, .04, 4.2, stone, 3.2, .92, 0); b(.36, .7, 4.2, M(0xf4f2ee, .45), 3.33, 2.05, 0);
    b(.9, .88, 1.8, oak, 2.0, .44, -.3); b(1, .05, 1.9, stone, 2.0, .905, -.3);
    for (const z of [-.9, -.3, .3]) { cyl(.17, .17, .05, black, 1.3, .65, z); cyl(.02, .02, .64, black, 1.3, .32, z); }
    for (const z of [-.75, .15]) { cyl(.005, .005, .9, black, 2.0, 2.35, z); cyl(.13, .02, .16, M(0x1b1c1f, .3, { metalness: .6 }), 2.0, 1.85, z);
      const pl = new THREE.PointLight(0xffc48a, 2.2, 3.2, 2); pl.position.set(2.0, 1.7, z); inS.add(pl); }
    // bedroom (left): behind a slatted oak screen, bed against the left wall
    for (let k = 0; k < 28; k++) b(.04, 2.6, .07, oak, -1.9, 1.3, -2.4 + k * .118);
    b(1.5, .32, 1.7, M(0xd9d2c6, 1), -2.7, .16, -1.0); b(1.45, .18, 1.62, M(0xf7f4ee, 1), -2.7, .41, -1.0);
    b(.08, .95, 1.8, oak, -3.46, .55, -1.0); b(.3, .1, .5, M(0xffffff, .9), -3.2, .55, -1.45); b(.3, .1, .5, M(0xffffff, .9), -3.2, .55, -.55);
    b(.45, .05, 1.66, fabricOr, -2.2, .52, -1.0);
    b(.4, .45, .35, oak, -3.25, .23, .1); cyl(.09, .11, .2, M(0xf6efe2, .9, { emissive: 0xffc98a, emissiveIntensity: .8 }), -3.25, .58, .1);
    b(.03, .7, 1.1, M(0xe8742c, .8), -3.49, 1.6, -1.0);
    inS.add(new THREE.HemisphereLight(0xfff1e2, 0x3a2c22, .9));
    { const l = new THREE.PointLight(0xffd6a8, 4, 9, 1.6); l.position.set(-1, 2.5, .6); inS.add(l); }
    for (const [x, z] of [[-1.5, -.2], [1.4, 1.1], [-2.9, 1.2], [0, -1.6]]) {
      const d = new THREE.Mesh(new THREE.CircleGeometry(.07, 24), new THREE.MeshBasicMaterial({ color: 0xfff1d8, toneMapped: false })); d.rotation.x = Math.PI / 2; d.position.set(x, 2.797, z); inS.add(d); }
    const moon = new THREE.DirectionalLight(0x8fa6ff, .5); moon.position.set(0, 3, -6); inS.add(moon);
  }
  const VIEWS = { salon: { p: [2.5, 1.6, 2.3], l: [-.7, .5, -.9] }, cocina: { p: [-.5, 1.55, 1.9], l: [2.3, .9, -.5] },
                  dormitorio: { p: [-2.3, 1.6, 2.1], l: [-2.8, .45, -1.1] }, vistas: { p: [.2, 1.5, .9], l: [.2, 1.6, -6] } };
  const camP = new THREE.Vector3(...VIEWS.salon.p), camL = new THREE.Vector3(...VIEWS.salon.l), tP = camP.clone(), tL = camL.clone();
  let vy = 0, vp = 0;

  /* ---------- panel, label and the fade ---------- */
  const panel = document.createElement('section');
  panel.className = 'movs movs--uno'; panel.setAttribute('aria-label', 'Edificio'); panel.hidden = true;
  panel.innerHTML = `<header><div><b>Edificio</b><span>Arrástralo para girarlo. Entra en el piso iluminado.</span></div>
    <button class="movs__x" type="button" aria-label="Volver a dejarlo en la mesa">×</button></header>
    <div class="movs__fuera"><button class="movs__auto movs__go" type="button"><i aria-hidden="true"></i>Entrar en el piso</button></div>
    <div class="movs__dentro" hidden><ol></ol><button class="movs__auto movs__salir" type="button">Salir del piso</button></div>`;
  document.body.appendChild(panel);
  const fuera = panel.querySelector('.movs__fuera'), dentro = panel.querySelector('.movs__dentro'), ol = panel.querySelector('ol'), sub = panel.querySelector('header span');
  const vbtn = Object.entries({ salon: 'Salón', cocina: 'Cocina', dormitorio: 'Dormitorio', vistas: 'Vistas' }).map(([k, n], i) => {
    const li = document.createElement('li'), bt = document.createElement('button'); bt.type = 'button'; bt.innerHTML = `<span>${String(i + 1).padStart(2, '0')}</span>${n}`;
    bt.onclick = () => mirar(k); li.appendChild(bt); ol.appendChild(li); return [k, bt]; });
  function mirar(k) { tP.set(...VIEWS[k].p); tL.set(...VIEWS[k].l); vy = vp = 0; vbtn.forEach(([kk, bt]) => bt.setAttribute('aria-pressed', String(kk === k))); }
  panel.querySelector('.movs__go').onclick = () => entrar();
  panel.querySelector('.movs__salir').onclick = () => salir();
  panel.querySelector('.movs__x').onclick = () => focus(false);
  for (const ev of ['wheel', 'keydown', 'pointerdown']) panel.addEventListener(ev, e => e.stopPropagation());
  const tag = document.createElement('button'); tag.type = 'button'; tag.className = 'piso-tag'; tag.textContent = 'Entra · 4ºA'; tag.hidden = true; document.body.appendChild(tag);
  tag.onclick = () => entrar();
  const fundido = document.createElement('div'); fundido.className = 'fundido'; document.body.appendChild(fundido);

  let focused = false, f = 0, fv = 0, T = 0, away = 0, awayT = 0, yaw = 0, yawV = .12, fase = 'fuera', ft = 0;
  addEventListener('keydown', e => { if (!focused || e.key !== 'Escape') return; e.stopImmediatePropagation(); if (fase === 'dentro') salir(); else if (fase === 'fuera') focus(false); }, true);
  function focus(on) {
    if (on === focused) return; focused = on;
    if (on) { panel.hidden = false; requestAnimationFrame(() => panel.classList.add('is-on')); }
    else { if (fase !== 'fuera') { fase = 'fuera'; ponFase(); fundido.classList.remove('on'); } panel.classList.remove('is-on'); setTimeout(() => { if (!focused) panel.hidden = true; }, 450); }
  }
  function ponFase() { const d = fase === 'dentro'; fuera.hidden = d; dentro.hidden = !d; sub.textContent = d ? 'Un piso de ejemplo. Arrastra para mirar alrededor.' : 'Arrástralo para girarlo. Entra en el piso iluminado.'; }
  function entrar() { if (fase !== 'fuera' || !focused) return; fase = 'entrando'; ft = 0; tag.hidden = true; }
  function salir() { if (fase !== 'dentro') return; fundido.classList.add('on'); fase = 'saliendo'; ft = 0; }

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const hitBox = new THREE.Mesh(new THREE.BoxGeometry(W + .4, N * FH + .8, D + 1), new THREE.MeshBasicMaterial({ visible: false })); hitBox.position.y = (N * FH) / 2; bld.add(hitBox);
  function pick(e, cam) { if (focused && fase !== 'fuera') return true;
    ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, cam); return ray.intersectObject(hitBox, false).length > 0; }
  function click(e, cam) {                    // in focus: a click on the lit flat takes you in
    if (fase !== 'fuera') return; ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, cam);
    if (ray.intersectObject(targetLight.mesh, false).length) entrar();
  }

  const REST = { s: .058, y: .05 }, FOC = { s: .15, y: .02 }, P0 = new THREE.Vector3(), P1 = new THREE.Vector3(), v = new THREE.Vector3(), tw = new THREE.Vector3();
  const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const ac = renderer.autoClear;
  function render(cam, dt) {
    T += dt;
    fv += ((focused ? 1 : 0) - f) * 60 * dt; fv *= Math.exp(-11 * dt); f += fv * dt;
    away += (awayT - away) * (1 - Math.exp(-dt * 6));
    const k = THREE.MathUtils.clamp(f, -.1, 1.1);
    lights.forEach(L => { L.m.opacity = L.base * (.92 + .08 * Math.sin(T * .7 + L.ph)); });
    targetLight.m.opacity = .75 + .25 * Math.sin(T * 3);
    if (fase === 'dentro' || (fase === 'saliendo' && ft < .45)) return renderDentro(dt);

    if (!reduce && fase === 'fuera') { yaw += yawV * dt; yawV += ((focused ? .05 : .12) - yawV) * (1 - Math.exp(-dt * .8)); }
    P0.copy(at).y += REST.y; P1.copy(center).y += FOC.y;
    holder.position.lerpVectors(P0, P1, k);
    holder.position.y += reduce ? 0 : Math.sin(T * .9) * .01 * k;
    let s = THREE.MathUtils.lerp(REST.s, innerWidth < innerHeight ? FOC.s * .7 : FOC.s, k) * (1 - away);
    rig.position.set(0, 0, 0);
    if (fase === 'entrando' || fase === 'saliendo') {
      ft += dt / (fase === 'entrando' ? 1.6 : 1.2);
      const e = ease(THREE.MathUtils.clamp(fase === 'entrando' ? (ft - .2) / .8 : 1 - ft, 0, 1));   // entering: first turn the flat to you, then dive in
      const turn = Math.round(yaw / (Math.PI * 2)) * Math.PI * 2;                          // turn the lit flat to face you
      if (fase === 'entrando') yaw += (turn - yaw) * (1 - Math.exp(-dt * 9));
      const big = s * (1 + e * 14);
      rig.position.set(-TGT.x * big * e, -TGT.y * big * e + .45 * e, -TGT.z * big * e);   // the window comes to the centre of the view
      s = big;
      if (fase === 'entrando' && ft > .72) fundido.classList.add('on');
      if (fase === 'entrando' && ft >= 1) { fase = 'dentro'; ponFase(); mirar('salon'); camP.set(0, 1.5, -2.3); camL.set(-.5, 1.2, 1); setTimeout(() => fundido.classList.remove('on'), 60); }
      if (fase === 'saliendo' && ft >= 1) { fase = 'fuera'; ponFase(); }
      if (fase === 'saliendo' && ft > .5) fundido.classList.remove('on');
    }
    rig.scale.setScalar(s); rig.rotation.y = yaw;
    peana.update(Math.max(k, away), T); holder.visible = away < .99;
    renderer.autoClear = false; renderer.render(scene, cam); renderer.autoClear = ac;
    // the "Entra" label sits over the lit window
    const show = focused && fase === 'fuera' && k > .9;
    if (show) { targetLight.mesh.getWorldPosition(v); targetLight.mesh.getWorldDirection(tw);
      v.project(cam); const front = tw.dot(cam.position.clone().sub(targetLight.mesh.getWorldPosition(new THREE.Vector3()))) > 0;
      tag.hidden = !front; tag.style.transform = `translate(${(v.x + 1) / 2 * innerWidth}px, ${(1 - v.y) / 2 * innerHeight}px) translate(-50%, -150%)`; }
    else tag.hidden = true;
  }
  function renderDentro(dt) {
    if (fase === 'saliendo') ft += dt / 1.2;
    const kk = 1 - Math.exp(-dt * 2.2); camP.lerp(tP, kk); camL.lerp(tL, kk);
    icam.aspect = innerWidth / innerHeight; icam.fov = innerWidth < innerHeight ? 75 : 62; icam.updateProjectionMatrix();
    icam.position.copy(camP); icam.lookAt(camL); icam.rotateY(vy); icam.rotateX(vp);
    renderer.autoClear = false; renderer.clear(); renderer.render(inS, icam); renderer.autoClear = ac;
  }
  const drag = (dx, dy) => { if (fase === 'dentro') { vy = THREE.MathUtils.clamp(vy + dx * .004, -1.6, 1.6); vp = THREE.MathUtils.clamp(vp + dy * .003, -.5, .5); } else if (fase === 'fuera') { yaw += dx * .008; yawV = 0; } };
  const setAway = on => { awayT = on ? 1 : 0; };
  return { scene, root, render, pick, click, focus, drag, setAway, get focused() { return focused; }, get dentro() { return fase === 'dentro'; } };
}
